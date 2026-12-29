// Loads files from src/ the way the page does (one shared scope) and hands back what the tests need.
const fs = require("fs");
const path = require("path");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function load(files, names) {
  const code = files.map((f) => read(`src/${f}.js`)).join("\n");
  return new Function(`${code}\nreturn { ${names.join(", ")} };`)();
}

// Seeded random numbers, so a failing test fails the same way every time.
function random(seed) {
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const int = (n) => Math.floor(next() * n);
  return { next, int, between: (a, b) => a + next() * (b - a), pick: (list) => list[int(list.length)] };
}

const places = JSON.parse(read("data/places.json"));
const STORES = [...places.S, ...places.L].map((s) => [s[3], s[4]]);
const TOWNS = places.TW.map((t) => [t[1], t[2]]);

// Every ordering of every non-empty subset of 0..n-1.
function* routes(n, route = []) {
  if (route.length) yield route;
  for (let j = 0; j < n; j++) if (!route.includes(j)) yield* routes(n, [...route, j]);
}

module.exports = { load, random, routes, STORES, TOWNS };
