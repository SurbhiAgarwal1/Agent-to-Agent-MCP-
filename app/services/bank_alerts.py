"""Nearby blood banks that hold compatible stock for a request, and notifying them (they answer in their dashboard)."""
import time
from datetime import datetime, timezone

from fastapi import HTTPException

from app.models.blood_request import BloodRequest
from app.services import party_service as ps
from app.services.compatibility import get_compatible_donor_groups

COMPONENT = "packed_red_blood_cells"
_INVENTORY_CACHE: dict[int, tuple[float, list]] = {}
_CACHE_SECONDS = 10


def _stock(bank_id: int, groups: list[str]):
    """Best usable compatible stock at one bank: (group, free_units). Exact group first, expired stock ignored."""
    hit = _INVENTORY_CACHE.get(bank_id)
    if hit and time.time() - hit[0] < _CACHE_SECONDS:
        items = hit[1]
    else:
        try:
            items = ps.call("GET", f"{ps.bank_url()}/api/v1/blood-banks/{bank_id}/inventory", params={"component_type": COMPONENT}).get("items", [])
        except HTTPException:
            return None, 0
        _INVENTORY_CACHE[bank_id] = (time.time(), items)
    today = datetime.now(timezone.utc).date().isoformat()
    free = {}
    for i in items:
        if i.get("availability_status") != "available" or str(i.get("expiry_date") or "9999")[:10] < today:
            continue
        free[i["blood_group"]] = max(0, int(i["available_units"]) - int(i.get("reserved_units") or 0))
    for g in groups:
        if free.get(g, 0) > 0:
            return g, free[g]
    return None, 0


def candidates(db, request: BloodRequest, hospital, radius_km: float, limit: int) -> list[dict]:
    """Nearest blood banks with compatible, unexpired stock. Banks with a login come first."""
    from app.models.party_link import PartyLink
    registered = {l.external_id for l in db.query(PartyLink).filter(PartyLink.kind == "blood_bank").all()}
    groups = get_compatible_donor_groups(request.blood_group)
    data = ps.call("GET", ps.bank_url() + "/api/v1/blood-banks/nearby", params={
        "latitude": hospital.latitude, "longitude": hospital.longitude, "radius_km": radius_km, "limit": 60})
    out = []
    for b in data.get("items", []):
        group, units = _stock(int(b["id"]), groups)
        if not group:
            continue
        out.append({**b, "inventory_group": group, "units_available": units, "has_login": int(b["id"]) in registered})
        if len(out) >= limit * 2:
            break
    return sorted(out, key=lambda b: (not b["has_login"], b.get("distance_km") or 0))[:limit]


def alert_banks(db, request: BloodRequest, hospital, ranked: list[dict], radius_km: float) -> dict:
    sent = 0
    for b in ranked:
        units = max(1, min(int(request.units_required), int(b["units_available"])))
        try:
            ps.call("POST", ps.bank_url() + "/api/v1/blood-bank-notifications", json={
                "blood_bank_id": int(b["id"]), "blood_request_id": request.request_id,
                "blood_group": request.blood_group, "inventory_blood_group": b["inventory_group"],
                "component_type": COMPONENT, "required_units": units, "channel": "console",
                "message": f"{hospital.name} urgently needs {units} unit(s) of {request.blood_group}. Open your dashboard to accept or decline.",
                "idempotency_key": f"bank:{request.request_id}:{b['id']}:{COMPONENT}:{b['inventory_group']}"})
            sent += 1
        except HTTPException:
            continue
    return {"request_id": request.request_id, "banks_found": len(ranked), "notified": sent,
            "message": f"Notified {sent} blood bank(s)." if sent else "No blood bank could be notified."}
