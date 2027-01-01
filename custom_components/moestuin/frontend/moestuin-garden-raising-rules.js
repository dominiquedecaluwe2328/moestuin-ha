// What a seed needs indoors, when it can go outside, and what stands in a tray.
// Shared by Home Assistant and the website: no page, no clock, no texts. The host supplies
// the facts: raising.py in Home Assistant, shared/src/raising.ts for the website.
//
// Dates are written as 2027-03-15. Cells of a tray are counted from the top left, row by row.
//
// Sources. Weeks indoors: University of Maryland Extension (A-1, Vegetable Planting Calendar) and Utah State
// University Extension (Vegetable Transplant Production), a little longer for the lower light of northern
// windowsills. Germination: the lowest percentage that seed in a shop must reach, EU Directive 2002/55/EC, annex II.

export const HARDEN_DAYS = 10;
const DAY = 86400000;

// [weeks indoors, best temperature to germinate (°C), lowest germination in the shop (%) or null, sensitive to heat]
// Sensitive to heat: 1 = already in a mild region in summer (lettuce, peas), 2 = only where it is really hot (cabbages).
const GROUPS = [
  ["tomato", [6, 8], [20, 25], 75, 0],
  ["bell_pepper", [8, 12], [22, 28], 65, 0],
  ["chili_pepper rocoto habanero aji tabasco_pepper", [10, 16], [22, 28], 65, 0],
  ["eggplant", [8, 10], [22, 28], 65, 0],
  ["cucumber gherkin", [3, 4], [20, 28], 80, 0],
  ["melon watermelon", [4, 5], [22, 28], 75, 0],
  ["pumpkin hokkaido", [3, 4], [20, 28], 80, 0],
  ["courgette round_courgette pattypan spaghetti_squash butternut", [3, 4], [20, 28], 75, 0],
  ["lettuce romaine iceberg_lettuce butterhead oak_leaf batavia", [4, 6], [12, 20], 75, 1],
  ["celtuce", [4, 6], [12, 20], null, 1],
  ["endive frisee escarole sugarloaf catalogna", [4, 6], [18, 22], 65, 1],
  ["artichoke cardoon", [8, 10], [18, 24], 65, 0],
  ["cauliflower winter_cauliflower romanesco", [5, 7], [15, 22], 70, 2],
  ["brussels_sprouts broccoli cabbage kohlrabi red_cabbage savoy_cabbage pointed_cabbage cavolo_nero sprouting_broccoli", [5, 7], [15, 22], 75, 2],
  ["broccolini kalettes kailan ethiopian_kale sea_kale", [5, 7], [15, 22], null, 2],
  ["chinese_cabbage", [3, 4], [18, 22], 75, 2],
  ["cime_di_rapa mibuna mustard_greens wild_rocket maca", [3, 5], [12, 20], null, 1],
  ["celeriac celery leaf_celery", [10, 12], [18, 22], 70, 2],
  ["parsley flat_parsley", [8, 10], [18, 22], 65, 0],
  ["fennel bronze_fennel", [4, 5], [18, 22], 70, 1],
  ["leek", [10, 12], [15, 20], 65, 0],
  ["onion_seed", [8, 10], [15, 20], 70, 0],
  ["chives garlic_chives welsh_onion", [8, 10], [15, 20], 65, 0],
  ["altai_onion mouse_garlic", [8, 10], [15, 20], null, 0],
  ["green_bean borlotti", [3, 4], [18, 25], 75, 0],
  ["runner_bean", [3, 4], [18, 25], 80, 0],
  ["yardlong_bean edamame", [3, 4], [20, 28], null, 0],
  ["sugar_snap", [4, 5], [10, 18], 80, 1],
  ["chickpea", [3, 4], [12, 20], null, 0],
  ["sweet_corn popcorn", [3, 4], [20, 25], 85, 0],
  ["basil thai_basil lemon_basil purple_basil greek_basil holy_basil cinnamon_basil", [5, 7], [20, 25], null, 0],
  ["thyme oregano sage lavender lemon_balm savory marjoram hyssop winter_savory creeping_thyme greek_oregano", [8, 10], [18, 22], null, 0],
  ["sunflower nasturtium", [3, 4], [15, 22], null, 0],
  ["nz_spinach", [5, 7], [18, 24], null, 0],
  ["cucamelon achocha kiwano bottle_gourd shark_fin_squash cushaw winter_melon snake_gourd angled_luffa west_indian_gherkin bitter_melon loofah", [4, 6], [22, 28], null, 0],
  ["agretti good_king_henry caucasian_spinach strawberry_spinach", [6, 8], [10, 18], null, 2],
];
const ABOUT = new Map(GROUPS.flatMap(([ids, weeks, best, norm, cool]) => ids.split(" ").map((id) => [id, { weeks, best, norm, cool }])));

/** What is known about raising a crop. Without an entry of its own it follows the lowest temperature of the seed. */
export function about(crop) {
  const min = crop.min_c ?? 12;
  const own = ABOUT.get(crop.id) ?? { weeks: [6, 8], best: [Math.max(15, min + 4), Math.min(30, Math.max(20, min + 9))], norm: null, cool: 0 };
  // Seed that is not covered needs light.
  return { ...own, light: crop.depth === 0, days: crop.sprouts ?? [7, 21], minimum: crop.min_c };
}

// ---------- days and months ----------

const time = (iso) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
export const plus = (iso, days) => new Date(time(iso) + days * DAY).toISOString().slice(0, 10);
export const monthOf = (iso) => Number(iso.slice(5, 7));
const next = (month) => (month % 12) + 1;

/** The months in which this crop suffers from the heat here. */
export function hotMonths(facts, crop) {
  const { cool } = about(crop), { months, strong } = facts.heat;
  return cool === 1 || (cool === 2 && strong) ? months : [];
}

/** Months without the hot ones. When nothing is left the calendar counts, with a warning. */
function bearable(months, hot) {
  const rest = months.filter((m) => !hot.includes(m));
  return rest.length ? rest : months;
}

/** The first of these months from a month on, and how far away it is. */
export function ahead(months, from) {
  for (let i = 0, m = from; i < 12; i++, m = next(m)) if (months.includes(m)) return { month: m, away: i };
  return null;
}

// ---------- what to sow now ----------

/**
 * What to do with a crop this month: "now", "hot" (the calendar says yes, the heat says no),
 * "soon" (within two months) or "later". `month` is the first good month from now on.
 */
export function outlook(facts, crop) {
  const now = monthOf(facts.today), hot = hotMonths(facts, crop);
  const first = ahead(bearable(crop.sow, hot), now);
  if (crop.sow.includes(now)) return hot.includes(now) ? { state: "hot", month: first.month } : { state: "now", month: now };
  return { state: first.away <= 2 ? "soon" : "later", month: first.month };
}

const order = (facts) => {
  const mine = new Set(facts.plants.filter((p) => !p.sown).map((p) => p.crop_id));
  return (a, b) => mine.has(b.id) - mine.has(a.id) || b.common - a.common || a.extended - b.extended || a.name.localeCompare(b.name);
};

/** The crops to sow now, what is coming, and what the calendar would sow but is too hot for now. */
export function suggestions(facts) {
  const lists = { now: [], soon: [], hot: [], later: [] };
  for (const crop of [...facts.crops].sort(order(facts))) {
    const { state, month } = outlook(facts, crop);
    lists[state].push({ crop, month });
  }
  return lists;
}

// ---------- the calendar ----------

const HALVES = 24;
const wrap = (i) => ((i % HALVES) + HALVES) % HALVES;
const half = (month) => (month - 1) * 2;

/** Twelve months in halves. `sow` and `out` are where it happens; `grow` is indoors in between, `harden` the last half month. */
export function lanes(facts, crop) {
  const row = () => Array(HALVES).fill(false);
  const sow = row(), grow = row(), harden = row(), out = row(), hot = row();
  for (const m of crop.sow) sow[half(m)] = sow[half(m) + 1] = true;
  for (const m of crop.out) out[half(m)] = out[half(m) + 1] = true;
  for (const m of hotMonths(facts, crop)) hot[half(m)] = hot[half(m) + 1] = true;
  for (let i = 0; i < HALVES; i++) {
    // From the start of a sowing season to the first planting after it.
    if (!sow[i] || sow[wrap(i - 1)]) continue;
    for (let step = 2, j; step < 18; step++) {
      j = wrap(i + step);
      if (out[j]) { if (!out[wrap(j - 1)] || step === 2) harden[wrap(j - 1)] = true; break; }
      grow[j] = true;
    }
  }
  for (let i = 0; i < HALVES; i++) if (harden[i]) grow[i] = false;
  return { sow, grow, harden, out, hot };
}

// ---------- a sowing ----------

/** The first day from a day on that falls in one of these months. */
export function firstDay(months, day) {
  const found = months.length ? ahead(months, monthOf(day)) : null;
  if (!found || found.away === 0) return day;
  const year = Number(day.slice(0, 4)) + (found.month < monthOf(day) ? 1 : 0);
  return `${year}-${String(found.month).padStart(2, "0")}-01`;
}

/** The months in which this plant can go into a kind of bed. The plant may know better than the crop. */
export const outMonths = (crop, plant, place) => (plant && (plant.out[place ?? plant.place] ?? plant.out.open)) ?? crop.out;

/** What happens when after sowing on a day. */
export function timeline(facts, crop, sown, plant = null) {
  const info = about(crop), up = info.days.map((d) => plus(sown, d));
  const out = firstDay(bearable(outMonths(crop, plant), hotMonths(facts, crop)), plus(sown, info.weeks[0] * 7));
  const harden = plus(out, -HARDEN_DAYS);
  const pricking = plus(up[1], 10);
  // Right before hardening off it is no longer worth it.
  return { up, prick: crop.pricks && pricking < harden ? pricking : null, harden, out };
}

/** How far a sowing is: planned, seeds, up, harden or ready. */
export function stage(facts, crop, plant) {
  if (!plant.sown) return "planned";
  const when = timeline(facts, crop, plant.sown, plant);
  if (facts.today >= when.out) return "ready";
  if (facts.today >= when.harden) return "harden";
  return facts.today >= when.up[0] ? "up" : "seeds";
}

/** What speaks against sowing a crop on a day, in a tray of a certain temperature. */
export function doubts(facts, crop, day, tray = null) {
  const found = [], info = about(crop), month = monthOf(day), hot = hotMonths(facts, crop);
  if (!crop.sow.includes(month)) {
    const good = bearable(crop.sow, hot), first = ahead(good, month);
    // Shortly after the last month it is late; otherwise it is early.
    const late = Math.min(...crop.sow.map((m) => (month - m + 12) % 12));
    found.push({ code: late < first.away && late <= 2 ? "late" : "early", month: first.month });
  } else if (hot.includes(month)) found.push({ code: "hot" });
  if (tray?.temperature != null) {
    if (tray.temperature < info.best[0]) found.push({ code: info.minimum != null && tray.temperature < info.minimum ? "too_cold" : "cold" });
    else if (tray.temperature > info.best[1] + 2) found.push({ code: "warm" });
  }
  return found;
}

// ---------- germination ----------

/** What share of the seeds comes up (%), and how that is known: your own packet, or the norm for seed in the shop. */
export function germination(facts, crop, variety = null) {
  const own = facts.seeds.filter((s) => s.crop_id === crop.id && s.germination != null);
  const seed = (variety && own.find((s) => s.variety === variety)) || (own.length === 1 && !(variety && own[0].variety) ? own[0] : null);
  if (seed) return { rate: seed.germination, from: "packet" };
  const { norm } = about(crop);
  return norm ? { rate: norm, from: "norm" } : null;
}

/** How many seeds to put in a cell, so that nine in ten cells get a plant. Never more than four. */
export function perCell(rate) {
  if (rate >= 90) return 1;
  return rate <= 0 ? 4 : Math.min(4, Math.ceil(Math.log(0.1) / Math.log(1 - rate / 100) - 1e-9));
}

/** What came up in a tray, in %. Nothing is known until the user looked. */
export const cameUp = (plant) => (plant.tray?.checked ? Math.round((100 * (plant.tray.cells.length - plant.tray.empty.length)) / plant.tray.cells.length) : null);

/** Which plant stands in which cell of a tray. */
export function occupied(facts, trayId) {
  const cells = new Map();
  for (const plant of facts.plants) if (plant.tray?.id === trayId) for (const cell of plant.tray.cells) cells.set(cell, plant);
  return cells;
}

/** Own plants that are still to be sown indoors, or that were sown without a tray. */
export const waiting = (facts) => facts.plants.filter((p) => !p.tray && p.crop_id && facts.crops.some((c) => c.id === p.crop_id));

/** Crops and varieties whose name contains a text; names that begin with it come first. */
export function search(facts, query, limit = 24) {
  const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), wanted = plain(query.trim());
  if (!wanted) return [];
  const crops = new Map(facts.crops.map((c) => [c.id, c]));
  return [
    ...facts.crops.map((crop) => ({ crop, variety: null, name: crop.name })),
    ...facts.varieties.map(([variety, crop_id, name]) => ({ crop: crops.get(crop_id), variety, name })),
  ].map((item) => ({ ...item, at: plain(item.name).indexOf(wanted) })).filter((item) => item.at >= 0)
    .sort((a, b) => (a.at > 0) - (b.at > 0) || (a.variety != null) - (b.variety != null) || b.crop.common - a.crop.common || a.name.localeCompare(b.name)).slice(0, limit);
}
