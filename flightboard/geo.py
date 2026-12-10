"""Unit conversion and geometry helpers."""
import math

NM_PER_MI = 0.868976242
EARTH_RADIUS_NM = 3440.065

COMPASS_POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]


def nm_to_mi(nm):
    return nm / NM_PER_MI


def mi_to_nm(mi):
    return mi * NM_PER_MI


def compass(deg):
    """16-point compass string for a bearing in degrees."""
    return COMPASS_POINTS[int(((deg % 360) + 11.25) // 22.5) % 16]


def haversine_nm(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_NM * math.asin(math.sqrt(a))


def bearing_deg(lat1, lon1, lat2, lon2):
    """Initial bearing from point 1 to point 2, 0-360."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def vertical_state(rate):
    """'climbing' / 'descending' / 'level' from baro_rate in ft/min; None if unknown."""
    if not isinstance(rate, (int, float)) or isinstance(rate, bool):
        return None
    if rate > 300:
        return "climbing"
    if rate < -300:
        return "descending"
    return "level"
