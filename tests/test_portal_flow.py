"""Step 8: donor / blood bank accounts, UI answers, and stock coming off the bank on accept."""
import httpx
import pytest

from app.models.blood_request import BloodRequest
from app.models.hospital import Hospital
from app.models.hospital_alert import HospitalAlert
from app.models.user import UserRole
from app.services import party_service
from tests.conftest import auth_headers, make_user
from tests.test_synthetic_data_apis import bank_client, donor_client  # noqa: F401  (fixtures)

BANK_URL, DONOR_URL = party_service.bank_url(), party_service.donor_url()


@pytest.fixture
def world(client, db_session, bank_client, donor_client, monkeypatch):  # noqa: F811
    monkeypatch.delenv("SERVICE_TO_SERVICE_TOKEN", raising=False)

    def fake_request(method, url, params=None, json=None, headers=None, timeout=None):
        target, base = (bank_client, BANK_URL) if url.startswith(BANK_URL) else (donor_client, DONOR_URL)
        r = target.request(method, url[len(base):], params=params, json=json, headers=headers)
        return httpx.Response(r.status_code, json=r.json(), request=httpx.Request(method, url))

    monkeypatch.setattr(party_service.httpx, "request", fake_request)
    monkeypatch.setattr(party_service.httpx, "get", lambda url, params=None, headers=None, timeout=None: fake_request("GET", url, params=params, headers=headers))
    db_session.add(Hospital(hospital_id=1, name="City Hospital", latitude=12.97, longitude=77.59, address="MG Road"))
    db_session.add(BloodRequest(request_id=10, hospital_id=1, blood_group="B+", units_required=2, urgency="HIGH", status="PROCESSING"))
    db_session.commit()
    return bank_client, donor_client


def _signup(client, **body):
    r = client.post("/api/v1/auth/register", json=body)
    assert r.status_code == 201, r.text
    login = client.post("/api/v1/auth/login", json={"email": body["email"], "password": body["password"]})
    assert login.status_code == 200, login.text
    return {"Authorization": "Bearer " + login.json()["access_token"]}


def test_blood_bank_signup_creates_listing_and_stock_decreases_on_accept(client, world, db_session):
    bank_api, _ = world
    before = bank_api.get("/api/v1/blood-banks?limit=1").json()["total"]
    h = _signup(client, email="redcross@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name="Red Cross Centre",
                address="1 Main", city="Bengaluru", latitude=12.95, longitude=77.6, initial_stock={"B+": 5})
    assert bank_api.get("/api/v1/blood-banks?limit=1").json()["total"] == before + 1
    inv = client.get("/api/v1/portal/bank/inventory", headers=h).json()
    assert inv["bank"]["name"] == "Red Cross Centre"
    stock = {i["blood_group"]: i["available_units"] for i in inv["items"]}
    assert stock["B+"] == 5 and stock["O-"] == 0
    bank_id = inv["bank"]["id"]

    n = bank_api.post("/api/v1/blood-bank-notifications", json={
        "blood_bank_id": bank_id, "blood_request_id": 10, "blood_group": "B+", "inventory_blood_group": "B+",
        "component_type": "packed_red_blood_cells", "required_units": 2, "channel": "console",
        "idempotency_key": "key-bank-1", "message": "Need B+"})
    assert n.status_code == 201, n.text
    incoming = client.get("/api/v1/portal/bank/notifications", headers=h).json()["items"]
    assert incoming[0]["hospital_name"] == "City Hospital" and incoming[0]["in_stock_units"] == 5

    nid = incoming[0]["id"]
    over = client.post(f"/api/v1/portal/bank/notifications/{nid}/respond", headers=h, json={"response_status": "accepted", "confirmed_available_units": 9})
    assert over.status_code == 422 and "Only 5" in over.json()["detail"]
    ok = client.post(f"/api/v1/portal/bank/notifications/{nid}/respond", headers=h, json={"response_status": "accepted", "confirmed_available_units": 2})
    assert ok.status_code == 200, ok.text
    after = {i["blood_group"]: i["available_units"] for i in client.get("/api/v1/portal/bank/inventory", headers=h).json()["items"]}
    assert after["B+"] == 3  # 5 - 2
    again = client.post(f"/api/v1/portal/bank/notifications/{nid}/respond", headers=h, json={"response_status": "accepted", "confirmed_available_units": 2})
    assert again.status_code == 409
    assert {i["blood_group"]: i["available_units"] for i in client.get("/api/v1/portal/bank/inventory", headers=h).json()["items"]}["B+"] == 3

    put = client.put("/api/v1/portal/bank/inventory/B+", headers=h, json={"available_units": 12})
    assert put.status_code == 200 and put.json()["available_units"] == 12


def test_bank_cannot_answer_another_banks_notification(client, world):
    bank_api, _ = world
    a = _signup(client, email="a@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name="Bank A", latitude=1, longitude=1, initial_stock={"B+": 4})
    b = _signup(client, email="b@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name="Bank B", latitude=1, longitude=1, initial_stock={"B+": 4})
    bank_a = client.get("/api/v1/portal/bank/inventory", headers=a).json()["bank"]["id"]
    n = bank_api.post("/api/v1/blood-bank-notifications", json={"blood_bank_id": bank_a, "blood_request_id": 10, "blood_group": "B+", "inventory_blood_group": "B+",
        "component_type": "packed_red_blood_cells", "required_units": 1, "channel": "console", "idempotency_key": "key-bank-2", "message": "Need B+"}).json()
    assert client.post(f"/api/v1/portal/bank/notifications/{n['id']}/respond", headers=b, json={"response_status": "accepted", "confirmed_available_units": 1}).status_code == 404


def test_donor_signup_adds_donor_and_accept_reaches_hospital(client, world, db_session):
    _, donor_api = world
    before = donor_api.get("/api/v1/donors?limit=1").json()["total"]
    h = _signup(client, email="asha@donor.test", password="secret12", role="USER", name="Asha Rao", age=30, blood_group="B+", city="Bengaluru", latitude=12.96, longitude=77.6)
    assert donor_api.get("/api/v1/donors?limit=1").json()["total"] == before + 1
    me = client.get("/api/v1/portal/me", headers=h).json()
    assert me["kind"] == "donor" and me["profile"]["blood_group"] == "B+"
    donor_id = me["profile"]["id"]

    n = donor_api.post("/api/v1/donor-notifications/send", json={"donor_id": donor_id, "blood_request_id": 10, "blood_group": "B+", "channel": "console",
        "message": "Need B+", "idempotency_key": "key-donor-1", "hospital_latitude": 12.97, "hospital_longitude": 77.59})
    assert n.status_code == 201, n.text
    items = client.get("/api/v1/portal/donor/notifications", headers=h).json()["items"]
    assert items[0]["hospital_name"] == "City Hospital" and items[0]["response_status"] == "pending"
    r = client.post(f"/api/v1/portal/donor/notifications/{items[0]['id']}/respond", headers=h, json={"response": "accepted"})
    assert r.status_code == 200, r.text
    assert client.get("/api/v1/portal/donor/notifications", headers=h).json()["items"][0]["response_status"] == "accepted"
    assert client.post(f"/api/v1/portal/donor/notifications/{items[0]['id']}/respond", headers=h, json={"response": "declined"}).status_code == 409
    assert client.patch("/api/v1/portal/donor/availability", headers=h, json={"available": False}).json()["available"] is False


def test_signup_validation_and_data_service_outage(client, world, monkeypatch):
    assert client.post("/api/v1/auth/register", json={"email": "d@x.test", "password": "secret12", "role": "USER", "latitude": 1, "longitude": 1}).status_code == 422
    assert client.post("/api/v1/auth/register", json={"email": "b@x.test", "password": "secret12", "role": "BLOOD_BANK_STAFF"}).status_code == 422

    def boom(*a, **k):
        raise httpx.ConnectError("down")
    monkeypatch.setattr(party_service.httpx, "request", boom)
    r = client.post("/api/v1/auth/register", json={"email": "d@x.test", "password": "secret12", "role": "USER", "blood_group": "A+", "latitude": 1, "longitude": 1})
    assert r.status_code == 503
    # no half-made account is left behind
    assert client.post("/api/v1/auth/login", json={"email": "d@x.test", "password": "secret12"}).status_code == 401


def test_hospital_signup_creates_hospital_and_membership(client, world):
    h = _signup(client, email="new@hosp.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Lakeside Hospital", address="5 Lake Rd", latitude=12.9, longitude=77.5)
    assert client.get("/api/v1/auth/me", headers=h).status_code == 200
    assert any(x["name"] == "Lakeside Hospital" for x in client.get("/api/v1/hospitals", headers=h).json())


def test_donor_cannot_use_bank_portal(client, world):
    h = _signup(client, email="d2@donor.test", password="secret12", role="USER", blood_group="O+", latitude=1, longitude=1)
    assert client.get("/api/v1/portal/bank/inventory", headers=h).status_code == 403


# ---------------------------------------------------------------- hospital naming, directory, admin overview
def test_directory_is_loaded_and_names_resolve(db_session):
    from app.agents.coordinator_helpers import resolve_hospital_by_location
    from app.services.hospital_registry import ensure_bangalore_hospitals
    assert ensure_bangalore_hospitals(db_session) >= 50
    assert ensure_bangalore_hospitals(db_session) == 0  # idempotent
    h, _ = resolve_hospital_by_location(db_session, "narayana hrudayalaya")
    assert h and "Bommasandra" in h.name
    h, _ = resolve_hospital_by_location(db_session, "Manipal Old Airport Road")
    assert h and "Old Airport Road" in h.name
    h, many = resolve_hospital_by_location(db_session, "fortis")
    assert h is None and len(many) >= 3  # several branches -> the staff are asked which one


def test_chat_understands_bangalore_hospital_and_follow_up(client, db_session):
    from app.llm.reasoners import MockReasoner
    result = MockReasoner().generate_plan("we need 2 units of o+ blood urgent\nnarayana hrudayalaya")
    data = result.plan if isinstance(result.plan, dict) else result.plan.model_dump()
    assert data.get("blood_group") == "O+" and data.get("units_required") == 2 and "narayana" in (data.get("location") or "").lower()


def test_nl_request_uses_staff_own_hospital_without_naming_it(client, db_session, monkeypatch):
    from app.agents import nl_interface

    monkeypatch.setattr(nl_interface.CoordinatorAgent, "coordinate", lambda self, rid, persist=True: {"success": True, "fulfillment_plan": {"total_units": 0, "plan": []}, "requirement": {"units_required": 2}})
    staff = _signup(client, email="nl@own.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Own Childrens Hospital", address="1 Rd", latitude=12.97, longitude=77.59)
    own = db_session.query(Hospital).filter(Hospital.name == "Own Childrens Hospital").one()
    r = client.post("/api/v1/nl-request", headers=staff, json={"text": "we need 2 units of O+ blood urgent"})
    assert r.status_code == 200, r.text
    assert r.json()["extracted_fields"]["hospital_id"] == own.hospital_id
    unlinked = make_user(db_session, "nolink@staff.test", UserRole.HOSPITAL_STAFF)
    r = client.post("/api/v1/nl-request", headers=auth_headers(unlinked), json={"text": "2 units O+ urgent"})
    assert r.status_code == 403 and "not linked" in r.json()["detail"]


def test_order_status_shows_names_and_delivery_estimate(client, world, db_session):
    bank_api, _ = world
    staff = _signup(client, email="ord@hosp.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Order Hospital", address="1 Rd", latitude=12.97, longitude=77.59)
    hospital = db_session.query(Hospital).filter(Hospital.name == "Order Hospital").one()
    request = BloodRequest(hospital_id=hospital.hospital_id, blood_group="B+", units_required=2, urgency="HIGH", status="PROCESSING")
    db_session.add(request); db_session.commit()
    rid = request.request_id
    assert client.get(f"/api/v1/blood-requests/{rid}/order", headers=staff).json()["stage"] == "not_placed"

    bank = _signup(client, email="ordbank@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name="Order Blood Bank", latitude=12.99, longitude=77.6, initial_stock={"B+": 6})
    bank_id = client.get("/api/v1/portal/bank/inventory", headers=bank).json()["bank"]["id"]
    n = bank_api.post("/api/v1/blood-bank-notifications", json={"blood_bank_id": bank_id, "blood_request_id": rid, "blood_group": "B+", "inventory_blood_group": "B+",
        "component_type": "packed_red_blood_cells", "required_units": 2, "channel": "console", "idempotency_key": "key-order-1", "message": "Need B+"}).json()

    from datetime import datetime, timezone
    request.order_placed_at = datetime.now(timezone.utc); db_session.commit()
    waiting = client.get(f"/api/v1/blood-requests/{rid}/order", headers=staff).json()
    assert waiting["stage"] == "waiting" and waiting["sources"][0]["name"] == "Order Blood Bank"
    assert waiting["sources"][0]["eta_minutes"] >= 1 and "Waiting for 1" in waiting["headline"]

    assert client.post(f"/api/v1/portal/bank/notifications/{n['id']}/respond", headers=bank, json={"response_status": "accepted", "confirmed_available_units": 2}).status_code == 200
    done = client.get(f"/api/v1/blood-requests/{rid}/order", headers=staff).json()
    assert done["stage"] == "confirmed" and done["units_confirmed"] == 2 and done["eta_minutes"] >= 1
    assert "Order Hospital" in done["headline"] and done["expected_arrival_at"]
    assert client.get(f"/api/v1/blood-requests/{rid}/responses", headers=staff).json()["responses"][0]["source_name"] == "Order Blood Bank"


def test_bank_signup_claims_listed_bank_by_name_and_rejects_second_claim(client, world):
    bank_api, _ = world
    listed = bank_api.get("/api/v1/blood-banks?limit=1").json()["items"][0]
    before = bank_api.get("/api/v1/blood-banks?limit=1").json()["total"]
    h = _signup(client, email="claim@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name=listed["name"].upper(), latitude=1, longitude=1)
    assert client.get("/api/v1/portal/bank/inventory", headers=h).json()["bank"]["id"] == listed["id"]
    assert bank_api.get("/api/v1/blood-banks?limit=1").json()["total"] == before  # no duplicate listing
    r = client.post("/api/v1/auth/register", json={"email": "second@bank.test", "password": "secret12", "role": "BLOOD_BANK_STAFF",
                                                   "organization_name": listed["name"], "latitude": 1, "longitude": 1})
    assert r.status_code == 409


def test_alert_donors_then_donor_accepts_then_hospital_confirms_delivery(client, world, db_session):
    staff = _signup(client, email="alert@hosp.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Alert Hospital", address="1 Rd", latitude=12.97, longitude=77.59)
    hospital = db_session.query(Hospital).filter(Hospital.name == "Alert Hospital").one()
    request = BloodRequest(hospital_id=hospital.hospital_id, blood_group="B+", units_required=1, urgency="HIGH", status="PROCESSING")
    db_session.add(request); db_session.commit()
    rid = request.request_id
    donor = _signup(client, email="dn@donor.test", password="secret12", role="USER", name="Dev Nair", age=28, blood_group="O+", city="Bengaluru", latitude=12.96, longitude=77.6)
    assert client.get("/api/v1/portal/donor/notifications", headers=donor).json()["items"] == []
    assert client.post(f"/api/v1/blood-requests/{rid}/confirm-delivery", headers=staff).status_code == 409  # not placed

    from datetime import datetime, timezone
    request.order_placed_at = datetime.now(timezone.utc); db_session.commit()
    sent = client.post(f"/api/v1/blood-requests/{rid}/alert-donors", headers=staff)
    assert sent.status_code == 200 and sent.json()["notified"] >= 1, sent.text   # O+ donor is compatible with B+
    items = client.get("/api/v1/portal/donor/notifications", headers=donor).json()["items"]
    assert items and items[0]["hospital_name"] == "Alert Hospital"
    assert client.post(f"/api/v1/blood-requests/{rid}/confirm-delivery", headers=staff).status_code == 409  # nobody confirmed yet
    assert client.post(f"/api/v1/portal/donor/notifications/{items[0]['id']}/respond", headers=donor, json={"response": "accepted"}).status_code == 200
    done = client.post(f"/api/v1/blood-requests/{rid}/confirm-delivery", headers=staff)
    assert done.status_code == 200 and done.json()["stage"] == "delivered"
    assert db_session.query(BloodRequest).filter(BloodRequest.request_id == rid).one().status == "FULFILLED"


def test_stock_edit_targets_the_chosen_component(client, world):
    h = _signup(client, email="comp@bank.test", password="secret12", role="BLOOD_BANK_STAFF", organization_name="Component Bank", latitude=1, longitude=1, initial_stock={"B+": 5})
    r = client.put("/api/v1/portal/bank/inventory/B+", headers=h, json={"available_units": 9, "component_type": "whole_blood"})
    assert r.status_code == 200, r.text
    rows = {(i["blood_group"], i["component_type"]): i["available_units"] for i in client.get("/api/v1/portal/bank/inventory", headers=h).json()["items"]}
    assert rows[("B+", "whole_blood")] == 9 and rows[("B+", "packed_red_blood_cells")] == 5


def test_donor_candidates_and_selective_alert(client, world, db_session):
    staff = _signup(client, email="cand@hosp.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Cand Hospital", address="1 Rd", latitude=12.97, longitude=77.59)
    hospital = db_session.query(Hospital).filter(Hospital.name == "Cand Hospital").one()
    request = BloodRequest(hospital_id=hospital.hospital_id, blood_group="B+", units_required=2, urgency="HIGH", status="PROCESSING")
    db_session.add(request); db_session.commit()
    rid = request.request_id
    donors = [_signup(client, email=f"c{i}@donor.test", password="secret12", role="USER", name=f"Cand Donor {i}", age=30, blood_group="O+", city="Bengaluru", latitude=12.96 + i / 100, longitude=77.6) for i in range(3)]
    got = client.get(f"/api/v1/blood-requests/{rid}/donor-candidates", headers=staff).json()
    assert len(got["donors"]) >= 3 and all(d["state"] == "not_notified" for d in got["donors"])
    pick = got["donors"][0]["donor_id"]
    sent = client.post(f"/api/v1/blood-requests/{rid}/alert-donors", headers=staff, json={"donor_ids": [pick]}).json()
    assert sent["notified"] == 1
    after = {d["donor_id"]: d["state"] for d in client.get(f"/api/v1/blood-requests/{rid}/donor-candidates", headers=staff).json()["donors"]}
    assert after[pick] == "pending" and sum(1 for s in after.values() if s == "pending") == 1


def test_answers_work_on_databases_that_forbid_null_token_columns(client, world):
    """Older data-service databases declared response_token_hash NOT NULL; answering must not try to store NULL there."""
    bank_api, donor_api = world
    from blood_bank_api import models as bm
    assert bm.BloodBankNotification.__table__.c.response_token_hash.nullable  # model unchanged; the update writes '' not NULL
    import inspect, blood_bank_api.main as bmain, donor_api.main as dmain
    assert "response_token_hash:None" not in inspect.getsource(bmain).replace(" ", "")
    assert "response_token_hash:None" not in inspect.getsource(dmain).replace(" ", "")


def test_donor_signup_with_listed_name_links_to_that_donor(client, world):
    _, donor_api = world
    listed = donor_api.get("/api/v1/donors?limit=1").json()["items"][0]
    before = donor_api.get("/api/v1/donors?limit=1").json()["total"]
    h = _signup(client, email="claimdonor@x.test", password="secret12", role="USER", name=listed["name"].upper(), age=30,
                blood_group=listed["blood_group"], city="Bengaluru", latitude=12.9, longitude=77.6)
    assert client.get("/api/v1/portal/me", headers=h).json()["profile"]["id"] == listed["id"]
    assert donor_api.get("/api/v1/donors?limit=1").json()["total"] == before
    r = client.post("/api/v1/auth/register", json={"email": "again@x.test", "password": "secret12", "role": "USER", "name": listed["name"],
                                                   "age": 30, "blood_group": listed["blood_group"], "city": "Bengaluru", "latitude": 12.9, "longitude": 77.6})
    assert r.status_code == 409


def test_signup_lists_hospitals_publicly_and_links_staff_to_chosen_one(client, db_session):
    from app.models.membership import HospitalMembership
    h1 = Hospital(name="Alpha Children's Hospital", address="1 Rd", latitude=12.9, longitude=77.6)
    h2 = Hospital(name="Beta General", address="2 Rd", latitude=12.95, longitude=77.65)
    db_session.add_all([h1, h2]); db_session.commit()
    opts = client.get("/api/v1/auth/hospital-options")   # no login needed: used by the sign-up page
    assert opts.status_code == 200
    assert [o["name"] for o in opts.json()][:2] == ["Alpha Children's Hospital", "Beta General"]
    staff = _signup(client, email="pick@hosp.test", password="secret12", role="HOSPITAL_STAFF", hospital_id=h2.hospital_id)
    me = client.get("/api/v1/auth/me", headers=staff).json()
    assert me["hospital_ids"] == [h2.hospital_id]
    assert db_session.query(HospitalMembership).filter_by(hospital_id=h2.hospital_id).count() == 1
    bad = client.post("/api/v1/auth/register", json={"email": "x@hosp.test", "password": "secret12", "role": "HOSPITAL_STAFF", "hospital_id": 99999, "full_name": "X"})
    assert bad.status_code == 422


def test_request_goes_out_for_staff_own_hospital_only(client, world, db_session):
    other = Hospital(name="Some Other Hospital", address="2 Rd", latitude=12.9, longitude=77.6)
    db_session.add(other); db_session.commit()
    staff = _signup(client, email="own@hosp.test", password="secret12", role="HOSPITAL_STAFF", organization_name="Own Hospital", address="1 Rd", latitude=12.97, longitude=77.59)
    own = db_session.query(Hospital).filter(Hospital.name == "Own Hospital").one()
    made = client.post("/api/v1/blood-requests", headers=staff, json={"blood_group": "O+", "units_required": 1, "urgency": "HIGH"})
    assert made.status_code == 201, made.text
    assert made.json()["hospital_id"] == own.hospital_id
    # naming someone else's hospital is refused, there is no auto-join any more
    body = {"hospital_id": other.hospital_id, "blood_group": "O+", "units_required": 1, "urgency": "HIGH"}
    assert client.post("/api/v1/blood-requests", headers=staff, json=body).status_code == 403
    assert client.post("/api/v1/blood-requests?claim_hospital=true", headers=staff, json=body).status_code == 403
    unlinked = _signup(client, email="free@hosp.test", password="secret12", role="HOSPITAL_STAFF")
    r = client.post("/api/v1/blood-requests", headers=unlinked, json={"blood_group": "O+", "units_required": 1, "urgency": "HIGH"})
    assert r.status_code == 403 and "not linked" in r.json()["detail"]