"""Shared by the data scripts."""

import json
import os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def load(name):
    with open(f"data/{name}.json", encoding="utf-8") as f:
        return json.load(f)


def save(name, data):
    """One row per line, so a change to one store shows up as one changed line."""
    line = lambda x: json.dumps(x, separators=(",", ":"), ensure_ascii=False)
    parts = []
    for key, value in data.items():
        rows = isinstance(value, list) and value and key not in ("land", "road")
        body = "[\n  " + ",\n  ".join(map(line, value)) + "\n]" if rows else line(value)
        parts.append(f'"{key}": {body}')
    with open(f"data/{name}.json", "w", encoding="utf-8", newline="\n") as f:
        f.write("{\n" + ",\n".join(parts) + "\n}\n")
