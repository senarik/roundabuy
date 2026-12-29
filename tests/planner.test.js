// Checks the route planner against brute force on random trips between real Suffolk stores.
// Brute force tries every order of every set of stops, so it can't miss a better trip.
const test = require("node:test");
const assert = require("node:assert");
const { load, random, routes, STORES, TOWNS } = require("./helpers");
const { solve, miles, mins } = load(["geo", "planner"], ["solve", "miles", "mins"]);

function bruteForce(prices, sites, home, cfg, end) {
  let best = Infinity;
  for (const route of routes(sites.length)) {
    if ((cfg.need || []).some((group) => !group.some((j) => route.includes(j)))) continue;

    let items = 0;
    for (const row of prices) items += Math.min(...route.map((j) => row[j] ?? Infinity));
    if (items === Infinity) continue;

    let now = cfg.start || 0;
    let distance = 0;
    let at = home;
    let open = true;
    for (const j of route) {
      distance += miles(at, sites[j]);
      now += mins(at, sites[j]);
      if (cfg.win) now = Math.max(now, cfg.win[j][0]);
      now += cfg.each ? cfg.each[j] : cfg.stop;
      if (cfg.win && now > cfg.win[j][1]) open = false;
      at = sites[j];
    }
    if (!open) continue;
    distance += miles(at, end || home);
    now += mins(at, end || home);
    const minutes = now - (cfg.start || 0);
    best = Math.min(best, items + (distance * cfg.gas) / cfg.mpg + (minutes / 60) * cfg.time);
  }
  return best;
}

function randomTrip(r, maxStops) {
  const n = 1 + r.int(maxStops);
  const sites = Array.from({ length: n }, () => r.pick(STORES));
  const prices = Array.from({ length: 1 + r.int(8) }, () =>
    sites.map(() => (r.next() < 0.3 ? null : r.between(1, 41))),
  );
  const cfg = {
    gas: r.between(2, 6),
    mpg: r.between(12, 60),
    stop: r.between(1, 21),
    time: r.pick([0.01, 15, 60, 1e6]), // from "save money" to "save time"
  };
  return { n, sites, prices, cfg, home: r.pick(TOWNS), end: r.next() < 0.5 ? null : r.pick(TOWNS) };
}

function compare(runs, seed, maxStops, change) {
  const r = random(seed);
  let solved = 0;
  for (let i = 0; i < runs; i++) {
    const { n, sites, prices, cfg, home, end } = randomTrip(r, maxStops);
    change?.(cfg, r, n);
    const want = bruteForce(prices, sites, home, cfg, end);
    const got = solve(prices, sites, home, cfg, end).plan;
    if (want === Infinity) assert.strictEqual(got, null, `trip ${i} should be impossible`);
    else {
      assert.ok(got, `trip ${i} should be possible`);
      assert.ok(Math.abs(got.total - want) < 1e-6 * Math.max(1, want), `trip ${i}: ${got.total} vs ${want}`);
      solved++;
    }
  }
  assert.ok(solved > runs / 4, "most random trips should be solvable");
}

const hours = (cfg, r, n) => {
  cfg.start = 360 + r.int(960);
  cfg.win = Array.from({ length: n }, () => {
    const open = cfg.start - 240 + r.next() * 300;
    return [open, open + r.between(60, 560)];
  });
};
const errands = (cfg, r, n) => {
  cfg.each = Array.from({ length: n }, () => r.between(1, 21));
  cfg.need = Array.from({ length: 1 + r.int(2) }, () => [r.int(n), r.int(n)]);
};

test("finds the cheapest trip", () => compare(500, 7, 6));
test("finds the cheapest trip that fits opening hours", () => compare(800, 11, 5, hours));
test("includes every errand", () => compare(500, 13, 5, errands));
test("handles errands and opening hours together", () =>
  compare(800, 17, 5, (cfg, r, n) => {
    hours(cfg, r, n);
    errands(cfg, r, n);
  }));

test("plans 13 possible stops quickly", () => {
  const r = random(23);
  const sites = Array.from({ length: 13 }, () => r.pick(STORES));
  const prices = Array.from({ length: 30 }, () => sites.map(() => r.between(1, 20)));
  const started = performance.now();
  assert.ok(solve(prices, sites, TOWNS[0], { gas: 3.5, mpg: 28, stop: 15, time: 15 }).plan);
  assert.ok(performance.now() - started < 1000);
});
