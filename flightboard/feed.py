"""adsb.fi open data client: fetch aircraft near a point and normalise them."""
import math

from . import aircraft_types, geo, type_db
from .httpclient import get_json

BASE_URL = "https://opendata.adsb.fi/api/v2"
MAX_RADIUS_NM = 250  # adsb.fi caps the search radius


def _num(v):
    """Finite number or None (json.loads accepts NaN/Infinity, which would break the page's JSON.parse)."""
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        return None
    return v


def _rounded(v):
    return None if v is None else int(round(v))


def normalise(raw, home_lat, home_lon, min_altitude_ft):
    """Turn one raw feed record into (distance_mi, Aircraft) or None if ineligible."""
    if not isinstance(raw, dict):
        return None
    hex_id = raw.get("hex")
    alt = _num(raw.get("alt_baro"))  # "ground" / missing => None => ignored
    lat, lon = _num(raw.get("lat")), _num(raw.get("lon"))
    if not hex_id or alt is None or lat is None or lon is None:
        return None
    if alt < min_altitude_ft:
        return None

    dst_nm = _num(raw.get("dst"))
    if dst_nm is None:
        dst_nm = geo.haversine_nm(home_lat, home_lon, lat, lon)
    bearing = _num(raw.get("dir"))
    if bearing is None:
        bearing = geo.bearing_deg(home_lat, home_lon, lat, lon)
    bearing = int(round(bearing)) % 360

    heading = _num(raw.get("track"))
    if heading is None:
        heading = _num(raw.get("true_heading"))
    heading = None if heading is None else int(round(heading)) % 360

    callsign = raw.get("flight")
    callsign = callsign.strip() if isinstance(callsign, str) else ""
    type_code = raw.get("t")
    type_code = type_code.strip().upper() if isinstance(type_code, str) and type_code.strip() else None
    type_name, category = aircraft_types.lookup(type_code, raw.get("category"))
    emitter = raw.get("category") if isinstance(raw.get("category"), str) and raw.get("category") else None
    db = type_db.lookup(type_code)
    type_desc, wtc = (db[1], db[2]) if db else (None, None)
    if type_name is None and db:
        type_name = db[0]

    distance_mi = geo.nm_to_mi(dst_nm)
    return distance_mi, {
        "id": str(hex_id),
        "callsign": callsign or None,
        "flight": None,
        "airline": None,
        "type_code": type_code,
        "type_name": type_name,
        "category": category,
        "type_desc": type_desc,
        "wtc": wtc,
        "emitter": emitter,
        "altitude_ft": int(round(alt)),
        "speed_kt": _rounded(_num(raw.get("gs"))),
        "heading_deg": heading,
        "heading_compass": None if heading is None else geo.compass(heading),
        "vertical": geo.vertical_state(_num(raw.get("baro_rate"))),
        "distance_mi": round(distance_mi, 1),
        "bearing_deg": bearing,
        "bearing_compass": geo.compass(bearing),
        "lat": lat,
        "lon": lon,
        "route": None,
        "military": isinstance(raw.get("dbFlags"), int) and not isinstance(raw.get("dbFlags"), bool) and bool(raw["dbFlags"] & 1),
    }


def select_aircraft(payload, home_lat, home_lon, min_altitude_ft):
    """Normalise and filter a raw payload; result sorted closest first."""
    records = None
    if isinstance(payload, dict):  # adsb.fi says "aircraft"; ADSBx-style feeds such as adsb.lol say "ac"
        records = payload.get("aircraft", payload.get("ac"))
    if not isinstance(records, list):
        raise ValueError("unexpected response shape")
    found = []
    for raw in records:
        item = normalise(raw, home_lat, home_lon, min_altitude_ft)
        if item:
            found.append(item)
    found.sort(key=lambda item: item[0])
    return [ac for _, ac in found]


class Feed:
    def __init__(self, get=get_json, limiter=None):
        self._get = get
        self._limiter = limiter

    def fetch(self, lat, lon, range_mi, min_altitude_ft):
        """Return eligible aircraft sorted by distance. Raises HttpError/ValueError."""
        radius_nm = min(MAX_RADIUS_NM, max(1, int(round(geo.mi_to_nm(range_mi)))))
        url = f"{BASE_URL}/lat/{lat:.4f}/lon/{lon:.4f}/dist/{radius_nm}"
        if self._limiter:
            self._limiter.wait()
        return select_aircraft(self._get(url), lat, lon, min_altitude_ft)
