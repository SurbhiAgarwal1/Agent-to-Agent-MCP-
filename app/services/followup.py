"""Automatic follow-up: if no blood bank has confirmed within a few minutes of an order, alert nearby donors.

A background loop runs inside the backend. The "follow-up already done" marker is a hospital alert
(source_type SYSTEM, notification_id = request id), so each request is followed up at most once and the
hospital sees the follow-up in its alerts list.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models.blood_request import BloodRequest
from app.models.hospital_alert import HospitalAlert

log = logging.getLogger("app.followup")
FINISHED = ("FULFILLED", "CANCELLED")


def _bank_confirmed(request_id: int) -> bool:
    from app.services import response_sync
    fetched = response_sync.fetch_notifications(request_id)
    if fetched["errors"] and not fetched["banks"]:
        raise RuntimeError("data API unavailable")  # try again next round instead of guessing
    return any(n.get("response_status") in response_sync.POSITIVE for n in fetched["banks"])


def follow_up_request(db: Session, request: BloodRequest) -> str:
    """Alert donors for one overdue request. Returns what happened."""
    from app.services.donor_alerts import alert_donors
    result = alert_donors(db, request, limit=25)
    note = (f"No blood bank confirmed within the time limit, so {result['notified']} nearby donor(s) were alerted automatically."
            if result["notified"] else "No blood bank confirmed within the time limit, and no eligible donors were found nearby.")
    db.add(HospitalAlert(hospital_id=request.hospital_id, request_id=request.request_id, source_type="SYSTEM", source_id=0,
                         source_name="Automatic follow-up", notification_id=request.request_id,
                         response_status="followup", message=note))
    db.commit()
    return note


def run_followups(db: Session, minutes: float, now: datetime | None = None) -> list[int]:
    """Follow up every overdue request once. Returns the request ids handled."""
    now = now or datetime.now(timezone.utc).replace(tzinfo=None)
    cutoff = now - timedelta(minutes=minutes)
    due = (db.query(BloodRequest)
           .filter(BloodRequest.order_placed_at.isnot(None), BloodRequest.order_placed_at <= cutoff,
                   BloodRequest.status.notin_(FINISHED)).all())
    done = {a.notification_id for a in db.query(HospitalAlert).filter(HospitalAlert.source_type == "SYSTEM").all()}
    handled: list[int] = []
    for req in due:
        if req.request_id in done:
            continue
        try:
            if _bank_confirmed(req.request_id):
                # a bank said yes: nothing to chase; remember so we do not check again
                db.add(HospitalAlert(hospital_id=req.hospital_id, request_id=req.request_id, source_type="SYSTEM", source_id=0,
                                     source_name="Automatic follow-up", notification_id=req.request_id,
                                     response_status="followup", message="A blood bank confirmed in time, so no follow-up was needed."))
                db.commit()
                continue
            follow_up_request(db, req)
            handled.append(req.request_id)
        except Exception as exc:  # one bad request must not stop the rest; it is retried next round
            db.rollback()
            log.warning("Follow-up for request %s failed: %s", req.request_id, type(exc).__name__)
    return handled


async def followup_loop(minutes: float, every_seconds: int) -> None:
    from app.database.session import SessionLocal
    while True:
        await asyncio.sleep(every_seconds)
        try:
            def work():
                with SessionLocal() as db:
                    return run_followups(db, minutes)
            handled = await asyncio.to_thread(work)
            if handled:
                log.info("Automatic follow-up alerted donors for requests %s", handled)
        except Exception as exc:
            log.warning("Follow-up round failed: %s", type(exc).__name__)
