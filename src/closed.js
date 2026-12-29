/* say what's closed before the list is built, not after */
const GROC = { id: -1, l: null },
  BOTL = { id: -1, l: -1 };
// can this be bought on a trip leaving at d? "ok", "shut" (open some other time) or "none" (no store you use sells it)
function openCheck(d = depart()) {
  if (S.live) return () => "ok";
  const A = sitesFor([GROC], d),
    Z = sitesFor([GROC]),
    q = sitesFor([BOTL], d).length,
    out = new Set([...Object.keys(S.out), ...Object.keys(S.has)].map((k) => k.split("|").pop())),
    sells = (it, s) => price(it, s.c, s) != null;
  return (it) =>
    it.l != null
      ? (it.l < 7 || out.has(String(it.id)) ? sitesFor([it], d).length : q)
        ? "ok"
        : "shut"
      : A.some((s) => sells(it, s))
        ? "ok"
        : Z.some((s) => sells(it, s))
          ? "shut"
          : "none";
}
const kindOpen = (k) => k === "xx" || !!S.live || errSites([{ k }], [], depart())[0].length > 0;
const later1 = () => S.when > Date.now() - 6e5 && !S.live,
  atTime = (d) => `${clock(mod(d))} ${dayName(d)}`;
// first half hour in the next two days when each of these has an open store
function nextOpen(L) {
  for (let k = 1; k <= 100; k++) {
    const d = new Date((Math.floor(Date.now() / 18e5) + k) * 18e5);
    if (d.getHours() < 8 || d.getHours() > 20) continue;
    if (
      L.every((i) => {
        const A = sitesFor([i], d);
        return (i.l != null ? A.slice(0, 1) : A).some(
          (s) => hoursOf(s, d).o - mod(d) - mins(home(), s) <= 15,
        );
      })
    )
      return d;
  }
  return null;
}
const lateFor = (L, E) => nextTime(L, amt, E);
function drawShut(plan) {
  const o = $("shutbar"),
    L = theList(),
    any = L.length || S.errs.length;
  let h = "",
    p = "",
    nx = null;
  if (!S.live) {
    const g = !sitesFor([GROC], depart()).length,
      b = !sitesFor([BOTL], depart()).length,
      on = CH.some((c) => S.use[c]),
      then = later1() ? "then" : "now";
    if (any && !plan) {
      if (planAll(1, null).plan) {
        nx = lateFor(L, S.errs);
        h = `Your list won't work ${later1() ? "at that time" : "right now"}`;
        p = nx
          ? `Something on it would be closed. Everything is open if you leave at ${atTime(nx)}.`
          : "Something on it would be closed.";
      }
    } else if (on && g) {
      nx = nextOpen(b ? [GROC, BOTL] : [GROC]);
      h = `${b ? "Stores" : "Grocery stores"} are closed ${then}`;
      p = nx ? `You can still build a list for ${atTime(nx)}.` : "";
    } else if (b) {
      nx = nextOpen([BOTL]);
      h = `Liquor stores are closed ${then}`;
      p = "Groceries still work.";
    }
  }
  const w = later1();
  o.hidden = !h && !w;
  o.className = h ? "shutbar" : "shutbar set";
  o.innerHTML = h
    ? `<b>${h}</b>${p ? `<p>${p}</p>` : ""}<div>${nx ? `<button data-at="${+nx}">Plan for ${atTime(nx)}</button>` : ""}<button class="alt" data-when>Pick a time</button></div>`
    : w
      ? `<span>Planning for <b>${atTime(new Date(S.when))}</b></span><button class="link" data-when>Change</button>`
      : "";
}
// Adds something only if the trip still works. If not, puts it back and offers a time that does.
let HOLD = null;
function tryAdd(name, add, why) {
  const was = JSON.stringify([S.on, S.q, S.errs, S.favs]),
    back = (x) => {
      [S.on, S.q, S.errs, S.favs] = JSON.parse(x);
    };
  add();
  if (S.live || planAll(1).plan) return true;
  const now = JSON.stringify([S.on, S.q, S.errs, S.favs]),
    can = planAll(1, null).plan,
    nx = can && lateFor(theList(), S.errs);
  back(was);
  HOLD = nx ? { at: +nx, now, back } : null;
  tkey = "";
  if (!can) {
    sheet(
      `<h2>None of your stores have this</h2><p>Every store that sells ${esc(name)} is turned off or skipped in Settings.</p><button class="go blue" data-go="more" data-shut2>Choose stores</button><button class="link" data-shut style="width:100%">Leave it out</button>`,
    );
    return false;
  }
  sheet(
    `<h2>${why}</h2><p>${nx ? `You can add this if you leave at ${atTime(nx)}${JSON.parse(was)[2].length || Object.keys(JSON.parse(was)[0]).length ? ", and so does the rest of your list" : ""}.` : "We couldn't find a time in the next two days when everything is open."}</p>${nx ? `<button class="go blue" id="holdgo">Plan for ${atTime(nx)}</button>` : ""}<button class="go alt" data-shut>Leave it out</button>`,
  );
  return false;
}
function openClick(d, id) {
  if (d.when !== undefined) whenSheet();
  else if (id === "holdgo" && HOLD) {
    HOLD.back(HOLD.now);
    S.when = HOLD.at;
    HOLD = null;
    tkey = "";
    shut();
    draw();
    say(`Added. Planning for ${atTime(new Date(S.when))}`);
  } else return false;
  return true;
}
const whyShut = (ok, late) =>
  ok ? "That won't fit before closing" : `Closed ${later1() ? "at that time" : "right now"}`;
setInterval(() => {
  if (!document.hidden && view === "list" && !S.live && !$("sheet").open && !$("hello").open) drawList();
}, 6e4);
const short2 = (it) => it.n.replace(/,.*/, "");
