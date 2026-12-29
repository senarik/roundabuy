"""Builds the site: puts everything in src/ and data/ into one index.html, plus the offline files.

Run from the repo folder:  python scripts/build.py
"""

import hashlib
import json
import os
import re

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

# Order matters: later files use things defined in earlier ones.
SCRIPTS = """
geo planner dinner-planner catalog
setup map state hours
errands kitchen bottles closed menu trips
shop near trip-screen savings tonight
receipt-reader week running-low price-history receipts sharing
directions places welcome app
""".split()

DATA = {"DATA": "places", "CAT": "catalog", "SEASON": "price-history"}


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def compact(path):
    text = json.dumps(json.loads(read(path)), separators=(",", ":"), ensure_ascii=False)
    return text.replace("</", "<\\/")


def build():
    data = "".join(f"const {name}={compact(f'data/{file}.json')};\n" for name, file in DATA.items())
    code = "".join(f"\n// src/{name}.js\n" + read(f"src/{name}.js") for name in SCRIPTS)
    page = read("src/page.html")
    page = page.replace("/* styles */", read("src/styles.css").strip(), 1)
    page = page.replace("/* scripts */", "{\n" + data + code + "}", 1)
    write("index.html", page)

    # A new version name makes phones drop the old saved copy.
    version = hashlib.md5(page.encode()).hexdigest()[:8]
    worker = read("src/service-worker.js").replace("VERSION", version, 1)
    write("sw.js", worker)
    print(f"index.html {len(page.encode()) // 1024} KB, version {version}")


if __name__ == "__main__":
    build()
