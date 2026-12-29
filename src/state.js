const SITES = [
  ...DATA.S.map((s) => ({ c: s[0], n: ST[s[0]], ad: s[1], tn: s[2], 0: s[3], 1: s[4], h: s[5], length: 2 })),
  ...DATA.L.map((s) => ({ c: 7, n: s[0], ad: s[1], tn: s[2], 0: s[3], 1: s[4], h: s[5], length: 2 })),
];
const FOOD = DATA.F.map((f) => ({ f: f[0], n: EAT[f[0]][0], at: [f[1], f[2]], 0: f[1], 1: f[2], length: 2 }));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  usd = (x) => "$" + x.toFixed(2);
const TWN = (n) => {
  const t = DATA.TW.find((t) => t[0] === n);
  return t && { k: "town", n, at: [t[1], t[2]] };
};
const fresh = () => ({
  v: 5,
  on: {},
  q: {},
  own: [],
  edit: {},
  got: {},
  look: "light",
  from: TWN("Centereach"),
  to: null,
  home: null,
  work: null,
  met: false,
  live: null,
  mode: 1,
  stop: 15,
  wait: 8,
  mpg: 28,
  gas: 3.54,
  use: [1, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0],
  kit: {},
  cui: -1,
  out: {},
  has: {},
  est: false,
  ppl: 2,
  have: 60,
  dish: 0,
  food: false,
  eat: [],
  name: "",
  usual: null,
  avoid: {},
  trips: [],
  when: 0,
  setup: false,
  etab: 1,
  wk: { bud: 40, n: 5, no: [], love: [], keep: [] },
  nap: {},
  paid: {},
  errs: [],
  favs: {},
});
let S = fresh(),
  last = null,
  view = "list",
  timer,
  grp = -1,
  term = "",
  kind = 0,
  picked = null;
const load = (d) => {
  if (d && d.use && d.own) {
    const t = d.town;
    S = { ...fresh(), ...d };
    S.wk = { ...fresh().wk, ...S.wk };
    if (d.v !== 5) {
      S.v = 5;
      S.look = "light";
      S.use = [...d.use.slice(0, 7), 0, 1];
      S.from = TWN(t) || TWN("Centereach");
      S.to = S.home = S.work = S.live = null;
      S.met = false;
      delete S.town;
      delete S.at;
    }
    while (S.use.length < 12) S.use.push([0, 1, 0][S.use.length - 9] ?? 0);
  }
};
try {
  load(JSON.parse(localStorage.getItem(KEY)));
} catch {}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
};
const home = () => S.from.at,
  finish = () => (S.to ? S.to.at : S.from.at);
const town = (a) =>
  DATA.TW.reduce(
    (b, t) => {
      const d = crow(a, [t[1], t[2]]);
      return d < b[1] ? [t[0], d] : b;
    },
    ["", 99],
  )[0];
const label = (p) => (p.k === "gps" ? "Near " + town(p.at) : p.n);
const items = () => [
  ...BASE.map((x, i) => ({ ...x, id: i })),
  ...S.own.map((o) => ({ n: o.n, g: OWN, s2: 99, u: "one", b: "each", k: 1, q: 1, id: o.id, own: o })),
];
const guess = (v, r = RANGE) => ({ v, lo: v / r, hi: v * r, est: 1 });
// what an item with checked prices would cost at a middling store, for chains we never checked
const middle = (it) => {
  const A = it.p.flatMap((v, i) => (v ? [Math.log(v) - EFF[i]] : []));
  return Math.exp(A.reduce((a, b) => a + b, 0) / A.length);
};
function price(it, c, site) {
  // {v, lo, hi, est} per unit, or null
  if (c === 9) return null;
  const ed = it.l != null && site && c === 7 && gone(it, site) ? null : S.edit[it.id + "_" + c];
  if (ed !== undefined) return ed === null ? null : { v: ed };
  if (it.l != null) {
    if (c !== 7) return null;
    const b = site && BOTTLE[site.n]?.[it.l];
    return b ? { v: b } : guess(MID[it.l], it.l < 7 ? 1.15 : 1.3);
  }
  if (c === 7) return null;
  if (it.own) return c === it.own.s ? { v: it.own.p } : guess(it.own.p * Math.exp(EFF[c] - EFF[it.own.s]));
  if (c === 8 && (it.kk || it.kp)) return { v: it.kk || it.kp };
  if (c === 0 && it.g < 2 && !it.p) return null;
  // warehouse clubs don't sell one lime or one can, and Trader Joe's doesn't carry these brands
  if (it.kp)
    return (CLUB(c) && it.kp < 2) || (c === 6 && it.t) ? null : guess(it.kp * Math.exp(EFF[c] - EFF[8]));
  if (it.z || it.s) {
    if (it.s && c === 3) return { v: it.s };
    return guess(it.s ? it.s * Math.exp(EFF[c] - EFF[3]) : it.z * LEVEL * Math.exp(EFF[c]));
  }
  if (it.p[c] != null) return { v: it.p[c] };
  if (c > 9) return guess(middle(it) * Math.exp(EFF[c]));
  return c === 6 && S.est && it.e ? { v: it.e[0], lo: it.e[1], hi: it.e[2], est: 1 } : null;
}
const qty = (it) => S.q[it.id] || it.q,
  tax = (it) => (it.t ? TAX : 1);
const amount = (it) => {
  const q = qty(it),
    b = it.b;
  return /[\d ]/.test(b)
    ? (q > 1 ? q + " × " : "") + b
    : b === "each"
      ? String(q)
      : q +
        " " +
        (q > 1
          ? { loaf: "loaves", bunch: "bunches", box: "boxes", pouch: "pouches", dozen: "dozen", lb: "lb" }[
              b
            ] || b + "s"
          : b);
};
const low = (it) => {
  let b = null;
  if (it.l != null) {
    const v = Math.min(...Object.values(BOTTLE).map((x) => x[it.l] ?? 1e9));
    return { v: v < 1e9 ? v : MID[it.l] };
  }
  for (const c of CH)
    if (S.use[c]) {
      const p = price(it, c);
      if (p && (!b || p.v < b.v)) b = p;
    }
  return b;
};
const say = (m, u) => {
  clearTimeout(timer);
  $("toast").hidden = false;
  $("toast").firstChild.textContent = m;
  $("toast").lastChild.hidden = !u;
  last = u || null;
  timer = setTimeout(() => ($("toast").hidden = true), 6000);
};
const fill = (e, v) => {
  e.value = v;
  e.style.setProperty("--f", ((v - e.min) / (e.max - e.min)) * 100 + "%");
};
const svg = (p) => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`,
  CHEV = svg('<path d="M9 5l7 7-7 7"/>'),
  PIN = svg(
    '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>',
  ),
  AIM = svg('<path d="M20 4L4 11l7 2 2 7z"/>');
