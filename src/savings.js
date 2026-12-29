/* money saved: the same list, bought the usual way, minus what this trip cost */
const usual = () =>
  S.usual ??
  [...SITES].filter((s) => s.c !== 7 && S.use[s.c]).sort((a, b) => miles(home(), a) - miles(home(), b))[0]
    ?.c ??
  2;
function versus(R, L) {
  const p = R.plan,
    c = usual(),
    u = SITES.filter((s) => s.c === c).sort((a, b) => extra(a) - extra(b))[0],
    sites = [u, ...p.route.map((j) => R.sites[j]).filter((s) => s.c === 7 || s.c === 9)],
    need = sites.flatMap((s, i) => (s.c === 9 ? [[i]] : []));
  // an item the usual store doesn't carry counts as no savings, not as a win
  const P = L.map((i, x) =>
    sites.map((s) => {
      const v = price(i, s.c, s);
      return v ? v.v * i.k * qty(i) * tax(i) : s === u && i.l == null ? R.P[x][p.where[x]] : null;
    }),
  );
  const b = solve(P, sites, home(), { ...S, time: 0.01, need, each: sites.map(stayMin) }, finish()).plan;
  return { saved: b ? cost(b) - cost(p) : 0, mins: b ? b.mins - p.mins : 0, at: ST[c], tn: u.tn };
}
let doneKey = "";
function finished(R) {
  let L = theList();
  if (!R?.plan || (!L.length && !R.E.length)) return;
  const M = missedIn(R, L);
  LEFT = M.map((i) => i.id);
  if (M.length) {
    R = without(R, L, M);
    L = L.filter((i) => !M.includes(i));
    if (!L.length && !R.E.length) {
      tkey = "";
      return say(`${short(LEFT[0])} is still on your list`);
    }
  }
  const key = JSON.stringify([S.on, S.q, S.errs, new Date().toDateString()]);
  if (key === doneKey) return;
  doneKey = key;
  const v = L.length
      ? versus(R, L)
      : {
          saved: 0,
          mins:
            R.plan.route.reduce(
              (t, j) => t + mins(home(), R.sites[j]) + mins(R.sites[j], home()) + stayMin(R.sites[j]),
              0,
            ) - R.plan.mins,
          solo: 1,
        },
    t = {
      t: Date.now(),
      saved: Math.round(v.saved * 100) / 100,
      spent: Math.round(cost(R.plan) * 100) / 100,
      mins: Math.round(v.mins),
      n: L.length,
      e: R.E.length,
      at: [...new Set(R.plan.route.map((j) => R.sites[j].n))],
      vs: v.at,
      it: Object.fromEntries(L.map((i) => [i.id, qty(i)])),
    };
  S.trips.unshift(t);
  save();
  const y = S.name ? ", " + esc(S.name) : "",
    win = t.saved >= 0.5;
  sheet(
    `<div class="cheer"><h2>Nice trip${y}!</h2><b>${win ? usd(t.saved) : t.mins > 0 ? t.mins + " min" : "Done"}</b><p>${win ? `saved, compared with buying this list at ${esc(v.at)} in ${esc(v.tn)}.` : t.mins > 0 ? (v.solo ? "saved, compared with going out for each errand separately." : `saved, compared with a trip to ${esc(v.at)} in ${esc(v.tn)}.`) : v.solo ? "That's one less thing to think about." : `This one cost about the same as ${esc(v.at)}, so there's nothing to add.`}</p></div><button class="go blue" id="newlist">Start a new list</button>${L.length ? `<button class="go alt" data-rc>Snap my receipt</button>` : ""}<button class="link" data-go="saved" data-shut2 style="width:100%">See what I've saved</button><button class="link" id="untrip" style="width:100%">Don't count this trip</button>`,
  );
}
const inMonth = (t, d) => {
    const x = new Date(t.t);
    return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear();
  },
  cash = (x) => (x < 0 ? "-" : "") + usd(Math.abs(x));
let YR = 0;
function drawSaved() {
  const n = new Date(),
    M = S.trips.filter((t) => inMonth(t, n)),
    sum = M.reduce((a, t) => a + t.saved, 0),
    mn = M.reduce((a, t) => a + Math.max(0, t.mins), 0),
    mo = n.toLocaleString("en-US", { month: "long" });
  $("sbig").textContent = cash(sum);
  $("ssub").textContent = M.length
    ? `in ${mo}, over ${M.length} trip${M.length > 1 ? "s" : ""}${mn >= 1 ? `, plus ${mn} minutes` : ""}`
    : `Finish a trip and your ${mo} savings show up here.`;
  const real = Object.keys(S.paid).length;
  $("rcopen").firstChild.innerHTML = real
    ? `<b>Snap another receipt</b>${real} real price${real > 1 ? "s" : ""} so far`
    : "<b>Snap a receipt</b>Swap estimates for what you really paid";
  $("sharep").hidden = !shareable().length;
  const L = theList(),
    R = L.length ? planAll() : null,
    v = R?.plan ? versus(R, L) : null;
  $("snext").hidden = !(v && v.saved >= 0.5);
  if (v)
    $("snext").firstChild.innerHTML =
      `<b>Your next trip could save ${usd(Math.max(0, v.saved))}</b>That's the list you have now, against ${esc(v.at)}.`;
  const Y = [...new Set([n.getFullYear(), ...S.trips.map((t) => new Date(t.t).getFullYear())])].sort(),
    yr = (YR = Math.min(Y.at(-1), Math.max(Y[0], YR || n.getFullYear()))),
    now = yr === n.getFullYear();
  const B = Array.from({ length: 12 }, (_, k) => {
      const d = new Date(yr, k, 1),
        T = S.trips.filter((t) => inMonth(t, d));
      return {
        k,
        d,
        c: T.length,
        v: T.reduce((a, t) => a + t.saved, 0),
        m: T.reduce((a, t) => a + Math.max(0, t.mins), 0),
      };
    }),
    tot = B.reduce((a, b) => a + b.v, 0),
    cnt = B.reduce((a, b) => a + b.c, 0),
    mx = Math.max(1, ...B.map((b) => b.v)),
    mt = B.reduce((a, b) => a + b.m, 0);
  $("syear").hidden = !S.trips.length;
  $("syear").innerHTML =
    `<div class="yh"><h2>${now ? yr + " so far" : yr}</h2>${Y.length > 1 ? `<span class="pm"><button data-yr="-1" id="yrb" aria-label="Year before"${yr === Y[0] ? " disabled" : ""}>‹</button><button data-yr="1" id="yrn" aria-label="Year after"${yr === Y.at(-1) ? " disabled" : ""}>›</button></span>` : ""}</div><b class="ytot">${cash(tot)}</b><p>${cnt ? `saved over ${cnt} trip${cnt > 1 ? "s" : ""}${mt >= 60 ? `, plus ${Math.round(mt / 60)} hour${mt >= 90 ? "s" : ""}` : mt >= 1 ? `, plus ${Math.round(mt)} minutes` : ""}` : "No trips this year yet."}</p><div class="yb" aria-hidden="true">${B.map((b) => `<div${now && b.k === n.getMonth() ? ' class="now"' : ""}><i style="height:${Math.max(b.c ? 4 : 2, (b.v / mx) * 70)}px"></i><span>${"JFMAMJJASOND"[b.k]}</span></div>`).join("")}</div>${B.filter(
      (b) => b.c,
    )
      .reverse()
      .map(
        (b) =>
          `<div class="yr"><span>${b.d.toLocaleString("en-US", { month: "long" })}<small>${b.c} trip${b.c > 1 ? "s" : ""}</small></span><b${b.v >= 0 ? ' class="up"' : ""}>${cash(b.v)}</b></div>`,
      )
      .join("")}`;
  $("susual").innerHTML = CH.map(
    (c) => `<option value="${c}"${c === usual() ? " selected" : ""}>${ST[c]}</option>`,
  ).join("");
  $("strips").innerHTML = S.trips.length
    ? "<h2>Trips</h2>" +
      S.trips
        .slice(0, 30)
        .map((t) => {
          const d = new Date(t.t);
          return `<div class="place"><span><b>${esc(t.at.join(", "))}</b><small>${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${[t.n && `${t.n} item${t.n > 1 ? "s" : ""}`, t.e && `${t.e} errand${t.e > 1 ? "s" : ""}`].filter(Boolean).join(", ")}, ${t.n ? "spent about" : "gas"} ${usd(t.spent)}</small></span><em${t.saved >= 0 ? ' class="up"' : ""}>${t.n ? `${t.saved >= 0 ? "+" : ""}${cash(t.saved)}` : t.mins > 0 ? t.mins + " min" : ""}</em><button class="x2" data-untrip="${t.t}" aria-label="Remove this trip">${svg('<path d="M7 7l10 10M17 7L7 17"/>')}</button></div>`;
        })
        .join("")
    : "";
}
