"""Login is case-insensitive on the email, and repeated wrong passwords are slowed down."""
from app.api.v1 import auth as auth_api
from app.models.user import UserRole
from tests.conftest import make_user

LOGIN = "/api/v1/auth/login"


def test_login_ignores_email_case_and_spaces(client, db_session):
    make_user(db_session, "Nurse.Case@Example.com", UserRole.HOSPITAL_STAFF, password="Passw0rd!x")
    ok = client.post(LOGIN, json={"email": "  nurse.case@example.COM ", "password": "Passw0rd!x"})
    assert ok.status_code == 200


def test_register_rejects_same_email_in_other_case(client, db_session):
    make_user(db_session, "dup.case@example.com", UserRole.HOSPITAL_STAFF)
    r = client.post("/api/v1/auth/register", json={"email": "DUP.Case@example.com", "password": "Passw0rd!x", "role": "HOSPITAL_STAFF"})
    assert r.status_code == 400


def test_repeated_wrong_passwords_are_throttled_and_success_resets(client, db_session, monkeypatch):
    monkeypatch.setattr(auth_api, "_MAX_LOGIN_FAILURES", 3)
    auth_api._LOGIN_FAILURES.clear()
    make_user(db_session, "guess@example.com", UserRole.HOSPITAL_STAFF, password="Passw0rd!x")
    for _ in range(3):
        assert client.post(LOGIN, json={"email": "guess@example.com", "password": "wrong"}).status_code == 401
    blocked = client.post(LOGIN, json={"email": "guess@example.com", "password": "Passw0rd!x"})
    assert blocked.status_code == 429
    auth_api._LOGIN_FAILURES.clear()
    assert client.post(LOGIN, json={"email": "guess@example.com", "password": "Passw0rd!x"}).status_code == 200


def test_admin_signup_explains_when_key_is_not_configured(client, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "admin_signup_key", "")
    r = client.post("/api/v1/auth/register", json={"email": "boss@example.com", "password": "Passw0rd!x", "role": "ADMIN", "admin_signup_key": "anything"})
    assert r.status_code == 403 and "ADMIN_SIGNUP_KEY" in r.json()["detail"]
