/* cook with what I have: pick what's in the kitchen, see what it makes */
const MEAL = CAT.M.map(([n, c, m, need, opt, h]) => ({ n, c, m, need, opt, h })),
  FOODS = new Set(MEAL.flatMap((m) => [...m.need.flatMap((x) => x[3]), ...m.opt.flatMap((x) => x[1])]));
const inKit = (ids) => ids.some((i) => S.kit[i]),
  kitN = () => Object.keys(S.kit).length,
  lowFirst = (s) => (s === "Italian sausage" || s === "Parmesan" ? s : s[0].toLowerCase() + s.slice(1));
const short = (i) => BASE[i].n.replace(/,.*/, "");
// Fewest things missing first, then whichever uses more of what you have, then the quickest.
function mealsFor(kit, c) {
  const has = (ids) => ids.some((i) => kit[i]);
  return MEAL.map((m, i) => ({
    i,
    m,
    miss: m.need.filter((x) => !has(x[3])),
    plus: m.opt.filter((x) => has(x[1])).length,
  }))
    .filter((r) => (c < 0 || r.m.c === c) && r.miss.length < r.m.need.length && r.miss.length < 3)
    .sort(
      (a, b) =>
        a.miss.length - b.miss.length ||
        b.m.need.length + b.plus - (a.m.need.length + a.plus) ||
        a.m.m - b.m.m,
    );
}
// what recent finished trips brought home that isn't marked yet
const bought = () =>
  [
    ...new Set(S.trips.filter((t) => t.t > Date.now() - 14 * 864e5).flatMap((t) => Object.keys(t.it || {}))),
  ].filter((i) => FOODS.has(+i) && !S.kit[i]);
let kitAll = false;
function drawKit() {
  const n = kitN(),
    R = n ? mealsFor(S.kit, S.cui) : [],
    T = [0, 1, 2].map((k) => R.filter((r) => r.miss.length === k)),
    B = bought().length,
    ready = T[0].length;
  $("khead").textContent = !n
    ? "What can you make?"
    : ready
      ? `${ready} meal${ready > 1 ? "s" : ""} you can make now`
      : R.length
        ? "Almost there"
        : "Not quite enough yet";
  $("ksub").textContent = !n
    ? `Tap what's in your kitchen and we'll match it with ${MEAL.length} meals.`
    : ready
      ? "Everything below is already in your kitchen."
      : R.length
        ? "You're one or two things away from these."
        : S.cui >= 0
          ? `Nothing ${CAT.C[S.cui]} yet. Try another cuisine, or add more of what you have.`
          : "Add a few more things you have.";
  $("kopen").firstChild.innerHTML = n
    ? `<b>My kitchen</b>${n} thing${n > 1 ? "s" : ""}. Tap to change`
    : "<b>Add what I have</b>Takes about a minute";
  $("kopen").classList.toggle("hot", !n);
  $("kbought").hidden = !B;
  $("kbought").textContent = `Add ${B} thing${B > 1 ? "s" : ""} from my last trips`;
  $("kcui").innerHTML = ["All", ...CAT.C]
    .map((c, i) => `<button data-cui="${i - 1}" id="cu${i}" aria-pressed="${S.cui === i - 1}">${c}</button>`)
    .join("");
  $("kcui").hidden = !n;
  const row = ({ i, m, miss, plus }) =>
    `<div class="dish"><button data-meal="${i}"><span class="tm"><b>${m.m}</b>min</span><span><b>${m.n}</b><small>${
      miss.length
        ? "Needs " + miss.map((x) => lowFirst(x[0])).join(" and ")
        : S.cui < 0
          ? CAT.C[m.c]
          : m.need
              .slice(0, 3)
              .map((x, k) => (k ? lowFirst(x[0]) : x[0]))
              .join(", ")
    }</small></span></button></div>`;
  $("klist").innerHTML =
    [
      ["Ready to cook", 99],
      ["Missing one thing", 6],
      ["Missing two things", 4],
    ]
      .map(([t, cap], k) =>
        T[k].length
          ? `<h2 class="kh">${t}</h2>${T[k]
              .slice(0, kitAll ? 99 : cap)
              .map(row)
              .join("")}`
          : "",
      )
      .join("") +
    (!kitAll && (T[1].length > 6 || T[2].length > 4)
      ? `<button class="link" id="kmore" style="width:100%">Show more meals</button>`
      : "");
  $("kppl").textContent = S.ppl;
  $("kpp").hidden = !n;
}
const chipK = (i) => `<button data-kit="${i}" aria-pressed="${!!S.kit[i]}">${esc(short(i))}</button>`,
  plain = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
const kitBody = (t) => {
  const h = CAT.G.map((g) => {
    const ids = g[1].flatMap((s) => s[1]).filter((i) => FOODS.has(i) && (!t || plain(short(i)).includes(t)));
    return ids.length ? `<h3 class="h3">${g[0]}</h3><div class="pills">${ids.map(chipK).join("")}</div>` : "";
  }).join("");
  return h || `<p style="padding:16px 0">None of our meals use that yet.</p>`;
};
const kitDone = () => {
  const r = mealsFor(S.kit, -1).filter((x) => !x.miss.length).length;
  return r ? `Show ${r} meal${r > 1 ? "s" : ""}` : "Done";
};
function kitSheet() {
  sheet(
    `<h2 tabindex="-1" autofocus style="outline:0">What's in your kitchen?</h2><p>Tap everything you have. We assume oil, salt and pepper.</p><label class="find">${svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>')}<input id="kq" type="search" placeholder="Search foods" autocomplete="off" aria-label="Search foods"></label><div id="kb">${kitBody("")}</div>${kitN() ? `<button class="link" id="kclear" style="width:100%;margin-top:10px">Clear my kitchen</button>` : ""}<div class="stick"><button class="go blue" id="kdone" data-shut>${kitDone()}</button></div>`,
  );
}
// amounts are written for 4 and scaled to the people eating
function howMuch([, v, u], k = S.ppl / 4) {
  const x = v * k,
    F = { 0.25: "¼", 0.5: "½", 0.75: "¾" },
    whole =
      !u || /^(cans?|jar|cloves|slices|piece|head|bags|boxes|packs|cartons|stalks|bunch|large)$/.test(u),
    big = /^(oz)$/.test(u);
  if (whole || big) {
    const r = Math.max(1, whole ? Math.ceil(x - 0.2) : Math.round(x)),
      one = {
        cloves: "clove",
        slices: "slice",
        cans: "can",
        boxes: "box",
        packs: "pack",
        cartons: "carton",
        bags: "bag",
        stalks: "stalk",
      },
      many = { can: "cans", jar: "jars", piece: "pieces", head: "heads", bunch: "bunches" };
    return `${r} ${(r === 1 ? one[u] : many[u]) || u}`.trim();
  }
  const r = Math.max(0.25, Math.round(x * 4) / 4),
    w = Math.floor(r);
  return `${w || ""}${F[r - w] || ""} ${w > 1 || (w === 1 && r > 1) ? u : u.replace(/^cups$/, "cup")}`;
}
let MI = -1;
function mealSheet(i) {
  MI = i;
  const m = MEAL[i],
    miss = m.need.filter((x) => !inKit(x[3])),
    also = m.opt.filter((x) => inKit(x[1])),
    not = m.opt.filter((x) => !inKit(x[1])),
    li = (A) =>
      A.map((x) => x[0])
        .map((s, k) => (k ? lowFirst(s) : s))
        .join(", ");
  sheet(
    `<h2>${m.n}</h2><p>${CAT.C[m.c]}, for ${S.ppl}, about ${m.m} minutes.</p><div class="kneed">${m.need
      .map((x, k) => {
        const h = inKit(x[3]);
        return `<button data-kneed="${k}" aria-pressed="${h}"><i>${h ? svg('<path d="M6 12.500l4 4 8-9"/>') : ""}</i><span>${x[0]}</span><small>${howMuch(x)}</small></button>`;
      })
      .join(
        "",
      )}</div>${also.length ? `<p class="note">You also have: ${li(also).replace(/^./, (c) => c.toLowerCase())}. Add if you like.</p>` : ""}${not.length ? `<p class="note">Nice to add: ${li(not).replace(/^./, (c) => c.toLowerCase())}.</p>` : ""}<p style="color:var(--ink);margin:14px 0 18px">${m.h}</p>${miss.length ? `<button class="go blue" id="kbuy">Add ${miss.length === 1 ? lowFirst(miss[0][0]) : miss.length + " missing things"} to my trip</button>` : `<button class="go" data-shut>Done</button>`}`,
  );
}
function kitBuy() {
  const was = JSON.stringify([S.on, S.q]),
    miss = MEAL[MI].need.filter((x) => !inKit(x[3])),
    k = S.ppl / 4;
  for (const [, v, u, ids] of miss) {
    if (ids.some((i) => S.on[i])) continue;
    const i = ids[0],
      b = BASE[i].b,
      n =
        (b === "lb" && u === "lb") || (b === "each" && !u) || /^(cans?|jar|packs|bags|boxes|cartons)$/.test(u)
          ? Math.max(1, Math.ceil(v * k - 0.2))
          : 1;
    S.on[i] = 1;
    S.q[i] = n;
    delete S.got[i];
  }
  tkey = "";
  shut();
  draw();
  say(
    miss.length > 1 ? `${miss.length} things added to your trip` : `${miss[0][0]} added to your trip`,
    () => {
      [S.on, S.q] = JSON.parse(was);
      tkey = "";
      draw();
    },
  );
}
function kitClick(d, id, b) {
  if (d.cui !== undefined) {
    S.cui = +d.cui;
    kitAll = false;
    draw();
    $("cu" + (S.cui + 1)).scrollIntoView({ block: "nearest", inline: "center" });
  } else if (id === "kopen") kitSheet();
  else if (id === "kmore") {
    kitAll = true;
    draw();
  } else if (d.kit !== undefined) {
    S.kit[d.kit] ? delete S.kit[d.kit] : (S.kit[d.kit] = 1);
    b.setAttribute("aria-pressed", !!S.kit[d.kit]);
    $("kdone").textContent = kitDone();
    draw();
  } else if (d.meal !== undefined) mealSheet(+d.meal);
  else if (d.kneed !== undefined) {
    const x = MEAL[MI].need[d.kneed][3];
    inKit(x) ? x.forEach((i) => delete S.kit[i]) : (S.kit[x[0]] = 1);
    draw();
    mealSheet(MI);
  } else if (id === "kbuy") kitBuy();
  else if (id === "kbought") {
    const L = bought(),
      w = { ...S.kit };
    L.forEach((i) => (S.kit[i] = 1));
    draw();
    say(`${L.length} added to your kitchen`, () => {
      S.kit = w;
      draw();
    });
  } else if (id === "kclear") {
    const w = S.kit;
    S.kit = {};
    shut();
    draw();
    say("Kitchen cleared", () => {
      S.kit = w;
      draw();
    });
  } else return false;
  return true;
}

/* gas: is a cheaper station worth the drive? */
const GAS = () =>
  PLACE.filter((s) => s.k === "gs" && !s.off)
    .map((s) => ({ s, m: miles(home(), s), t: mins(home(), s) }))
    .sort((a, b) => a.m - b.m);
// Filling g gallons there instead of here, burning gas for the extra miles. Also the price where it breaks even.
const gasWorth = (here, there, g, mi, mpg) => ({
  save: g * (here - there) - (mi / mpg) * there,
  even: (g * here) / (g + mi / mpg),
});
function stationSheet(s) {
  const m = miles(home(), s),
    h = openLine(s);
  sheet(
    `<h2>${esc(s.n)}</h2><p>${esc(where(s))}, ${nice(home(), s)} away.<br>${h}. We don't have live gas prices.</p><button class="go blue" data-gasadd="${s.id}">Add to my trip</button><button class="go alt" data-gasgo="${s.id}">Directions</button><button class="link" data-gasw="${s.id}" style="width:100%">Is it worth the drive?</button>`,
  );
}
function gasSheet(id) {
  const G = GAS(),
    near = G[0],
    o = G.slice(0, 25);
  let c = G.findIndex((x) => x.s.id === id);
  if (c >= 25) o.push(G[c]);
  if (c < 1) c = Math.min(1, G.length - 1);
  const mi = (x) => Math.max(0, 2 * (x.m - near.m)).toFixed(1);
  sheet(
    `<h2>Is that gas worth the drive?</h2><p>Saw a lower price? See if it beats the gas it takes to get there.</p><label class="r">The station<select id="gwx">${o.map((x) => `<option value="${mi(x)}"${x.s.id === G[c].s.id ? " selected" : ""}>${esc(x.s.n)}, ${esc(x.s.tn)}, ${x.m.toFixed(1)} mi</option>`).join("")}</select></label><label class="r">Price there<input class="num" id="gwt" type="number" inputmode="decimal" min="1" max="9" step="0.01" placeholder="${(S.gas - 0.15).toFixed(2)}"></label><label class="r">Price near you<input class="num" id="gwh" type="number" inputmode="decimal" min="1" max="9" step="0.01" value="${S.gas}"></label><label class="r">Gallons<input class="num" id="gwg" type="number" inputmode="decimal" min="1" max="60" step="0.5" value="12"></label><label class="r"><span>Extra miles, round trip<small>Use 0 if you pass it anyway</small></span><input class="num" id="gwm" type="number" inputmode="decimal" min="0" max="200" step="0.1" value="${mi(G[c])}"></label><div class="gasout" id="gwo" role="status"></div><button class="go" data-shut>Done</button>`,
  );
  gasOut();
}
function gasOut() {
  const v = (i) => +$(i).value,
    h = v("gwh"),
    t = v("gwt"),
    g = v("gwg"),
    m = v("gwm"),
    o = $("gwo");
  if (!(h > 0 && g > 0 && m >= 0)) {
    o.className = "gasout";
    o.innerHTML = "<b>Fill in the blanks</b>";
    return;
  }
  const r = gasWorth(h, t || h, g, m, S.mpg),
    e = `It pays off below ${usd(Math.floor(r.even * 100 - 1e-6) / 100 + 0.01)} a gallon.`;
  if (!(t > 0)) {
    o.className = "gasout";
    o.innerHTML = `<b>What's the price there?</b><span>${e}</span>`;
    return;
  }
  const y = r.save >= 0.005;
  o.className = "gasout " + (y ? "yes" : "no");
  o.innerHTML = `<b>${y ? `Yes, you'd save ${usd(r.save)}` : r.save > -0.005 ? "It comes out even" : `No, you'd lose ${usd(-r.save)}`}</b><span>${m > 0 ? e : "It's on your way, so any lower price is a win."}</span>`;
}
function gasClick(d, id) {
  if (d.gasadd) {
    EK = { k: "gs", id: S.errs.find((e) => e.k === "gs")?.id };
    shut();
    setErr({ pin: d.gasadd });
    if (view === "near") say("Added to your trip");
  } else if (d.gasgo) {
    const s = PLACE.find((x) => x.id === d.gasgo);
    mapsSheet([s], s.n);
  } else if (d.gasw !== undefined) gasSheet(d.gasw);
  else if (d.gasany !== undefined) {
    EK = { k: "gs" };
    setErr({});
  } else return false;
  return true;
}
