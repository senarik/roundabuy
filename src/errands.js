/* errands: pharmacy, post office and so on, planned in the same route as the groceries */
const KIND = {
  rx: {
    n: "Pharmacy",
    s: "Prescriptions and basics",
    d: "Pick up your prescription",
    m: 10,
    w: /pharm|prescri|medic|drug|cvs|walgreen|\brx\b/,
  },
  po: {
    n: "Post office",
    s: "Mail, stamps, USPS",
    d: "Mail your things",
    m: 10,
    w: /post ?off|usps|mail|stamp|letter/,
  },
  pk: {
    n: "Package or return",
    s: "UPS, FedEx, Kohl's, Staples",
    d: "Drop off your package",
    m: 8,
    w: /packag|return|amazon|ups\b|fedex|kohl|staples|whole foods/,
  },
  gs: { n: "Gas", s: "Fill up on the way", d: "Fill up", m: 6, w: /\bgas\b|fuel|fill up|speedway/ },
  hw: {
    n: "Hardware store",
    s: "Home Depot, Lowe's, Ace",
    d: "Get what you need",
    m: 20,
    w: /hardware|home dep|lowe|\bace\b|tools?\b|paint/,
  },
  lb: { n: "Library", s: "Pick up or return books", d: "Stop at the library", m: 10, w: /librar|book/ },
  xx: {
    n: "Somewhere else",
    s: "Any place or address",
    d: "Do your errand",
    m: 10,
    w: /errand|address|bank|clean|gym/,
  },
};
const PLACE = DATA.E.map((e) => {
  const tn = town([e[3], e[4]]);
  return {
    c: 9,
    k: e[0],
    n: e[1] || tn + " Post Office",
    b: e[1],
    ad: e[2],
    tn,
    h: e[5],
    0: e[3],
    1: e[4],
    at: [e[3], e[4]],
    length: 2,
    id: e[0] + e[3] + e[4],
  };
});
const where = (s) => (s.ad ? s.ad + ", " + s.tn : "In " + s.tn),
  stayMin = (s) => (s.c === 9 ? KIND[s.k].m : S.stop),
  rkey = (R) => R.map((s) => s.n + s.ad + s[0]).join();
// Few of these places have confirmed hours, so these are cautious guesses, always labeled as not confirmed.
const GUESS = {
  rx: [
    [10, 18],
    [9, 20],
    [9, 18],
  ],
  po: [null, [9, 17], [9, 13]],
  pk: [
    [11, 17],
    [9, 18],
    [10, 16],
  ],
  gs: [
    [6, 22],
    [6, 22],
    [6, 22],
  ],
  hw: [
    [8, 19],
    [7, 20],
    [7, 20],
  ],
  lb: [
    [13, 17],
    [10, 18],
    [10, 17],
  ],
};
function errHours(s, d) {
  const w = d.getDay(),
    hol = /^(New Year's Day|Memorial Day|the Fourth of July|Labor Day|Thanksgiving|Christmas)$/.test(
      holiday(d),
    );
  if (s.k === "po" && (hol || !w)) return null;
  const t = s.h?.split(" ")[w];
  if (t && !hol) {
    const [o, c] = t.split("-");
    return { o: o * 60, c: c * 60, sure: 1 };
  }
  if (s.k === "xx") return { o: 0, c: 1440 };
  const g = GUESS[s.k][w === 0 ? 0 : w === 6 ? 2 : 1];
  return g && { o: g[0] * 60, c: g[1] * 60 };
}
const spots = (e) =>
  e.p
    ? [{ ...e.p, c: 9, k: e.k, length: 2, ad: e.p.ad || "", tn: town(e.p.at), 0: e.p.at[0], 1: e.p.at[1] }]
    : e.pin
      ? PLACE.filter((s) => s.id === e.pin)
      : PLACE.filter((s) => s.k === e.k && (!e.b || s.b === e.b));
// The places worth considering for each errand: least extra driving first, then whichever sit closest to the stores.
function errSites(E, shops, d) {
  const room = Math.max(1, Math.min(4, Math.floor((13 - shops.length) / Math.max(1, E.length)))),
    near = (s) => Math.min(1e9, ...shops.map((x) => miles(x, s)));
  return E.map((e) => {
    const A = spots(e).filter((s) => !d || (usable(s, d) && soon(s, d))),
      x = [...A].sort((a, b) => extra(a) - extra(b)).slice(0, Math.ceil(room / 2)),
      y = A.filter((s) => !x.includes(s)).sort((a, b) => near(a) + extra(a) / 2 - near(b) - extra(b) / 2);
    return [...x, ...y.slice(0, room - x.length)];
  });
}
const errName = (e) => e.p?.n || (e.pin ? PLACE.find((s) => s.id === e.pin)?.n : e.b) || KIND[e.k].n;
function drawErr() {
  $("errs").innerHTML =
    `<button class="plus" id="adderr">+ Add an errand</button>` +
    (S.errs.some((e) => e.k === "gs") ? "" : `<button class="plus" data-gasany>+ Gas</button>`) +
    S.errs
      .map(
        (e) =>
          `<span class="ec"><button data-erred="${e.id}">${esc(errName(e))}</button><button data-errx="${e.id}" aria-label="Remove ${esc(errName(e))}">${svg('<path d="M7 7l10 10M17 7L7 17"/>')}</button></span>`,
      )
      .join("");
}
function errSheet() {
  sheet(
    `<h2>What else is on your way?</h2><p>We'll fit it into the same trip.</p><div class="grid">${Object.entries(
      KIND,
    )
      .map(
        ([k, v]) =>
          `<button class="kd${k === "xx" ? " wide" : ""}" data-errk="${k}"><b>${v.n}</b><small>${kindOpen(k) ? v.s : later1() ? "Closed then" : "Closed now"}</small></button>`,
      )
      .join("")}</div>`,
  );
}
let EK = null; // the errand being added or changed
function errPick(k, id) {
  if (k === "xx") return errFind(id);
  EK = { k, id };
  const e = S.errs.find((x) => x.id == id),
    now = depart(),
    A = PLACE.filter((s) => s.k === k)
      .map((s) => ({ s, m: extra(s) }))
      .sort((a, b) => a.m - b.m),
    B = [...new Set(A.map((x) => x.s.b).filter(Boolean))],
    big = B.filter((b) => A.filter((x) => x.s.b === b).length > 1).slice(0, 5),
    fav = S.favs[k] && PLACE.find((s) => s.id === S.favs[k]);
  const row = (s) =>
    `<button class="place" data-errpin="${s.id}"><span><b>${esc(s.n)}</b><small>${esc(where(s))}. ${s.id === S.favs[k] ? "Your usual" : openLine(s, now)}</small></span><em>${nice(home(), s).replace(", ", "<br>")}</em></button>`;
  sheet(
    `<h2>${KIND[k].n}</h2>${k === "rx" ? "<p>For a prescription, pick the pharmacy that has it.</p>" : k === "pk" ? "<p>For a return, check which places your label or code works at.</p>" : ""}<button class="go blue" data-errany>${k === "gs" ? "Any station on the way" : "Whichever is on the way"}</button>${big.length > 1 && k !== "lb" ? `<div class="seg" style="margin:14px 0 4px">${big.map((b) => `<button data-errb="${esc(b)}" aria-pressed="${e?.b === b}">Any ${esc(b)}</button>`).join("")}</div>` : ""}<h3 class="h3">Or pick one</h3>${fav ? row(fav) : ""}${A.filter(
      (x) => x.s !== fav,
    )
      .slice(0, 8)
      .map((x) => row(x.s))
      .join("")}<button class="link" data-errk="xx" style="width:100%">It's not listed</button>`,
  );
}
function errFind(id) {
  EK = { k: "xx", id };
  sheet(
    `<h2>Somewhere else</h2><p>Type a place or an address in Suffolk.</p><form id="errf" class="find">${svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>')}<input id="errq" placeholder="Like a bank, or 12 Main St Setauket" aria-label="Place or address" autocomplete="off" required><button class="link">Find</button></form><div id="errl"></div><p class="note" style="margin-top:14px">Your search goes to OpenStreetMap to find the spot.</p>`,
  );
}
function setErr(o) {
  const e = { id: EK.id || "e" + Date.now().toString(36), k: EK.k, ...o },
    i = S.errs.findIndex((x) => x.id == e.id);
  if (i < 0 && S.errs.length >= 5) {
    shut();
    return say("Five errands is the most for one trip");
  }
  const free = S.live || errSites([e], [], depart())[0].length > 0;
  shut();
  if (
    !tryAdd(
      errName(e),
      () => {
        S.errs = i < 0 ? [...S.errs, e] : S.errs.map((x, j) => (j === i ? e : x));
        if (o.pin) S.favs = { ...S.favs, [e.k]: o.pin };
      },
      whyShut(free),
    )
  )
    return;
  tkey = "";
  draw();
  if (i < 0 && view !== "trip") say(errName(e) + " added");
}
function errClick(d, id) {
  if (id === "adderr") errSheet();
  else if (d.errk) errPick(d.errk, d.errk === "xx" && EK ? EK.id : undefined);
  else if (d.erred) {
    const e = S.errs.find((x) => x.id === d.erred);
    if (e) errPick(e.k, e.id);
  } else if (d.errx) {
    const was = S.errs,
      e = was.find((x) => x.id === d.errx);
    S.errs = was.filter((x) => x.id !== d.errx);
    tkey = "";
    draw();
    say(errName(e) + " removed", () => {
      S.errs = was;
      tkey = "";
      draw();
    });
  } else if (d.errany !== undefined) setErr({});
  else if (d.errb) setErr({ b: d.errb });
  else if (d.errpin) setErr({ pin: d.errpin });
  else if (d.errfound !== undefined) {
    const p = FOUND[d.errfound];
    setErr({ p: { n: p.t || p.n.split(",")[0], ad: p.t ? p.ad : p.n.split(",")[0], at: p.at } });
  } else return false;
  return true;
}
