"""/auth/me returns the real donor / blood bank / hospital name, not only the email."""
from app.models import Hospital, HospitalMembership
from app.models.party_link import PartyLink
from app.models.user import UserRole
from app.services import party_service
from tests.conftest import make_user

LOGIN, ME = "/api/v1/auth/login", "/api/v1/auth/me"


def _token(client, email, password="Passw0rd!x"):
    return {"Authorization": "Bearer " + client.post(LOGIN, json={"email": email, "password": password}).json()["access_token"]}


def test_donor_profile_shows_donor_name(client, db_session, monkeypatch):
    user = make_user(db_session, "donor123@gmail.com", UserRole.USER, password="Passw0rd!x")
    db_session.add(PartyLink(user_id=user.id, kind="donor", external_id=7))
    db_session.commit()
    monkeypatch.setattr(party_service, "call", lambda *a, **k: {"name": "Asha Rao", "blood_group": "O+", "city": "Bengaluru"})
    me = client.get(ME, headers=_token(client, "donor123@gmail.com")).json()
    assert me["name"] == "Asha Rao" and me["details"] == {"blood_group": "O+", "city": "Bengaluru"}


def test_hospital_staff_profile_shows_hospital_name(client, db_session):
    user = make_user(db_session, "nurse@example.com", UserRole.HOSPITAL_STAFF, password="Passw0rd!x")
    hospital = Hospital(name="City General Hospital", address="1 Main Road", latitude=12.9, longitude=77.6)
    db_session.add(hospital)
    db_session.flush()
    db_session.add(HospitalMembership(user_id=user.id, hospital_id=hospital.hospital_id, membership_type="STAFF", is_active=True))
    db_session.commit()
    me = client.get(ME, headers=_token(client, "nurse@example.com")).json()
    assert me["name"] == "City General Hospital" and me["organization"] == "City General Hospital"


def test_profile_falls_back_when_data_service_is_down(client, db_session, monkeypatch):
    user = make_user(db_session, "bloodbank123@gmail.com", UserRole.BLOOD_BANK_STAFF, password="Passw0rd!x")
    db_session.add(PartyLink(user_id=user.id, kind="blood_bank", external_id=3))
    db_session.commit()

    def boom(*a, **k):
        raise RuntimeError("down")
    monkeypatch.setattr(party_service, "call", boom)
    me = client.get(ME, headers=_token(client, "bloodbank123@gmail.com"))
    assert me.status_code == 200 and me.json()["name"] == "bloodbank123"


def test_admin_profile_name(client, db_session):
    make_user(db_session, "boss@example.com", UserRole.ADMIN, password="Passw0rd!x")
    assert client.get(ME, headers=_token(client, "boss@example.com")).json()["name"] == "Administrator"
