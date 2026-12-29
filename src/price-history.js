/* cheap right now: government price history, with a forecast only where past years were reliable */
const PH2 = SEASON,
  ASOF = new Date(2026, 10, 1);
function priceCalls() {
  return Object.entries(PH2.h).map(([id, h]) => {
    const v = h.filter((x) => x),
      cur = h.at(-1),
      avg = v.reduce((a, b) => a + b, 0) / v.length,
      f = PH2.s[id]?.[new Date().getMonth()] ?? 0;
    return {
      id: +id,
      h,
      off: cur / avg - 1,
      f: Math.abs(f) >= 0.04 ? f : 0,
      it: items().find((i) => i.id == id),
    };
  });
}
const spark = (h) => {
  const v = h.filter((x) => x),
    a = Math.min(...v),
    b = Math.max(...v),
    y = (x) => 25 - ((x - a) / (b - a || 1)) * 21;
  return `<svg class="spark" viewBox="0 0 74 29" aria-hidden="true"><path d="${h.map((x, i) => (x ? `${h[i - 1] ? "L" : "M"}${2 + i * 2},${y(x).toFixed(1)}` : "")).join("")}"/><circle cx="72" cy="${y(h.at(-1)).toFixed(1)}" r="2.600"/></svg>`;
};
function dealSheet() {
  const C = priceCalls(),
    pct = (x) => Math.round(Math.abs(x) * 100) + "%",
    inM = new Date(new Date().getFullYear(), new Date().getMonth() + 3, 1).toLocaleString("en-US", {
      month: "long",
    });
  const row = (c) =>
    `<div class="place"><span><b>${esc(c.it.n.replace(/,.*/, ""))}</b><small>${c.f ? (c.f < 0 ? `Usually about ${pct(c.f)} cheaper by ${inM}` : `Usually about ${pct(c.f)} more by ${inM}`) : c.off < 0 ? `${pct(c.off)} under its 3-year average` : `${pct(c.off)} over its 3-year average`}</small></span>${spark(c.h)}</div>`;
  const wait = C.filter((c) => c.f < 0),
    buy = C.filter((c) => c.f > 0 || (!c.f && c.off <= -0.06)).sort((a, b) => a.off - b.off),
    high = C.filter((c) => !c.f && c.off >= 0.08).sort((a, b) => b.off - a.off),
    sec = (t, A) => (A.length ? `<h3 class="h3">${t}</h3>${A.map(row).join("")}` : "");
  sheet(
    `<h2>Buy now or wait?</h2><p>National prices over the last 3 years, through November 2026.</p>${sec("Low right now", buy)}${sec("Wait if you can", wait)}${sec("High right now", high)}<p class="note" style="margin-top:16px">Only strawberries and potatoes get a forecast. We tested 14 foods on past years, and those were the only two that moved predictably enough. Low or high doesn't mean a price will turn around.</p><button class="go" data-shut>Done</button>`,
  );
}
