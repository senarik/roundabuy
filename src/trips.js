function sitesFor(L, d) {
  // d is when you leave; without it, hours are ignored
  const by = SITES.filter((s) => !S.avoid[sid(s)] && (!d || usable(s, d)))
      .map((s) => ({ s, m: extra(s) }))
      .sort((a, b) => a.m - b.m),
    out = [];
  if (L.some((i) => i.l == null))
    for (const c of CH)
      if (S.use[c]) {
        const f = by.find((x) => x.s.c === c);
        if (f) out.push(f.s);
      }
  if (L.some((i) => i.l != null)) {
    const B = L.filter((i) => i.l != null),
      q = by.filter((x) => x.s.c === 7 && !B.some((i) => gone(i, x.s))),
      sure = q.map((x) => ({ s: x.s, n: B.filter((i) => known(i, x.s)).length })).filter((x) => x.n);
    // the two nearest, the nearest that surely has one of them, and the nearest that surely has the most
    for (const s of [...q.slice(0, 2).map((x) => x.s), sure[0]?.s, sure.sort((a, b) => b.n - a.n)[0]?.s])
      if (s && !out.includes(s)) out.push(s);
  }
  return out.filter((s) => soon(s, d));
}
const costs = (L, sites, need) =>
  L.map((i) =>
    sites.map((s) => {
      const p = price(i, s.c, s);
      return p && p.v * need(i) * tax(i);
    }),
  );
function planFor(L, need, mode = S.mode, d = depart(), E = []) {
  let shops = sitesFor(L, d);
  while (shops.length + E.length > 13) {
    const far = shops.filter((s) => s.c !== 7).sort((a, b) => extra(b) - extra(a))[0];
    shops = shops.filter((s) => s !== far);
  }
  const groups = errSites(E, shops, d),
    sites = [...shops],
    nd = groups.map((g) =>
      g.map((s) => {
        let i = sites.findIndex((x) => x.c === 9 && x[0] === s[0] && x[1] === s[1]);
        if (i < 0) i = sites.push(s) - 1;
        return i;
      }),
    );
  const P = costs(L, sites, need),
    win =
      d &&
      sites.map((s) => {
        const h = hoursOf(s, d);
        return [h.o, h.c];
      });
  const run = (P) =>
      solve(
        P,
        sites,
        home(),
        { ...S, time: WEIGH[mode], start: d ? mod(d) : 0, win, need: nd, each: sites.map(stayMin) },
        finish(),
      ),
    R = {
      sites,
      P,
      d,
      E,
      nd,
      wait: 0,
      ...((L.length || E.length) && sites.length && nd.every((g) => g.length)
        ? run(P)
        : { plan: null, single: [] }),
    };
  if (mode === 1 && R.plan && L.some((i, x) => i.l != null && !known(i, sites[R.plan.where[x]]))) {
    const Q = P.map((r, x) =>
        L[x].l != null && sites.some((s, j) => r[j] != null && known(L[x], s))
          ? r.map((v, j) => (known(L[x], sites[j]) ? v : null))
          : r,
      ),
      k = run(Q).plan;
    const n = (p) => L.filter((i, x) => i.l != null && known(i, sites[p.where[x]])).length;
    if (k && n(k) > n(R.plan) && closeTo(k, R.plan)) {
      R.plan = k;
      R.sure = 1;
    }
  }
  if (R.plan && win) R.wait = R.plan.route.reduce((a, j, i) => a + Math.max(0, win[j][0] - R.plan.arr[i]), 0);
  return R;
}
// the first half hour in the next two days when the whole list can be bought
function nextTime(L, need, E = []) {
  for (let k = 1; k <= 100; k++) {
    const d = new Date((Math.floor(Date.now() / 18e5) + k) * 18e5);
    if (d.getHours() < 8 || d.getHours() > 20) continue;
    const s = sitesFor(L, d);
    if (costs(L, s, need).every((r) => r.some((x) => x != null))) {
      const R = planFor(L, need, 1, d, E);
      if (R.plan && R.wait <= 15) return d;
    }
  }
  return null;
}
const ME = svg(
  '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c.8-3.800 3.800-5.500 7.500-5.500s6.700 1.700 7.500 5.500"/>',
);
const theList = () => items().filter((i) => S.on[i.id]),
  amt = (i) => i.k * qty(i),
  planAll = (mode, d) => planFor(theList(), amt, mode, d, S.errs);
const dayName = (d) => {
  const a = new Date(),
    b = new Date(+a + 864e5);
  return d.toDateString() === a.toDateString()
    ? "today"
    : d.toDateString() === b.toDateString()
      ? "tomorrow"
      : DAY[d.getDay()];
};
// money, mix, time: how many dollars an hour is weighed at inside the solver
const MODES = ["Save money", "Best mix", "Save time"],
  WEIGH = [0.01, 15, 1e6],
  cost = (p) => p.items + p.gas;
