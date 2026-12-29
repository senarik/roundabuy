/* feed me for $40: dinners for the week */
let WEEK = null,
  wkey = "";
const wk = () => S.wk;
function weekPlan(must = wk().keep, ban = []) {
  const all = items(),
    by = Object.fromEntries(all.map((i) => [i.id, i])),
    ids = [...new Set(DISH.flatMap((d) => Object.keys(d.x)))],
    L = ids.map((i) => by[i]),
    pool = DISH.map((_, i) => i).filter(
      (i) => (!wk().no.includes(i) && !ban.includes(i)) || must.includes(i),
    );
  let d = depart(),
    sites = sitesFor(L, d);
  if (!sites.length) {
    d = null;
    sites = sitesFor(L, null);
  }
  if (!sites.length) return { win: null, least: 1 / 0 };
  const pack = {},
    unitP = {};
  for (const i of L) {
    pack[i.id] = i.k;
    unitP[i.id] = sites.map((s) => price(i, s.c, s)?.v ?? null);
  }
  const run = (m) =>
    feed({
      dishes: DISH,
      pool,
      must: must.slice(0, wk().n),
      love: wk().love,
      n: wk().n,
      ppl: S.ppl,
      pack,
      unit: unitP,
      sites,
      home: home(),
      end: finish(),
      cfg: { ...S, time: WEIGH[m] },
      budget: wk().bud,
    });
  let mode = S.mode,
    r = run(mode);
  if (!r.win && mode) {
    r = run(0);
    mode = 0;
  }
  return { ...r, mode, sites };
}
function drawWeek() {
  const k = wk(),
    key = JSON.stringify([
      k,
      S.ppl,
      S.mode,
      S.use,
      S.avoid,
      S.edit,
      S.from,
      S.to,
      S.gas,
      S.mpg,
      S.stop,
      Math.floor(+depart() / 9e5),
    ]);
  $("wbud").textContent = "$" + k.bud;
  $("wppl").textContent = S.ppl;
  $("wn").textContent = k.n;
  if (key !== wkey) {
    wkey = key;
    WEEK = weekPlan();
    if (!WEEK.win && k.keep.length) {
      k.keep = [];
      WEEK = weekPlan();
    }
  }
  const w = WEEK.win;
  $("wgo").hidden = !w;
  $("wnew").hidden = !w;
  if (!w) {
    $("whead").textContent = WEEK.least < 1 / 0 ? "That's a tight one" : "Nothing to cook";
    $("wsub").textContent =
      WEEK.least < 1 / 0
        ? `${k.n} dinner${k.n > 1 ? "s" : ""} for ${S.ppl} costs at least ${usd(WEEK.least)}. Raise the budget or plan fewer dinners.`
        : DISH.length - k.no.length < k.n
          ? "You've ruled out too many dinners. Bring some back below."
          : "No store you turned on has enough of these foods.";
    $("wlist").innerHTML = back();
    return;
  }
  $("whead").textContent = `${k.n} dinner${k.n > 1 ? "s" : ""} for ${usd(w.cash)}`;
  $("wsub").textContent = `Feeds ${S.ppl}, gas included. That's ${usd(w.cash / (k.n * S.ppl))} a plate.`;
  $("wlist").innerHTML =
    w.ds
      .map((i) => {
        const d = DISH[i];
        return `<div class="dish"><button data-dish2="${i}"><span class="tm"><b>${d.m < 100 ? d.m : Math.round(d.m / 30) / 2}</b>${d.m < 100 ? "min" : "hr"}</span><span><b>${d.n}</b><small>${
          [d.x[29] && "Soak the beans overnight", k.love.includes(i) && "A favorite"]
            .filter(Boolean)
            .join(", ") ||
          Object.keys(d.x)
            .slice(0, 3)
            .map((z) => BASE[z].n.replace(/,.*/, "").toLowerCase())
            .join(", ")
            .replace(/^./, (c) => c.toUpperCase())
        }</small></span></button><button class="sw2" data-swap="${i}" aria-label="Swap ${d.n}">${svg('<path d="M4 9h13l-3.500-3.500M20 15H7l3.500 3.500"/>')}</button></div>`;
      })
      .join("") + back();
}
const back = () =>
  wk().no.length
    ? `<button class="link" id="wback" style="width:100%">Bring back ${wk().no.length} dinner${wk().no.length > 1 ? "s" : ""} you ruled out</button>`
    : "";
let skipD = [];
function swapDish(i) {
  const cur = WEEK.win.ds,
    must = cur.filter((d) => d !== i);
  skipD = [...new Set([...skipD, i])];
  let r = weekPlan(
    must,
    skipD.filter((d) => !must.includes(d)),
  );
  if (!r.win) {
    skipD = [i];
    r = weekPlan(must, skipD);
  }
  if (!r.win) return say(`Nothing else fits $${wk().bud}`);
  wk().keep = r.win.ds;
  draw();
}
function dishSheet(i) {
  const d = DISH[i],
    by = items(),
    need = Object.entries(d.x)
      .map(([id, x]) => {
        const it = by.find((z) => z.id == id),
          v = x * S.ppl,
          f = (n) => {
            const r = Math.round(n * 4) / 4;
            return r || "a little";
          };
        return `<li>${esc(it.n)}<span>${it.u === "dozen" ? Math.max(1, Math.round(v * 12)) + (Math.round(v * 12) > 1 ? " eggs" : " egg") : it.id === 4 ? Math.max(1, Math.round(v * 22)) + " slices" : it.u === "gallon" ? Math.max(1, Math.round(v * 16)) + " cups" : it.b === "6 oz bag" || it.b === "8 oz bag" ? Math.max(1, Math.round(v * (it.id === 24 ? 6 : 8))) + " oz" : v < 0.5 ? Math.max(1, Math.round(v * 16)) + " oz" : f(v) + " lb"}</span></li>`;
      })
      .join("");
  const lv = wk().love.includes(i);
  sheet(
    `<h2>${d.n}</h2><p>For ${S.ppl}, about ${d.m} minutes.</p><ul class="need">${need}</ul><p style="color:var(--ink);margin-bottom:18px">${d.h}</p><button class="go ${lv ? "alt" : "blue"}" data-love="${i}">${lv ? "Remove from favorites" : "Always include this"}</button><button class="link" data-never="${i}" style="width:100%">Never make this</button>`,
  );
}
