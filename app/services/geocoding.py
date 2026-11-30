"""Address search and reverse lookup (OpenStreetMap Nominatim) so users type or detect an address in words.

Latitude and longitude are worked out here; nobody has to type them. Results are cached, and the endpoints that use
this module are rate-limited, to stay within Nominatim's usage policy.
"""
from __future__ import annotations

import os
import time
from functools import lru_cache
from typing import Any

import httpx

NOMINATIM_URL = os.getenv("NOMINATIM_URL", "https://nominatim.openstreetmap.org").rstrip("/")
USER_AGENT = os.getenv("GEOCODER_USER_AGENT", "BloodConnect/1.0 (blood donation coordination demo)")
DEFAULT_COUNTRY = os.getenv("GEOCODER_COUNTRY_CODES", "in")


class GeocodingUnavailable(RuntimeError):
    """The address service could not be reached or answered badly."""


def _client() -> httpx.Client:
    return httpx.Client(timeout=6.0, headers={"User-Agent": USER_AGENT, "Accept-Language": "en"})


def _shape(item: dict[str, Any]) -> dict[str, Any] | None:
    try:
        lat, lon = float(item["lat"]), float(item["lon"])
    except (KeyError, TypeError, ValueError):
        return None
    a = item.get("address") or {}
    city = a.get("city") or a.get("town") or a.get("village") or a.get("municipality") or a.get("county") or a.get("state_district") or ""
    return {
        "label": item.get("display_name") or "",
        "latitude": round(lat, 6),
        "longitude": round(lon, 6),
        "city": city,
        "district": a.get("state_district") or a.get("county") or "",
        "state": a.get("state") or "",
        "pin_code": a.get("postcode") or "",
    }


def _get(path: str, params: dict[str, Any]) -> Any:
    try:
        with _client() as client:
            response = client.get(f"{NOMINATIM_URL}{path}", params=params)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise GeocodingUnavailable(str(exc)[:200]) from exc


@lru_cache(maxsize=512)
def _search_cached(query: str, country: str, bucket: int) -> tuple:
    data = _get("/search", {"q": query, "format": "jsonv2", "addressdetails": 1, "limit": 6, "countrycodes": country})
    return tuple(filter(None, (_shape(i) for i in data if isinstance(i, dict))))


@lru_cache(maxsize=512)
def _reverse_cached(lat: float, lon: float, bucket: int) -> dict | None:
    data = _get("/reverse", {"lat": lat, "lon": lon, "format": "jsonv2", "addressdetails": 1, "zoom": 18})
    return _shape(data) if isinstance(data, dict) and "lat" in data else None


def search_address(query: str, country: str | None = None) -> list[dict[str, Any]]:
    q = " ".join(query.split())[:200]
    if len(q) < 3:
        return []
    # bucket = hour: cached answers expire without extra bookkeeping
    return list(_search_cached(q.lower(), country if country is not None else DEFAULT_COUNTRY, int(time.time() // 3600)))


def reverse_address(latitude: float, longitude: float) -> dict[str, Any] | None:
    return _reverse_cached(round(latitude, 4), round(longitude, 4), int(time.time() // 3600))
