// Checks that receipt text turns into the right items and prices.
const test = require("node:test");
const assert = require("node:assert");
const { load } = require("./helpers");
const { readReceipt, whichItem } = load(["receipt-reader"], ["readReceipt", "whichItem"]);

const EGGS = 0,
  MILK = 1,
  CHICKEN = 2,
  BANANAS = 5,
  ROMAINE = 18,
  LEMONS = 19;
const read = (...lines) =>
  readReceipt(lines.join("\n")).rows.map((x) => [whichItem(x.raw), x.price, x.lb || x.qty || 0]);

test("subtracts store card savings and reads weights", () => {
  const got = read(
    "SHOPRITE",
    "PERDUE CHICKEN BREAST 11.20 F",
    "PC PRICE PLUS SAVE -2.00",
    "BANANAS",
    "2.41 lb @ 0.59 /lb 1.42 F",
    "TOTAL 10.62",
  );
  assert.deepStrictEqual(got, [
    [CHICKEN, 9.2, 0],
    [BANANAS, 1.42, 2.41],
  ]);
});

test("ignores regular prices and leaves unknown items blank", () => {
  const got = read(
    "TARGET",
    "21000012 GG EGGS NF $1.49",
    "212 PEANUT BUTTER $2.19",
    "CHOC MILK 3.00",
    "2 @ 2.49 ea",
    "WHL MILK GAL 4.98",
    "REGULAR PRICE $3.99",
  );
  assert.deepStrictEqual(got, [
    [EGGS, 1.49, 0],
    [null, 2.19, 0],
    [null, 3, 2],
    [MILK, 4.98, 0],
  ]);
});

test("reads counts and skips returns", () => {
  const got = read("TRADER JOE'S", "ROMAINE HEARTS 3.49", "LEMONS EACH", "4 @ 0.49 1.96", "PARMESAN 4.99-");
  assert.deepStrictEqual(got, [
    [ROMAINE, 3.49, 0],
    [LEMONS, 1.96, 4],
  ]);
});

test("finds nothing in text that isn't a receipt", () => {
  assert.deepStrictEqual(read(""), []);
  assert.deepStrictEqual(read("hello there", "555-1234", "12/25/26 10:15"), []);
});
