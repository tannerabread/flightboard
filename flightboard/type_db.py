"""ICAO aircraft type table (tar1090-db): code -> (name, description such as 'L2J', wake turbulence category)."""
import json
import os

_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "icao_types.json")
_TABLE = None


def _table():
    global _TABLE
    if _TABLE is None:
        try:
            with open(_PATH, encoding="utf-8") as f:
                _TABLE = json.load(f)
        except (OSError, ValueError):
            _TABLE = {}
    return _TABLE


def lookup(type_code):
    """(name, description, wtc) for a type code, or None. Each part may be None/empty if the table has none."""
    if not isinstance(type_code, str):
        return None
    row = _table().get(type_code.strip().upper())
    if not isinstance(row, list) or len(row) < 3:
        return None
    name, desc, wtc = (x or None for x in row[:3])
    if desc == "-0-":      # the table's placeholder for "no description"
        desc = None
    if wtc == "-":
        wtc = None
    return name, desc, wtc
