"""adsbdb route-by-callsign lookup with in-memory caching.

Only the /callsign/ endpoint is used (never /aircraft/, which returns owner
names). Nothing here is persisted or logged.
"""
import math
import re
import threading
import time
import urllib.parse

from .config import HTTP_TIMEOUT
from .httpclient import HttpError, get_json

BASE_URL = "https://api.adsbdb.com/v0/callsign"
HIT_TTL = 6 * 3600
MISS_TTL = 30 * 60
ERROR_TTL = 60  # transient failures: retry soon, but don't hammer
MAX_CACHE = 2000  # callsigns kept; the device runs for months, so the cache must stay bounded
_CALLSIGN_RE = re.compile(r"^[A-Z0-9]{2,10}$")

NO_ROUTE = {"route": None, "flight": None, "airline": None}


def _coord(v):
    ok = isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
    return v if ok else None


def _airport(a):
    if not isinstance(a, dict):
        return None
    return {
        "iata": a.get("iata_code"),
        "icao": a.get("icao_code"),
        "name": a.get("name"),
        "city": a.get("municipality"),
        "country": a.get("country_iso_name"),
        "lat": _coord(a.get("latitude")),
        "lon": _coord(a.get("longitude")),
    }


def parse_response(body):
    """Parse an adsbdb body into {"route","flight","airline"}, or None for 'no route'."""
    resp = body.get("response") if isinstance(body, dict) else None
    fr = resp.get("flightroute") if isinstance(resp, dict) else None
    if not isinstance(fr, dict):
        return None
    airline = fr.get("airline") if isinstance(fr.get("airline"), dict) else {}
    origin, dest = _airport(fr.get("origin")), _airport(fr.get("destination"))

    flight = None
    iata_cs = fr.get("callsign_iata")
    if isinstance(iata_cs, str) and iata_cs:
        prefix = airline.get("iata")
        if isinstance(prefix, str) and prefix and iata_cs.startswith(prefix) and len(iata_cs) > len(prefix):
            flight = f"{prefix} {iata_cs[len(prefix):]}"
        else:
            m = re.match(r"^([A-Z0-9]{2}?)(\d+)$", iata_cs)
            flight = f"{m.group(1)} {m.group(2)}" if m else None

    return {
        "route": {"origin": origin, "destination": dest} if origin and dest else None,
        "flight": flight,
        "airline": airline.get("name"),
    }


class RouteResolver:
    def __init__(self, get=get_json, clock=time.time, timeout=HTTP_TIMEOUT):
        self._get = get
        self._clock = clock
        self._timeout = timeout
        self._lock = threading.Lock()
        self._cache = {}      # callsign -> (expires, result)
        self._inflight = {}   # callsign -> threading.Event

    def _fetch(self, callsign):
        """Return (result_or_None, ttl)."""
        url = f"{BASE_URL}/{urllib.parse.quote(callsign)}"
        try:
            body = self._get(url)
        except HttpError as e:
            if e.status in (400, 404):
                return None, MISS_TTL
            return None, ERROR_TTL
        except Exception:
            return None, ERROR_TTL
        result = parse_response(body)
        return result, (HIT_TTL if result else MISS_TTL)

    def _worker(self, callsign, event):
        try:
            result, ttl = self._fetch(callsign)
        except Exception:
            result, ttl = None, ERROR_TTL
        with self._lock:
            self._cache[callsign] = (self._clock() + ttl, result)
            self._inflight.pop(callsign, None)
            self._prune()
        event.set()

    def _prune(self):
        """Keep the cache bounded (call with the lock held)."""
        if len(self._cache) <= MAX_CACHE:
            return
        now = self._clock()
        for cs in [cs for cs, (expires, _) in self._cache.items() if expires <= now]:
            del self._cache[cs]
        extra = len(self._cache) - MAX_CACHE
        if extra > 0:  # still too many live entries: drop the ones expiring soonest
            for cs in sorted(self._cache, key=lambda cs: self._cache[cs][0])[:extra]:
                del self._cache[cs]

    def _start(self, callsign):
        """Return (cached_result, found, event). Starts a lookup if needed."""
        with self._lock:
            entry = self._cache.get(callsign)
            if entry and entry[0] > self._clock():
                return entry[1], True, None
            event = self._inflight.get(callsign)
            if event is None:
                event = threading.Event()
                self._inflight[callsign] = event
                threading.Thread(target=self._worker, args=(callsign, event), daemon=True).start()
            return None, False, event

    def resolve_many(self, callsigns):
        """Map callsign -> {"route","flight","airline"} (NO_ROUTE when unknown).

        Lookups run in parallel and the whole call waits at most `timeout`
        seconds; lookups still running keep going in the background and show up
        on a later call.
        """
        out, pending = {}, {}
        for cs in callsigns:
            if not isinstance(cs, str):
                continue
            cs = cs.strip().upper()
            if not _CALLSIGN_RE.match(cs) or cs in out or cs in pending:
                continue
            result, found, event = self._start(cs)
            if found:
                out[cs] = result or NO_ROUTE
            else:
                pending[cs] = event
        deadline = time.monotonic() + self._timeout
        for cs, event in pending.items():
            event.wait(max(0, deadline - time.monotonic()))
            with self._lock:
                entry = self._cache.get(cs)
            out[cs] = (entry[1] if entry and entry[0] > self._clock() else None) or NO_ROUTE
        return out
