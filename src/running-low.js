/* probably running low, learned from finished trips */
function runningLow() {
  const now = Date.now(),
    by = {};
  for (const t of S.trips) for (const id in t.it || {}) (by[id] = by[id] || []).push([t.t, t.it[id]]);
  return items()
    .filter((i) => by[i.id] && !S.on[i.id] && !(S.nap[i.id] > now))
    .map((i) => ({ i, r: runsOut(by[i.id]) }))
    .filter((x) => x.r && now > x.r.at - Math.max(1, x.r.every * 0.15) * 864e5 && now < x.r.at + 60 * 864e5)
    .sort((a, b) => (now - b.r.at) / b.r.every - (now - a.r.at) / a.r.every)
    .slice(0, 4);
}
function drawLow() {
  const L = runningLow();
  $("low").hidden = !L.length || grp >= 0 || !!term;
  if (!L.length) return;
  $("low").innerHTML =
    `<h2>Probably running low</h2><div class="lows">${L.map(({ i, r }) => `<button data-low="${i.id}"><span><b>${esc(i.n.replace(/,.*/, ""))}</b><small>every ${Math.round(r.every)} days</small></span><em>+</em></button>`).join("")}</div><button class="link" id="lowno">I still have ${L.length > 1 ? "these" : "some"}</button>`;
}
