"""Tests for admin observability status and background Docker/Grafana auto-starter."""

from app.observability import launcher
from tests.conftest import auth_headers, make_user


def test_observability_endpoints_require_admin(client, db_session):
    staff = make_user(db_session, "staff_obs@test.org", "HOSPITAL_STAFF")
    admin = make_user(db_session, "admin_obs@test.org", "ADMIN")

    assert client.get("/api/v1/telemetry/observability-status").status_code == 401
    assert client.post("/api/v1/telemetry/ensure-observability").status_code == 401

    assert client.get("/api/v1/telemetry/observability-status", headers=auth_headers(staff)).status_code == 403
    assert client.post("/api/v1/telemetry/ensure-observability", headers=auth_headers(staff)).status_code == 403

    status_resp = client.get("/api/v1/telemetry/observability-status", headers=auth_headers(admin))
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] in {"running", "starting", "stopped"}

    ensure_resp = client.post("/api/v1/telemetry/ensure-observability", headers=auth_headers(admin))
    assert ensure_resp.status_code == 200
    assert ensure_resp.json()["status"] in {"running", "skipped", "unavailable"}


def test_launcher_reports_running_when_all_ports_open(monkeypatch):
    monkeypatch.setattr(launcher, "_is_port_open", lambda port, timeout=0.25: True)
    result = launcher.ensure_observability_started()
    assert result["status"] == "running"
    assert result["services"] == {"grafana": True, "prometheus": True, "jaeger": True}


def test_launcher_skips_spawning_during_pytest(monkeypatch):
    monkeypatch.setattr(launcher, "_is_port_open", lambda port, timeout=0.25: False)
    result = launcher.ensure_observability_started()
    assert result["status"] == "skipped"
    assert result["stage"] == "test_environment"
