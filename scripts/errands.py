"""Turns data/errands.txt into the errand stops in data/places.json."""

# Places for errands: OpenStreetMap contributors (ODbL), read December 25, 2026 from Esri's public copy.
import re
from common import load, save

d = load("places")
out = []
H = {("North Shore Pharmacy", 0): "8-15 8-20 8-20 8-20 8-20 8-20 8-18"}
hrs = {
    "1860 Veterans Memorial Hwy": "10-18 8-22 8-22 8-22 8-22 8-22 9-18",
    "159 Route 25A": "7-22 " * 6 + "7-22",
    "25 Southdown Rd": "8-15 " + "8-20 " * 5 + "8-18",
    "26 Railroad Ave": "10-15 " + "8-18.5 " * 5 + "9-16",
}
for l in open("data/errands.txt"):
    h, r = l.strip().split(":", 1)
    k, n = h.split(" ", 1)
    for m in re.finditer(r"(4[01]\.\d+),(-7[123]\.\d+)(?:,(.*?))?(?= 4[01]\.\d+,-7|$)", r):
        a = m[3] or ""
        out.append([k, "" if n == "*" else n, a, float(m[1]), float(m[2])] + ([hrs[a]] if a in hrs else []))
# same kind and name within about 300 yards is the same place mapped twice
keep = []
for x in out:
    if not any(
        x[0] == y[0] and x[1] == y[1] and abs(x[3] - y[3]) < 0.0022 and abs(x[4] - y[4]) < 0.003 for y in keep
    ):
        keep.append(x)
d["E"] = keep
save("places", d)
from collections import Counter

print(len(out), len(keep), Counter(x[0] for x in keep))
