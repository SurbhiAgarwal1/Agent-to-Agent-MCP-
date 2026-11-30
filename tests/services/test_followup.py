from datetime import datetime, timedelta, timezone

import pytest

from app.models.blood_request import BloodRequest
from app.models.hospital import Hospital
from app.models.hospital_alert import HospitalAlert
from app.services import followup, response_sync
from app.services import donor_alerts


def _req(db, minutes_ago, status="PROCESSING"):
    h = Hospital(name="H", address="x", latitude=12.9, longitude=77.6)
    db.add(h); db.commit()
    placed = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=minutes_ago) if minutes_ago is not None else None
    r = BloodRequest(hospital_id=h.hospital_id, blood_group="B+", units_required=2, urgency="HIGH", status=status, order_placed_at=placed)
    db.add(r); db.commit()
    return r


@pytest.fixture
def stubs(monkeypatch):
    calls = {"alerts": 0}
    state = {"banks": []}
    monkeypatch.setattr(response_sync, "fetch_notifications", lambda rid: {"banks": state["banks"], "donors": [], "errors": []})
    def fake_alert(db, request, limit=10, radius_km=50):
        calls["alerts"] += 1
        return {"notified": 3, "donors_found": 3}
    monkeypatch.setattr(donor_alerts, "alert_donors", fake_alert)
    return calls, state


def test_alerts_donors_when_no_bank_confirms_in_time(db_session, stubs):
    calls, _ = stubs
    r = _req(db_session, 8)
    assert followup.run_followups(db_session, 7) == [r.request_id]
    assert calls["alerts"] == 1
    alert = db_session.query(HospitalAlert).filter_by(request_id=r.request_id, source_type="SYSTEM").one()
    assert "3 nearby donor" in alert.message


def test_only_once_per_request(db_session, stubs):
    calls, _ = stubs
    _req(db_session, 8)
    followup.run_followups(db_session, 7)
    assert followup.run_followups(db_session, 7) == []
    assert calls["alerts"] == 1


def test_not_before_the_time_limit(db_session, stubs):
    calls, _ = stubs
    _req(db_session, 3)
    assert followup.run_followups(db_session, 7) == []
    assert calls["alerts"] == 0


def test_skips_when_a_bank_confirmed(db_session, stubs):
    calls, state = stubs
    state["banks"] = [{"response_status": "accepted"}]
    _req(db_session, 10)
    assert followup.run_followups(db_session, 7) == []
    assert calls["alerts"] == 0


def test_skips_unplaced_and_finished_orders(db_session, stubs):
    calls, _ = stubs
    _req(db_session, None)
    _req(db_session, 30, status="FULFILLED")
    assert followup.run_followups(db_session, 7) == []
    assert calls["alerts"] == 0


def test_retries_later_if_data_service_is_down(db_session, monkeypatch):
    monkeypatch.setattr(response_sync, "fetch_notifications", lambda rid: {"banks": [], "donors": [], "errors": ["down"]})
    _req(db_session, 10)
    assert followup.run_followups(db_session, 7) == []
    assert db_session.query(HospitalAlert).count() == 0
