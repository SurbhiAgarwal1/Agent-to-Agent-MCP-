"""Public address helpers used by the sign-up forms (no login exists yet at that point)."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.services import geocoding

router = APIRouter(prefix="/geo", tags=["Address lookup"])

_LIMIT, _WINDOW = 30, 60  # 30 lookups per minute per client
_hits: dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()


def _throttle(request: Request) -> None:
    client = request.client.host if request.client else "unknown"
    now = time.monotonic()
    with _lock:
        q = _hits[client]
        while q and now - q[0] > _WINDOW:
            q.popleft()
        if len(q) >= _LIMIT:
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many address lookups. Please wait a moment.")
        q.append(now)


@router.get("/search")
def search(request: Request, q: str = Query(..., min_length=3, max_length=200)):
    """Suggest addresses for what the user typed."""
    _throttle(request)
    try:
        return {"results": geocoding.search_address(q)}
    except geocoding.GeocodingUnavailable:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail="Address search is not available right now.")


@router.get("/reverse")
def reverse(request: Request, lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    """Turn detected coordinates into an address in words."""
    _throttle(request)
    try:
        found = geocoding.reverse_address(lat, lon)
    except geocoding.GeocodingUnavailable:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail="Address lookup is not available right now.")
    if not found:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No address found for this location.")
    return found
