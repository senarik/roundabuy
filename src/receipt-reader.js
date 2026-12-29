/* reading a receipt: text in, prices out. Nothing here touches the screen, so test_scan.js can check it. */

const SHOPS = [
  [0, /WAL.?M[AR]+T/],
  [1, /SHOP.?R[I1L]TE/],
  [2, /STOP.{0,4}SHOP/],
  [3, /TARGET/],
  [4, /\bBJ.?S\b/],
  [5, /MEAT.?FARMS/],
  [6, /TRADER.?JO/],
  [8, /KING.?KUL/],
  [10, /WEGMAN/],
  [11, /COSTCO/],
];
// what each item tends to be called, and what it must not be
const WORDS = {
  0: [/\bEGGS?\b/, /NOODLE|ROLL|SALAD|NOG|PLANT|WHITES|CHOC|CANDY/],
  1: [
    /\b(MILK|MLK)\b/,
    /CHOC|ALMOND|OAT|SOY|COCO|BUTTERM|SKIM|1 ?%|2 ?%|FAT ?FR|LOW ?F|SHAKE|CONDENS|EVAP|DUDS|LACT/,
  ],
  2: [
    /(CH(I?C)?K(E?N)?|CHX)\b.*\b(BRE?A?ST|BRST|BRS)|\bBRE?A?ST.*(CHICK|CHKN)/,
    /NUGGET|STRIP|LUNCH|DELI|TENDER|BREADED|SAUS/,
  ],
  3: [/G(RO?U?)?N?D\.? ?(BEEF|BF|CHUCK)|\bBEEF.*80/, /TURKEY/],
  4: [/\bWH(I?TE?|T)\.? ?(BREAD|BRD)|(BREAD|BRD).*WH(I?TE?|T)\b|WONDER/, /WHEAT|CRUMB/],
  5: [/\bBANANAS?\b/, /CHIP|BREAD|YOG|PUDD|MUFF/],
  6: [/\bRICE\b/, /CAKE|KRISP|CHEX|CAULI|PUDD|MILK|CRISP|A ?RONI|VINEG|NOOD/],
  7: [/\b(BUTTER|BTTR|BUTR)\b/, /PEANUT|PNUT|ALMOND|COOKIE|BUTTERM|CUP|SPRAY|BODY|POPC|UNSALT/],
  8: [/\b(COFFEE|COFF|FOLGERS?|MAXWELL|CAF[EÉ] BUST)/, /CREAM|FILTER|ICED|K-?CUP|POD|CAKE|COLD/],
  9: [
    /\bDETERG|\bTIDE\b|\bPERSIL|\bARM.{0,5}HAMMER.*(DET|LD)|\bGAIN\b|\bALL FREE/,
    /DISH|DRYER|STAIN|SHEET|BLEACH/,
  ],
  10: [/WHOLE.*(CHICK|CHKN)|(CHICK|CHKN).*(WHOLE|WHL|FRYER)|OVEN STUFFER/, /ROTIS|LEG/],
  11: [/(CHICK\w*|CHKN|CHX).*(LEG|DRUM)|\bDRUMSTICK/, /ICE/],
  12: [/PORK.*(CHOP|CHP)|(CHOP|CHP).*PORK/, /SAUER/],
  13: [/\bBACON\b/, /BITS|TURKEY|DIP|CHED/],
  14: [/SIRLOIN/, /GROUND|GRND|BURGER|TIP ROAST/],
  15: [/CHUCK.*(ROAST|RST)|POT ROAST/, /GROUND|GRND/],
  16: [/POTATO(ES)?\b|\bRUSSET|\bPOTATS?\b/, /CHIP|SALAD|SWEET|BREAD|MASH|FRI|TOTS|INST|ROLL|LAYS/],
  17: [
    /TOMATO(ES)?\b|\bTOM(S|ATS)?\b.*(VINE|ROMA|PLUM|BEEF)/,
    /SAUCE|PASTE|SOUP|CAN|CRUSH|DICE|KETCH|SUN|JUICE|PUREE/,
  ],
  18: [/ROMAINE/, /KIT|SALAD|CAESAR/],
  19: [/\bLEMONS?\b/, /ADE|JUICE|PEPPER|CLEAN|PLEDGE|TEA|CAKE/],
  20: [/STRAWBERR|\bSTRAWB/, /JAM|YOG|FROZ|FRZ|JELLY|PRESERV|TART|MILK/],
  21: [/CHEDDAR|CHDR|\bCHED\b/, /CRACK|SOUP|CHIP|GOLDFISH|POPC|MAC/],
  22: [/AMER(ICAN)?\b.*(CHEESE|CHS|SNGL|SLIC)|KRAFT.*SING/, /MAC/],
  23: [/MOZZ/, /STICK/],
  24: [/PARM(ESAN)?\b/, /CRISP|EGGPL|CHICK/],
  25: [/ICE ?CR(EA)?M\b/, /CONE|SANDW|TOPP|BAR/],
  26: [/\bFLOUR\b/, /TORT|ALMOND|COCO/],
  27: [/\bSUGAR\b/, /FREE|SNAP|COOK|BROWN|POWD|WAFER|CONF|NO |LOW|CANE SODA|GUM/],
  28: [/SPAGH/, /SAUCE|SQUASH|O'?S\b/],
  29: [/(DRY|DRIED).*BEAN|BEANS? .*(DRY|DRIED)|GOYA.*BEAN.*(16|1 ?LB)/, /CAN\b|JELLY|GREEN/],
  30: [/POTATO CHIP|\bLAYS?\b|\bRUFFLES|\bUTZ\b|\bWISE\b/, /STAX|DIP/],
  31: [/COOKIES?\b|\bOREOS?|CHIPS? AHOY/, /DOUGH|ICE/],
  32: [
    /\bBEER\b|\bBUD ?(LT|LIGHT|WEISER)|\bCOORS|\bMILLER ?L|\bCORONA|\bHEINEK|\bMODELO/,
    /ROOT|GINGER|CHEESE|BATTER/,
  ],
};
const JUNK =
  /TOTAL|\bTAX\b|CHANGE|\bCASH\b|VISA|MASTER|DEBIT|CREDIT|BALANCE|TEND|\bAUTH|APPROV|ACCOUNT|\bACCT|POINTS|SAVED|SAVINGS|REWARD|MEMBER|CARD|\bREF\b|TERMINAL|ITEMS? SOLD|\bDUE\b|THANK|DEPOSIT|\bBAG FEE|PHONE|STORE ?#|CASHIER|PAYMENT|EBT|SNAP\b|REGULAR PRICE|REG\.? PRICE/;
const OFF = /COUPON|DISCOUNT|\bSAVE|\bOFF\b|MARKDOWN|CIRCLE|PRICE PLUS|INSTANT/;
const num = (s) => +s.replace(/[oO]/g, "0").replace(",", ".").replace(/\s/g, "");
function readReceipt(text) {
  const up = text.toUpperCase().replace(/[’`´]/g, "'"),
    shop = SHOPS.find((s) => s[1].test(up)),
    rows = [];
  let last = null,
    sub = null,
    total = 0;
  for (const raw of up.split(/\n/)) {
    const l = raw
      .replace(/^[^A-Z0-9]*(?:\S{1,2}\s{2,})?/, "")
      .replace(/(\d)0Z\b/g, "$1OZ")
      .trim();
    if (l.length < 3) continue;
    // the price sits at the end, maybe followed by a tax letter and a few specks from the edge of the paper
    const end = l.match(
        /(-?)\s*\$?\s*(\d{1,3}\s?[.,]\s?\d{2})\d?(-?)(?!\s*(?:\/|PER\b|LB|[1I]B))(?:\s+\S{1,3}){0,3}\s*[^A-Z0-9]*$/,
      ),
      price = end && num(end[2]);
    const w = l.match(
        /(\d{1,2}[.,]\d{1,3})\s*(?:LBS?|[1I]B)\b.*?(?:@|©|AT|X)?\s*\$?(\d{1,2}[.,]\d{2})\s*(?:\/|PER|1?LB|$)/,
      ),
      many = !w && l.match(/(?:^|\s)(\d{1,2})\s*(?:@|©|X)\s*\$?(\d{1,3}[.,]\d{2})/);
    let name = l;
    if (end) name = name.slice(0, end.index);
    if (w) name = name.replace(w[0], "");
    if (many) name = name.slice(0, many.index);
    name = name
      .replace(/\b\d{6,}\b/g, "")
      .replace(/[^A-Z0-9%&'\/. -]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = /[A-Z]{3}/.test(name.replace(/\b(LBS?|NET|WT|TARE|PER|EACH|AT|QTY|FOR)\b/g, ""));
    if (JUNK.test(l) && !w) {
      if (/SUB.?TOTAL/.test(l) && price) sub = price;
      if (/TOTAL/.test(l) && !OFF.test(l)) last = null;
      continue;
    }
    if (price != null && (OFF.test(l) || end[1] || end[3])) {
      total -= price;
      if (last?.price != null && price < last.price)
        last.price = Math.round((last.price - price) * 100) / 100;
      continue;
    }
    if ((w || many) && !words) {
      // a weight or count line belongs to the item just above it
      if (!last) continue;
      if (w) {
        last.lb = num(w[1]);
        last.per = num(w[2]);
      } else {
        last.qty = +many[1];
      }
      if (last.price == null && price != null) {
        last.price = price;
        total += price;
      }
      continue;
    }
    if (!words) continue;
    last = { raw: name, price: price ?? null };
    total += price || 0;
    if (w) {
      last.lb = num(w[1]);
      last.per = num(w[2]);
    }
    if (many) last.qty = +many[1];
    rows.push(last);
  }
  return {
    shop: shop ? shop[0] : null,
    sub,
    total: Math.round(total * 100) / 100,
    rows: rows.filter((r) => r.price > 0 || r.per > 0),
  };
}
const whichItem = (t) => {
  for (const id in WORDS) if (WORDS[id][0].test(t) && !WORDS[id][1].test(t)) return +id;
  return null;
};
// How much one package holds, in the item's own unit. Null means the receipt doesn't say.
function sizeOf(r, it) {
  if (r.lb) return it.u === "lb" ? r.lb : it.u === "banana" ? Math.round(r.lb * 2.5 * 10) / 10 : null;
  const q = r.qty || 1,
    g = (re) => {
      const m = r.raw.match(re);
      return m && num(m[1]);
    };
  if (it.u === "lb") {
    const lb = g(/(\d+(?:\.\d+)?) ?LB/),
      oz = g(/(\d+(?:\.\d+)?) ?(?:FL ?)?OZ/);
    return lb ? lb * q : oz ? (oz / 16) * q : it.b === "lb" && !/butter|bacon/i.test(it.n) ? null : it.k * q;
  }
  if (it.u === "dozen") {
    const c = g(/(\d+) ?(?:CT|PK|EGG)/) || (/18/.test(r.raw) ? 18 : 12);
    return (c / 12) * q;
  }
  if (it.u === "gallon")
    return (/HALF|1\/2|\bHG\b|64 ?OZ|\.5/.test(r.raw) ? 0.5 : /QUART|\bQT\b/.test(r.raw) ? 0.25 : 1) * q;
  if (it.u === "load") return (g(/(\d+) ?(?:LD|LOAD)/) || it.k) * q;
  if (it.u === "banana") return null;
  return it.k * q;
}
