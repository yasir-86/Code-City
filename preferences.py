"""Persistent local preferences. Keep historical paths so upgrades carry settings over."""
import json
from pathlib import Path
import secrets

HERE = Path(__file__).resolve().parent
DISPLAY = json.loads((HERE / "display.json").read_text(encoding="utf8"))


def read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf8"))
    except (OSError, ValueError):
        return default


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix("." + secrets.token_hex(5) + ".tmp")
    try:
        temp.write_text(json.dumps(value, ensure_ascii=False), encoding="utf8")
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def read_preferences(path):
    base = path.parent.parent
    for candidate in (path, base / "v04/preferences.json", base / "preferences.json"):
        if candidate.exists():
            values = read_json(candidate, {})
            return values if isinstance(values, dict) else {}
    return {}


def checked_display(values):
    # JSON True == 1 in Python. Validate types as well as choices.
    if not isinstance(values, dict) or any(
        key not in DISPLAY or type(value) is not type(DISPLAY[key][0]) or value not in DISPLAY[key]
        for key, value in values.items()
    ):
        raise ValueError("Unknown display setting.")
    return values


def read_display(path):
    try:
        return checked_display(read_json(path, {}))
    except ValueError:
        return {}
