// Checks the weekly dinner planner against trying every set of dinners with every route.
const test = require("node:test");
const assert = require("node:assert");
const { load, random, routes, STORES, TOWNS } = require("./helpers");
const { feed, runsOut, miles, mins } = load(
  ["geo", "planner", "dinner-planner"],
  ["feed", "runsOut", "miles", "mins"],
);

function bruteForce({ dishes, pool, must, love, n, ppl, pack, unit, sites, home, cfg, budget }) {
  let win = null;
  for (let bits = 0; bits < 1 << pool.length; bits++) {
    const picked = pool.filter((_, i) => (bits >> i) & 1);
    if (picked.length !== n || must.some((d) => !picked.includes(d))) continue;

    const packs = pack.map((size, i) => {
      const amount = picked.reduce((sum, d) => sum + (dishes[d].x[i] || 0) * ppl, 0);
      return Math.ceil(amount / size - 1e-9);
    });
    let best = null;
    for (const route of routes(sites.length)) {
      let food = 0;
      packs.forEach((count, i) => {
        if (count) food += count * pack[i] * Math.min(...route.map((j) => unit[i][j] ?? Infinity));
      });
      if (food === Infinity) continue;
      const path = [home, ...route.map((j) => sites[j]), home];
      let distance = 0;
      let minutes = cfg.stop * route.length;
      for (let k = 1; k < path.length; k++) {
        distance += miles(path[k - 1], path[k]);
        minutes += mins(path[k - 1], path[k]);
      }
      const cash = food + (distance * cfg.gas) / cfg.mpg;
      const cost = cash + (minutes / 60) * cfg.time;
      if (!best || cost < best.cost) best = { cost, cash };
    }
    if (!best || best.cash > budget) continue;

    // favorites first, then the fewest repeated mains, then the lowest cost
    const loved = picked.filter((d) => love.includes(d)).length;
    const repeats = n - new Set(picked.map((d) => dishes[d].g)).size;
    const better =
      !win ||
      loved > win.loved ||
      (loved === win.loved && (repeats < win.repeats || (repeats === win.repeats && best.cost < win.cost)));
    if (better) win = { loved, repeats, cost: best.cost };
  }
  return win;
}

test("picks the best dinners for the budget", () => {
  const r = random(29);
  let solved = 0;
  for (let i = 0; i < 400; i++) {
    const foods = 3 + r.int(4);
    const sites = Array.from({ length: 1 + r.int(4) }, () => r.pick(STORES));
    const dishes = Array.from({ length: 4 + r.int(3) }, () => {
      const x = {};
      for (let f = 0; f < foods; f++) if (r.next() < 0.45) x[f] = r.between(0.05, 1);
      return { g: r.int(3), x };
    });
    const pool = dishes.map((_, d) => d);
    const week = {
      dishes,
      pool,
      must: r.next() < 0.3 ? [r.pick(pool)] : [],
      love: r.next() < 0.3 ? [r.pick(pool)] : [],
      n: 1 + r.int(3),
      ppl: 1 + r.int(4),
      pack: Array.from({ length: foods }, () => r.pick([0.5, 1, 3, 5])),
      unit: Array.from({ length: foods }, () => sites.map(() => (r.next() < 0.25 ? null : r.between(1, 7)))),
      sites,
      home: r.pick(TOWNS),
      cfg: { gas: r.between(2, 6), mpg: r.between(12, 60), stop: 15, time: r.pick([0.01, 15, 60]) },
      budget: r.between(10, 90),
    };
    const want = bruteForce(week);
    const got = feed(week).win;
    assert.strictEqual(!!got, !!want, `week ${i}`);
    if (!want) continue;
    assert.deepStrictEqual([got.L, got.rep], [want.loved, want.repeats], `week ${i}`);
    assert.ok(Math.abs(got.c - want.cost) < 1e-6 * Math.max(1, want.cost), `week ${i}`);
    solved++;
  }
  assert.ok(solved > 100);
});

test("estimates when something runs out", () => {
  const day = 864e5;
  assert.strictEqual(runsOut([[0, 1]]), null, "one trip isn't enough to tell");
  const eggs = runsOut([
    [0, 1],
    [9 * day, 1],
  ]);
  assert.ok(Math.abs(eggs.every - 9) < 1e-9);
  assert.ok(Math.abs(eggs.at - 18 * day) < 1);
});
