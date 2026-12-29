const ST = [
  "Walmart",
  "ShopRite",
  "Stop & Shop",
  "Target",
  "BJ's",
  "Meat Farms",
  "Trader Joe's",
  "Liquor store",
  "King Kullen",
  "Errand",
  "Wegmans",
  "Costco",
];
const EFF = [-0.0261, -0.02, 0.154, -0.0745, -0.2052, 0.2032, -0.0314, 0, 0.0755, 0, 0.0471, -0.2103],
  RANGE = 1.45,
  LEVEL = 0.9467,
  TAX = 1.0875;

// Road miles and minutes from straight-line distance, fitted to 174 real routes in Suffolk.
// The two forks only meet at Riverhead, so a trip between them is sent through there.
const HEAD = [40.917, -72.662];
function crow(a, b) {
  const p = Math.PI / 180,
    h =
      Math.sin(((b[0] - a[0]) * p) / 2) ** 2 +
      Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin(((b[1] - a[1]) * p) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
}
const fork = (a) => (a[1] < -72.62 ? 0 : a[0] > 40.93 + 0.406 * (a[1] + 72.62) ? 1 : 2);
const miles = (a, b) =>
  1.1958 * (fork(a) + fork(b) === 3 && fork(a) && fork(b) ? crow(a, HEAD) + crow(HEAD, b) : crow(a, b));
const mins = (a, b) => {
  const m = miles(a, b) / 1.1958;
  return m < 0.02 ? 0 : 3.797 * m ** 0.7687;
};
