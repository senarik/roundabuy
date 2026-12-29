/* a small map of Suffolk drawn from real coastline and road shapes, so it works with no map service */
const KX = Math.cos((40.85 * Math.PI) / 180),
  dec = (a) => {
    const o = [];
    let x = 0,
      y = 0;
    for (let i = 0; i < a.length; i += 2) {
      x += a[i];
      y += a[i + 1];
      o.push([(x / 1e4 - 74) * KX, -(y / 1e4 + 40)]);
    }
    return o;
  };
const LAND = DATA.land.map(dec),
  ROAD = DATA.road.map((r) => r.map(dec)),
  XY = (p) => [p[1] * KX, -p[0]];
const BIG = new Set([
  "Huntington",
  "Smithtown",
  "Bay Shore",
  "Babylon",
  "Patchogue",
  "Centereach",
  "Riverhead",
  "Port Jefferson",
  "Hampton Bays",
  "Southampton",
  "East Hampton",
  "Montauk",
  "Greenport",
  "Shirley",
  "Commack",
]);
class Chart {
  constructor(cv, o) {
    this.cv = cv;
    this.o = o;
    this.c = XY([40.861, -73.082]);
    this.s = 3000;
    this.pins = [];
    this.t0 = 0;
    const P = new Map();
    let d0 = 0,
      moved = 0,
      sx = 0,
      sy = 0;
    const at = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    if (o.move) {
      cv.addEventListener("pointerdown", (e) => {
        cv.setPointerCapture(e.pointerId);
        P.set(e.pointerId, at(e));
        moved = 0;
        [sx, sy] = at(e);
        d0 = 0;
        this.aim = null;
      });
      cv.addEventListener("pointermove", (e) => {
        if (!P.has(e.pointerId)) return;
        const a = P.get(e.pointerId),
          b = at(e);
        P.set(e.pointerId, b);
        if (P.size === 1) {
          this.c = [this.c[0] - (b[0] - a[0]) / this.s, this.c[1] - (b[1] - a[1]) / this.s];
        } else {
          const q = [...P.values()],
            d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
          if (d0) this.zoom(d / d0, [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]);
          d0 = d;
        }
        moved = Math.max(moved, Math.hypot(b[0] - sx, b[1] - sy), P.size > 1 ? 99 : 0);
        o.onmove?.();
        this.go();
      });
      const up = (e) => {
        if (P.delete(e.pointerId) && e.type === "pointerup" && moved < 8 && o.tap) o.tap(at(e));
        d0 = 0;
      };
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      cv.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.zoom(Math.exp(-e.deltaY / 400), at(e));
          o.onmove?.();
          this.go();
        },
        { passive: false },
      );
    }
    new ResizeObserver(() => {
      if (this.fitted) this.fit(this.fitted, true);
      this.go();
    }).observe(cv);
  }
  zoom(k, [x, y]) {
    const w = this.cv.clientWidth,
      h = this.cv.clientHeight,
      s = Math.min(90000, Math.max(180, this.s * k)),
      q = [this.c[0] + (x - w / 2) / this.s, this.c[1] + (y - h / 2) / this.s];
    this.s = s;
    this.c = [q[0] - (x - w / 2) / s, q[1] - (y - h / 2) / s];
  }
  px(p) {
    const a = p.length === 2 && p.raw ? p : XY(p);
    return [
      (a[0] - this.c[0]) * this.s + this.cv.clientWidth / 2,
      (a[1] - this.c[1]) * this.s + this.cv.clientHeight / 2,
    ];
  }
  get center() {
    return [-this.c[1], this.c[0] / KX];
  }
  fit(pts, now) {
    const w = this.cv.clientWidth,
      h = this.cv.clientHeight;
    this.fitted = pts;
    if (!w || !pts.length) return;
    const q = pts.map(XY),
      x = q.map((a) => a[0]),
      y = q.map((a) => a[1]),
      X = [Math.min(...x), Math.max(...x)],
      Y = [Math.min(...y), Math.max(...y)],
      [t, b] = this.o.pad || [80, 60];
    const s = Math.min(
        26000,
        (w - 110) / Math.max(1e-4, X[1] - X[0]),
        (h - t - b) / Math.max(1e-4, Y[1] - Y[0]),
      ),
      c = [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2 - (t - b) / 2 / s];
    if (now || calm.matches || !this.shown) {
      this.s = s;
      this.c = c;
    } else this.aim = { s, c };
    this.shown = 1;
    this.go();
  }
  go() {
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.draw(t));
  }
  draw(t) {
    this.raf = 0;
    const cv = this.cv,
      w = cv.clientWidth,
      h = cv.clientHeight,
      d = Math.min(devicePixelRatio || 1, 2.5);
    if (!w || cv.closest("[hidden]")) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
    }
    const g = cv.getContext("2d"),
      V = (n) => {
        probe.style.color = `var(--${n})`;
        return getComputedStyle(probe).color;
      };
    let busy = 0;
    if (this.aim) {
      const a = this.aim,
        k = 0.18;
      this.s *= Math.pow(a.s / this.s, k);
      this.c = [this.c[0] + (a.c[0] - this.c[0]) * k, this.c[1] + (a.c[1] - this.c[1]) * k];
      if (
        Math.abs(a.s / this.s - 1) < 0.002 &&
        Math.hypot(a.c[0] - this.c[0], a.c[1] - this.c[1]) * this.s < 0.5
      )
        this.aim = null;
      busy = 1;
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = V("sea");
    g.fillRect(0, 0, w, h);
    const ox = w / 2 - this.c[0] * this.s,
      oy = h / 2 - this.c[1] * this.s,
      path = (l) => {
        l.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] * this.s + ox, p[1] * this.s + oy));
      };
    g.lineJoin = g.lineCap = "round";
    g.fillStyle = V("land");
    for (const l of LAND) {
      g.beginPath();
      path(l);
      g.closePath();
      g.fill();
    }
    const z = Math.max(0.6, Math.min(1.7, this.s / 5000));
    ROAD.forEach((R, k) => {
      g.strokeStyle = V(k === 2 ? "road1" : "road");
      g.lineWidth = [1.6, 2.6, 4][k] * z;
      g.beginPath();
      R.forEach(path);
      g.stroke();
    });
    const ink = V("ink"),
      soft = V("soft"),
      bg = V("card"),
      blue = V("blue"),
      boxes = [];
    const keep = (x, y, r) => boxes.push([x - r, y - r, x + r, y + r]);
    this.pins.forEach((p) => {
      const q = this.px(p);
      keep(q[0], q[1], p.big ? 20 : 9);
    });
    if (this.me) keep(...this.px(this.me), 14);
    g.font = "600 12px Onest,system-ui,sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const pass of [1, 0])
      for (const n of DATA.TW) {
        if (BIG.has(n[0]) !== !!pass || (!pass && this.s < 3600)) continue;
        const [x, y] = this.px([n[1], n[2]]);
        if (x < 0 || y < 0 || x > w || y > h) continue;
        const m = g.measureText(n[0]).width / 2 + 5,
          b = [x - m, y - 9, x + m, y + 9];
        if (boxes.some((c) => c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1])) continue;
        boxes.push(b);
        g.lineWidth = 3.5;
        g.strokeStyle = V("land");
        g.strokeText(n[0], x, y);
        g.fillStyle = soft;
        g.fillText(n[0], x, y);
      }
    if (this.route && this.route.length > 1) {
      const pts = [];
      this.route.forEach((p, i) => {
        if (!i) return;
        const a = this.px(this.route[i - 1]),
          b = this.px(p),
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          bend = Math.min(26, L * 0.18),
          mx = (a[0] + b[0]) / 2 + ((b[1] - a[1]) / (L || 1)) * bend,
          my = (a[1] + b[1]) / 2 - ((b[0] - a[0]) / (L || 1)) * bend;
        for (let k = 0; k <= 24; k++) {
          const u = k / 24;
          pts.push([
            (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0],
            (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1],
          ]);
        }
      });
      this.grow = calm.matches
        ? 1
        : Math.min(1, (this.grow || 0) + (this.t0 ? Math.min(50, t - this.t0) : 16) / 900);
      const e = 1 - (1 - this.grow) ** 3,
        n = Math.max(2, Math.round(pts.length * e));
      for (const [c, l] of [
        [bg, 9],
        [blue, 5],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = l;
        g.beginPath();
        pts.slice(0, n).forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
        g.stroke();
      }
      if (this.grow === 1 && !calm.matches) {
        const f = ((t / 3600) % 1) * (pts.length - 1),
          i = Math.floor(f),
          a = pts[i],
          b = pts[i + 1] || a,
          x = a[0] + (b[0] - a[0]) * (f - i),
          y = a[1] + (b[1] - a[1]) * (f - i);
        g.fillStyle = "#fff";
        g.shadowColor = "#0006";
        g.shadowBlur = 6;
        g.beginPath();
        g.arc(x, y, 5, 0, 7);
        g.fill();
        g.shadowBlur = 0;
      }
      busy = !calm.matches;
    }
    for (const p of this.pins) {
      const [x, y] = this.px(p);
      if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue;
      const r = p.big ? 16 : p.on ? 11 : 6.5;
      g.shadowColor = "#0005";
      g.shadowBlur = p.big ? 9 : 3;
      g.shadowOffsetY = 2;
      g.fillStyle = p.big ? bg : p.col;
      g.beginPath();
      g.arc(x, y, r + (p.big ? 3 : 0), 0, 7);
      g.fill();
      g.shadowColor = "transparent";
      if (p.big) {
        g.fillStyle = p.col;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.font = "800 14px Onest,system-ui,sans-serif";
        g.fillText(p.txt, x, y + 0.5);
      } else {
        g.lineWidth = 2;
        g.strokeStyle = bg;
        g.stroke();
      }
    }
    if (this.end) {
      let [x, y] = this.px(this.end);
      if (
        this.pins.some((p) => {
          const q = this.px(p);
          return Math.hypot(q[0] - x, q[1] - y) < 26;
        })
      )
        x += 30;
      g.shadowOffsetY = 0;
      g.fillStyle = bg;
      g.fillRect(x - 10, y - 10, 20, 20);
      g.fillStyle = ink;
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = bg;
      g.fillRect(x - 2.5, y - 2.5, 5, 5);
    }
    if (this.me) {
      const [x, y] = this.px(this.me);
      g.shadowOffsetY = 0;
      if (this.acc) {
        g.globalAlpha = 0.14;
        g.fillStyle = blue;
        g.beginPath();
        g.arc(x, y, Math.min(160, (this.acc / 111320) * this.s), 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
      if (this.pulse && !calm.matches) {
        const u = (t / 2200) % 1;
        g.globalAlpha = 0.3 * (1 - u);
        g.fillStyle = blue;
        g.beginPath();
        g.arc(x, y, 9 + u * 20, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        busy = 1;
      }
      g.shadowColor = "#0005";
      g.shadowBlur = 6;
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x, y, 10, 0, 7);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = blue;
      g.beginPath();
      g.arc(x, y, 6.5, 0, 7);
      g.fill();
    }
    this.t0 = t;
    if (busy && !document.hidden) this.go();
  }
}
