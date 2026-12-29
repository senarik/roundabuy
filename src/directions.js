/* starting the trip in a maps app */
function mapsSheet(stops, name, trip) {
  const at = (p) => p[0].toFixed(5) + "," + p[1].toFixed(5),
    end = trip && S.to ? [{ at: S.to.at }] : [],
    all = [...stops, ...end];
  const G = all.map((s) => encodeURIComponent(s.ad ? `${s.n}, ${s.ad}, ${s.tn}, NY` : at(s.at))),
    A = all.map((s) => encodeURIComponent(s.ad ? `${s.ad}, ${s.tn}, NY` : at(s.at)));
  const g =
      "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" +
      G.at(-1) +
      (G.length > 1 ? "&waypoints=" + G.slice(0, -1).join("%7C") : ""),
    a =
      "https://maps.apple.com/directions?mode=driving&destination=" +
      A.at(-1) +
      A.slice(0, -1)
        .map((x) => "&waypoint=" + x)
        .join("");
  const link = (u, n, c) =>
      `<a class="go ${c}" href="${u}" target="_blank" rel="noopener"${trip ? " data-live" : ""}>${n}</a>`,
    droid = /Android/i.test(navigator.userAgent),
    q = ["Open in Apple Maps", "Open in Google Maps"],
    u = [a, g],
    o = droid ? [1, 0] : [0, 1];
  sheet(
    `<h2>Start your trip</h2><p>${esc(name)}${end.length ? ", ending at " + esc(label(S.to)) : ""}. Directions begin wherever you are.</p>${link(u[o[0]], q[o[0]], "blue")}${link(u[o[1]], q[o[1]], "alt")}${trip ? `<p style="margin:14px 0 0;font-size:14px;text-align:center">Come back here when you park. Your list opens at the store you're at.</p>` : ""}<button class="link" data-shut style="width:100%;margin-top:4px">Not yet</button>`,
  );
}
