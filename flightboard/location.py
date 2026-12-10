"""Home location: config override, else one-time IP lookup with retry/backoff."""
import threading

from .httpclient import HttpError, get_json

IP_URL = "https://ipwho.is/"


def lookup_ip(get=get_json):
    """Return (lat, lon) from the IP-location service. Raises HttpError/ValueError."""
    body = get(IP_URL)
    if not isinstance(body, dict) or not body.get("success"):
        raise ValueError("location lookup failed")
    lat, lon = body.get("latitude"), body.get("longitude")
    if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (lat, lon)):
        raise ValueError("location lookup returned no coordinates")
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("location lookup returned bad coordinates")
    return float(lat), float(lon)


class Location:
    """Thread-safe holder for the resolved location."""

    def __init__(self):
        self._lock = threading.Lock()
        self._value = None  # (lat, lon, source)

    def set(self, lat, lon, source):
        with self._lock:
            self._value = (lat, lon, source)

    def get(self):
        with self._lock:
            return self._value


def resolve(config, location, get=get_json, sleep=None, stop=None, max_backoff=300, first_delay=5):
    """Fill `location`. Config coordinates win; otherwise look up by IP, retrying
    with exponential backoff until success or `stop` (a threading.Event) is set.
    Returns True if a location was set.
    """
    if config.has_location:
        location.set(float(config.latitude), float(config.longitude), "config")
        return True
    stop = stop or threading.Event()
    wait = sleep or stop.wait
    delay = first_delay
    while not stop.is_set():
        try:
            lat, lon = lookup_ip(get)
        except (HttpError, ValueError):
            wait(delay)
            delay = min(delay * 2, max_backoff)
            continue
        location.set(lat, lon, "ip")
        return True
    return False
