/* shop */
let shopKey = "";
// start over: items, errands, check marks and the planned time. Home, stores and savings stay.
function clearTrip() {
  const was = JSON.stringify([S.on, S.q, S.got, S.errs, S.when]);
  if (S.live) {
    S.live = null;
    track(false);
    TM.me = home();
    TM.pulse = false;
    TM.acc = 0;
  }
  S.on = {};
  S.q = {};
  S.got = {};
  S.errs = [];
  S.when = 0;
  tkey = "";
  view === "trip" ? go("list") : draw();
  say("Trip cleared", () => {
    [S.on, S.q, S.got, S.errs, S.when] = JSON.parse(was);
    tkey = "";
    draw();
  });
}
const dealLine = () => {
  const L = priceCalls()
    .filter((c) => !c.f && c.off <= -0.06)
    .sort((a, b) => a.off - b.off)
    .slice(0, 2)
    .map((c) => c.it.n.replace(/,.*/, ""));
  return L.length
    ? `${L.map((x, i) => (i ? x.toLowerCase() : x)).join(" and ")} ${L.length > 1 || /s$/.test(L[0]) ? "are" : "is"} cheaper than usual`
    : "See what's high and low";
};
const card = (i) =>
  `<div class="it" id="tile-${i.id}"><button class="hit" data-t="${i.id}" id="t-${i.id}"><strong>${esc(i.n.replace(/,.*/, ""))}</strong><small>${i.b === "lb" ? "by the pound" : i.b}</small></button><div class="add"></div></div>`;
// screen order, and the four of each group that show before "See all"
const RANK = {};
CAT.G.forEach((g) =>
  g[1].forEach((s) =>
    s[1].forEach((i) => {
      RANK[i] = Object.keys(RANK).length;
      BASE[i].find = plain([BASE[i].n, s[0], g[0]].join(" "));
    }),
  ),
);
const POP = new Set([
  5, 16, 17, 18, 2, 3, 13, 82, 0, 1, 7, 21, 94, 25, 100, 102, 4, 28, 6, 138, 30, 31, 187, 196, 8, 199, 204,
  32, 9, 210, 209, 214, 33, 37, 35, 38,
]);
function drawList() {
  $("hi").hidden = !S.name;
  $("hi").textContent = `Hi ${S.name}, what do you need?`;
  $("fr").textContent = label(S.from);
  $("tos").textContent = S.to ? "To " + label(S.to) : "and back";
  drawLow();
  $("groups").innerHTML = GROUPS.map(
    (g, i) => `<button data-grp="${i}" id="gr${i}" aria-pressed="${grp === i}">${g}</button>`,
  ).join("");
  drawErr();
  const all = items().sort((a, b) => (RANK[a.id] ?? 999) - (RANK[b.id] ?? 999)),
    hit = (i) => (plain(i.n).startsWith(term) ? 0 : plain(i.n).includes(term) ? 1 : 2),
    I = all.filter((i) => (grp < 0 || i.g === grp) && (i.find || plain(i.n)).includes(term));
  if (term) I.sort((a, b) => hit(a) - hit(b));
  const few = (k) => I.filter((i) => i.g === k && (POP.has(i.id) || S.on[i.id])),
    home0 = grp < 0 && !term,
    EKs =
      term.length > 1
        ? Object.keys(KIND).filter((k) => KIND[k].w.test(term) || KIND[k].n.toLowerCase().includes(term))
        : [],
    key = [
      grp,
      term,
      S.wk.bud,
      ...(home0 ? GROUPS.flatMap((g, k) => few(k)) : I).map((i) => i.id + i.n),
    ].join();
  if (key !== shopKey) {
    shopKey = key;
    const add = `<button class="go alt" id="addbtn">Add something else</button>`,
      secs =
        grp < 0
          ? []
          : [
              ...CAT.G[grp][1].map((s, j) => [s[0], I.filter((i) => i.s2 === j)]),
              ["Yours", I.filter((i) => i.s2 === 99)],
            ].filter((s) => s[1].length);
    $("shop").innerHTML = home0
      ? GROUPS.map(
          (g, k) =>
            `<div class="shelf"><h2>${g === "Liquor" ? "Liquor store" : g}</h2><button data-grp="${k}" aria-label="See all ${g}">See all ${I.filter((i) => i.g === k).length}</button></div><div class="grid">${few(k).map(card).join("")}</div>${k === 1 ? `<button class="promo" data-go="eat" data-etab="1"><span>Feed me for</span><b>$${S.wk.bud}</b><small>We pick the dinners, the stores and the route.</small></button>` : k === 3 ? `<button class="nudge" data-go="eat" data-etab="2"><span><b>Cook with what you have</b>${MEAL.length} meals from your own kitchen</span>${CHEV}</button>` : k === 5 ? `<button class="nudge" id="deals"><span><b>Buy now or wait?</b>${esc(dealLine())}</span>${CHEV}</button>` : ""}`,
        ).join("") +
        `<div style="height:20px"></div>` +
        add
      : grp >= 0
        ? (secs.length > 1
            ? `<div class="seg subs">${secs.map((s, j) => `<button data-sub="${j}">${s[0]}</button>`).join("")}</div>`
            : "") +
          secs
            .map(
              (s, j) =>
                `<h3 class="sec" id="sec${j}">${s[0]}</h3><div class="grid">${s[1].map(card).join("")}</div>`,
            )
            .join("") +
          `<div style="height:16px"></div>` +
          add
        : `${EKs.length ? `<div class="grid">${EKs.map((k) => `<button class="kd" data-errk="${k}"><b>${KIND[k].n}</b><small>${kindOpen(k) ? "Add it to your trip" : later1() ? "Closed then" : "Closed now"}</small></button>`).join("")}</div>` : ""}<div class="grid">${I.map(card).join("")}</div>${I.length || EKs.length ? "" : `<p style="padding:10px 2px">No “${esc($("q").value.trim())}” yet. Add it with a price you know.</p>`}<div style="height:16px"></div>` +
          add;
  }
  const chk = openCheck(),
    shutW = later1() ? "Closed then" : "Closed now";
  for (const i of I) {
    const t = $("tile-" + i.id);
    if (!t) continue;
    const on = !!S.on[i.id],
      ok = chk(i);
    t.classList.toggle("on", on);
    t.classList.toggle("shut", ok !== "ok" && !on);
    t.querySelector("small").textContent =
      ok === "ok" ? (i.b === "lb" ? "by the pound" : i.b) : ok === "shut" ? shutW : "Not at your stores";
    $("t-" + i.id).setAttribute(
      "aria-label",
      `${on ? "One more" : "Add"} ${i.n}${ok === "ok" ? "" : ok === "shut" ? ", " + shutW.toLowerCase() : ", not at your stores"}`,
    );
    t.querySelector(".add").innerHTML = on
      ? `<button data-less="${i.id}" id="m-${i.id}" aria-label="Less ${esc(i.n)}">−</button><b>${qty(i)}</b><span>+</span>`
      : "<span>+</span>";
  }
  const L = theList(),
    m = L.length + S.errs.length;
  $("plan").hidden = $("onlist").hidden = !m;
  $("bag").textContent = m;
  $("onn").textContent = m + (m > 1 ? " things" : " thing") + " on this trip";
  const r = m ? planAll().plan : null;
  drawShut(r);
  if (m) {
    $("ctot").textContent = r ? (L.length ? usd(cost(r)) : Math.round(r.mins) + " min") : "";
  }
}
function fly() {
  if (!calm.matches)
    $("bag").animate([{ transform: "scale(1.4)" }, { transform: "none" }], {
      duration: 320,
      easing: "cubic-bezier(.2,.9,.25,1.4)",
    });
}
