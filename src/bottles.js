/* which bottles a liquor store really has. known: its site lists it, or you bought it there. out: you told us they didn't have it. */
const bkey = (it, s) => sid(s) + "|" + it.id,
  known = (it, s) => BOTTLE[s.n]?.[it.l] != null || !!S.has[bkey(it, s)];
// Forgotten after 90 days, since shelves change. During a trip, a missing bottle doesn't reshuffle the route you're driving.
for (const k in S.out) if (!(Date.now() - S.out[k] < 90 * 864e5)) delete S.out[k];
const gone = (it, s) => {
  const k = bkey(it, s);
  return !!S.out[k] && !S.live?.miss?.[k];
};
// Best mix goes to stores we know carry the bottles when that costs under $3 and 10 minutes more.
const NEAR$ = 3,
  NEARM = 10,
  closeTo = (a, b) => cost(a) <= cost(b) + NEAR$ && a.mins <= b.mins + NEARM;
const missedIn = (R, L) => L.filter((it, x) => it.l != null && S.out[bkey(it, R.sites[R.plan.where[x]])]);
// the same finished trip without the bottles that weren't there
function without(R, L, M) {
  const k = L.map((it, x) => x).filter((x) => !M.includes(L[x])),
    P = k.map((x) => R.P[x]),
    where = k.map((x) => R.plan.where[x]);
  return { ...R, P, plan: { ...R.plan, where, items: P.reduce((a, r, i) => a + r[where[i]], 0) } };
}
let LEFT = [];
const maps1 = (s) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.n + ", " + (s.ad ? s.ad + ", " : "") + s.tn + ", NY")}`,
  and = (A) => (A.length < 3 ? A.join(" or ") : A.slice(0, -1).join(", ") + " or " + A.at(-1));
function callNote(s, L) {
  const U = L.filter((it) => !known(it, s) && !S.out[bkey(it, s)]).map((it) => esc(short(it.id)));
  return U.length
    ? `<p class="call"><b>Call first.</b> We haven't confirmed they carry ${U.length > 3 ? "these" : and(U)}. <a href="${maps1(s)}" target="_blank" rel="noopener">Find their number</a></p>`
    : "";
}
function outClick(d) {
  if (d.nohave !== undefined) {
    const s = SITES[d.nohave],
      L = RES.plan
        ? theList().filter(
            (it, x) => it.l != null && RES.sites[RES.plan.where[x]] === s && !S.out[bkey(it, s)],
          )
        : [];
    if (L.length === 1) markOut(L[0], s);
    else if (L.length)
      sheet(
        `<h2>What didn't they have?</h2><p>We won't send you to ${esc(s.n)} for it again.</p>${L.map((it) => `<button class="go alt" data-out1="${it.id}" data-at="${d.nohave}">${esc(it.n)}</button>`).join("")}<button class="link" data-shut style="width:100%">Cancel</button>`,
      );
  } else if (d.out1 !== undefined) {
    shut();
    markOut(BASE_(d.out1), SITES[d.at]);
  } else if (d.unout !== undefined) {
    delete S.out[d.unout];
    tkey = "";
    draw();
  } else return false;
  return true;
}
const BASE_ = (id) => items().find((i) => i.id == id);
function markOut(it, s) {
  const k = bkey(it, s),
    h = S.has[k],
    g = S.got[it.id];
  S.out[k] = Date.now();
  if (S.live) (S.live.miss ??= {})[k] = 1;
  delete S.has[k];
  delete S.got[it.id];
  tkey = "";
  draw();
  say(S.live ? `${short(it.id)} stays on your list` : `OK, we'll get ${short(it.id)} somewhere else`, () => {
    delete S.out[k];
    if (h) S.has[k] = h;
    if (g) S.got[it.id] = g;
    tkey = "";
    draw();
  });
}
const drawOut = () => {
  const A = Object.keys(S.out)
    .map((k) => {
      const [, ad, tn, id] = k.split("|"),
        s = SITES.find((s) => s.c === 7 && s.ad === ad && s.tn === tn);
      return s && BASE[id]
        ? `<div class="r"><span>${esc(short(id))}<small>Not at ${esc(s.n)}, ${esc(tn)}</small></span><button class="link" data-unout="${esc(k)}">Undo</button></div>`
        : "";
    })
    .join("");
  $("outs").innerHTML = A;
  $("outh").hidden = !A;
};
