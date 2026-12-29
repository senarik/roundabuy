/* trip */
let money = 0,
  mraf = 0,
  RES = null,
  ROUTE = [],
  tkey = "";
function count(to) {
  cancelAnimationFrame(mraf);
  if (calm.matches) {
    money = to;
    $("money").textContent = usd(to);
    return;
  }
  const a = money,
    s = performance.now();
  const f = (n) => {
    const t = Math.min(1, Math.max(0, (n - s) / 500)),
      e = 1 - (1 - t) ** 3;
    money = a + (to - a) * e;
    $("money").textContent = usd(money);
    if (t < 1) mraf = requestAnimationFrame(f);
  };
  mraf = requestAnimationFrame(f);
}
function drawTrip() {
  const L = theList(),
    E = S.errs,
    some = L.length || E.length,
    three = [0, 1, 2].map((m) => planAll(m));
  RES = three[S.mode];
  const plan = RES.plan,
    sites = RES.sites;
  $("twhere").textContent = label(S.from) + (S.to ? " to " + label(S.to) : " and back");
  $("ok").hidden = !plan;
  $("none").hidden = !!plan;
  $("clr0").hidden = !some;
  if (!plan) {
    tkey = "";
    ROUTE = [];
    TM.pins = [];
    TM.route = null;
    TM.end = S.to?.at;
    TM.me = home();
    TM.fit([home(), finish()]);
    const shutNow = some && planAll(1, null).plan,
      nx = shutNow && nextTime(L, amt, E),
      po = E.some((e) => e.k === "po") && (!depart().getDay() || holiday(depart()));
    $("nohead").textContent = !some
      ? "Your list is empty"
      : shutNow && po && holiday(depart()) !== "Christmas" && !errHours({ k: "po" }, depart())
        ? depart().getDay()
          ? "The post office is closed today"
          : "The post office is closed Sundays"
        : shutNow
          ? holiday(depart()) === "Christmas"
            ? "Stores are closed for Christmas"
            : depart().getHours() < 9
              ? "It's too early for this trip"
              : "It's too late for this trip"
          : "No store you turned on has all of this";
    $("nowhy").textContent = nx
      ? `Not every stop would be open in time. You can get everything if you leave at ${clock(mod(nx))} ${dayName(nx)}.`
      : "";
    $("fix").textContent = !some
      ? "Add groceries"
      : nx
        ? `Plan for ${clock(mod(nx))} ${dayName(nx)}`
        : "Choose stores";
    delete $("fix").dataset.go;
    delete $("fix").dataset.at;
    if (nx) $("fix").dataset.at = +nx;
    else $("fix").dataset.go = some ? "more" : "list";
    $("later").hidden = !shutNow;
    return;
  }
  const D = RES.d,
    T0 = mod(D),
    hol = holiday(D);
  const many = plan.route.length > 1;
  ROUTE = plan.route.map((j) => sites[j]);
  $("head").textContent = many ? plan.route.length + " stops" : "Just " + ROUTE[0].n;
  count(cost(plan));
  $("facts").textContent = `${Math.round(plan.mins)} min, ${plan.miles.toFixed(1)} miles, gas included`;
  $("when").firstChild.textContent =
    (S.when > Date.now() - 6e5 && !S.live ? `Leaving ${dayName(D)} at ${clock(T0)}` : "Leaving now") +
    `, ${S.to ? "there" : "back"} by ${clock(T0 + plan.mins)}`;
  const later = new Date(Math.ceil((+D + RES.wait * 6e4) / 3e5) * 3e5);
  $("waitmsg").hidden = !!S.live || RES.wait <= 15;
  $("waitmsg").dataset.at = +later;
  $("waitmsg").textContent =
    `Includes ${Math.round(RES.wait)} min waiting for a store to open. Leave at ${clock(mod(later))} instead`;
  $("hol").hidden = !hol;
  $("hol").textContent = hol ? `It's ${hol}, so stores may close early. Check before you go.` : "";
  const [A, , Z] = three.map((t) => t.plan),
    more = cost(plan) - cost(A),
    slow = Math.round(plan.mins) - Math.round(Z.mins),
    same = cost(Z) - cost(A) < 0.005;
  $("opts").innerHTML = three
    .map(
      (t, m) =>
        `<button data-mode="${m}" id="op${m}" aria-pressed="${m === S.mode}"><small>${MODES[m]}</small><b>${usd(cost(t.plan))}</b><span>${Math.round(t.plan.mins)} min</span></button>`,
    )
    .join("");
  const solo =
    !L.length && ROUTE.reduce((t, s) => t + mins(home(), s) + mins(s, home()) + stayMin(s), 0) - plan.mins;
  $("why").textContent = !L.length
    ? many
      ? `${Math.max(0, Math.round(solo))} min less than separate trips`
      : "Straight there and back"
    : RES.sure && S.mode === 1
      ? "Picks a store that carries your bottle"
      : same
        ? "One trip wins on both"
        : S.mode === 0
          ? `Saves ${usd(cost(Z) - cost(A))} over the fastest trip`
          : S.mode === 2
            ? `Saves ${Math.round(A.mins) - Math.round(Z.mins)} min over the cheapest trip`
            : more < 0.005
              ? "Also the cheapest trip"
              : slow < 1
                ? "Also the fastest trip"
                : `${Math.round(A.mins) - Math.round(plan.mins)} min quicker than the cheapest, for ${usd(more)} more`;
  const LV = S.live && S.live.k === rkey(ROUTE) ? S.live : null;
  $("stops").innerHTML = plan.route
    .map((j, o) => {
      const s = sites[j],
        mine = E.filter(
          (e, x) => RES.nd[x].includes(j) && plan.route.find((z) => RES.nd[x].includes(z)) === j,
        );
      let reg = 0,
        bulk = 0,
        sum = 0,
        loose = 0;
      const li =
        L.map((it, x) => {
          if (plan.where[x] !== j) return "";
          if (it.l != null && S.out[bkey(it, s)])
            return `<p class="nope"><span>${esc(it.n)}</span><small>They didn't have it. It stays on your list.</small></p>`;
          const p = price(it, s.c, s),
            need = it.k * qty(it);
          sum += RES.P[x][j];
          if (CLUB(s.c) && !it.pack) loose = 1;
          if (CLUB(s.c) && it.pack) {
            const buy = Math.ceil(need / it.pack - 1e-9) * it.pack;
            reg += buy * p.v * tax(it);
            if (buy > need + 1e-9) bulk = 1;
          } else reg += need * p.v * tax(it);
          return `<label><input type="checkbox" id="g-${it.id}" data-got="${it.id}"${S.got[it.id] ? " checked" : ""}><span>${esc(it.n)}<small>${esc(amount(it))}${it.t ? ", with tax" : ""}${p.est ? `, about ${usd(p.lo * need * tax(it))} to ${usd(p.hi * need * tax(it))}` : ""}${it.l != null && known(it, s) ? (S.has[bkey(it, s)] ? ", bought here before" : ", listed on their site") : ""}</small></span><b>${p.est ? "~" : ""}${usd(RES.P[x][j])}</b></label>`;
        }).join("") +
        mine
          .map(
            (e) =>
              `<label><input type="checkbox" id="g-${e.id}" data-got="${e.id}"${S.got[e.id] ? " checked" : ""}><span>${e.k === "xx" ? "Your errand" : KIND[e.k].d}</span></label>`,
          )
          .join("");
      return `<article class="stop${LV && LV.i === o ? " now" : ""}" id="st-${o}" style="--c:${COL[s.c]};animation-delay:${o * 70}ms"><i>${o + 1}</i><header><span>${esc(s.n)}</span><small>${s.c === 9 ? "" : usd(sum)}</small></header><address>${esc(where(s))}</address>${(() => {
        const h = hoursOf(s, D),
          at = plan.arr[o],
          left = h.c - Math.max(at, h.o) - stayMin(s);
        if (s.k === "xx") return `<p class="hrs">Arrive about ${clock(at)}.</p>`;
        return `<p class="hrs${h.sure && left >= 30 ? "" : " warn"}">Arrive about ${clock(at)}. ${h.sure ? (left < 30 ? `Closes at ${clock(h.c)}, so don't linger.` : at < h.o ? `Opens at ${clock(h.o)}.` : `Open until ${clock(h.c)}.`) : `${at < h.o && s.c === 7 ? `Can't open before ${clock(h.o)}. ` : ""}<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.n + ", " + (s.ad ? s.ad + ", " : "") + s.tn + ", NY")}" target="_blank" rel="noopener">${s.c === 9 ? "Check hours" : "Hours not confirmed, check first"}</a>`}</p>`;
      })()}${
        s.c === 7
          ? callNote(
              s,
              L.filter((it, x) => plan.where[x] === j && it.l != null),
            )
          : ""
      }${li}${s.c === 7 && L.some((it, x) => plan.where[x] === j && !S.out[bkey(it, s)]) ? `<button class="skip nh" data-nohave="${SITES.indexOf(s)}">They didn't have it</button>` : ""}${loose ? `<p class="note">${esc(s.n)} sells bigger packs, so you'll pay more at the register and take home more.</p>` : bulk ? `<p class="note">Sold in bulk packs, so expect to pay about ${usd(reg)} here.</p>` : ""}${s.c === 7 ? `<p class="note">You must be 21, with ID.</p>` : ""}${LV ? "" : s.c === 9 ? mine.map((e) => `<button class="skip" data-erred="${e.id}">Change the place</button>`).join("") : `<button class="skip" data-skip="${SITES.indexOf(s)}">Don't send me here</button>`}</article>`;
    })
    .join("");
  const k = JSON.stringify([ROUTE.map((s) => [s[0], s[1]]), home(), finish()]);
  if (k !== tkey) {
    tkey = k;
    TM.grow = 0;
    TM.route = [home(), ...ROUTE, finish()];
    TM.pins = ROUTE.map((s, i) => ({ 0: s[0], 1: s[1], length: 2, big: 1, txt: i + 1, col: COL[s.c] }));
    TM.end = S.to?.at;
    TM.me = home();
    TM.acc = 0;
    TM.fit([home(), ...ROUTE, finish()]);
  }
  TM.go();
  liveCard(LV);
  $("why").hidden = $("when").hidden = !!LV;
  $("opts").hidden = !!LV || !L.length;
  $("cmp").hidden = !L.length || !!E.length;
  const t = takeout().sort((a, b) => a.mins - b.mins)[0];
  $("nudge").hidden = !L.length || !!E.length || !t || plan.mins <= t.mins || !!LV;
  if (t)
    $("nudge").firstChild.innerHTML =
      `<b>Short on time tonight?</b>This takes ${Math.round(plan.mins)} min. ${esc(t.n)} takes about ${Math.round(t.mins)}.`;
}

/* a trip in progress: follow the phone, and open the right list on arrival */
let HERE = null,
  wid = null;
const early = () => !S.live && S.when > Date.now() + 18e5;
function liveCard(LV) {
  $("live").hidden = !LV;
  $("start").lastChild.textContent = LV ? "Back to directions" : early() ? "Leave now instead" : "Start trip";
  if (!LV) return;
  const s = ROUTE[LV.i];
  $("live").innerHTML = s
    ? `<b>${LV.at ? "You're at " + esc(s.n) : "Next: " + esc(s.n)}</b>${LV.at ? "Check things off as you grab them." : HERE ? nice(HERE, s) + " away" : esc(where(s))}<br><button data-next>${LV.i + 1 < ROUTE.length ? "Done here" : "Finish trip"}</button><button data-end>End trip</button>`
    : "";
}
function step() {
  const L = S.live;
  L.i++;
  L.at = false;
  if (L.i >= ROUTE.length) {
    const R = RES;
    S.live = null;
    track(false);
    TM.me = home();
    TM.pulse = false;
    finished(R);
    return draw();
  }
  draw();
  $("st-" + L.i)?.scrollIntoView({ block: "center", behavior: "smooth" });
}
function track(on) {
  if (!on) {
    if (wid != null) navigator.geolocation.clearWatch(wid);
    wid = null;
    return;
  }
  if (wid != null || !navigator.geolocation) return;
  wid = navigator.geolocation.watchPosition(
    (p) => {
      HERE = [p.coords.latitude, p.coords.longitude];
      if (!S.live) return track(false);
      TM.me = HERE;
      TM.acc = p.coords.accuracy;
      TM.pulse = true;
      const s = ROUTE[S.live.i];
      if (s && !S.live.at && crow(HERE, s) < 0.12) {
        S.live.at = true;
        save();
        navigator.vibrate?.(120);
        if (view === "trip") {
          draw();
          $("st-" + S.live.i)?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        say("You're at " + s.n);
      } else if (view === "trip") {
        TM.go();
        liveCard(S.live);
      }
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 5000 },
  );
}
