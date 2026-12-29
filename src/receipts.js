/* receipts: photo to text on the phone, then you check it */
let RC = null,
  rcBusy = 0;
function rcSheet(msg) {
  sheet(
    `<h2>Snap your receipt</h2><p>Swap our estimates for the prices you really paid. The photo stays on your phone.</p>${msg ? `<p role="alert" style="color:var(--ink);font-weight:600">${msg}</p>` : ""}<label class="go blue" style="cursor:pointer">Take or choose a photo<input type="file" id="rcf" accept="image/*" class="vh"></label><p class="note" style="margin-top:14px">Lay it flat in good light and fill the frame. For a long receipt, take the item part only.</p><details${msg ? " open" : ""}><summary>Paste text or a shared link</summary><p class="note">On iPhone, press and hold the words in a photo of the receipt, copy them, and paste here.</p><form id="rct"><textarea class="f" id="rctx" style="height:120px;padding:14px 16px" aria-label="Receipt text or link" required></textarea><button class="go alt" style="margin-top:0">Read this</button></form></details>`,
  );
}
const script = (u) =>
  new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = u;
    s.onload = ok;
    s.onerror = no;
    document.head.append(s);
  });
async function shrink(file) {
  const im = new Image();
  im.src = URL.createObjectURL(file);
  await im.decode();
  const k = Math.min(2.2, 1500 / im.naturalWidth, 4200 / im.naturalHeight),
    c = document.createElement("canvas");
  c.width = Math.round(im.naturalWidth * k);
  c.height = Math.round(im.naturalHeight * k);
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(im.src);
  // even out shadows: compare each spot with the brightness of the paper around it
  const D = x.getImageData(0, 0, c.width, c.height),
    d = D.data,
    W = c.width,
    H = c.height,
    B = 48,
    bw = Math.ceil(W / B),
    bh = Math.ceil(H / B),
    hi2 = new Float32Array(bw * bh);
  for (let i = 0; i < W * H; i++) d[i * 4] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
  for (let v = 0; v < bh; v++)
    for (let u = 0; u < bw; u++) {
      const q = [];
      for (let y = v * B; y < Math.min(H, v * B + B); y += 3)
        for (let z = u * B; z < Math.min(W, u * B + B); z += 3) q.push(d[(y * W + z) * 4]);
      q.sort((a, b) => a - b);
      hi2[v * bw + u] = q[Math.floor(q.length * 0.85)];
    }
  const at = (u, v) => hi2[Math.max(0, Math.min(bh - 1, v)) * bw + Math.max(0, Math.min(bw - 1, u))];
  for (let y = 0; y < H; y++)
    for (let z = 0; z < W; z++) {
      const u = z / B - 0.5,
        v = y / B - 0.5,
        a = Math.floor(u),
        b = Math.floor(v),
        p = u - a,
        q = v - b,
        p0 =
          (at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) +
          (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q,
        i = (y * W + z) * 4,
        g = Math.max(0, Math.min(255, ((d[i] / Math.max(40, p0) - 0.35) / 0.55) * 255));
      d[i] = d[i + 1] = d[i + 2] = g;
      d[i + 3] = 255;
    }
  x.putImageData(D, 0, 0);
  return c;
}
async function scan(file) {
  if (rcBusy) return;
  rcBusy = 1;
  const tell = (t, p) => {
    if ($("rcp")) {
      $("rcp").textContent = t;
      $("rcb").style.width = p + "%";
    }
  };
  let w = null;
  sheet(
    `<h2>Reading your receipt</h2><p id="rcp">Getting ready</p><div class="prog"><i id="rcb"></i></div><p class="note" style="margin-top:16px">The first time takes longer, because the reader has to download.</p>`,
  );
  try {
    const c = await shrink(file);
    tell("Loading the reader", 12);
    if (!window.Tesseract) await script("tesseract.min.js");
    const b = new URL(".", location.href).href;
    w = await Tesseract.createWorker("eng", 1, {
      workerPath: b + "worker.min.js",
      corePath: b + "tesseract-core-simd-lstm.wasm.js",
      langPath: b.slice(0, -1),
      workerBlobURL: false,
      logger: (m) => {
        if (m.status === "recognizing text") tell("Reading the lines", 30 + m.progress * 68);
      },
    });
    await w.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
    const r = await w.recognize(c, { rotateAuto: true });
    rcBusy = 0;
    if ($("sheet").open) confirmReceipt(r.data.text);
  } catch (e) {
    console.warn(e);
    rcBusy = 0;
    if ($("sheet").open)
      rcSheet(
        window.Tesseract
          ? "That photo didn't work. Try another, or paste the text below."
          : "The photo reader couldn't load here. It needs the live site and a connection the first time. You can paste the text instead.",
      );
  } finally {
    w?.terminate();
  }
}
// newer items: every word of the name has to be on the line, and the longest name wins
const NAMED = BASE.map((b, id) => ({
  id,
  w: plain(b.n)
    .toUpperCase()
    .replace(/-/g, " ")
    .replace(/[^A-Z0-9 ]/g, "")
    .split(" ")
    .filter((w) => w.length > 2 && !["AND", "THE"].includes(w))
    .map(
      (w) =>
        new RegExp(
          "\\b" +
            w
              .replace(/(IES|Y)$/, "(IES|Y)")
              .replace(/(OES|O)$/, "OE?S?")
              .replace(/S$/, "") +
            "(E?S)?\\b",
        ),
    ),
}))
  .filter((x) => x.id > 39 && BASE[x.id].l == null)
  .sort((a, b) => b.w.length - a.w.length || String(b.w).length - String(a.w).length);
const byName = (t) => NAMED.find((x) => x.w.every((r) => r.test(t)))?.id ?? null;
function confirmReceipt(text) {
  const R = readReceipt(text),
    all = items(),
    seen = {};
  RC = {
    c: R.shop ?? usual(),
    known: R.shop != null,
    rows: [],
    other: [],
    off: R.sub && Math.abs(R.sub - R.total) > 0.02 ? [R.total, R.sub] : null,
  };
  for (const r of R.rows) {
    const own = all.find((i) => i.own && r.raw.includes(i.n.toUpperCase())),
      id = own ? own.id : (whichItem(r.raw) ?? byName(r.raw)),
      it = id != null && all.find((i) => i.id == id);
    if (!it) {
      RC.other.push({
        n: r.raw
          .toLowerCase()
          .replace(/^./, (c) => c.toUpperCase())
          .slice(0, 40),
        p: Math.round((r.price / (r.qty || 1)) * 100) / 100,
      });
      continue;
    }
    if (seen[id]) continue;
    seen[id] = 1;
    RC.rows.push({ id, raw: r.raw, p: r.price ?? Math.round(r.per * r.lb * 100) / 100, n: sizeOf(r, it) });
  }
  if (!RC.rows.length && !RC.other.length)
    return rcSheet("We couldn't find any prices in that. Try a closer, brighter photo.");
  drawReceipt();
}
const many = (u) =>
  ({
    dozen: "dozen",
    gallon: "gallon",
    load: "loads",
    lb: "lb",
    banana: "bananas",
    one: "",
    bottle: "bottle",
  })[u] ?? "× " + u;
function drawReceipt() {
  const all = items();
  sheet(`<h2>Does this look right?</h2><p>Fix anything we misread, and untick what's wrong.</p>${RC.off ? `<p role="alert" class="hrs warn">The lines we read add up to ${usd(RC.off[0])}, but the receipt says ${usd(RC.off[1])}. Something was missed or misread.</p>` : ""}<form id="rcs"><label class="r" style="margin-bottom:6px">Store<select id="rcstore">${RC.known ? "" : "<option value=''>Choose the store</option>"}${CH.map((c) => `<option value="${c}"${RC.known && c === RC.c ? " selected" : ""}>${ST[c]}</option>`).join("")}</select></label>${
    RC.rows
      .map((r, k) => {
        const it = all.find((i) => i.id == r.id),
          odd = strange(it, r);
        return `<div class="rc"><input type="checkbox" id="rk${k}" aria-label="Use ${esc(it.n)}"${r.n && !odd ? " checked" : ""}><label for="rk${k}"><b>${esc(it.n)}</b><small>${esc(r.raw)}</small>${odd ? '<small class="warn">Far from the usual price, so check it</small>' : ""}</label><span><i>$</i><input id="rp${k}" inputmode="decimal" type="number" step="0.01" min="0.01" value="${r.p.toFixed(2)}" aria-label="Price of ${esc(it.n)}"><i>for</i><input id="rn${k}" inputmode="decimal" type="number" step="any" min="0.01" value="${r.n ? +r.n.toFixed(2) : ""}" placeholder="?" aria-label="How much"><i>${many(it.u)}</i></span></div>`;
      })
      .join("") || "<p>No groceries we track on this one.</p>"
  }
  ${RC.other.length ? `<details${RC.rows.length ? "" : " open"}><summary>Add ${RC.other.length} other thing${RC.other.length > 1 ? "s" : ""}</summary>${RC.other.map((r, k) => `<div class="rc"><input type="checkbox" id="xk${k}" aria-label="Add ${esc(r.n)}"><input class="nm" id="xn${k}" value="${esc(r.n)}" maxlength="40" aria-label="Name"><span><i>$</i><input id="xp${k}" type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.p.toFixed(2)}" aria-label="Price"></span></div>`).join("")}</details>` : ""}<button class="go blue">Save these prices</button></form><button class="link" id="rcagain" style="width:100%">Try another photo</button>`);
}
const strange = (it, r) => {
  if (!r.n || it.own) return false;
  const v = r.p / r.n,
    l = low(it) || price(it, RC.c);
  return !!l && (v < l.v * 0.45 || v > l.v * 3);
};
function saveReceipt() {
  const c = $("rcstore").value;
  if (c === "") {
    say("Choose the store first");
    $("rcstore").focus();
    return;
  }
  let n = 0;
  const now = Date.now(),
    R = (x) => Math.round(x * 1e4) / 1e4,
    was = JSON.stringify(S);
  for (let k = 0; k < RC.rows.length; k++)
    if ($("rk" + k).checked) {
      const p = +$("rp" + k).value,
        q = +$("rn" + k).value;
      if (!(p > 0 && q > 0)) {
        say("Fill in the amount, or untick that item");
        $("rn" + k).focus();
        S = JSON.parse(was);
        return;
      }
      const key = RC.rows[k].id + "_" + c;
      S.edit[key] = R(p / q);
      S.paid[key] = now;
      n++;
    }
  RC.other.forEach((r, k) => {
    const nm = $("xn" + k).value.trim(),
      p = +$("xp" + k).value;
    if ($("xk" + k).checked && nm && p > 0) {
      S.own.push({ id: "x" + now.toString(36) + k, n: nm, p, s: +c });
      n++;
    }
  });
  if (!n) return say("Nothing is ticked");
  shopKey = "";
  shut();
  draw();
  say(`${n} real price${n > 1 ? "s" : ""} saved for ${ST[c]}`, () => {
    S = JSON.parse(was);
    shopKey = "";
    draw();
  });
}
