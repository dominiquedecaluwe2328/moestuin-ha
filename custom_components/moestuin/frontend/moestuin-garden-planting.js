// Which crop goes where, what can follow a harvest, and the facts for the written guide.
// Shared by Home Assistant and the website: no page, no clock, no texts. The host supplies
// the facts: planting.py in Home Assistant, shared/src/planting.ts for the website.
//
// Months count from the first month of the garden year of today, so 13 is a year later.
// Sizes are in cm from the top left corner of a bed; rows run from left to right.

const EDGE = 5; // the plank around a bed, as in moestuin-garden-view.js
const NEAR = 40; // closer than this, plants are neighbours
const MIN_ROW = 20; // rows are never closer, unless the crop data know better
const ROTATION_YEARS = 3;
const MAX_CROPS_PER_BED = 5;
const FOREVER = 999;
// Shares of the wanted amount that are tried, until everything has a spot.
const SCALES = [1, 0.7, 0.45, 0.25];
// Spots smaller than this (cm²) are not worth an advice.
const SMALLEST = 900;
// Crops of about a metre and higher, which take the sun from what stands behind them.
export const TALL = new Set([
  "tomato", "cucumber", "gherkin", "pea", "snow_pea", "sugar_snap", "marrowfat_pea", "broad_bean", "runner_bean", "yardlong_bean", "sweet_corn", "popcorn",
  "jerusalem_artichoke", "artichoke", "cardoon", "asparagus", "sunflower", "lovage", "angelica", "yacon", "hop",
]);

const near = (a, b) => a.x - NEAR < b.x + b.width && b.x - NEAR < a.x + a.width && a.y - NEAR < b.y + b.length && b.y - NEAR < a.y + a.length;
const touching = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.length && b.y < a.y + a.length;
const together = (a, b) => a.from <= b.until && b.from <= a.until;
const rowOf = (crop) => crop.row_spacing_cm || Math.max(crop.spacing_cm, MIN_ROW);
const roomOf = (bed) => ({ x: EDGE, y: EDGE, width: Math.max(10, bed.width - 2 * EDGE), length: Math.max(10, bed.length - 2 * EDGE) });
const size = (r) => r.width * r.length;
const whole = ({ x, y, width, length }) => ({ x: Math.round(x), y: Math.round(y), width: Math.max(1, Math.round(width)), length: Math.max(1, Math.round(length)) });

/** How many plants of a crop a household needs, per sowing. */
export function needed(crop, persons) {
  if (!crop.need) return 1;
  const total = Math.max(1, Math.ceil(crop.need.amount * (crop.need.per_person ? persons : 1) - 1e-9));
  return Math.max(1, Math.ceil(total / (crop.need.batches || 1)));
}

/** Columns and rows of a crop in an area. */
export function grid(crop, area) {
  const columns = Math.max(1, Math.floor((area.width + 0.5) / crop.spacing_cm)), rows = Math.max(1, Math.floor((area.length + 0.5) / rowOf(crop)));
  return { columns, rows, count: columns * rows };
}

// The part of a free spot that this many plants take. A big plant may lean over the edge a little.
function shape(crop, count, free) {
  const spacing = crop.spacing_cm, row = rowOf(crop);
  if (free.width < spacing * 0.6 || free.length < row * 0.6) return null;
  const across = Math.max(1, Math.floor((free.width + 0.5) / spacing)), down = Math.max(1, Math.floor((free.length + 0.5) / row));
  let columns, rows;
  if (free.width > 1.3 * free.length) [rows, columns] = [Math.min(down, count), Math.min(across, Math.ceil(count / Math.min(down, count)))];
  else [columns, rows] = [Math.min(across, count), Math.min(down, Math.ceil(count / Math.min(across, count)))];
  // A few centimetres that nothing else fits in are better used for this crop.
  let width = Math.min(free.width, columns * spacing), length = Math.min(free.length, rows * row);
  if (free.width - width < Math.min(25, spacing) || columns === across) width = free.width;
  if (free.length - length < Math.min(15, row)) length = free.length;
  return { width, length, count: columns * rows };
}

// The largest empty rectangles that are left between things.
function emptySpots(room, things) {
  let free = [room];
  for (const t of things) {
    const next = [];
    for (const r of free) {
      if (!touching(r, t)) { next.push(r); continue; }
      if (t.y > r.y) next.push({ ...r, length: t.y - r.y });
      if (t.y + t.length < r.y + r.length) next.push({ ...r, y: t.y + t.length, length: r.y + r.length - t.y - t.length });
      if (t.x > r.x) next.push({ ...r, width: t.x - r.x });
      if (t.x + t.width < r.x + r.width) next.push({ ...r, x: t.x + t.width, width: r.x + r.width - t.x - t.width });
    }
    const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.width <= b.x + b.width && a.y + a.length <= b.y + b.length;
    free = next.filter((a, i) => a.width >= 10 && a.length >= 10 && !next.some((b, j) => j !== i && inside(a, b) && (!inside(b, a) || j < i)));
  }
  return free;
}

/** Everything that stands in the beds, with its months and its spot. Without a spot of its own it gets one that is likely. */
function standing(facts, byId, persons) {
  const beds = new Map(facts.beds.map((bed) => [bed.id, []]));
  const open = [];
  // Plans without a date come last, the least flexible first: they start when their spot is free.
  const flexible = (p) => { const crop = byId.get(p.crop_id); return p.start || p.state !== "planned" ? -1 : crop?.lasting ? FOREVER : (crop?.options[facts.beds.find((b) => b.id === p.bed_id)?.location]?.length ?? 0); };
  for (const plant of [...facts.plants].sort((a, b) => flexible(a) - flexible(b))) {
    const list = beds.get(plant.bed_id);
    if (!list) continue;
    const bed = facts.beds.find((b) => b.id === plant.bed_id);
    const crop = byId.get(plant.crop_id) ?? null;
    const done = plant.state === "picked" || plant.state === "over";
    const options = (plant.state === "planned" && crop?.options[bed.location]) || [];
    const busy = plant.area ? list.filter((o) => touching(o, plant.area)) : [];
    // A date that the user chose counts. Otherwise the first month in which the spot is free.
    const start = plant.start ?? options.find((o) => !busy.some((b) => together(b, { from: o.ground, until: o.end ?? FOREVER }))) ?? options[0] ?? null;
    const thing = {
      plant, crop, crop_id: plant.crop_id, name: plant.name, family: crop?.family ?? null, done,
      lasting: Boolean(crop?.lasting) || plant.state === "pick",
      from: done ? facts.now - 1 : (start?.ground ?? facts.now), start,
      until: done ? facts.now - 1 : (start ? start.end : plant.until && Math.max(facts.now, plant.until)) ?? FOREVER,
    };
    if (plant.area) {
      const room = { x: 0, y: 0, width: bed.width, length: bed.length };
      const width = Math.min(plant.area.width, room.width), length = Math.min(plant.area.length, room.length);
      Object.assign(thing, { x: Math.min(plant.area.x, room.width - width), y: Math.min(plant.area.y, room.length - length), width, length });
      list.push(thing);
    } else open.push([bed, list, thing]);
  }
  for (const [bed, list, thing] of open) {
    const { plant, crop } = thing, room = roomOf(bed);
    const crowd = open.filter(([b]) => b === bed).length;
    const kind = { spacing_cm: plant.spacing_cm || crop?.spacing_cm || 30, row_spacing_cm: plant.row_spacing_cm ?? crop?.row_spacing_cm };
    // Without a chosen spot nobody knows how many there are: a normal amount, but never more than an equal share of the bed.
    const wanted = Math.min(crop ? needed(crop, persons) : 4, Math.max(1, Math.floor(size(room) / crowd / (kind.spacing_cm * rowOf(kind)))));
    let best = null;
    // What was harvested still stood here together with what grows now, so those never share a spot.
    const beside = (o) => together(o, thing) || (plant.state !== "planned" && o.plant.state !== "planned" && (o.done || thing.done));
    for (const test of [beside, (o) => together(o, thing)]) {
      for (const free of emptySpots(room, list.filter(test))) {
        const s = shape(kind, wanted, free);
        if (s && (!best || s.count > best.count || (s.count === best.count && (free.y < best.y || (free.y === best.y && free.x < best.x))))) best = { ...s, x: free.x, y: free.y };
      }
      if (best) break;
    }
    const { count: _count, ...spot } = best ?? { ...room, width: Math.min(20, room.width), length: Math.min(20, room.length) };
    list.push(Object.assign(thing, whole(spot), { guessed: true, full: !best }));
  }
  return beds;
}

const seasonOf = (facts, month) => facts.year + Math.floor((month - 1) / 12);

/** Did this family grow in the bed in the years before? */
function rotates(facts, bed, crop, month) {
  if (!crop.rotates) return null;
  const year = seasonOf(facts, month);
  return bed.history.find((h) => h.family === crop.family && h.year < year && h.year >= year - ROTATION_YEARS)?.year ?? null;
}

const sunFit = (crop, bed) => {
  if (!bed.sun || !crop.sun) return null;
  if (crop.sun === bed.sun) return "good";
  if (crop.sun === "full_sun") return bed.sun === "shade" ? "poor" : "less";
  if (crop.sun === "partial_shade") return bed.sun === "shade" ? "less" : "ok";
  return "ok";
};

// How good a spot is, with why. The points are rules of thumb: bad neighbours and rotation weigh most.
function rate(facts, bed, things, crop, option, box) {
  const reasons = [], cautions = [];
  const own = { ...box, from: option.ground, until: option.end ?? FOREVER };
  let score = 0, friends = 0;
  const year = rotates(facts, bed, crop, option.ground);
  if (year != null) { score -= 60; cautions.push({ code: "rotation", year }); }
  const good = new Set(), bad = new Set();
  for (const other of things) {
    if (!together(own, other)) {
      // The same family right after itself keeps its pests and diseases going.
      if (crop.rotates && other.family === crop.family && other.until < own.from && touching(own, other)) { score -= 25; cautions.push({ code: "after_family", name: other.name }); }
      continue;
    }
    const close = near(own, other);
    if (crop.enemies.includes(other.crop_id)) { score -= close ? 50 : 15; if (close) bad.add(other.name); }
    else if (crop.friends.includes(other.crop_id)) { if (close) { friends += 8; good.add(other.name); } }
    else if (close && crop.rotates && other.family === crop.family && other.crop_id !== crop.id) score += 4;
  }
  score += Math.min(friends, 18);
  if (good.size) reasons.push({ code: "friends", names: [...good] });
  if (bad.size) cautions.push({ code: "enemies", names: [...bad] });
  const soil = bed.ground && crop.soils[bed.ground];
  if (soil) {
    score += { good: 5, ok: -8, poor: -40 }[soil.fit];
    if (soil.fit === "good") reasons.push({ code: "soil", ground: bed.ground });
    else cautions.push({ code: `soil_${soil.fit}`, ground: bed.ground, help: soil.help });
  }
  const sun = sunFit(crop, bed);
  if (sun) {
    score += { good: 10, ok: 0, less: -25, poor: -60 }[sun];
    if (sun === "good") reasons.push({ code: "sun", sun: bed.sun });
    else if (sun !== "ok") cautions.push({ code: `sun_${sun}`, sun: bed.sun, wants: crop.sun });
  }
  if (bed.location === "greenhouse") { score += crop.glass ? 20 : -15; if (crop.glass) reasons.push({ code: "glass" }); }
  else if (bed.location === "pot" && crop.spacing_cm > 50) { score -= 30; cautions.push({ code: "small" }); }
  if (box.width < crop.spacing_cm * 0.8 || box.length < rowOf(crop) * 0.8) cautions.push({ code: "small" });
  const crowd = new Set([...things.filter((o) => together(own, o)).map((o) => o.crop_id), crop.id]).size;
  score -= 4 * Math.max(0, crowd - MAX_CROPS_PER_BED);
  // High crops at one end of the bed, so they shade as little as possible.
  if (TALL.has(crop.id) && box.y <= EDGE) score += 3;
  return { score, reasons, cautions: cautions.filter((c, i) => cautions.findIndex((o) => o.code === c.code) === i) };
}

// Put one crop in its best spot.
function place(facts, beds, crop, count) {
  let best = null;
  for (const bed of facts.beds) {
    const things = beds.get(bed.id), options = crop.options[bed.location] ?? [];
    for (const option of options) {
      const months = { from: option.ground, until: option.end ?? FOREVER };
      const free = emptySpots(roomOf(bed), things.filter((o) => together(o, months)));
      for (const spot of free) {
        const s = shape(crop, count, spot);
        if (!s) continue;
        const right = spot.x + spot.width - s.width, low = spot.y + spot.length - s.length;
        for (const [x, y] of [[spot.x, spot.y], [spot.x, low], [right, spot.y], [right, low]]) {
          const box = { x, y, width: s.width, length: s.length };
          const { score } = rate(facts, bed, things, crop, option, box);
          const total = score - 4 * (option.ground - options[0].ground) + 30 * Math.min(1, s.count / count);
          if (!best || total > best.total + 1e-9) best = { total, bed, option, box, months, tight: s.count < count * 0.5 };
        }
      }
    }
  }
  if (!best) return null;
  const { bed, option, months } = best;
  const thing = { ...whole(best.box), ...months, crop, crop_id: crop.id, name: crop.name, family: crop.family, lasting: crop.lasting, fresh: true, option, bed };
  beds.get(bed.id).push(thing);
  return { total: best.total, tight: best.tight, thing };
}

function* orders(list) {
  if (list.length <= 4) {
    const all = (rest) => (rest.length < 2 ? [rest] : rest.flatMap((item, i) => all(rest.filter((_, j) => j !== i)).map((tail) => [item, ...tail])));
    yield* all(list);
    return;
  }
  const by = (key) => [...list].sort((a, b) => { const [x, y] = [key(a), key(b)]; return x < y ? -1 : x > y ? 1 : a.crop.id < b.crop.id ? -1 : 1; });
  yield by((d) => -d.count * d.crop.spacing_cm * rowOf(d.crop));
  yield by((d) => d.crop.family);
  yield by((d) => d.first);
  // A few more in a mixed order that is the same every time.
  let seed = 7;
  for (let i = 0; i < 9; i++) {
    const mixed = [...list];
    for (let j = mixed.length - 1; j > 0; j--) { seed = (seed * 1103515245 + 12345) % 2147483648; const k = seed % (j + 1); [mixed[j], mixed[k]] = [mixed[k], mixed[j]]; }
    yield mixed;
  }
}

const indexOf = (facts) => new Map(facts.crops.map((crop) => [crop.id, crop]));

/** Friends and enemies among a choice of crops. */
export function pairs(facts, ids) {
  const byId = indexOf(facts), chosen = [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
  const friends = [], enemies = [];
  chosen.forEach((a, i) => chosen.slice(i + 1).forEach((b) => {
    if (a.enemies.includes(b.id) || b.enemies.includes(a.id)) enemies.push([a.id, b.id]);
    else if (a.friends.includes(b.id) || b.friends.includes(a.id)) friends.push([a.id, b.id]);
  }));
  return { friends, enemies };
}

/** Where the chosen crops go. */
export function advise(facts, ids, persons = 2) {
  const byId = indexOf(facts), chosen = [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
  const locations = new Set(facts.beds.map((bed) => bed.location));
  const unplaced = [], wanted = [];
  for (const crop of chosen) {
    const first = Math.min(...[...locations].map((l) => crop.options[l]?.[0]?.ground ?? FOREVER));
    if (facts.beds.length && first === FOREVER) unplaced.push({ crop_id: crop.id, reason: "place" });
    else wanted.push({ crop, count: needed(crop, persons), first });
  }
  const result = { spots: [], unplaced, pairs: pairs(facts, ids), scale: 1, beds: [] };
  if (!facts.beds.length) return result;
  const present = standing(facts, byId, persons);
  let best = null;
  for (const scale of SCALES) {
    for (const order of orders(wanted)) {
      const beds = new Map([...present].map(([id, things]) => [id, [...things]]));
      const spots = [], missing = [];
      let score = 0, tight = 0;
      for (const { crop, count } of order) {
        const done = place(facts, beds, crop, Math.max(1, Math.round(count * scale)));
        if (done) { score += done.total; tight += Number(done.tight); spots.push(done.thing); } else { score -= 100; missing.push(crop.id); }
      }
      // First everything a spot, then no crop with only a corner, then the nicest layout.
      const better = !best ? 1 : best.missing.length - missing.length || best.tight - tight || (scale === best.scale ? score - best.score : 0);
      if (better > 1e-9) best = { beds, spots, missing, tight, score, scale };
    }
    if (!best.missing.length && !best.tight) break;
  }
  result.scale = best.scale;
  unplaced.push(...best.missing.map((crop_id) => ({ crop_id, reason: "room" })));
  for (const bed of facts.beds) {
    const things = best.beds.get(bed.id);
    const spots = things.filter((o) => o.fresh).sort((a, b) => a.y - b.y || a.x - b.x).map((spot) => {
      // Look again at the neighbours: a later crop may have come next to it.
      const { reasons, cautions } = rate(facts, bed, things.filter((o) => o !== spot), spot.crop, spot.option, spot);
      return { crop_id: spot.crop_id, name: spot.name, bed_id: bed.id, area: whole(spot), ...grid(spot.crop, spot), option: spot.option, batches: spot.crop.need?.batches ?? 1, tall: TALL.has(spot.crop_id), reasons, cautions, next: spot.lasting ? null : after(facts, bed, things, spot, 3) };
    });
    result.spots.push(...spots);
    result.beds.push({ id: bed.id, name: bed.name, width: bed.width, length: bed.length, location: bed.location, things: things.map(drawn) });
  }
  return result;
}

const drawn = (o) => ({ ...whole(o), crop_id: o.crop_id, name: o.name, fresh: Boolean(o.fresh), done: Boolean(o.done), guessed: Boolean(o.guessed), id: o.plant?.id ?? null, from: o.from, until: o.until });

// ---------- after the harvest ----------

// What can go into a spot from a month on. `before` is what stood there.
function candidates(facts, bed, things, spot, from, before, number) {
  // This month or the next; when the season is over, the first month in which something can go in again.
  for (const wait of [1, 3, 5]) {
    const picks = goesIn(facts, bed, things, spot, from, wait, before, number);
    if (picks.length) return picks;
  }
  return [];
}

function goesIn(facts, bed, things, spot, from, wait, before, number) {
  const others = things.filter((o) => o !== before && !o.done);
  // Something else may already be planned here for later.
  const limit = Math.min(FOREVER, ...others.filter((o) => o.from >= from && touching(o, spot)).map((o) => o.from));
  const found = [], green = [];
  for (const crop of facts.crops) {
    if (crop.extended || crop.lasting || (before && crop.id === before.crop_id)) continue;
    const option = (crop.options[bed.location] ?? []).find((o) => o.ground >= from && o.ground <= from + wait && (o.end ?? FOREVER) < limit);
    if (!option) continue;
    // Harvest months of a crop that stood there already last year do not count.
    if (option.harvest != null && (option.harvest - (option.sow ?? option.ground) + 1) * 30 < (crop.days_to_harvest ?? 0) * 0.7) continue;
    if (crop.kind === "green_manure") { if (!(crop.rotates && before?.family === crop.family)) green.push({ crop_id: crop.id, name: crop.name, option, area: spot, reasons: [{ code: "green" }], score: -crop.spacing_cm }); continue; }
    if (crop.rotates && (before?.family === crop.family || rotates(facts, bed, crop, option.ground) != null)) continue;
    // What grew here earlier this season counts as well.
    if (crop.rotates && bed.history.some((h) => h.family === crop.family && h.year === seasonOf(facts, option.ground)) && !others.some((o) => o.family === crop.family && together(o, { from: option.ground, until: option.end ?? FOREVER }))) continue;
    const s = shape(crop, needed(crop, 2), spot);
    if (!s || spot.width < crop.spacing_cm) continue;
    const { score, reasons, cautions } = rate(facts, bed, others, crop, option, { ...spot, width: s.width, length: s.length });
    if (cautions.some((c) => ["enemies", "soil_poor", "sun_less", "sun_poor", "small"].includes(c.code))) continue;
    // A crop that is still harvested in the same season makes the most of the ground.
    const sameYear = option.harvest != null && seasonOf(facts, option.harvest) === seasonOf(facts, option.ground);
    found.push({
      crop_id: crop.id, name: crop.name, option, reasons, family: crop.family, area: whole({ ...spot, width: s.width, length: s.length }),
      score: score + (crop.common ? 20 : 0) - (crop.glass && bed.location !== "greenhouse" ? 12 : 0) + (sameYear ? 12 : 0) + ((crop.days_to_harvest ?? 90) <= 60 ? 5 : 0) - 3 * (option.ground - from),
    });
  }
  const order = (a, b) => b.score - a.score || (a.crop_id < b.crop_id ? -1 : 1);
  const picks = [], families = new Map();
  for (const item of found.sort(order)) {
    if ((families.get(item.family) ?? 0) >= 2) continue;
    families.set(item.family, (families.get(item.family) ?? 0) + 1);
    picks.push(item);
    if (picks.length === number) break;
  }
  if (green.length) picks.push(green.sort(order)[0]);
  return picks.map(({ score: _score, family: _family, ...item }) => ({ ...item, green: item.option.harvest == null }));
}

function after(facts, bed, things, before, number) {
  if (before.until >= FOREVER) return null;
  const from = Math.max(facts.now, before.until + 1);
  return { from, picks: candidates(facts, bed, things, whole(before), from, before, number) };
}

/** Per bed the spots that are free now or later this year, with what can go in. The first one first. */
export function followUps(facts, persons = 2) {
  const present = standing(facts, indexOf(facts), persons), result = [];
  for (const bed of facts.beds) {
    const things = present.get(bed.id), busy = things.map((o) => (o.done ? { ...o, from: facts.now, until: facts.now + 2 } : o));
    // Empty ground, at most two spots per bed.
    for (let i = 0; i < 2; i++) {
      const [spot] = emptySpots(roomOf(bed), busy.filter((o) => together(o, { from: facts.now, until: facts.now + 2 }))).filter((r) => size(r) >= SMALLEST && Math.min(r.width, r.length) >= 20).sort((a, b) => size(b) - size(a));
      if (!spot) break;
      busy.push({ ...spot, from: facts.now, until: FOREVER });
      const next = candidates(facts, bed, things, whole(spot), facts.now, null, 4);
      result.push({ bed_id: bed.id, bed: bed.name, area: whole(spot), from: facts.now, plant_id: null, after: null, clear: false, picks: next });
    }
    for (const thing of things) {
      if (thing.lasting) continue;
      const next = after(facts, bed, things, thing, 4);
      if (next) result.push({ bed_id: bed.id, bed: bed.name, area: whole(thing), plant_id: thing.plant.id, after: thing.name, crop_id: thing.crop_id, clear: thing.done, ...next });
    }
  }
  return result.sort((a, b) => a.from - b.from || facts.beds.findIndex((x) => x.id === a.bed_id) - facts.beds.findIndex((x) => x.id === b.bed_id) || a.area.y - b.area.y || a.area.x - b.area.x);
}

// ---------- the written guide ----------

/** Per bed, in the order in which they stand, everything about each plant. */
export function guide(facts, persons = 2) {
  const byId = indexOf(facts), present = standing(facts, byId, persons);
  return facts.beds.map((bed) => {
    const things = present.get(bed.id);
    const plants = [...things].sort((a, b) => a.y - b.y || a.x - b.x).map((thing) => {
      const { plant, crop } = thing;
      const others = things.filter((o) => o !== thing && !o.done && together(o, thing));
      const names = (list, test = () => true) => [...new Set(others.filter((o) => list?.includes(o.crop_id) && test(o)).map((o) => o.name))];
      const kind = { spacing_cm: plant.spacing_cm || crop?.spacing_cm || 30, row_spacing_cm: plant.row_spacing_cm ?? crop?.row_spacing_cm };
      return {
        plant, crop, area: whole(thing), guessed: Boolean(thing.guessed), start: thing.start, row_cm: rowOf(kind), spacing_cm: kind.spacing_cm, ...grid(kind, thing),
        soil: (bed.ground && crop?.soils[bed.ground]) || null, sun: crop || plant.sun ? sunFit({ sun: plant.sun ?? crop.sun }, bed) : null,
        // Next to it, or only in the same bed.
        friends: names(crop?.friends), enemies: names(crop?.enemies, (o) => near(o, thing)), apart: names(crop?.enemies, (o) => !near(o, thing)),
        rotation: crop ? rotates(facts, bed, crop, thing.from) : null, tall: TALL.has(plant.crop_id),
        next: thing.lasting ? null : after(facts, bed, things, thing, 3),
      };
    });
    return { bed, plants, things: things.map(drawn) };
  });
}

/** The spots of plants that never got one, so the drawing keeps them where the advice counted on. */
export function guessedSpots(facts, bedIds, persons = 2) {
  const present = standing(facts, indexOf(facts), persons);
  return [...new Set(bedIds)].map((bed) => ({ bed, plants: (present.get(bed) ?? []).filter((o) => o.guessed && !o.full && !o.done).map((o) => ({ plant: o.plant.id, area: whole(o) })) })).filter((b) => b.plants.length);
}
