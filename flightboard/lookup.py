"""'Look up!' alerts: a low aircraft that is about to pass (nearly) overhead.

Works from the feed's distance/bearing, ground speed and track: the aircraft is predicted in a flat
east/north plane around home and an alert starts when it will come within 1 mile of home during the next
60 seconds (or already is within 1 mile) while below 15,000 ft. One alert per aircraft; it ends when the
aircraft has moved more than 1.5 miles away again or after 90 seconds. Aircraft ids stay in memory only,
as salted digests (random per process), and never reach the API.
"""
import hashlib
import math
import os
import threading
import time

from . import geo

MAX_ALTITUDE_FT = 15000
TRIGGER_MI = 1.0
RELEASE_MI = 1.5
LOOKAHEAD = 60
MAX_SECONDS = 90
KM_PER_MI = 1.609344
FT_PER_KM = 3280.84
KT_TO_KM_S = 1.852 / 3600


def predict(aircraft, now=0):
    """Closest-approach numbers for one aircraft, or None when speed/track/altitude are unknown.

    Returns dict(dist_mi, t_closest, closest_mi, az, el, path_fn).
    """
    d_mi, brg = aircraft.get("distance_mi"), aircraft.get("bearing_deg")
    spd, trk, alt = aircraft.get("speed_kt"), aircraft.get("heading_deg"), aircraft.get("altitude_ft")
    if None in (d_mi, brg, spd, trk, alt) or spd <= 0:
        return None
    b, h = math.radians(brg), math.radians(trk)
    px, py = d_mi * KM_PER_MI * math.sin(b), d_mi * KM_PER_MI * math.cos(b)       # km east / north of home
    v = spd * KT_TO_KM_S
    vx, vy = v * math.sin(h), v * math.cos(h)
    t = -(px * vx + py * vy) / (vx * vx + vy * vy)
    t = max(0.0, min(float(LOOKAHEAD), t))
    closest_km = math.hypot(px + vx * t, py + vy * t)
    alt_km = alt / FT_PER_KM

    def at(dt):
        x, y = px + vx * dt, py + vy * dt
        ground = math.hypot(x, y)
        az = math.degrees(math.atan2(x, y)) % 360 if ground > 1e-6 else brg
        return az, math.degrees(math.atan2(alt_km, ground))

    az, el = at(0)
    return {"dist_mi": d_mi, "t_closest": t, "closest_mi": closest_km / KM_PER_MI, "az": az, "el": el, "at": at,
            "receding": t == 0.0 and d_mi > TRIGGER_MI}


def qualifies(p, alt_ft):
    if p is None or alt_ft is None or alt_ft >= MAX_ALTITUDE_FT or alt_ft < 0:
        return False
    return p["dist_mi"] <= TRIGGER_MI or p["closest_mi"] <= TRIGGER_MI


class LookUp:
    def __init__(self, clock=time.time):
        self._clock = clock
        self._salt = os.urandom(16)
        self._lock = threading.Lock()
        self._done = {}      # digest -> time the alert ended (so one aircraft alerts once)
        self._cur = None     # {"digest", "started", "until", "alert"}

    def _digest(self, hex_id):
        return hashlib.sha256(self._salt + str(hex_id).encode()).hexdigest()[:16]

    def _build(self, a, p, digest, started, now):
        path = [[round(az) % 360, round(max(0, el))] for az, el in (p["at"](dt) for dt in range(-30, LOOKAHEAD + 1, 10))]
        eta = now if p["dist_mi"] <= TRIGGER_MI and p["t_closest"] == 0 else now + p["t_closest"]
        return {"kind": "lookup", "key": "lookup-" + digest[:8], "title": "LOOK UP!", "eta_at": int(round(eta)),
                "until": int(started + MAX_SECONDS), "starts": int(started),
                "direction_deg": round(p["az"]) % 360, "direction": geo.compass(p["az"]), "elevation_deg": round(p["el"]),
                "flight": a.get("flight") or a.get("callsign"), "airline": a.get("airline"), "type_name": a.get("type_name"),
                "altitude_ft": a.get("altitude_ft"), "distance_mi": a.get("distance_mi"), "speed_kt": a.get("speed_kt"),
                "aircraft": {"route": a.get("route"), "category": a.get("category"), "type_code": a.get("type_code"), "type_desc": a.get("type_desc"),
                             "wtc": a.get("wtc"), "emitter": a.get("emitter"), "heading_deg": a.get("heading_deg")},
                "from": geo.compass(path[0][0]), "to": geo.compass(path[-1][0]), "from_deg": path[0][0], "to_deg": path[-1][0],
                "path": path}

    def update(self, aircraft, enrich=None):
        """Feed one poll's aircraft (with distance_mi/bearing_deg/speed/track). Returns the current alert or None."""
        now = self._clock()
        with self._lock:
            for d, t in list(self._done.items()):
                if now - t > 3600:
                    del self._done[d]
            cur = self._cur
            if cur:
                match = next((a for a in aircraft if self._digest(a.get("id")) == cur["digest"]), None)
                p = predict(match, now) if match else None
                if match is None or p is None or now >= cur["until"] or (p["receding"] and p["dist_mi"] > RELEASE_MI):
                    self._done[cur["digest"]] = now
                    self._cur = cur = None
                else:
                    cur["alert"] = dict(self._build(match, p, cur["digest"], cur["started"], now),
                                        flight=cur["alert"]["flight"], airline=cur["alert"]["airline"],
                                        aircraft=cur["alert"]["aircraft"], type_name=cur["alert"]["type_name"] or match.get("type_name"))
            if cur is None:
                best = None
                for a in aircraft:
                    if not a.get("id"):
                        continue
                    p = predict(a, now)
                    if not qualifies(p, a.get("altitude_ft")) or self._digest(a["id"]) in self._done:
                        continue
                    if best is None or p["closest_mi"] < best[1]["closest_mi"]:
                        best = (a, p)
                if best:
                    a, p = best
                    digest = self._digest(a["id"])
                    if enrich:
                        try:
                            a = enrich([a])[0]
                        except Exception:
                            pass
                    self._cur = {"digest": digest, "started": now, "until": now + MAX_SECONDS, "alert": self._build(a, p, digest, now, now)}
            return self._visible(now)

    def _visible(self, now):
        cur = self._cur
        return dict(cur["alert"]) if cur and now < cur["until"] else None

    def current(self):
        with self._lock:
            return self._visible(self._clock())
