function drawMore() {
  $("sname").value = S.name;
  $("skips").innerHTML = Object.entries(S.avoid)
    .map(
      ([k, n]) =>
        `<div class="r"><span>${esc(n)}<small>${esc(k.split("|").slice(1).join(", "))}</small></span><button class="link" data-unskip="${esc(k)}">Allow</button></div>`,
    )
    .join("");
  $("skiph").hidden = !Object.keys(S.avoid).length;
  drawOut();
  for (const k of ["mpg", "gas", "stop", "wait"]) $(k).value = S[k];
  $("ph").textContent = S.home ? S.home.addr || "Near " + town(S.home.at) : "Add";
  $("pw").textContent = S.work ? "Saved near " + town(S.work.at) : "Add";
  $("stores").innerHTML =
    CH.map(
      (j) =>
        `<label class="r"><span>${ST[j]}<small>${DATA.S.filter((x) => x[0] === j).length} in Suffolk${CLUB(j) ? ", bulk packs, needs a membership" : ""}</small></span><input class="sw" type="checkbox" role="switch" id="use-${j}" data-use="${j}"${S.use[j] ? " checked" : ""}></label>`,
    ).join("") +
    `<label class="r"><span>Guess more Trader Joe's prices<small>For basics it didn't list</small></span><input class="sw" type="checkbox" role="switch" id="est"${S.est ? " checked" : ""}></label>`;
  $("plist").innerHTML = items()
    .filter((i) => i.l == null)
    .sort((a, b) => a.n.localeCompare(b.n))
    .map(
      (i) =>
        `<button class="r" id="e-${i.id}" data-edit="${i.id}"><span>${esc(i.n)}</span><small>per ${i.u}</small></button>`,
    )
    .join("");
}
function draw(fit) {
  save();
  document.documentElement.dataset.look = S.look;
  for (const b of $("look").children) b.setAttribute("aria-pressed", b.dataset.look === S.look);
  const id = document.activeElement?.id;
  for (const v of VIEWS) {
    $("v-" + v).hidden = v !== view;
    if ($("tb-" + v))
      v === view
        ? $("tb-" + v).setAttribute("aria-current", "page")
        : $("tb-" + v).removeAttribute("aria-current");
  }
  $("tabs").hidden = view === "trip";
  $("tbn").textContent = S.name || "You";
  $("tbi").innerHTML = S.name ? `<span class="av">${esc([...S.name][0].toUpperCase())}</span>` : ME;
  $("tb-more").setAttribute("aria-label", S.name ? `Settings for ${S.name}` : "Your settings");
  ({
    list: drawList,
    near: () => drawNear(fit),
    eat: drawEat,
    saved: drawSaved,
    trip: drawTrip,
    more: drawMore,
  })[view]();
  if (id && document.activeElement?.id !== id) $(id)?.focus({ preventScroll: true });
}
function show(v) {
  view = v;
  $("toast").hidden = true;
  if (v === "trip") {
    tkey = "";
    money = 0;
    TM.shown = 0;
  }
  if (v === "near") {
    picked = null;
    NM.shown = 0;
  }
  draw(true);
  scrollTo(0, 0);
  if (v === "trip" && S.live) track(true);
}
function go(v) {
  if (v === view) return;
  show(v);
  try {
    location.hash = v;
  } catch {}
}
const sheet = (h) => {
    $("sheet").innerHTML = h;
    if (!$("sheet").open) $("sheet").showModal();
    $("sheet").scrollTop = 0;
  },
  shut = () => {
    S.met = true;
    save();
    $("sheet").close();
  };
function addSheet() {
  sheet(
    `<form id="addf"><h2>Add something</h2><p>Enter one price you know. The other stores get estimated from it.</p><input class="f" id="an" placeholder="Peanut butter" aria-label="Item" maxlength="40" value="${esc(term)}" required><input class="f" id="ap" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Price" aria-label="Price" required><select class="f" id="as" aria-label="Store">${CH.map((i) => `<option value="${i}">at ${ST[i]}</option>`).join("")}</select><button class="go">Add to list</button></form>`,
  );
}
function editSheet(id) {
  const it = items().find((i) => i.id == id);
  if (!it) return;
  sheet(
    `<h2>${esc(it.n)}</h2><p>Price per ${it.u}, before tax. Leave blank if a store doesn't sell it.</p>${CH.map(
      (j) => {
        const p = price(it, j);
        return `<label class="r">${ST[j]}<input class="num" id="c-${j}" type="number" inputmode="decimal" min="0" step="0.01" data-cell="${it.id}_${j}" ${p?.est ? `placeholder="~${p.v.toFixed(2)}"` : p ? `value="${p.v.toFixed(2)}"` : ""}></label>`;
      },
    ).join(
      "",
    )}<button class="go" data-shut>Done</button><button class="link" style="width:100%;margin-top:6px" data-reset="${it.id}">${it.own ? "Remove this item" : "Use the original prices"}</button>`,
  );
}
function cmpSheet() {
  const t = S.mode === 2,
    v = (r) => (t ? r.mins : cost(r)),
    a = [...RES.single].sort(
      (x, y) => x.missing - y.missing || (S.mode === 1 ? x.total - y.total : v(x) - v(y)),
    ),
    m = Math.max(...a.filter((r) => !r.missing).map(v), 1);
  sheet(
    `<h2>One store only</h2><p>Groceries and gas, and how long each trip takes.</p>${a
      .map((r, i) => {
        const s = RES.sites[r.route[0]];
        return `<div class="bar${!i && !r.missing ? " best" : ""}" style="--c:${COL[s.c]}"><div><span>${esc(s.n)}, ${esc(s.tn)}</span><span>${r.missing ? "missing " + r.missing : usd(cost(r)) + ", " + Math.round(r.mins) + " min"}</span></div>${r.missing ? "" : `<i style="width:${(v(r) / m) * 100}%"></i>`}</div>`;
      })
      .join("")}<button class="go" data-shut>Done</button>`,
  );
}

let PINNAME = "";
function whenSheet() {
  const n = new Date(),
    p = (x) => String(x).padStart(2, "0"),
    d = S.when > +n ? new Date(S.when) : n,
    iso = (x) => `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`,
    m = new Date(+n + 864e5);
  m.setHours(10, 0, 0, 0);
  sheet(
    `<h2>When are you leaving?</h2><p>We only pick stores that will still be open when you get there.</p><button class="go blue" data-at="0">Right now</button><button class="go alt" data-at="${+m}">Tomorrow at 10 AM</button><form id="whenf"><div style="display:flex;gap:10px;margin-top:18px"><input class="f" type="date" id="wd" aria-label="Day" min="${iso(n)}" max="${iso(new Date(+n + 13 * 864e5))}" value="${iso(d)}" required><input class="f" type="time" id="wt" aria-label="Time" value="${p(d.getHours())}:${p(d.getMinutes())}" required></div><button class="go alt" style="margin-top:0">Use this time</button></form>`,
  );
}
document.addEventListener("click", (e) => {
  if (e.target === $("sheet")) return shut();
  if (e.target.closest("a[data-live]")) {
    S.live = { k: rkey(ROUTE), i: S.live?.i || 0, at: false, t: S.live?.t || +depart() };
    shut();
    track(true);
    draw();
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    id = b.id;
  if (d.shut2 !== undefined) shut();
  if (
    errClick(d, id) ||
    kitClick(d, id, b) ||
    openClick(d, id) ||
    (d.look && b.closest("#look") && (setLook(d.look), 1)) ||
    outClick(d) ||
    gasClick(d, id)
  )
    return;
  if (newClick(d, id)) {
    if (d.go) go(d.go);
    return;
  }
  if (id === "hnext") {
    if (hi === 0) S.name = $("hname").value.trim();
    hiMsg = "";
    hello(hi + 1);
  } else if (id === "hback") hello(hi - 1);
  else if (id === "hloc") locate();
  else if (id === "hpin") {
    end = "home";
    pinMap();
  } else if (d.hu !== undefined) {
    S.usual = S.usual === +d.hu ? null : +d.hu;
    hello(2);
  } else if (d.hn !== undefined) {
    S.use[d.hn] = S.use[d.hn] ? 0 : 1;
    hello(3);
  } else if (d.found !== undefined) {
    const p = FOUND[d.found];
    if (!p.exact) {
      PINNAME = p.n;
      return pinMap(p.at);
    }
    hi >= 0 ? hiHome({ ...p, addr: p.n }) : setPlace(p);
  } else if (d.find !== undefined) {
    const t = pq.trim();
    $("pl").innerHTML = "<p style='padding:14px 0'>Looking…</p>";
    lookUp(t).then((A) => {
      if ($("pl") && pq.trim() === t) $("pl").innerHTML = foundRows(A);
    });
  } else if (d.skip !== undefined) {
    const s = SITES[d.skip],
      n = s.c === 7 ? "" : ST[s.c];
    sheet(
      `<h2>Skip ${esc(s.n)}?</h2><p>You can bring it back any time in Settings.</p><button class="go" data-skip1="${d.skip}">${n ? `Just the ${esc(s.tn)} one` : "Never send me here"}</button>${n ? `<button class="go alt" data-skipall="${s.c}">Every ${esc(n)}</button>` : ""}<button class="link" data-shut style="width:100%">Cancel</button>`,
    );
  } else if (d.skip1 !== undefined) {
    const s = SITES[d.skip1],
      k = sid(s);
    S.avoid[k] = s.n;
    tkey = "";
    shut();
    draw();
    say(`We'll skip ${s.n} in ${s.tn}`, () => {
      delete S.avoid[k];
      tkey = "";
      draw();
    });
  } else if (d.skipall !== undefined) {
    const c = +d.skipall;
    S.use[c] = 0;
    tkey = "";
    shut();
    draw();
    say(`We'll skip every ${ST[c]}`, () => {
      S.use[c] = 1;
      tkey = "";
      draw();
    });
  } else if (d.unskip !== undefined) {
    delete S.avoid[d.unskip];
    draw();
  } else if (id === "when" || id === "later") whenSheet();
  else if (d.at !== undefined) {
    S.when = +d.at;
    tkey = "";
    if ($("sheet").open) shut();
    draw();
  } else if (d.clear !== undefined) clearTrip();
  else if (id === "newlist") {
    const q = S.q;
    S.on = {};
    S.q = {};
    for (const i of LEFT) {
      S.on[i] = 1;
      if (q[i]) S.q[i] = q[i];
    }
    S.got = {};
    S.errs = [];
    shut();
    go("list");
    draw();
    if (LEFT.length) say(`${LEFT.map(short).join(" and ")} still on your list`);
    LEFT = [];
  } else if (id === "untrip") {
    S.trips.shift();
    doneKey = "";
    shut();
    draw();
  } else if (d.untrip !== undefined) {
    const w = S.trips;
    S.trips = w.filter((t) => t.t != d.untrip);
    draw();
    say("Trip removed", () => {
      S.trips = w;
      draw();
    });
  } else if (id === "resetup") hello(0);
  else if (d.go) go(d.go);
  else if (d.place) placeSheet(d.place);
  else if (d.end2) placeSheet(d.end2);
  else if (d.save) placeSheet(d.save);
  else if (d.saved) setPlace({ ...S[d.saved] });
  else if (d.back !== undefined) {
    S.to = null;
    tkey = "";
    shut();
    draw(true);
  } else if (d.town) setPlace(TWN(d.town));
  else if (d.zip) {
    const z = DATA.Z.find((z) => z[0] === d.zip);
    setPlace({ k: "zip", n: z[1] + " " + z[0], at: [z[2], z[3]] });
  } else if (d.pin !== undefined) pinMap();
  else if (id === "nopin") {
    $("pin").close();
    PINNAME = "";
    if (hi < 0) placeSheet(end);
  } else if (id === "usepin") {
    const a = PM.center;
    $("pin").close();
    const m = "That spot is outside Suffolk County. Try one on the island.",
      nm = PINNAME;
    PINNAME = "";
    if (hi >= 0) {
      if (inside(a)) return hiHome({ at: a, addr: nm || undefined });
      hiMsg = m;
      return hello(1);
    }
    if (!inside(a)) return placeSheet(end, m);
    setPlace(nm ? { k: "addr", n: nm, at: a } : { k: "pin", n: "Pin near " + town(a), at: a });
  } else if (id === "locate") locate();
  else if (id === "recenter") {
    picked = null;
    drawNear(true);
  } else if (d.kind !== undefined) {
    kind = +d.kind;
    picked = null;
    drawNear(true);
  } else if (d.site !== undefined) {
    const s = nearPool()[d.site];
    if (kind === 2) {
      picked = s;
      drawNear();
      stationSheet(s);
    } else if (picked === s) mapsSheet([s], s.n);
    else {
      picked = s;
      drawNear();
      scrollTo({ top: 0, behavior: "smooth" });
      say("Tap it again for directions");
    }
  } else if (id === "plan") {
    S.got = {};
    S.live = null;
    go("trip");
  } else if (id === "start" && early()) {
    S.when = 0;
    tkey = "";
    draw();
  } else if (id === "start")
    mapsSheet(
      S.live ? ROUTE.slice(S.live.i) : ROUTE,
      ROUTE.slice(S.live?.i || 0)
        .map((s) => s.n)
        .join(", then "),
      1,
    );
  else if (d.next !== undefined) step();
  else if (d.end !== undefined) {
    S.live = null;
    track(false);
    TM.me = home();
    TM.pulse = false;
    TM.acc = 0;
    draw();
  } else if (id === "nudge") {
    S.etab = 0;
    go("eat");
  } else if (id === "alleat") allEat();
  else if (id === "edock") {
    const { t, win } = EATS;
    if (!win) return mapsSheet([t], t.n);
    const x = DISH[S.dish].x;
    S.on = {};
    for (const it of items())
      if (x[it.id]) {
        S.on[it.id] = 1;
        S.q[it.id] = Math.ceil((x[it.id] * S.ppl) / it.k - 1e-9);
      }
    S.got = {};
    S.live = null;
    go("trip");
  } else if (id === "eatclear") {
    S.eat = [];
    shut();
    draw();
  } else if (d.mode) {
    S.mode = +d.mode;
    draw();
  } else if (d.pp) {
    S.ppl = Math.min(12, Math.max(1, S.ppl + +d.pp));
    draw();
  } else if (d.dish !== undefined) {
    S.dish = +d.dish;
    draw();
  } else if (d.sub !== undefined)
    $("sec" + d.sub).scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
  else if (d.yr) {
    YR += +d.yr;
    draw();
  } else if (d.grp !== undefined) {
    const up = b.closest(".shelf");
    grp = grp === +d.grp ? -1 : +d.grp;
    draw();
    if (up) scrollTo(0, $("groups").offsetTop - 8);
    $("gr" + (grp < 0 ? 0 : grp)).scrollIntoView({ block: "nearest", inline: "center" });
  } else if (d.t !== undefined) {
    const it = items().find((i) => i.id == d.t);
    if (S.on[d.t]) S.q[d.t] = Math.min(40, qty(it) + 1);
    else if (
      !tryAdd(
        short2(it),
        () => {
          S.on[d.t] = 1;
        },
        whyShut(openCheck()(it) === "ok"),
      )
    )
      return;
    delete S.got[d.t];
    draw();
    fly(d.t);
  } else if (d.less !== undefined) {
    const it = items().find((i) => i.id == d.less),
      n = qty(it) - 1;
    if (n < 1) {
      delete S.on[d.less];
      delete S.q[d.less];
    } else S.q[d.less] = n;
    draw();
  } else if (id === "addbtn") addSheet();
  else if (id === "cmp") cmpSheet();
  else if (d.edit !== undefined) editSheet(d.edit);
  else if (d.shut !== undefined) shut();
  else if (d.reset !== undefined) {
    const was = JSON.stringify(S),
      own = S.own.some((o) => o.id === d.reset);
    for (const k in S.edit)
      if (k.startsWith(d.reset + "_")) {
        delete S.edit[k];
        delete S.paid[k];
      }
    if (own) {
      S.own = S.own.filter((o) => o.id !== d.reset);
      delete S.on[d.reset];
    }
    shut();
    draw();
    say(own ? "Item removed" : "Original prices are back", () => {
      S = JSON.parse(was);
      draw();
    });
  } else if (b.parentNode === $("toast")) {
    last?.();
    $("toast").hidden = true;
  }
});
document.addEventListener("change", (e) => {
  const t = e.target,
    d = t.dataset;
  if (t.id === "rcf") {
    if (t.files[0]) scan(t.files[0]);
    return;
  }
  if (d.got !== undefined) {
    t.checked ? (S.got[d.got] = 1) : delete S.got[d.got];
    if (S.live && BASE[d.got]?.l != null) {
      const s = ROUTE[+t.closest(".stop").id.slice(3)],
        k = s && bkey(BASE_(d.got), s);
      if (k) t.checked ? (S.has[k] = Date.now()) : delete S.has[k];
    }
    save();
    if (t.checked && [...t.closest(".stop").querySelectorAll("[data-got]")].every((x) => x.checked)) {
      if (S.live) step();
      else if ([...document.querySelectorAll("[data-got]")].every((x) => x.checked)) finished(RES);
    }
  } else if (t.id === "sname") {
    S.name = t.value.trim();
    draw();
  } else if (t.id === "gwx") {
    $("gwm").value = t.value;
    gasOut();
  } else if (t.id === "susual") {
    S.usual = +t.value;
    draw();
  } else if (d.use !== undefined) {
    S.use[d.use] = t.checked ? 1 : 0;
    draw();
  } else if (d.cell) {
    const v = parseFloat(t.value);
    S.edit[d.cell] = v > 0 ? v : null;
    delete S.paid[d.cell];
    draw();
  } else if (t.id === "est") {
    S.est = t.checked;
    draw();
  } else if (t.id === "food") {
    S.food = t.checked;
    draw();
  } else if (["mpg", "gas", "stop", "wait"].includes(t.id)) {
    const v = +t.value;
    if (v >= +t.min && v <= +t.max) S[t.id] = v;
    draw();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "kq") $("kb").innerHTML = kitBody(plain(t.value.trim()));
  else if (/^gw[thgm]$/.test(t.id)) gasOut();
  else if (t.id === "have") {
    S.have = +t.value;
    save();
    drawEat();
  } else if (t.id === "q") {
    term = plain(t.value.trim());
    if (term) grp = -1;
    drawList();
  } else if (t.id === "pq") {
    pq = t.value;
    placeList();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "pq")
    $("pl").querySelector("[data-zip],[data-town],[data-find]")?.click();
  if (e.key === "Enter" && e.target.id === "hname") $("hnext").click();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "hform") {
    const t = (hiText = $("haddr").value.trim());
    if (t.length < 4) return;
    $("haddr").blur();
    $("hl").innerHTML = "<p style='padding:14px 0'>Looking…</p>";
    lookUp(t).then((A) => {
      if (hi !== 1) return;
      $("hl").innerHTML = foundRows(A);
      $("hl").scrollIntoView({ block: "nearest" });
    });
    return;
  }
  if (e.target.id === "whenf") {
    const x = +new Date($("wd").value + "T" + $("wt").value);
    S.when = x > Date.now() ? x : 0;
    tkey = "";
    shut();
    draw();
    return;
  }
  if (e.target.id === "errf") {
    const t = $("errq").value.trim();
    if (t.length < 3) return;
    $("errq").blur();
    $("errl").innerHTML = "<p style='padding:14px 0'>Looking…</p>";
    lookUp(t).then((A) => {
      if (!$("errl")) return;
      FOUND = A || [];
      $("errl").innerHTML = !A
        ? `<p role="alert" style="padding:14px 0">Couldn't look that up here. Check your connection and try again.</p>`
        : !A.length
          ? `<p style="padding:14px 0">No match in Suffolk. Try the street and town.</p>`
          : A.map(
              (p, i) =>
                `<button class="place" data-errfound="${i}"><span><b>${esc(p.t || p.n)}</b><small>${esc(p.t ? p.n : p.exact ? "Exact address" : "Found the street, not the exact spot")}</small></span><em>${nice(home(), p.at).replace(", ", "<br>")}</em></button>`,
            ).join("");
    });
    return;
  }
  if (e.target.id === "rct") {
    const t = $("rctx").value,
      A = readLink(t);
    A ? gotSheet(A) : confirmReceipt(t);
    return;
  }
  if (e.target.id === "rcs") {
    saveReceipt();
    return;
  }
  if (e.target.id === "eatf") {
    S.eat.push({ n: $("en").value.trim(), p: +$("ep").value, m: +$("em").value });
    shut();
    draw();
    return;
  }
  if (e.target.id !== "addf") return;
  const n = $("an").value.trim(),
    p = +$("ap").value;
  if (!n || !(p > 0)) return;
  const id = "x" + Date.now().toString(36);
  S.own.push({ id, n, p, s: +$("as").value });
  S.on[id] = 1;
  term = $("q").value = "";
  grp = -1;
  shut();
  draw();
  $("tile-" + id)?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
});
$("hello").addEventListener("cancel", (e) => {
  e.preventDefault();
  if (hi > 0) hello(hi - 1);
});
$("sheet").addEventListener("cancel", () => {
  S.met = true;
  save();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    TM.go();
    NM.go();
    if (S.live && view === "trip") track(true);
    else if (S.from.k === "gps") locate(true);
  }
});
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", () => {
  TM.go();
  NM.go();
});
const VIEWS = ["list", "near", "eat", "saved", "trip", "more"],
  pick = () => {
    const h = location.hash.slice(1);
    return VIEWS.includes(h) ? h : null;
  };
addEventListener("hashchange", () => {
  if (location.hash.startsWith("#p=")) return S.setup && takeLink();
  const v = pick() || "list";
  if (v !== view) show(v);
});
document.fonts?.ready.then(() => {
  TM.go();
  NM.go();
});
const begin = () => {
  if (S.live?.t < Date.now() - 432e5) S.live = null;
  show(pick() || "list");
  if (!S.setup) hello(0);
  else takeLink();
  if (S.setup && S.from.k === "gps")
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") locate(true);
      })
      .catch(() => {});
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
hot?.ready
  ? hot.ready((d) => {
      load(d);
      begin();
    })
  : begin();
