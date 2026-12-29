/* tonight: cook or takeout, counting food, gas and time */
function takeout() {
  const h = home(),
    out = [],
    sunday = new Date().getDay() === 0,
    add = (o) => {
      o.gas = (o.mi * S.gas) / S.mpg;
      o.total = o.food + o.gas + (o.mins * WEIGH[S.mode]) / 60;
      return o;
    };
  EAT.forEach(([n, p], c) => {
    if (c === 4 && sunday) return;
    const f = FOOD.filter((x) => x.f === c)
      .map((x) => ({ at: x.at, m: miles(h, x) }))
      .sort((a, b) => a.m - b.m)[0];
    out.push(
      add({
        n,
        at: f.at,
        0: f.at[0],
        1: f.at[1],
        mi: 2 * f.m,
        mins: 2 * mins(h, f.at) + S.wait,
        food: p * S.ppl * TAX,
      }),
    );
  });
  for (const e of S.eat)
    out.push(
      add({
        n: e.n,
        own: 1,
        mi: 2.3916 * (e.m / 3.797) ** 1.301,
        mins: 2 * e.m + S.wait,
        food: e.p * S.ppl * TAX,
      }),
    );
  return out;
}
function cook() {
  const d = DISH[S.dish],
    L = items().filter((i) => d.x[i.id]);
  if (S.food) {
    const c = L.reduce(
      (a, i) =>
        a + Math.min(...CH.map((s) => (S.use[s] ? (price(i, s)?.v ?? 1e9) : 1e9))) * d.x[i.id] * S.ppl,
      0,
    );
    return c < 1e8 ? { n: d.n, mins: d.m, food: c, gas: 0, total: c + (d.m * WEIGH[S.mode]) / 60 } : null;
  }
  // the shop that suits the choice, or a quicker one if that would run past the time you have
  const T = [S.mode, 1, 2].map((m) => planFor(L, (i) => d.x[i.id] * S.ppl, m)),
    r = T.find((t) => t.plan && t.plan.mins + d.m <= S.have) || T[2],
    p = r.plan;
  if (!p) return null;
  const reg = L.reduce((a, i, x) => {
      const s = r.sites[p.where[x]],
        u = CLUB(s.c) && i.pack ? i.pack : i.k;
      return a + Math.ceil((d.x[i.id] * S.ppl) / u - 1e-9) * u * price(i, s.c, s).v;
    }, 0),
    m = p.mins + d.m;
  return { n: d.n, mins: m, food: p.items, gas: p.gas, total: cost(p) + (m * WEIGH[S.mode]) / 60, reg };
}
let EATS = null;
function drawEat() {
  $("etabs").innerHTML = ["Tonight", "This week", "What I have"]
    .map((n, i) => `<button data-etab="${i}" id="et${i}" aria-pressed="${S.etab === i}">${n}</button>`)
    .join("");
  $("e-now").hidden = !!S.etab;
  $("e-week").hidden = S.etab !== 1;
  $("e-kit").hidden = S.etab !== 2;
  if (S.etab === 1) return drawWeek();
  if (S.etab === 2) return drawKit();
  const c = cook(),
    all = takeout(),
    fits = all.filter((t) => t.mins <= S.have),
    t = (fits.length ? fits : [...all].sort((a, b) => a.mins - b.mins).slice(0, 1)).sort(
      (a, b) => a.total - b.total,
    )[0];
  const cf = c && c.mins <= S.have,
    tf = t.mins <= S.have,
    win = cf && (!tf || c.total <= t.total),
    none = !cf && !tf;
  EATS = { c, t, win, all };
  $("verdict").textContent = none ? "Tight squeeze" : win ? "Cook tonight" : "Get takeout";
  const cheap = c && c.food + c.gas < t.food + t.gas,
    sv = c ? Math.abs(c.food + c.gas - t.food - t.gas) : 0,
    gap = c ? c.mins - t.mins : 0;
  let w;
  if (none)
    w =
      t.mins > 60
        ? `Nothing fits in ${S.have} minutes, and the closest chain is a ${Math.round(t.mins)} minute round trip. Add a local spot under See all takeout.`
        : `Nothing fits in ${S.have} minutes. ${t.n} is the fastest at about ${Math.round(t.mins)}.`;
  else if (!cf)
    w = c
      ? `Cooking would take ${Math.round(c.mins)} minutes and you have ${S.have}.`
      : planFor(
            items().filter((i) => DISH[S.dish].x[i.id]),
            (i) => 1,
            1,
            null,
          ).plan
        ? "The stores with this dinner are closed right now."
        : "No store you turned on has everything for this dinner.";
  else if (!tf) w = `Takeout would take ${Math.round(t.mins)} minutes and you have ${S.have}.`;
  else if (win)
    w =
      cheap && gap > 0
        ? `It takes ${Math.round(gap)} more minutes but saves ${usd(sv)}.`
        : cheap
          ? `It saves ${usd(sv)} and ${Math.round(-gap)} minutes.`
          : `It saves ${Math.round(-gap)} minutes, for ${usd(sv)} more.`;
  else
    w = cheap
      ? gap > 0
        ? `It saves ${Math.round(gap)} minutes, for ${usd(sv)} more.`
        : `It costs ${usd(sv)} more.`
      : gap > 0
        ? `It saves ${usd(sv)} and ${Math.round(gap)} minutes.`
        : `It saves ${usd(sv)}.`;
  $("emode").innerHTML = MODES.map(
    (n, m) => `<button data-mode="${m}" id="em${m}" aria-pressed="${m === S.mode}">${n}</button>`,
  ).join("");
  const lt = depart().getHours();
  if (!win && (lt < 9 || lt > 20 || holiday(depart()))) w += " Check that it's open first.";
  $("ewhy").textContent = w;
  const side = (o, n, on, ic) =>
    `<div class="side${on ? " win" : ""}"><small class="tag">${ic}</small><h3>${esc(n)}</h3>${o ? `<strong>${usd(o.food + o.gas)}</strong><em>${Math.round(o.mins)} min</em><div><span>Food</span><span>${usd(o.food)}</span></div><div><span>Gas</span><span>${usd(o.gas)}</span></div>` : "<em>Not possible</em>"}</div>`;
  $("duel").innerHTML =
    side(c, DISH[S.dish].n, win && !none, "At home") + side(t, t.n, !win && !none, "Takeout");
  $("reg").hidden = !(c?.reg > c?.food * 1.2);
  if (c?.reg)
    $("reg").textContent =
      `Cooking counts only the food you eat. At the register it's about ${usd(c.reg)}, with leftovers.`;
  $("ppl").textContent = S.ppl;
  fill($("have"), S.have);
  $("vhave").textContent =
    S.have < 60
      ? S.have + " min"
      : Math.floor(S.have / 60) + " hr" + (S.have % 60 ? " " + (S.have % 60) + " min" : "");
  $("dishes").innerHTML = DISH.slice(0, 4)
    .map((d, i) => `<button data-dish="${i}" id="di${i}" aria-pressed="${i === S.dish}">${d.n}</button>`)
    .join("");
  $("food").checked = S.food;
  const D = $("edock");
  D.hidden = (win && S.food) || (!win && t.own);
  D.textContent = win ? "Shop for this" : `Go to ${t.n}`;
}
function allEat() {
  const a = EATS.all.sort((x, y) => x.total - y.total),
    v = (t) => (S.mode === 2 ? t.mins : t.food + t.gas),
    m = Math.max(...a.map(v));
  sheet(
    `<h2>Takeout near you</h2><p>For ${S.ppl}, with food and gas.</p>${a.map((t, i) => `<div class="bar${i ? "" : " best"}"><div><span>${esc(t.n)}</span><span>${usd(t.food + t.gas)}, ${Math.round(t.mins)} min</span></div><i style="width:${(v(t) / m) * 100}%"></i></div>`).join("")}<form id="eatf"><h2 style="margin:22px 0 10px;font-size:20px">Add your own spot</h2><input class="f" id="en" placeholder="Name, like a pizza place" aria-label="Name" maxlength="30" required><input class="f" id="ep" type="number" inputmode="decimal" min="1" max="200" step="0.01" placeholder="Price per person" aria-label="Price per person" required><input class="f" id="em" type="number" inputmode="numeric" min="1" max="60" placeholder="Minutes away" aria-label="Minutes away" required><button class="go">Add it</button></form>${S.eat.length ? `<button class="link" id="eatclear" style="width:100%">Remove my spots</button>` : ""}`,
  );
}
