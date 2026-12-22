"""Follow one flight by flight number ("DL 1432").

The IATA airline code is turned into an ICAO one through adsbdb's /airline/ endpoint (airline data only,
never /aircraft/), then the live position is polled from adsb.fi by callsign every 15 s through the shared
1 req/s limiter. Only the flight string and the time following started are written to disk; the aircraft's
hex id and registration are never stored, logged or served.
"""
import json
import math
import os
import re
import threading
import time
import urllib.parse

from . import aircraft_types, geo, type_db
from .feed import BASE_URL as FEED_URL, _num
from .httpclient import HttpError, get_json

AIRLINE_URL = "https://api.adsbdb.com/v0/airline"
POLL_SECONDS = 15
CLEAR_AFTER = 12 * 3600       # stop following 12 h after the flight was last seen
APPROACH_BUFFER = 15 * 60     # landing estimate adds this for the approach
_FLIGHT_RE = re.compile(r"^([A-Z0-9]{2,3}?)(\d{1,4})$")
AIRLINE_HIT_TTL = 30 * 86400
AIRLINE_MISS_TTL = 3600


def parse_flight(text):
    """'dl 1432' / 'DL1432' / 'dal1432' -> ('DL', '1432') or None. 3 characters means an ICAO code."""
    if not isinstance(text, str):
        return None
    t = text.strip().upper()
    if not t.isascii():
        return None
    sep = re.match(r"^([A-Z0-9]{2,3})[\s\-]+(\d{1,4})$", t)     # "DL 1432": the airline code ends at the space
    m = sep or _FLIGHT_RE.match(t)
    if not m or not any(c.isalpha() for c in m.group(1)):
        return None
    return m.group(1), m.group(2)


def display_flight(code, number):
    return f"{code} {number}"


def stage_of(alt_ft, vertical, on_ground):
    """not_airborne | climbing | cruising | descending | low."""
    if on_ground or alt_ft is None:
        return "not_airborne"
    if vertical == "climbing":
        return "climbing"
    if vertical == "descending":
        return "descending"
    return "cruising" if alt_ft >= 10000 else "low"


def progress_numbers(origin, dest, lat, lon):
    """(progress 0..1, flown_mi, to_go_mi, total_mi, to_go_nm) from great-circle distances, or None."""
    pts = (origin.get("lat"), origin.get("lon"), dest.get("lat"), dest.get("lon"))
    if any(not isinstance(v, (int, float)) or isinstance(v, bool) or not math.isfinite(v) for v in pts):
        return None
    total_nm = geo.haversine_nm(pts[0], pts[1], pts[2], pts[3])
    if total_nm < 1:
        return None
    flown_nm = geo.haversine_nm(pts[0], pts[1], lat, lon)
    to_go_nm = geo.haversine_nm(lat, lon, pts[2], pts[3])
    progress = min(1.0, max(0.0, flown_nm / total_nm))
    return progress, geo.nm_to_mi(flown_nm), geo.nm_to_mi(to_go_nm), geo.nm_to_mi(total_nm), to_go_nm


def route_plausible(nums):
    """False when origin->plane->destination is much longer than origin->destination (wrong route for this plane)."""
    _, flown, to_go, total, _ = nums
    return flown + to_go <= 1.25 * total + 15


def eta_estimate(now, to_go_nm, speed_kt):
    """Unix time of the estimated landing: remaining distance at current ground speed + 15 min approach buffer."""
    if speed_kt is None or speed_kt < 50 or to_go_nm is None:
        return None
    return int(now + to_go_nm / speed_kt * 3600 + APPROACH_BUFFER)


def parse_position(payload):
    """First usable aircraft in an adsb.fi /callsign/ response -> dict (no hex id, no registration) or None."""
    recs = None
    if isinstance(payload, dict):
        recs = payload.get("aircraft", payload.get("ac"))
    if not isinstance(recs, list):
        raise ValueError("unexpected response shape")
    for raw in recs:
        if not isinstance(raw, dict):
            continue
        lat, lon = _num(raw.get("lat")), _num(raw.get("lon"))
        if lat is None or lon is None:
            continue
        alt_raw = raw.get("alt_baro")
        on_ground = alt_raw == "ground"
        alt = None if on_ground else _num(alt_raw)
        heading = _num(raw.get("track"))
        type_code = raw.get("t")
        type_code = type_code.strip().upper() if isinstance(type_code, str) and type_code.strip() else None
        type_name, category = aircraft_types.lookup(type_code, raw.get("category"))
        db = type_db.lookup(type_code)
        if type_name is None and db:
            type_name = db[0]
        hd = None if heading is None else int(round(heading)) % 360
        return {"lat": lat, "lon": lon, "altitude_ft": None if alt is None else int(round(alt)), "on_ground": on_ground,
                "speed_kt": None if _num(raw.get("gs")) is None else int(round(raw["gs"])),
                "heading_deg": hd, "vertical": geo.vertical_state(_num(raw.get("baro_rate"))),
                "type_code": type_code, "type_name": type_name, "category": category,
                "type_desc": db[1] if db else None, "wtc": db[2] if db else None,
                "emitter": raw.get("category") if isinstance(raw.get("category"), str) and raw.get("category") else None}
    return None


class AirlineResolver:
    """IATA -> ICAO airline code through adsbdb /airline/, cached in memory."""

    def __init__(self, get=get_json, clock=time.time):
        self._get = get
        self._clock = clock
        self._cache = {}

    def icao_for(self, iata):
        """Returns ICAO code, None if unknown. Raises HttpError on a transient failure."""
        iata = iata.upper()
        hit = self._cache.get(iata)
        if hit and hit[0] > self._clock():
            return hit[1]
        try:
            body = self._get(f"{AIRLINE_URL}/{urllib.parse.quote(iata)}")
        except HttpError as e:
            if e.status in (400, 404):
                self._cache[iata] = (self._clock() + AIRLINE_MISS_TTL, None)
                return None
            raise
        icao = None
        resp = body.get("response") if isinstance(body, dict) else None
        if isinstance(resp, list):
            for item in resp:
                if isinstance(item, dict) and isinstance(item.get("icao"), str) and re.match(r"^[A-Za-z]{3}$", item["icao"]):
                    if str(item.get("iata", "")).upper() == iata or icao is None:
                        icao = item["icao"].upper()
        self._cache[iata] = (self._clock() + (AIRLINE_HIT_TTL if icao else AIRLINE_MISS_TTL), icao)
        return icao


class Follow:
    def __init__(self, path=None, get=get_json, limiter=None, routes=None, airlines=None, clock=time.time):
        self._path = path
        self._get = get
        self._limiter = limiter
        self._routes = routes
        self._airlines = airlines or AirlineResolver(get=get, clock=clock)
        self._clock = clock
        self._lock = threading.Lock()
        self.wake = threading.Event()
        self._flight = None     # (code, number)
        self._started = None
        self._last_seen = None
        self._callsign = None
        self._pos = None
        self._route = None
        self._airline = None
        self._status = None
        self._load()

    # -- persistence (flight string + start time only) ------------------
    def _load(self):
        if not self._path or not os.path.exists(self._path):
            return
        try:
            with open(self._path, encoding="utf-8") as f:
                data = json.load(f)
            parsed = parse_flight(data.get("flight"))
            started = data.get("started")
            if parsed and isinstance(started, (int, float)) and not isinstance(started, bool):
                self._flight, self._started = parsed, int(started)
                self._last_seen = int(self._clock())     # the clock for auto-clear restarts with the process
                self._status = "searching"
        except (OSError, ValueError, AttributeError):
            pass

    def _save(self):
        if not self._path:
            return
        try:
            if self._flight is None:
                if os.path.exists(self._path):
                    os.remove(self._path)
                return
            tmp = self._path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump({"flight": "".join(self._flight), "started": self._started}, f)
            os.replace(tmp, self._path)
        except OSError:
            pass

    # -- control ----------------------------------------------------------
    def set(self, text):
        """Start following. Returns True, or False for an invalid flight string."""
        parsed = parse_flight(text)
        if not parsed:
            return False
        with self._lock:
            self._flight, self._started = parsed, int(self._clock())
            self._last_seen = self._started
            self._callsign = parsed[0] + parsed[1] if len(parsed[0]) == 3 else None
            self._pos = self._route = self._airline = None
            self._status = "searching"
            self._save()
        self.wake.set()
        return True

    def clear(self):
        with self._lock:
            self._flight = self._started = self._last_seen = self._callsign = self._pos = self._route = self._status = None
            self._save()

    @property
    def active(self):
        return self._flight is not None

    # -- polling ----------------------------------------------------------
    def poll_once(self):
        with self._lock:
            flight = self._flight
            callsign = self._callsign
        if flight is None:
            return
        now = self._clock()
        if self._last_seen is not None and now - self._last_seen > CLEAR_AFTER:
            self.clear()
            return
        if callsign is None:
            try:
                icao = self._airlines.icao_for(flight[0])
            except (HttpError, ValueError):
                self._set_status("error")
                return
            if icao is None:
                self._set_status("unknown_airline")
                return
            callsign = icao + flight[1]
            with self._lock:
                if self._flight == flight:
                    self._callsign = callsign
        try:
            if self._limiter:
                self._limiter.wait()
            pos = parse_position(self._get(f"{FEED_URL}/callsign/{urllib.parse.quote(callsign)}"))
        except (HttpError, ValueError):
            self._set_status("error")
            return
        route = info = None
        if self._routes is not None:
            info = self._routes.resolve_many([callsign]).get(callsign)
            route = info["route"] if info else None
        with self._lock:
            if self._flight != flight:   # changed or stopped while we were polling
                return
            self._route = route
            self._airline = info.get("airline") if info else None
            if pos is not None:
                self._pos = pos
                self._last_seen = int(self._clock())
                self._status = "tracking"
            else:
                self._status = "searching"

    def _set_status(self, status):
        with self._lock:
            if self._flight is not None:
                self._status = status

    # -- state ---------------------------------------------------------------
    def snapshot(self):
        with self._lock:
            if self._flight is None:
                return None
            code, number = self._flight
            pos, route, now = self._pos, self._route, self._clock()
            out = {"flight": code + number, "display": display_flight(code, number), "callsign": self._callsign,
                   "airline": self._airline, "status": self._status, "started": self._started, "last_seen": self._last_seen,
                   "aircraft": None, "route": route, "stage": "not_seen", "progress": None,
                   "flown_mi": None, "to_go_mi": None, "total_mi": None, "eta": None, "eta_label": "estimate",
                   "route_mismatch": False}
            if pos:
                out["aircraft"] = dict(pos)
                out["stage"] = stage_of(pos["altitude_ft"], pos["vertical"], pos["on_ground"])
                if route and route.get("origin") and route.get("destination") and not pos["on_ground"]:
                    nums = progress_numbers(route["origin"], route["destination"], pos["lat"], pos["lon"])
                    if nums and not route_plausible(nums):
                        out["route_mismatch"] = True      # adsbdb's route does not fit where the plane is
                    elif nums:
                        out["progress"] = round(min(1.0, max(0.0, nums[0])), 4)
                        out["flown_mi"], out["to_go_mi"], out["total_mi"] = (int(round(v)) for v in nums[1:4])
                        out["eta"] = eta_estimate(now, nums[4], pos["speed_kt"])
            return out
