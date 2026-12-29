"""Adds opening hours to every store in data/places.json."""

# Opening hours by store, collected December 25, 2026. Seven values, Sunday first. "?" means nobody posts it.
from common import load, save

d = load("places")
w = lambda ms, su=None: " ".join([su or ms] + [ms] * 6)
CH = {
    0: w("6-23"),
    3: w("8-23", "8-22"),
    4: w("8-22", "9-21"),
    5: w("7-21", "7-20"),
    6: w("9-21"),
    10: w("6-24"),
    11: "10-18 " + "10-20.5 " * 5 + "9.5-19",
}
X = {  # ShopRite, Stop & Shop and King Kullen differ by location
    1: {
        "5145 Nes": w("7-23"),
        "601 Port": w("?"),
        "1905 Sun": w("7-21"),
        "335 Nesc": w("7-23", "7-21"),
        "95 Sunri": w("7-23", "7-21"),
        "71 Colle": w("7-23"),
        "1510 Old": w("6-23"),
        "839 New ": w("6-22"),
        "1960 Dee": w("6-23"),
    },
    2: {
        "191 Mont": w("7-22"),
        "999 Mont": w("6-23", "6-22"),
        "245 Rout": w("7-23", "7-22"),
        "194 W Mo": w("6-22"),
        "400 Unio": w("6-23"),
        "167 Main": w("6-22"),
        "60 Wall ": w("6-22"),
        "3126 Jer": w("6-23"),
        "365 Rout": w("7-22"),
        "351 Merr": w("6-22"),
        "260 Pond": w("7-23", "7-22"),
        "385 Rout": w("7-23", "7-22"),
        "421 Comm": w("7-22"),
        "454 Fort": w("6-23"),
        "291 W Ma": w("6-22"),
        "2650 Sun": w("6-23", "6-22"),
        "2390 N O": w("6-23", "6-22"),
        "5701 Sun": w("6-23", "6-22"),
        "575 Mont": w("6-22"),
        "158 Rout": w("7-22"),
        "700-60 P": w("6-23", "6-22"),
        "449 Port": w("7-22"),
        "1100 E J": w("7-22"),
        "533 Mont": w("7-22"),
        "1615 Old": w("6-22", "7-22"),
    },
    8: {
        "552 Mont": "7-22 " * 6 + "7-21",
        "600 Well": w("7-22", "7-21"),
        "275 Jeri": w("7-21", "7-20"),
        "834 Sunr": w("7-22", "7-21"),
        "2044 Mon": w("7-23", "6-22"),
        "460 Coun": w("7-22", "7-21"),
        "405 Will": w("7-21"),
        "50 New Y": w("7-21", "7-20"),
        "25 Eastp": "7-21 " * 5 + "7-22 7-22",
        "52 E Mon": w("7-23", "7-22"),
        "6233 Rou": w("7-22", "7-21"),
        "472 Lake": w("7-22", "7-21"),
        "29 Monta": w("7-22", "7-21"),
    },
}
L = {
    "Long Island Wine & Spirit": w("9-21", "?"),
    "Domaine Franey Wines & Spirits": "? 10-20 10-20 10-20 10-20 ? ?",
}
n = 0
for s in d["S"]:
    h = CH.get(s[0]) or X[s[0]][s[1][:8]]
    assert len(h.split()) == 7, (s, h)
    s[5:] = [h]
    n += "?" not in h
for l in d["L"]:
    l[5:] = [L[l[0]]] if l[0] in L else []
print(n, "of", len(d["S"]), "grocery stores with hours;", sum(len(l) > 5 for l in d["L"]), "liquor")
save("places", d)
