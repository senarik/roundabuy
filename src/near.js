/* near you */
const NM = new Chart($("nmap"), {
  move: 1,
  pad: [80, 60],
  tap: ([x, y]) => {
    let b = null,
      d = 26;
    for (const p of NM.pins) {
      const q = NM.px(p),
        e = Math.hypot(q[0] - x, q[1] - y);
      if (e < d) {
        d = e;
        b = p;
      }
    }
    if (b) {
      picked = b.src;
      drawNear();
    }
  },
});
const TM = new Chart($("tmap"), { pad: [90, 70] });
const PM = new Chart($("pmap"), {
  move: 1,
  onmove: () => ($("pname").textContent = "Near " + town(PM.center)),
});
const nice = (a, b) => {
  const m = miles(a, b),
    t = Math.max(1, Math.round(mins(a, b)));
  return `${m < 10 ? m.toFixed(1) : Math.round(m)} mi, ${t} min`;
};
const nearPool = () =>
  kind === 3
    ? FOOD
    : kind === 2
      ? PLACE.filter((s) => s.k === "gs")
      : SITES.filter((s) => (kind ? s.c === 7 : s.c !== 7));
function drawNear(fit) {
  $("nwhere").textContent = label(S.from);
  $("kinds").innerHTML = ["Groceries", "Liquor", "Gas", "Takeout"]
    .map((k, i) => `<button data-kind="${i}" id="kd${i}" aria-pressed="${kind === i}">${k}</button>`)
    .join("");
  const gas = kind === 2,
    pool = nearPool(),
    A = pool.map((s) => ({ s, m: miles(home(), s) })).sort((a, b) => a.m - b.m),
    top = A.slice(0, 12);
  if (picked && !top.some((x) => x.s === picked) && pool.includes(picked)) top.unshift({ s: picked });
  if (picked) top.sort((a, b) => (b.s === picked) - (a.s === picked));
  NM.me = home();
  NM.acc = S.from.acc;
  NM.pulse = S.from.k === "gps";
  NM.pins = pool.map((s) => ({
    0: s[0],
    1: s[1],
    length: 2,
    col: kind === 3 ? "#e5532d" : COL[s.c],
    on: s === picked,
    src: s,
  }));
  if (fit) NM.fit([home(), ...A.slice(0, kind === 1 ? 5 : 6).map((x) => x.s)]);
  else if (picked) NM.fit([home(), picked]);
  NM.go();
  $("nlist").innerHTML =
    (gas
      ? `<button class="nudge" data-gasw style="margin:8px 0 6px"><span><b>Saw a cheaper price?</b>Check if it's worth the drive</span>${CHEV}</button>`
      : "") +
    top
      .map(
        ({ s }) =>
          `<button class="place" data-site="${pool.indexOf(s)}"><span class="dot" style="--c:${kind === 3 ? "#e5532d" : COL[s.c]};flex:none">${kind > 1 ? esc(s.n[0]) : MONO[s.c]}</span><span><b>${esc(s.n)}</b><small>${s.ad ? esc(s.ad + ", " + s.tn) : "In " + town([s[0], s[1]])}</small>${kind === 3 ? "" : `<small>${gas ? openLine(s) : S.avoid[sid(s)] || (s.c !== 7 && !S.use[s.c]) ? "You skip this store" : openLine(s)}${BOTTLE[s.n] ? ", posts prices online" : ""}</small>`}</span><em>${nice(home(), s).replace(", ", "<br>")}</em></button>`,
      )
      .join("");
}
