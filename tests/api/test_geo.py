"""Address search / reverse lookup used by the sign-up forms (Nominatim is stubbed; no network)."""
import pytest

from app.api.v1 import geo
from app.services import geocoding

SAMPLE = [{"lat": "12.9352", "lon": "77.6245", "display_name": "Koramangala, Bengaluru, Karnataka, 560034, India",
           "address": {"suburb": "Koramangala", "city": "Bengaluru", "state_district": "Bengaluru Urban", "state": "Karnataka", "postcode": "560034"}}]


@pytest.fixture(autouse=True)
def _fresh(monkeypatch):
    geocoding._search_cached.cache_clear()
    geocoding._reverse_cached.cache_clear()
    geo._hits.clear()


def test_search_returns_city_state_pin_and_coordinates(client, monkeypatch):
    monkeypatch.setattr(geocoding, "_get", lambda path, params: SAMPLE)
    r = client.get("/api/v1/geo/search", params={"q": "Koramangala Bengaluru"})
    assert r.status_code == 200
    first = r.json()["results"][0]
    assert first["city"] == "Bengaluru" and first["state"] == "Karnataka" and first["pin_code"] == "560034"
    assert first["latitude"] == 12.9352 and first["longitude"] == 77.6245


def test_search_needs_no_login_and_ignores_too_short_text(client):
    assert client.get("/api/v1/geo/search", params={"q": "ab"}).status_code == 422


def test_reverse_turns_coordinates_into_an_address(client, monkeypatch):
    monkeypatch.setattr(geocoding, "_get", lambda path, params: SAMPLE[0])
    r = client.get("/api/v1/geo/reverse", params={"lat": 12.9352, "lon": 77.6245})
    assert r.status_code == 200 and "Koramangala" in r.json()["label"] and r.json()["city"] == "Bengaluru"


def test_reverse_rejects_impossible_coordinates(client):
    assert client.get("/api/v1/geo/reverse", params={"lat": 120, "lon": 10}).status_code == 422


def test_service_down_gives_a_clear_503(client, monkeypatch):
    def boom(path, params):
        raise geocoding.GeocodingUnavailable("down")
    monkeypatch.setattr(geocoding, "_get", boom)
    assert client.get("/api/v1/geo/search", params={"q": "Mysuru"}).status_code == 503
    assert client.get("/api/v1/geo/reverse", params={"lat": 12.3, "lon": 76.6}).status_code == 503


def test_lookups_are_rate_limited(client, monkeypatch):
    monkeypatch.setattr(geocoding, "_get", lambda path, params: SAMPLE)
    codes = [client.get("/api/v1/geo/search", params={"q": f"place {i}"}).status_code for i in range(32)]
    assert codes[:30] == [200] * 30 and codes[30] == 429
