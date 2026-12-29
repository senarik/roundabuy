/* turning a typed address into a spot, with OpenStreetMap's free search. Only runs when you tap Find. */
async function lookUp(text) {
  const u =
      "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=4&countrycodes=us&viewbox=-73.5,41.2,-71.8,40.58&bounded=1&q=" +
      encodeURIComponent(text),
    c = new AbortController(),
    t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(u, { signal: c.signal });
    if (!r.ok) throw 0;
    const seen = {};
    return (await r.json())
      .map((x) => {
        const A = x.address || {},
          road = A.road || x.name,
          at = [+x.lat, +x.lon];
        return {
          k: "addr",
          n: `${A.house_number ? A.house_number + " " : ""}${road}, ${A.hamlet || A.village || A.town?.replace("Town of ", "") || town(at)}`,
          at,
          exact: !!A.house_number,
          t: (/^(amenity|shop|office|leisure|tourism|healthcare|craft)$/.test(x.class) && x.name) || "",
          ad: A.house_number ? A.house_number + " " + road : "",
        };
      })
      .filter((p) => inside(p.at) && !seen[p.n] && (seen[p.n] = 1));
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
let FOUND = [];
const foundRows = (A, t) => {
  FOUND = A || [];
  return A === null
    ? `<p role="alert" style="padding:14px 0">Couldn't look that up here. Check your connection, or drop a pin instead.</p>`
    : !A.length
      ? `<p style="padding:14px 0">No match in Suffolk. Try the street and town, or drop a pin.</p>`
      : A.map(
          (p, i) =>
            `<button class="place" data-found="${i}"><span class="dot" style="--c:var(--tile);color:var(--ink)">${PIN}</span><span><b>${esc(p.n)}</b><small>${p.exact ? "Exact address" : "Found the street. Tap to place the pin on your house."}</small></span></button>`,
        ).join("");
};

/* choosing where the trip starts and ends */
let end = "from",
  pq = "",
  note = "";
function placeSheet(which, msg) {
  end = which || end;
  note = msg || "";
  pq = "";
  const one = end === "home" || end === "work",
    first = !S.met && end === "from";
  sheet(`<h2>${first ? "Find the best stores near you" : one ? (end === "home" ? "Where's home?" : "Where's work or school?") : "Where are you going?"}</h2>${first && !note ? "<p>Tell Roundabuy where you're starting and it finds your cheapest trip.</p>" : ""}${one || first ? "" : `<div class="ends"><button data-end2="from" aria-pressed="${end === "from"}"><small>From</small>${esc(label(S.from))}</button><button data-end2="to" aria-pressed="${end === "to"}"><small>To</small>${S.to ? esc(label(S.to)) : "Back again"}</button></div>`}${note ? `<p role="alert" style="color:var(--ink);font-weight:600">${note}</p>` : ""}
  <button class="go blue" id="locate">${AIM}Use my location</button>
  <label class="find" style="margin-top:12px">${svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>')}<input id="pq" placeholder="Address, ZIP or town" autocomplete="off" aria-label="Address, ZIP or town"></label><div id="pl"></div>`);
  placeList();
  save();
}
function placeList() {
  const t = pq.trim().toLowerCase(),
    row = (ic, b, s, at) =>
      `<button class="place" ${at}><span class="dot" style="--c:var(--tile);color:var(--ink)">${ic}</span><span><b>${esc(b)}</b>${s ? `<small>${esc(s)}</small>` : ""}</span></button>`;
  let h = "";
  if (t) {
    const z = /^\d/.test(t)
      ? DATA.Z.filter((z) => z[0].startsWith(t))
          .slice(0, 5)
          .map((z) => row(PIN, z[0], z[1], `data-zip="${z[0]}"`))
      : DATA.TW.filter((w) => w[0].toLowerCase().includes(t))
          .sort((a, b) => b[0].toLowerCase().startsWith(t) - a[0].toLowerCase().startsWith(t))
          .slice(0, 5)
          .map((w) => row(PIN, w[0], "", `data-town="${esc(w[0])}"`));
    h = z.join("");
    if (/[a-z]/.test(t) && t.length > 5)
      h += row(
        svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'),
        "Find this address",
        pq.trim(),
        "data-find",
      );
    if (!h) h = "<p style='padding:14px 0'>Keep typing, or try the street and town.</p>";
  } else {
    if (end === "to")
      h += row(
        svg('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4h-4"/>'),
        "Back to where I started",
        "",
        "data-back",
      );
    for (const [k, n, ic] of [
      ["home", "Home", '<path d="M4 11.500L12 5l8 6.500M6.500 10v9h11v-9"/>'],
      ["work", "Work or school", '<path d="M4 9h16v10H4zM9 9V6h6v3"/>'],
    ])
      if (k !== end)
        h += row(
          svg(ic),
          n,
          S[k] ? label(S[k]) : "Tap to set",
          S[k] ? `data-saved="${k}"` : `data-save="${k}"`,
        );
    h += row(PIN, "Drop a pin on the map", "The most exact choice after your location", "data-pin");
  }
  $("pl").innerHTML = h;
}
function setPlace(p) {
  const e = end;
  S.met = true;
  if (e === "home" || e === "work") {
    S[e] = { ...p, addr: p.k === "addr" ? p.n : p.addr, n: e === "home" ? "Home" : "Work or school" };
    if (p.k === "gps") S[e].k = "saved";
  } else S[e] = p;
  picked = null;
  tkey = "";
  if ($("sheet").open) shut();
  draw(true);
  say(
    e === "to"
      ? "Finishing at " + label(p)
      : e === "from"
        ? "Starting " + (p.k === "gps" ? "near " + town(p.at) : "from " + label(p))
        : S[e].n + " saved",
  );
}
const inside = (a) => a[0] > 40.58 && a[0] < 41.2 && a[1] > -73.5 && a[1] < -71.8;
function locate(quiet) {
  const no = (m) => {
    if (quiet) return;
    if (hi >= 0) {
      hiMsg = m;
      return hello(hi);
    }
    placeSheet(end, m);
  };
  if (!navigator.geolocation)
    return no("This browser can't share your location. Type your ZIP or drop a pin instead.");
  const b = $(hi >= 0 ? "hloc" : "locate");
  if (b && !quiet) {
    b.lastChild.textContent = "Finding you";
    b.disabled = true;
  }
  let best = null,
    w = null,
    done = false;
  const finishIt = () => {
    if (done) return;
    done = true;
    navigator.geolocation.clearWatch(w);
    clearTimeout(tm);
    const p = { k: "gps", at: best.at, acc: best.acc };
    if (quiet) {
      if (S.from.k === "gps" && crow(S.from.at, p.at) > 0.15) {
        S.from = p;
        tkey = "";
        if (!S.live) draw(true);
      }
    } else hi >= 0 ? hiHome({ ...p, n: "Home", k: "saved" }) : setPlace(p);
  };
  const tm = setTimeout(() => {
    if (best) finishIt();
    else {
      done = true;
      navigator.geolocation.clearWatch(w);
      no("Your location didn't come through. Type your ZIP or drop a pin instead.");
    }
  }, 9000);
  w = navigator.geolocation.watchPosition(
    (p) => {
      const at = [p.coords.latitude, p.coords.longitude],
        acc = p.coords.accuracy;
      if (!inside(at)) {
        done = true;
        clearTimeout(tm);
        navigator.geolocation.clearWatch(w);
        return no(
          "You seem to be outside Suffolk County, which is all Roundabuy covers for now. Pick a town to plan from.",
        );
      }
      if (!best || acc < best.acc) best = { at, acc };
      if (acc < 60) finishIt();
    },
    (e) => {
      if (best || done) return;
      done = true;
      clearTimeout(tm);
      no(
        e.code === 1
          ? "Your location is blocked here. Type your ZIP or drop a pin, or allow location for this page and try again."
          : "Your location didn't come through. Type your ZIP or drop a pin instead.",
      );
    },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 20000 },
  );
}
function pinMap(at) {
  if (hi < 0) shut();
  $("pin").showModal();
  PM.shown = 0;
  PM.fit([at || (S[end] || S.from).at], true);
  PM.s = at ? 26000 : 9000;
  PM.go();
  $("pname").textContent = "Near " + town(PM.center);
}
