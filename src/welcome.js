/* first time here: name, home, usual store, stores to skip */
let hi = -1,
  hiMsg = "",
  hiFound = null,
  hiText = "";
const chips = (on, at) =>
  CH.map(
    (c) =>
      `<button data-${at}="${c}" aria-pressed="${!!on(c)}"><span class="dot" style="--c:${COL[c]}">${MONO[c]}</span>${ST[c]}</button>`,
  ).join("");
function hello(n) {
  const same = hi === n && $("hello").open;
  hi = n;
  if (n > 3) {
    hi = -1;
    S.setup = S.met = true;
    $("hello").close();
    show("list");
    takeLink();
    return say(S.name ? `You're all set, ${S.name}` : "You're all set");
  }
  const H = S.home,
    steps = [
      () =>
        `<svg class="lg" aria-hidden="true"><use href="#logo"/></svg><h1>Welcome to Roundabuy</h1><p>Cheaper groceries, with less driving. What should we call you?</p><input class="f" id="hname" placeholder="First name" autocomplete="given-name" maxlength="24" aria-label="First name" value="${esc(S.name)}">`,
      () =>
        `<h1>Where's home${S.name ? ", " + esc(S.name) : ""}?</h1><p>Trips start and end here unless you change it.</p>${hiMsg ? `<p role="alert" class="al">${esc(hiMsg)}</p>` : ""}${H ? `<div class="got">${svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>')}<span><b>Home is set</b>${esc(H.addr || "Near " + town(H.at))}</span></div>` : ""}<button class="go ${H ? "alt" : "blue"}" id="hloc">${AIM}Use my location</button><form id="hform" class="find" style="margin-top:12px">${svg('<path d="M4 11.500L12 5l8 6.500M6.500 10v9h11v-9"/>')}<input id="haddr" placeholder="Or type your address" autocomplete="street-address" aria-label="Your address" value="${esc(hiText)}"><button class="link">Find</button></form><div id="hl">${hiFound === 0 ? "<p style='padding:14px 0'>Looking…</p>" : hiFound ? foundRows(hiFound === 1 ? null : hiFound) : ""}</div><button class="link" id="hpin">Drop a pin on the map</button>`,
      () =>
        `<h1>Where do you usually shop?</h1><p>We'll compare every trip with this store to show what you saved.</p><div class="chips">${chips((c) => S.usual === c, "hu")}</div>`,
      () =>
        `<h1>Any stores you never go to?</h1><p>Tap to cross them off. We won't send you there.</p><div class="chips no">${chips((c) => !S.use[c], "hn")}</div><p class="note">BJ's and Costco need a membership, so they start crossed off.</p>`,
    ];
  $("hello").innerHTML =
    `<div class="bar4">${[0, 1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ""}></i>`).join("")}</div><div class="in${same ? " still" : ""}">${steps[n]()}</div><div class="nx"><button class="go blue" id="hnext">${n === 3 ? "Start shopping" : (n === 1 && !H) || (n === 2 && S.usual == null) ? "Skip for now" : "Continue"}</button>${n ? `<button class="link" id="hback">Back</button>` : ""}</div>`;
  if (!$("hello").open) $("hello").showModal();
  save();
}
function hiHome(p) {
  S.home = { ...p, n: "Home", k: "saved" };
  S.from = { ...S.home };
  S.met = true;
  hiMsg = "";
  hiFound = null;
  tkey = "";
  hello(1);
}
