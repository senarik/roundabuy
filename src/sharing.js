/* sharing prices: they travel inside the link itself, so there's no account and no server */
const LIVE = "https://senarik.github.io/roundabuy/",
  DAY0 = Date.UTC(2026, 0, 1);
const shareable = () =>
  Object.entries(S.paid)
    .filter(([k, t]) => {
      const [id, c] = k.split("_");
      return +id < BASE.length && BASE[id].l == null && S.edit[k] > 0 && Date.now() - t < 60 * 864e5;
    })
    .map(([k, t]) => {
      const [id, c] = k.split("_");
      return [+id, +c, S.edit[k], Math.floor((t - DAY0) / 864e5)];
    });
function makeLink() {
  return (
    LIVE +
    "#p=" +
    btoa(JSON.stringify(shareable())).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  );
}
function readLink(t) {
  const m = String(t).match(/#p=([\w-]{4,6000})/);
  if (!m) return null;
  try {
    const A = JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))),
      today = Math.floor((Date.now() - DAY0) / 864e5),
      all = items();
    if (!Array.isArray(A)) return null;
    return A.slice(0, 300).filter(
      (a) =>
        Array.isArray(a) &&
        a.length === 4 &&
        a.every(Number.isFinite) &&
        Number.isInteger(a[0]) &&
        BASE[a[0]] &&
        BASE[a[0]].l == null &&
        CH.includes(a[1]) &&
        a[3] <= today + 1 &&
        a[3] > today - 60 &&
        ((l) => l && a[2] > l.v * 0.45 && a[2] < l.v * 3)(price(all[a[0]], a[1]) || low(all[a[0]])),
    );
  } catch {
    return null;
  }
}
let GOT = null;
function gotSheet(A) {
  GOT = A.filter((a) => !(S.paid[a[0] + "_" + a[1]] >= DAY0 + a[3] * 864e5));
  if (!A.length)
    return sheet(
      `<h2>That link has no usable prices</h2><p>They may be over 60 days old. Ask for a fresh link.</p><button class="go" data-shut>OK</button>`,
    );
  if (!GOT.length) {
    return sheet(
      `<h2>You're up to date</h2><p>You already have prices as new as these.</p><button class="go" data-shut>Done</button>`,
    );
  }
  const stores = [...new Set(GOT.map((a) => a[1]))];
  sheet(
    `<h2>Someone shared ${GOT.length} price${GOT.length > 1 ? "s" : ""}</h2><p>From their receipts at ${stores.map((c) => esc(ST[c])).join(", ")}. We can't check them, so only add prices from people you trust.</p>${GOT.slice(
      0,
      8,
    )
      .map(
        (a) =>
          `<div class="r"><span>${esc(BASE[a[0]].n)}<small>${esc(ST[a[1]])}, ${new Date(DAY0 + (a[3] + 0.7) * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small></span><b>${usd(a[2] * BASE[a[0]].k)}</b></div>`,
      )
      .join(
        "",
      )}${GOT.length > 8 ? `<p class="note">And ${GOT.length - 8} more.</p>` : ""}<button class="go blue" id="usegot" style="margin-top:18px">Use these prices</button><button class="link" data-shut style="width:100%">No thanks</button>`,
  );
}
function takeLink() {
  const A = readLink(location.hash);
  if (!location.hash.startsWith("#p=")) return;
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch {}
  gotSheet(A || []);
}
function newClick(d, id) {
  if (d.etab !== undefined) {
    S.etab = +d.etab;
    draw();
  } else if (d.wb) {
    const k = wk();
    k.bud = Math.min(300, Math.max(10, k.bud + +d.wb * (k.bud + (d.wb < 0 ? -1 : 0) >= 100 ? 10 : 5)));
    draw();
  } else if (d.wd) {
    const k = wk();
    k.n = Math.min(7, Math.max(1, k.n + +d.wd));
    draw();
  } else if (d.swap !== undefined) swapDish(+d.swap);
  else if (d.dish2 !== undefined) dishSheet(+d.dish2);
  else if (d.love !== undefined) {
    const i = +d.love,
      k = wk();
    k.love = k.love.includes(i) ? k.love.filter((x) => x !== i) : [...k.love, i];
    shut();
    draw();
  } else if (d.never !== undefined) {
    const i = +d.never,
      k = wk();
    k.no = [...new Set([...k.no, i])];
    k.love = k.love.filter((x) => x !== i);
    k.keep = k.keep.filter((x) => x !== i);
    shut();
    draw();
    say(`No more ${/^[A-Z]{2}/.test(DISH[i].n) ? DISH[i].n : DISH[i].n.toLowerCase()}`, () => {
      k.no = k.no.filter((x) => x !== i);
      draw();
    });
  } else if (id === "wback") {
    wk().no = [];
    draw();
  } else if (id === "wnew") {
    const ds = WEEK.win.ds;
    let r = weekPlan(
      [],
      ds.filter((x) => !wk().love.includes(x)),
    );
    if (!r.win) return (say(`These are the only ones that fit $${wk().bud}`), true);
    wk().keep = r.win.ds;
    draw();
  } else if (id === "wgo") {
    const w = WEEK.win,
      was = JSON.stringify([S.on, S.q, S.mode]),
      had = Object.keys(S.on).length;
    S.on = {};
    S.q = {};
    for (const i in w.cnt) {
      S.on[i] = 1;
      S.q[i] = w.cnt[i];
    }
    wk().keep = w.ds;
    S.mode = WEEK.mode;
    S.got = {};
    S.live = null;
    tkey = "";
    go("trip");
    if (had)
      say("This replaced your old list", () => {
        [S.on, S.q, S.mode] = JSON.parse(was);
        tkey = "";
        draw();
      });
  } else if (d.low !== undefined) {
    const E = S.trips.find((t) => t.it?.[d.low]);
    S.on[d.low] = 1;
    if (E) S.q[d.low] = E.it[d.low];
    draw();
  } else if (id === "lowno") {
    const L = runningLow(),
      w = { ...S.nap };
    for (const { i, r } of L) S.nap[i.id] = Date.now() + Math.max(2, r.every * 0.35) * 864e5;
    draw();
    say("We'll check again later", () => {
      S.nap = w;
      draw();
    });
  } else if (id === "deals") dealSheet();
  else if (id === "rcopen" || id === "rcagain" || d.rc !== undefined) rcSheet();
  else if (id === "sharep") {
    const u = makeLink(),
      n = shareable().length;
    if (navigator.share)
      navigator
        .share({
          title: "Grocery prices from Roundabuy",
          text: `${n} grocery prices from my receipts`,
          url: u,
        })
        .catch(() => {});
    else
      (navigator.clipboard?.writeText(u) || Promise.reject()).then(
        () => say("Link copied"),
        () =>
          sheet(
            `<h2>Share your prices</h2><p>Copy this link and send it to a friend.</p><textarea class="f" style="height:120px;padding:14px" readonly aria-label="Link">${esc(u)}</textarea><button class="go" data-shut>Done</button>`,
          ),
      );
  } else if (id === "usegot") {
    const was = JSON.stringify(S);
    for (const a of GOT) {
      const k = a[0] + "_" + a[1];
      S.edit[k] = a[2];
      S.paid[k] = DAY0 + a[3] * 864e5;
    }
    shopKey = "";
    shut();
    draw();
    say(`${GOT.length} price${GOT.length > 1 ? "s" : ""} added`, () => {
      S = JSON.parse(was);
      shopKey = "";
      draw();
    });
  } else return false;
  return true;
}
