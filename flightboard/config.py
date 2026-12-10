"""Configuration loading with defaults."""
import json
import os
from dataclasses import dataclass
from typing import Optional

USER_AGENT = "flightboard/0.1 (home flight display)"
HTTP_TIMEOUT = 10


class ConfigError(ValueError):
    pass


@dataclass(frozen=True)
class Config:
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    range_mi: float = 25
    min_altitude_ft: float = 500
    poll_seconds: float = 10
    port: int = 8080

    @property
    def has_location(self):
        return self.latitude is not None and self.longitude is not None


def _number(data, key, default, minimum=None):
    value = data.get(key)
    if value is None:
        return default
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ConfigError(f"{key} must be a number")
    if minimum is not None and value < minimum:
        raise ConfigError(f"{key} must be >= {minimum}")
    return value


def parse_config(data):
    if not isinstance(data, dict):
        raise ConfigError("config must be a JSON object")
    d = Config()
    lat = _number(data, "latitude", None)
    lon = _number(data, "longitude", None)
    if lat is not None and not -90 <= lat <= 90:
        raise ConfigError("latitude out of range")
    if lon is not None and not -180 <= lon <= 180:
        raise ConfigError("longitude out of range")
    return Config(
        latitude=lat,
        longitude=lon,
        range_mi=_number(data, "range_mi", d.range_mi, 0.1),
        min_altitude_ft=_number(data, "min_altitude_ft", d.min_altitude_ft),
        poll_seconds=_number(data, "poll_seconds", d.poll_seconds, 1),
        port=int(_number(data, "port", d.port, 0)),
    )


def load_config(path):
    """Load config from path; a missing file yields the defaults."""
    if path is None or not os.path.exists(path):
        return Config()
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        raise ConfigError(f"invalid JSON in {path}: {e}") from None
    return parse_config(data)
