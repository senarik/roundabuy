"""Turns data/items.txt and data/meals.txt into data/catalog.json."""

# items.txt and meals.txt -> cat.json
import re
from common import save

core = open("src/catalog.js", encoding="utf-8").read()
base = re.findall(r'\bn: ?"([^"]+)"', core)[:40]
short = {i: n.split(",")[0] for i, n in enumerate(base)}
G = []
new = {}
for l in open("data/items.txt", encoding="utf-8"):
    l = l.rstrip("\n")
    if not l or l.startswith("# "):
        continue
    if l[0] == "@":
        G.append([l[1:], []])
        continue
    if l[0] == "#":
        G[-1][1].append([l[1:], []])
        continue
    p = l.split("|")
    i = int(p[0])
    G[-1][1][-1][1].append(i)
    if len(p) > 1:
        assert i >= 40 and i not in new
        short[i] = p[1]
        if G[-1][0] == "Liquor":
            v = p[2]
            new[i] = [p[1], "750 mL", float(v[1:]) if v[0] == "=" else round(float(v) * 1.05) - 0.01, 2]
        else:
            new[i] = [p[1], p[2], float(p[3])] + ([1] if len(p) > 4 else [])
n = max(new) + 1
assert sorted(new) == list(range(40, n)), "ids must run without gaps"
seen = [i for g in G for s in g[1] for i in s[1]]
assert sorted(seen) == list(range(n)), set(range(n)) ^ set(seen)
id = {}
for i, s in short.items():
    assert s not in id, s
    id[s] = i
A = {
    "Pasta": ["Spaghetti", "Penne", "Elbow macaroni"],
    "Noodles": ["Spaghetti", "Ramen", "Egg noodles"],
    "Eggs": ["Eggs"],
    "Milk": ["Whole milk"],
    "Rice": ["White rice", "Basmati rice", "Brown rice"],
    "Cheddar": ["Cheddar", "Shredded cheddar", "Mexican cheese blend"],
    "Sliced cheese": ["American cheese", "Swiss cheese", "Cheddar"],
    "Broccoli": ["Broccoli", "Frozen broccoli"],
    "Peas": ["Frozen peas"],
    "Spinach": ["Frozen spinach", "Baby spinach"],
    "Canned tomatoes": ["Crushed tomatoes", "Diced tomatoes"],
    "Canned beans": ["Kidney beans", "Black beans", "Chickpeas"],
    "Beans": ["Refried beans", "Black beans", "Kidney beans"],
    "Broth": ["Chicken broth", "Beef broth"],
    "Crumbs": ["Breadcrumbs", "Panko"],
    "Steak": ["Sirloin steak"],
    "Tortillas": ["Corn tortillas", "Flour tortillas", "Taco shells"],
    "Strawberries": ["Strawberries", "Frozen strawberries"],
    "Bacon": ["Bacon", "Turkey bacon"],
}
A = {k: [id[x] for x in v] for k, v in A.items()}


def res(s):
    out = []
    for a in s.split("/"):
        for x in A.get(a) or [id[a]]:
            if x not in out:
                out.append(x)
    return out


nm = {"Canned beans": "Canned beans", "Sliced cheese": "Sliced cheese", "Crumbs": "Breadcrumbs"}
M = []
C = []
for l in open("data/meals.txt", encoding="utf-8"):
    if l[0] == "#" or not l.strip():
        continue
    n0, c, m, need, opt, how = l.rstrip("\n").split("|")
    if c not in C:
        C.append(c)
    N = []
    for x in need.split("; "):
        a, q = x.split("=")
        v, *u = q.split(" ", 1)
        first = a.split("/")[0]
        N.append([nm.get(first, first), float(v), u[0] if u else "", res(a)])
    M.append([n0, C.index(c), int(m), N, [[nm.get(a, a), res(a)] for a in opt.split("; ")], how])
use = sorted({i for m in M for x in m[3] for i in x[3]} | {i for m in M for x in m[4] for i in x[1]})
save("catalog", dict(G=G, N=[new[i] for i in range(40, n)], C=C, M=M))
from collections import Counter

print(
    n,
    "items",
    len(M),
    "meals",
    {C[k]: v for k, v in Counter(m[1] for m in M).items()},
    len(use),
    "ingredients",
)
print([short[i] for i in use])
