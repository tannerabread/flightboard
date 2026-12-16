"""International Space Station: live position, pass prediction for the home location, and sun position.

Only the ISS (NORAD 25544) is requested from api.wheretheiss.at, and only timestamps are sent, so the home
location never leaves this machine. Geometry uses a spherical earth, which is plenty for "look up there".
"""
import math
import threading
import time

from . import geo
from .httpclient import HttpError, get_json
from .ratelimit import RateLimiter

BASE_URL = "https://api.wheretheiss.at/v1/satellites/25544"
EARTH_KM = 6371.0
KM_PER_MI = 1.609344
MIN_ELEVATION = 10.0       # a pass is the time the ISS is higher than this
DARK_SUN = -6.0            # civil twilight: dark enough to see a lit ISS
STEP = 60                  # seconds between predicted samples
HORIZON = 12 * 3600        # predict this far ahead
BATCH = 10                 # wheretheiss.at accepts at most 10 timestamps per call
REFRESH = 3600
LIVE_SECONDS = 10
WARN_BEFORE = 60           # takeover starts this long before a pass


def elevation_azimuth(home_lat, home_lon, lat, lon, alt_km):
    """(elevation, azimuth) in degrees of a point over (lat, lon, alt_km) seen from home, spherical earth."""
    gamma = geo.haversine_nm(home_lat, home_lon, lat, lon) / geo.EARTH_RADIUS_NM   # central angle, radians
    r = EARTH_KM + alt_km
    s = math.sin(gamma)
    if s < 1e-9:
        el = 90.0 if math.cos(gamma) > 0 else -90.0
    else:
        el = math.degrees(math.atan2(math.cos(gamma) - EARTH_KM / r, s))
    az = geo.bearing_deg(home_lat, home_lon, lat, lon) if gamma > 1e-9 else 0.0
    return el, az


def ground_distance_mi(home_lat, home_lon, lat, lon):
    return geo.nm_to_mi(geo.haversine_nm(home_lat, home_lon, lat, lon))


def sun_elevation(lat, lon, unix):
    """Elevation of the sun in degrees at a place and time (low-precision solar position, good to ~0.1 deg)."""
    n = unix / 86400.0 + 2440587.5 - 2451545.0
    L = (280.460 + 0.9856474 * n) % 360
    g = math.radians((357.528 + 0.9856003 * n) % 360)
    lam = math.radians(L + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g))
    eps = math.radians(23.439 - 0.0000004 * n)
    ra = math.atan2(math.cos(eps) * math.sin(lam), math.cos(lam))
    dec = math.asin(math.sin(eps) * math.sin(lam))
    gmst = math.radians((280.46061837 + 360.98564736629 * n) % 360)
    lha = gmst + math.radians(lon) - ra
    phi = math.radians(lat)
    return math.degrees(math.asin(math.sin(phi) * math.sin(dec) + math.cos(phi) * math.cos(dec) * math.cos(lha)))


def sample_for(home_lat, home_lon, p):
    """Turn one position record into {t, lat, lon, alt_km, el, az, lit, dark}."""
    t, lat, lon, alt = p["timestamp"], p["latitude"], p["longitude"], p["altitude"]
    el, az = elevation_azimuth(home_lat, home_lon, lat, lon, alt)
    return {"t": int(t), "lat": lat, "lon": lon, "alt_km": alt, "el": el, "az": az,
            "lit": p.get("visibility") == "daylight", "dark": sun_elevation(home_lat, home_lon, t) < DARK_SUN}


def find_passes(samples):
    """Group consecutive samples with elevation > 10 deg into passes."""
    passes, run = [], []

    def close():
        if run:
            top = max(run, key=lambda s: s["el"])
            passes.append({"start": run[0]["t"], "end": run[-1]["t"], "max_elevation": round(top["el"]),
                           "max_time": top["t"], "from_deg": round(run[0]["az"]), "to_deg": round(run[-1]["az"]),
                           "from": geo.compass(run[0]["az"]), "to": geo.compass(run[-1]["az"]),
                           "visible": any(s["lit"] and s["dark"] for s in run),
                           "path": [[round(s["az"]), round(s["el"])] for s in run]})
        run.clear()

    for s in sorted(samples, key=lambda s: s["t"]):
        if s["el"] > MIN_ELEVATION and (not run or s["t"] - run[-1]["t"] <= STEP * 2):
            run.append(s)
        else:
            close()
            if s["el"] > MIN_ELEVATION:
                run.append(s)
    close()
    return passes


def _crossing(samples, rising):
    """Time the elevation crosses MIN_ELEVATION in a short run of samples (linear interpolation), or None."""
    for a, b in zip(samples, samples[1:]):
        lo, hi = (a, b)
        if rising and a["el"] <= MIN_ELEVATION < b["el"] or not rising and a["el"] > MIN_ELEVATION >= b["el"]:
            f = (MIN_ELEVATION - a["el"]) / (b["el"] - a["el"])
            return int(round(a["t"] + f * (b["t"] - a["t"])))
    return None


def public_pass(p):
    return {k: v for k, v in p.items() if k != "path"}


class Iss:
    def __init__(self, get=get_json, clock=time.time, limiter=None):
        self._get = get
        self._clock = clock
        self._limiter = limiter or RateLimiter(1.2)
        self._lock = threading.Lock()
        self._live = None
        self._samples = []
        self._passes = []
        self._predicted_at = None
        self._stop = threading.Event()

    # -- data ------------------------------------------------------------------
    def poll_live(self, home):
        """Fetch the live position. Raises HttpError/ValueError."""
        body = self._get(BASE_URL)
        if not isinstance(body, dict):
            raise ValueError("unexpected response shape")
        lat, lon, alt = body.get("latitude"), body.get("longitude"), body.get("altitude")
        if not all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in (lat, lon, alt)):
            raise ValueError("unexpected response shape")
        live = {"lat": lat, "lon": lon, "alt_km": alt, "visibility": body.get("visibility"),
                "speed_kmh": body.get("velocity") if isinstance(body.get("velocity"), (int, float)) else None,
                "t": int(self._clock())}
        with self._lock:
            self._live = live

    def refresh_predictions(self, home, stop=None):
        """Sample the next 12 h in batches of 10 timestamps (one request per ~1.2 s) and recompute the passes."""
        now = int(self._clock())
        start = now - 600 - now % STEP      # include a pass that is already under way
        stamps = list(range(start, now + HORIZON, STEP))
        samples = []
        for i in range(0, len(stamps), BATCH):
            if stop is not None and stop.is_set():
                return False
            chunk = stamps[i:i + BATCH]
            self._limiter.wait()
            body = self._get(f"{BASE_URL}/positions?timestamps=" + ",".join(map(str, chunk)) + "&units=kilometers")
            if not isinstance(body, list):
                raise ValueError("unexpected response shape")
            for p in body:
                try:
                    samples.append(sample_for(home[0], home[1], p))
                except (KeyError, TypeError, ValueError):
                    continue
        passes = find_passes(samples)
        first_t, last_t = (samples[0]["t"], samples[-1]["t"]) if samples else (0, 0)
        for p in passes:
            if stop is not None and stop.is_set():
                return False
            try:
                self._refine(home, p, first_t, last_t)
            except (HttpError, ValueError):
                pass    # keep the 60 s estimate for this pass
        with self._lock:
            self._samples = samples
            self._passes = passes
            self._predicted_at = now
        return True

    def _positions(self, home, stamps):
        self._limiter.wait()
        body = self._get(f"{BASE_URL}/positions?timestamps=" + ",".join(map(str, stamps)) + "&units=kilometers")
        if not isinstance(body, list):
            raise ValueError("unexpected response shape")
        out = []
        for p in body:
            try:
                out.append(sample_for(home[0], home[1], p))
            except (KeyError, TypeError, ValueError):
                continue
        return sorted(out, key=lambda x: x["t"])

    def _refine(self, home, p, first_t, last_t):
        """Sharpen one pass with extra calls of 10 timestamps at 12 s spacing: around the peak, and around the
        points where the elevation crosses 10 degrees (the 60 s samples can miss the peak by several degrees)."""
        def around(t):
            return [int(t) - 54 + 12 * k for k in range(10)]

        peak = self._positions(home, around(p["max_time"]))
        if peak:
            top = max(peak, key=lambda s: s["el"])
            if top["el"] >= p["max_elevation"] - 0.5:
                p["max_elevation"], p["max_time"] = round(top["el"]), top["t"]
        if p["start"] > first_t:
            c = _crossing(self._positions(home, around(p["start"] - STEP // 2)), rising=True)   # crossing lies in (start-60, start]
            if c is not None:
                p["start"] = c
        if p["end"] < last_t:
            c = _crossing(self._positions(home, around(p["end"] + STEP // 2)), rising=False)   # crossing lies in [end, end+60)
            if c is not None:
                p["end"] = c
        p["max_time"] = min(max(p["max_time"], p["start"]), p["end"])

    def needs_refresh(self):
        return self._predicted_at is None or self._clock() - self._predicted_at >= REFRESH

    # -- state -----------------------------------------------------------------------
    def snapshot(self, home):
        now = int(self._clock())
        with self._lock:
            live, passes, samples = self._live, list(self._passes), self._samples
        out = {"live": None, "next": None, "passes": [], "predicted_at": self._predicted_at}
        if live:
            el = az = None
            if home:
                el, az = elevation_azimuth(home[0], home[1], live["lat"], live["lon"], live["alt_km"])
            out["live"] = {"lat": round(live["lat"], 3), "lon": round(live["lon"], 3),
                           "altitude_mi": round(live["alt_km"] / KM_PER_MI), "speed_mph": None if live["speed_kmh"] is None else round(live["speed_kmh"] / KM_PER_MI),
                           "visibility": live["visibility"], "age": now - live["t"],
                           "distance_mi": None if not home else round(ground_distance_mi(home[0], home[1], live["lat"], live["lon"])),
                           "elevation_deg": None if el is None else round(el), "azimuth_deg": None if az is None else round(az),
                           "direction": None if az is None else geo.compass(az), "above_horizon": None if el is None else el > 0}
            out["track"] = [[round(s["lat"], 1), round(s["lon"], 1)] for s in samples if now - 1800 <= s["t"] <= now + 5400][::5]
        upcoming = [p for p in passes if p["end"] >= now]
        out["passes"] = [public_pass(p) for p in upcoming[:5]]
        out["next"] = out["passes"][0] if out["passes"] else None
        return out

    def alert(self, home):
        """Takeover from 1 min before a pass until it ends, or None."""
        if not home:
            return None
        now = int(self._clock())
        with self._lock:
            passes, samples, live = list(self._passes), self._samples, self._live
        for p in passes:
            if p["start"] - WARN_BEFORE <= now <= p["end"]:
                el, az = None, None
                if live and now - live["t"] < 60:
                    el, az = elevation_azimuth(home[0], home[1], live["lat"], live["lon"], live["alt_km"])
                else:
                    near = min(samples, key=lambda s: abs(s["t"] - now), default=None)
                    if near:
                        el, az = near["el"], near["az"]
                if el is None or el < 0:     # not up yet: point at where it will appear
                    az, el = p["from_deg"], 0
                return {"kind": "iss", "key": f"iss-{p['start']}", "title": "SPACE STATION", "eta_at": max(now, p["max_time"]),
                        "until": p["end"], "starts": p["start"], "direction_deg": round(az), "direction": geo.compass(az),
                        "elevation_deg": round(el), "from": p["from"], "to": p["to"], "from_deg": p["from_deg"], "to_deg": p["to_deg"],
                        "max_elevation": p["max_elevation"], "visible": p["visible"], "path": p["path"],
                        "altitude_mi": None if not live else round(live["alt_km"] / KM_PER_MI),
                        "speed_mph": None if not live or live["speed_kmh"] is None else round(live["speed_kmh"] / KM_PER_MI)}
        return None

    # -- background loop ---------------------------------------------------------------
    def run(self, get_home, stop):
        """Poll forever: live position every 10 s, predictions hourly. Never raises."""
        while not stop.is_set():
            home = get_home()
            if home:
                try:
                    self.poll_live(home)
                except (HttpError, ValueError):
                    pass
                if self.needs_refresh():
                    try:
                        self.refresh_predictions(home, stop)
                    except (HttpError, ValueError):
                        self._predicted_at = self._clock() - REFRESH + 300   # retry in 5 min
                    except Exception:
                        pass
            stop.wait(LIVE_SECONDS)
