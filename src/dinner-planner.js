// Dinners for the week. Tries every set of dinners, and for each one every set of stores with its best route.
// The rules, in order: include favorites, repeat a main as little as possible, then cost the least. It must fit the budget.
// dishes: [{x:{item:units per person}, g:main}], pack[item] = units in one package, unit[item][site] = price per unit or null.
function feed({ dishes, pool, must = [], love = [], n, ppl, pack, unit, sites, home, end, cfg, budget }) {
  const S = sites.length,
    at = [home, ...sites, end || home],
    Z = S + 1,
    perMile = cfg.gas / cfg.mpg,
    perMin = cfg.time / 60;
  const M = at.map((a) => at.map((b) => miles(a, b))),
    T = at.map((a) => at.map((b) => mins(a, b))),
    leg = (a, b) => M[a][b] * perMile + T[a][b] * perMin;
  // the best drive through each set of stores
  const best = Array.from({ length: 1 << S }, () => Array(S).fill(null)),
    trips = [];
  for (let set = 1; set < 1 << S; set++) {
    let e = null;
    for (let j = 0; j < S; j++)
      if ((set >> j) & 1) {
        const rest = set & ~(1 << j);
        let b = null;
        if (!rest) b = { c: leg(0, j + 1), m: M[0][j + 1] };
        else
          for (let k = 0; k < S; k++)
            if ((rest >> k) & 1) {
              const p = best[rest][k],
                c = p.c + leg(k + 1, j + 1);
              if (!b || c < b.c) b = { c, m: p.m + M[k + 1][j + 1] };
            }
        best[set][j] = b;
        const c = b.c + leg(j + 1, Z);
        if (!e || c < e.c) e = { c, m: b.m + M[j + 1][Z] };
      }
    let stops = 0;
    for (let x = set; x; x &= x - 1) stops++;
    trips.push({ set, drive: e.c + stops * cfg.stop * perMin, gas: e.m * perMile });
  }
  const ids = [...new Set(pool.flatMap((d) => Object.keys(dishes[d].x)))],
    at2 = {};
  ids.forEach((id, i) => (at2[id] = i));
  // price of one package in each set of stores
  for (const t of trips)
    t.p = ids.map((id) => {
      let b = 1 / 0;
      for (let j = 0; j < S; j++)
        if ((t.set >> j) & 1) {
          const u = unit[id][j];
          if (u != null && u * pack[id] < b) b = u * pack[id];
        }
      return b;
    });
  trips.sort((a, b) => a.drive - b.drive);
  const lowest = ids.map((_, i) => Math.min(...trips.map((t) => t.p[i])));
  const need = pool.map((d) => ids.map((id) => (dishes[d].x[id] || 0) * ppl)),
    mk = ids.map((id) => pack[id]);
  let win = null,
    least = 1 / 0;
  const pick = [],
    sum = ids.map(() => 0);
  const judge = () => {
    const ds = pick.map((i) => pool[i]),
      L = ds.filter((d) => love.includes(d)).length,
      rep = ds.length - new Set(ds.map((d) => dishes[d].g)).size;
    if (must.some((d) => !ds.includes(d))) return;
    if (win && (L < win.L || (L === win.L && rep > win.rep))) return;
    const cnt = sum.map((x, i) => Math.ceil(x / mk[i] - 1e-9)),
      used = [];
    cnt.forEach((c, i) => {
      if (c > 0) used.push(i);
    });
    let b = null;
    let f0 = 0;
    for (const i of used) f0 += cnt[i] * lowest[i];
    for (const t of trips) {
      if (b && f0 + t.drive >= b.c - 1e-9) break;
      let f = 0;
      for (const i of used) f += cnt[i] * t.p[i];
      if (f === 1 / 0) continue;
      const c = f + t.drive;
      if (!b || c < b.c - 1e-9) b = { c, cash: f + t.gas, food: f, set: t.set };
    }
    if (!b) return;
    least = Math.min(least, b.cash);
    if (b.cash > budget + 1e-9) return;
    if (!win || L > win.L || rep < win.rep || b.c < win.c - 1e-9)
      win = { ds, L, rep, ...b, cnt: Object.fromEntries(used.map((i) => [ids[i], cnt[i]])) };
  };
  const go = (i) => {
    if (pick.length === n) return judge();
    if (pool.length - i < n - pick.length) return;
    pick.push(i);
    for (let k = 0; k < sum.length; k++) sum[k] += need[i][k];
    go(i + 1);
    pick.pop();
    for (let k = 0; k < sum.length; k++) sum[k] -= need[i][k];
    go(i + 1);
  };
  go(0);
  return { win, least };
}
// How soon something runs out: how fast you have been using it, from past trips [[time, amount], ...].
function runsOut(E) {
  const D = [];
  for (const [t, q] of [...E].sort((a, b) => a[0] - b[0])) {
    const l = D.at(-1);
    if (l && t - l[0] < 864e5) l[1] += q;
    else D.push([t, q]);
  }
  if (D.length < 2) return null;
  const last = D.at(-1),
    span = (last[0] - D[0][0]) / 864e5;
  if (span < 3) return null;
  const rate = D.slice(0, -1).reduce((a, x) => a + x[1], 0) / span;
  return { every: last[1] / rate, at: last[0] + (last[1] / rate) * 864e5, times: D.length };
}
