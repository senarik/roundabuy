/* opening hours */
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  sid = (s) => s.c + "|" + s.ad + "|" + s.tn;
const depart = () => {
  const n = Date.now();
  if (S.live?.t) return new Date(S.live.t);
  if (S.when > n - 6e5) return new Date(S.when);
  return new Date(Math.floor(n / 3e5) * 3e5);
};
const mod = (d) => d.getHours() * 60 + d.getMinutes(),
  clock = (m) => {
    m = Math.round(m);
    const h = Math.floor(m / 60) % 24,
      x = m % 60;
    return m % 1440 === 0
      ? "midnight"
      : m % 1440 === 720
        ? "noon"
        : (h % 12 || 12) + (x ? ":" + String(x).padStart(2, "0") : "") + (h < 12 ? " AM" : " PM");
  };
function holiday(d) {
  const m = d.getMonth(),
    n = d.getDate(),
    w = d.getDay();
  return m === 0 && n === 1
    ? "New Year's Day"
    : m === 4 && w === 1 && n > 24
      ? "Memorial Day"
      : m === 6 && n === 4
        ? "the Fourth of July"
        : m === 8 && w === 1 && n < 8
          ? "Labor Day"
          : m === 10 && w === 4 && n > 21 && n < 29
            ? "Thanksgiving"
            : m === 11 && n === 24
              ? "Christmas Eve"
              : m === 11 && n === 25
                ? "Christmas"
                : m === 11 && n === 31
                  ? "New Year's Eve"
                  : "";
}
// {o, c, sure} in minutes after midnight, or null when closed all day. State law shuts liquor stores overnight and on Christmas.
function hoursOf(s, d) {
  if (s.c === 9) return errHours(s, d);
  const m = d.getMonth(),
    n = d.getDate(),
    w = d.getDay();
  if ((m === 11 && n === 25) || (s.c === 6 && m === 0 && n === 1)) return null;
  if (
    s.c === 11 &&
    /^(New Year's Day|Memorial Day|the Fourth of July|Labor Day|Thanksgiving)$/.test(holiday(d))
  )
    return null;
  const t = s.h?.split(" ")[w];
  if (t && t !== "?") {
    const [o, c] = t.split("-");
    return { o: o * 60, c: c * 60, sure: 1 };
  }
  return s.c === 7 ? (w ? { o: 480, c: 1440 } : { o: 600, c: 1320 }) : { o: 420, c: 1260 };
}
const usable = (s, d) => {
  const h = hoursOf(s, d);
  if (!h) return false;
  const a = mod(d) + mins(home(), s);
  return Math.max(a, h.o) + stayMin(s) <= h.c;
};
// a store that opens later today still counts, so we never drive past it to a far one. Over 90 minutes early, it's left out.
const soon = (s, d) => !d || hoursOf(s, d).o - mod(d) - mins(home(), s) <= 90;
function openLine(s, d = new Date()) {
  const h = hoursOf(s, d),
    t = mod(d);
  if (!h) return s.k === "po" && !d.getDay() ? "Closed Sundays" : "Closed for the holiday";
  if (!h.sure) return s.c === 7 && (t < h.o || t >= h.c) ? "Closed at this hour" : "Hours not confirmed";
  if (t >= h.o && t < h.c) return "Open until " + clock(h.c);
  if (t < h.o) return "Opens at " + clock(h.o);
  const k = new Date(+d + 864e5),
    z = hoursOf(s, k);
  return "Closed" + (z?.sure ? ", opens at " + clock(z.o) + " tomorrow" : "");
}

/* the location of each chain that adds the least driving, plus liquor stores when a bottle is on the list */
const extra = (s) => miles(home(), s) + miles(s, finish());
