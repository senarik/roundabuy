// Picks which stores to stop at, and in what order.
//
// A trip costs what you buy, plus gas, plus time (weighted by cfg.time, in dollars per hour).
// Every set of stops is tried. For each set, the best driving order comes from the Held-Karp
// dynamic program: the best way to visit a set and finish at stop j extends the best way to visit
// the set without j. That takes about 2^n * n^2 steps instead of the n! of trying every order.
//
//   prices[item][stop]  what that item costs there, or null if the store doesn't sell it
//   cfg.need            errands: each is a list of stops, and the trip must include one of them
//   cfg.each            minutes at each stop, when they differ (otherwise cfg.stop)
//   cfg.win             opening hours of each stop, as [open, close] in minutes after midnight
const stay = (cfg, stop) => (cfg.each ? cfg.each[stop] : cfg.stop);

function solve(prices, sites, home, cfg, end) {
  const n = sites.length;
  const points = [home, ...sites, end || home]; // stop j is point j + 1
  const last = n + 1;
  const perMile = cfg.gas / cfg.mpg;
  const perMin = cfg.time / 60;
  const M = points.map((a) => points.map((b) => miles(a, b)));
  const T = points.map((a) => points.map((b) => mins(a, b)));
  const leg = points.map((_, a) => points.map((_, b) => M[a][b] * perMile + T[a][b] * perMin));
  const need = (cfg.need || []).map((group) => group.reduce((bits, j) => bits | (1 << j), 0));

  // best[set * n + j]: cheapest drive from home through every stop in the set, ending at j
  const best = new Float64Array(n << n).fill(Infinity);
  const from = new Int8Array(n << n).fill(-1);
  let plan = null;
  const single = [];

  for (let set = 1; set < 1 << n; set++) {
    const stops = [];
    for (let j = 0; j < n; j++) if ((set >> j) & 1) stops.push(j);

    for (const j of stops) {
      const rest = set & ~(1 << j);
      if (!rest) {
        best[set * n + j] = leg[0][j + 1];
        continue;
      }
      let cost = Infinity;
      let prev = -1;
      for (const k of stops) {
        if (k === j) continue;
        const c = best[rest * n + k] + leg[k + 1][j + 1];
        if (c < cost) {
          cost = c;
          prev = k;
        }
      }
      best[set * n + j] = cost;
      from[set * n + j] = prev;
    }

    if (need.some((group) => !(set & group))) continue;

    const driveEndingAt = (j) => best[set * n + j] + leg[j + 1][last];
    let final = stops[0];
    for (const j of stops) if (driveEndingAt(j) < driveEndingAt(final)) final = j;

    let inside = 0;
    for (const j of stops) inside += stay(cfg, j);

    // If the drive alone already costs more than the best trip so far, skip the shopping.
    const drive = driveEndingAt(final) + inside * perMin;
    if (plan && stops.length > 1 && drive >= plan.total) continue;

    // Buy each item at the cheapest stop in the set.
    const where = [];
    let items = 0;
    let missing = 0;
    for (const row of prices) {
      let cheapest = -1;
      for (const j of stops) if (row[j] != null && (cheapest < 0 || row[j] < row[cheapest])) cheapest = j;
      where.push(cheapest);
      if (cheapest < 0) missing++;
      else items += row[cheapest];
    }
    if (stops.length > 1 && (missing || (plan && drive + items >= plan.total - 1e-9))) continue;

    // Walk back through the table to get the order of stops.
    const route = [];
    for (let s = set, j = final; j >= 0;) {
      route.unshift(j);
      const prev = from[s * n + j];
      s &= ~(1 << j);
      j = prev;
    }
    const path = [0, ...route.map((j) => j + 1), last];
    let distance = 0;
    let minutes = inside;
    for (let i = 1; i < path.length; i++) {
      distance += M[path[i - 1]][path[i]];
      minutes += T[path[i - 1]][path[i]];
    }

    const trip = {
      route,
      where,
      items,
      missing,
      miles: distance,
      mins: minutes,
      gas: distance * perMile,
      time: minutes * perMin,
    };
    trip.total = trip.items + trip.gas + trip.time;
    if (stops.length === 1) single.push(trip);
    if (!missing && (!plan || trip.total < plan.total - 1e-9)) plan = trip;
  }

  if (plan) plan.arr = clockIn(plan.route, T, cfg);
  for (const trip of single) trip.arr = clockIn(trip.route, T, cfg);
  if (!cfg.win) return { plan, single };

  // Opening hours can only make a trip worse. So if the best trip already fits them, it's still
  // the best. If it doesn't, search again with a clock.
  const alone = single.filter((trip) => trip.arr);
  for (const trip of alone) settle(trip, T, cfg, perMin, last);
  const fits = plan && plan.arr && plan.arr.every((t, i) => t >= cfg.win[plan.route[i]][0]);
  if (!plan || fits) return { plan, single: alone };
  return { plan: timed(prices, cfg, M, T, last, need), single: alone };
}

// When you reach each stop, waiting outside if it hasn't opened. Null if one closes before you finish.
function clockIn(route, T, cfg) {
  let now = cfg.start || 0;
  let at = 0;
  const arrivals = [];
  for (const j of route) {
    const [open, close] = cfg.win?.[j] || [0, 1e9];
    now += T[at][j + 1];
    arrivals.push(now);
    now = Math.max(now, open) + stay(cfg, j);
    if (now > close + 1e-9) return null;
    at = j + 1;
  }
  return arrivals;
}

// Adds any wait for opening time to a one-stop trip.
function settle(trip, T, cfg, perMin, last) {
  const j = trip.route[0];
  trip.mins = Math.max(trip.arr[0], cfg.win[j][0]) + stay(cfg, j) + T[j + 1][last] - cfg.start;
  trip.time = trip.mins * perMin;
  trip.total = trip.items + trip.gas + trip.time;
  return trip;
}

// The same search with a clock. One best cost per state isn't enough now, because a longer drive
// might reach a store before it closes. So each state keeps every option that is either shorter or
// earlier than the others.
function timed(prices, cfg, M, T, last, need) {
  const n = last - 1;
  const perMile = cfg.gas / cfg.mpg;
  const perMin = cfg.time / 60;
  const options = Array.from({ length: 1 << n }, () => Array(n));
  let plan = null;

  const visit = (point, before, j) => {
    const [open, close] = cfg.win[j];
    const arrive = before.t + T[point][j + 1];
    const leave = Math.max(arrive, open) + stay(cfg, j);
    if (leave > close + 1e-9) return null;
    return { m: before.m + M[point][j + 1], t: leave, a: arrive, j, before };
  };

  for (let set = 1; set < 1 << n; set++) {
    const stops = [];
    for (let j = 0; j < n; j++) if ((set >> j) & 1) stops.push(j);

    let reachable = false;
    for (const j of stops) {
      const rest = set & ~(1 << j);
      const all = [];
      if (!rest) all.push(visit(0, { m: 0, t: cfg.start, before: null, j: -1 }, j));
      else
        for (const k of stops) {
          if (k === j) continue;
          for (const option of options[rest][k] || []) all.push(visit(k + 1, option, j));
        }

      const keep = [];
      let earliest = Infinity;
      for (const option of all.filter(Boolean).sort((x, y) => x.m - y.m || x.t - y.t)) {
        if (option.t >= earliest - 1e-9) continue;
        keep.push(option);
        earliest = option.t;
      }
      if (keep.length) {
        options[set][j] = keep;
        reachable = true;
      }
    }
    if (!reachable || need.some((group) => !(set & group))) continue;

    const where = [];
    let items = 0;
    let missing = false;
    for (const row of prices) {
      let cheapest = -1;
      for (const j of stops) if (row[j] != null && (cheapest < 0 || row[j] < row[cheapest])) cheapest = j;
      where.push(cheapest);
      if (cheapest < 0) {
        missing = true;
        break;
      }
      items += row[cheapest];
    }
    if (missing) continue;

    for (const j of stops)
      for (const option of options[set][j] || []) {
        const distance = option.m + M[j + 1][last];
        const minutes = option.t + T[j + 1][last] - cfg.start;
        const total = items + distance * perMile + minutes * perMin;
        if (plan && total >= plan.total - 1e-9) continue;
        const route = [];
        const arr = [];
        for (let x = option; x.j >= 0; x = x.before) {
          route.unshift(x.j);
          arr.unshift(x.a);
        }
        plan = {
          route,
          arr,
          where,
          items,
          missing: 0,
          miles: distance,
          mins: minutes,
          gas: distance * perMile,
          time: minutes * perMin,
          total,
        };
      }
  }
  return plan;
}
