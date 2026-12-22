"""Special visitors: rare, notable or military aircraft seen in range today.

Everything is in memory. Per type only a *count* is kept; to avoid counting the same aircraft on every
poll a set of salted one-way digests (random salt per process, never persisted or logged) is kept for the
current local day. Nothing identifies an aircraft once the day rolls over or the process restarts.
"""
import hashlib
import os
import threading
import time

# ICAO type -> (short name, facts). Facts are optional; tiles are omitted where unknown.
# Dimensions in feet (rounded), first_flight = year of the type's first flight.
def _f(span=None, length=None, engines=None, first=None):
    return {k: v for k, v in (("wingspan_ft", span), ("length_ft", length), ("engines", engines), ("first_flight", first)) if v is not None}


RARE = {
    "B741": ("Boeing 747-100", _f(195.7, 231.8, 4, 1969)), "B742": ("Boeing 747-200", _f(195.7, 231.8, 4, 1970)),
    "B743": ("Boeing 747-300", _f(195.7, 231.8, 4, 1982)), "B744": ("Boeing 747-400", _f(211.3, 231.9, 4, 1988)),
    "B748": ("Boeing 747-8", _f(224.4, 250.3, 4, 2010)), "B74S": ("Boeing 747SP", _f(195.7, 184.8, 4, 1975)),
    "B74R": ("Boeing 747SR", _f(195.7, 231.8, 4, 1973)), "BSCA": ("Boeing 747 Shuttle Carrier", _f(195.7, 231.8, 4)),
    "BLCF": ("Boeing 747 Dreamlifter", _f(211.3, 235.2, 4, 2006)),
    "A388": ("Airbus A380-800", _f(261.6, 238.6, 4, 2005)),
    "A342": ("Airbus A340-200", _f(197.8, 194.8, 4, 1992)), "A343": ("Airbus A340-300", _f(197.8, 209.0, 4, 1991)),
    "A345": ("Airbus A340-500", _f(208.2, 222.9, 4, 2002)), "A346": ("Airbus A340-600", _f(208.2, 247.4, 4, 2001)),
    "MD11": ("McDonnell Douglas MD-11", _f(169.5, 202.1, 3, 1990)), "DC10": ("McDonnell Douglas DC-10", _f(165.4, 182.1, 3, 1970)),
    "DC3": ("Douglas DC-3", _f(95.0, 64.5, 2, 1935)), "DC6": ("Douglas DC-6", _f(117.5, 100.6, 4, 1946)),
    "C5M": ("Lockheed C-5M Super Galaxy", _f(222.7, 247.1, 4, 1968)), "C17": ("Boeing C-17 Globemaster III", _f(169.8, 174.0, 4, 1991)),
    "B52": ("Boeing B-52 Stratofortress", _f(185.0, 159.3, 8, 1952)), "K35R": ("Boeing KC-135R Stratotanker", _f(130.8, 136.3, 4, 1956)),
    "P8": ("Boeing P-8 Poseidon", _f(123.6, 129.5, 2, 2009)),
    "AN12": ("Antonov An-12", _f(124.7, 108.6, 4, 1957)), "A124": ("Antonov An-124", _f(240.5, 226.8, 4, 1982)),
    "A225": ("Antonov An-225 Mriya", _f(290.0, 275.6, 6, 1988)),
    "A3ST": ("Airbus Beluga", _f(147.1, 184.3, 2, 1994)), "A337": ("Airbus Beluga XL", _f(197.8, 207.0, 2, 2018)),
    "B752": ("Boeing 757-200", _f(124.8, 155.3, 2, 1982)), "B753": ("Boeing 757-300", _f(124.8, 178.6, 2, 1998)),
}

# what the "no visitors yet" screen suggests watching for
WATCH_FOR = ["Boeing 747", "Airbus A380", "Airbus A340", "MD-11 / DC-10", "Boeing 757", "Military cargo & bombers",
             "Antonov giants", "Beluga & Dreamlifter", "Vintage DC-3 / DC-6", "Helicopters"]

TIER_ORDER = {"rare": 0, "military": 1, "fun": 2}


def classify(aircraft):
    """Return (tier, name, facts) if the aircraft counts as a visitor, else None."""
    code = aircraft.get("type_code")
    if code in RARE:
        name, facts = RARE[code]
        return "rare", aircraft.get("type_name") or name, facts
    if aircraft.get("military"):
        return "military", aircraft.get("type_name") or code or "Military aircraft", None
    if aircraft.get("category") == "heli":
        return "fun", aircraft.get("type_name") or code or "Helicopter", None
    return None


def _day(now):
    t = time.localtime(now)
    return (t.tm_year, t.tm_yday)


class VisitorLog:
    MAX_SEEN = 5000

    def __init__(self, clock=time.time):
        self._clock = clock
        self._salt = os.urandom(16)
        self._lock = threading.Lock()
        self._day = None
        self._seen = set()
        self._counts = {}   # type_code -> [name, tier, count]
        self._visits = []   # today's visits, oldest first (no ids)

    def _roll(self, now):
        d = _day(now)
        if d != self._day:
            self._day, self._seen, self._counts, self._visits = d, set(), {}, []

    def _digest(self, hex_id):
        return hashlib.sha256(self._salt + str(hex_id).encode()).digest()[:12]

    def observe(self, aircraft, enrich=None):
        """Record newly seen visitors from this poll's in-range aircraft. Returns the new visits."""
        now = int(self._clock())
        fresh = []
        with self._lock:
            self._roll(now)
            for a in aircraft:
                kind = classify(a)
                if not kind or not a.get("id"):
                    continue
                dg = self._digest(a["id"])
                if dg in self._seen or len(self._seen) >= self.MAX_SEEN:
                    continue
                self._seen.add(dg)
                fresh.append((a, kind))
        if enrich and fresh:
            try:
                enriched = enrich([a for a, _ in fresh])
            except Exception:
                enriched = [a for a, _ in fresh]
            fresh = [(e, k) for e, (_, k) in zip(enriched, fresh)]
        out = []
        with self._lock:
            self._roll(now)
            for a, (tier, name, facts) in fresh:
                code = a.get("type_code") or "?"
                entry = self._counts.setdefault(code, [name, tier, 0])
                entry[2] += 1
                visit = {"type_code": a.get("type_code"), "type_name": name, "tier": tier,
                         "flight": a.get("flight") or a.get("callsign"), "airline": a.get("airline"),
                         "category": a.get("category"), "type_desc": a.get("type_desc"), "wtc": a.get("wtc"),
                         "emitter": a.get("emitter"), "heading_deg": a.get("heading_deg"), "route": a.get("route"),
                         "altitude_ft": a.get("altitude_ft"), "distance_mi": a.get("distance_mi"),
                         "seen_at": now, "facts": dict(facts) if facts else None}
                self._visits.append(visit)
                out.append(visit)
        return out

    def snapshot(self):
        now = int(self._clock())
        with self._lock:
            self._roll(now)
            best = [v for v in self._visits if v["tier"] != "fun"] or self._visits
            latest = dict(best[-1]) if best else None
            counts = sorted(({"type_code": c, "type_name": n, "tier": t, "count": k} for c, (n, t, k) in self._counts.items()),
                            key=lambda x: (TIER_ORDER.get(x["tier"], 9), -x["count"], x["type_name"]))
        return {"latest": latest, "counts": counts, "total": sum(c["count"] for c in counts), "watch": WATCH_FOR}
