// The shape of a bed: round, a triangle, an L, a U or drawn by hand, with holes for a path or a tree.
// Shared by the drawing (moestuin-garden-view.js) and the sowing advice (moestuin-garden-planting.js),
// in Home Assistant and on the website. shapes.py and shared/src/shapes.ts work out the surface in the same way.
//
// A bed keeps its box: x, y, width and length in cm. Two optional fields say what of that box is soil:
//   outline   null for the whole box, "round", or corners [[x, y], ...] in thousandths of the box
//   cutouts   [{x, y, width, length, round}] in cm from the top left corner of the box

export const EDGE = 5; // width of the plank around a bed in cm
export const MOST_CORNERS = 24;
export const MOST_CUTOUTS = 12;
const CELLS = 60; // the surface is counted on a grid of this many cells each way

/** Corners to start from. */
export const PRESETS = {
  triangle: [[500, 0], [1000, 1000], [0, 1000]],
  corner: [[0, 0], [600, 0], [1000, 400], [1000, 1000], [0, 1000]],
  l: [[0, 0], [400, 0], [400, 600], [1000, 600], [1000, 1000], [0, 1000]],
  u: [[0, 0], [300, 0], [300, 650], [700, 650], [700, 0], [1000, 0], [1000, 1000], [0, 1000]],
};

/** A greenhouse, a cold frame and a pot have their own form. A pot has no holes either. */
export const canShape = (bed) => bed.location !== "greenhouse" && bed.location !== "cold_frame" && bed.location !== "pot";
export const canCut = (bed) => bed.location !== "pot";

const outlineOf = (bed) => (canShape(bed) && (bed.outline === "round" || bed.outline?.length > 2) ? bed.outline : null);

/** The holes, moved back inside when the bed became smaller. */
export function cutoutsOf(bed) {
  if (!canCut(bed) || !bed.cutouts?.length) return [];
  return bed.cutouts.map((c) => {
    const width = Math.min(c.width, bed.width), length = Math.min(c.length, bed.length);
    return { x: Math.max(0, Math.min(c.x, bed.width - width)), y: Math.max(0, Math.min(c.y, bed.length - length)), width, length, round: Boolean(c.round) };
  });
}

/** False for an ordinary rectangle. */
export const isShaped = (bed) => Boolean(outlineOf(bed)) || (canCut(bed) && Boolean(bed.cutouts?.length));

/** The corners in cm within the box. A round bed gets `steps` corners. */
export function corners(bed, steps = 48) {
  const outline = outlineOf(bed), { width: w, length: l } = bed;
  if (outline === "round") return ring({ x: 0, y: 0, width: w, length: l }, steps);
  if (outline) return outline.map(([x, y]) => [(x * w) / 1000, (y * l) / 1000]);
  return [[0, 0], [w, 0], [w, l], [0, l]];
}

/** The corners of a hole, in cm within the box. */
export const holeCorners = (c) => (c.round ? ring(c, 32) : [[c.x, c.y], [c.x + c.width, c.y], [c.x + c.width, c.y + c.length], [c.x, c.y + c.length]]);

const ring = ({ x, y, width, length }, steps) => Array.from({ length: steps }, (_, i) => { const a = ((i + 0.5) / steps) * 2 * Math.PI; return [x + (width / 2) * (1 + Math.cos(a)), y + (length / 2) * (1 + Math.sin(a))]; });

const inRound = (x, y, c, grow) => { const a = c.width / 2 + grow, b = c.length / 2 + grow; return a > 0 && b > 0 && ((x - c.x - c.width / 2) / a) ** 2 + ((y - c.y - c.length / 2) / b) ** 2 < 1; };

export function insideOf(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function edgeDistance(points, x, y) {
  let best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], dx = points[j][0] - ax, dy = points[j][1] - ay, long = dx * dx + dy * dy;
    const t = long ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

/** A test for one bed: is this spot soil, at least `margin` cm from the edge? */
export function soilTest(bed, margin = 0) {
  const outline = outlineOf(bed), holes = cutoutsOf(bed), box = { x: 0, y: 0, width: bed.width, length: bed.length };
  const points = outline && outline !== "round" ? corners(bed) : null;
  return (x, y) => {
    if (outline === "round") { if (!inRound(x, y, box, -margin)) return false; }
    else if (points) { if (!insideOf(points, x, y) || (margin && edgeDistance(points, x, y) < margin)) return false; }
    else if (x < margin || y < margin || x > bed.width - margin || y > bed.length - margin) return false;
    return !holes.some((c) => (c.round ? inRound(x, y, c, margin) : x > c.x - margin && x < c.x + c.width + margin && y > c.y - margin && y < c.y + c.length + margin));
  };
}

/** Which part of the box is soil, from 0 to 1. */
export function soilShare(bed) {
  if (!isShaped(bed)) return 1;
  const soil = soilTest(bed);
  let count = 0;
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) if (soil(((i + 0.5) / CELLS) * bed.width, ((j + 0.5) / CELLS) * bed.length)) count++;
  return count / (CELLS * CELLS);
}

const touching = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.length && b.y < a.y + a.length;

/** The largest empty rectangles that are left between things. */
export function emptySpots(rooms, things) {
  let free = rooms;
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

const found = new WeakMap();

/** The rectangles of soil in a bed, within the planks. An ordinary bed has one; those of another shape overlap. */
export function soilSpots(bed) {
  const room = { x: EDGE, y: EDGE, width: Math.max(10, bed.width - 2 * EDGE), length: Math.max(10, bed.length - 2 * EDGE) };
  if (!isShaped(bed)) return [room];
  if (!found.has(bed)) {
    const blocks = cutoutsOf(bed).map((c) => ({ ...c }));
    if (outlineOf(bed)) {
      // Cut the box into strips between the corners. Within a strip every side is one straight line.
      const points = corners(bed, 24), marks = [...new Set([0, bed.length, ...points.map((p) => p[1])])].sort((a, b) => a - b), lines = [];
      marks.forEach((y, i) => { if (!i) return; const from = marks[i - 1], n = Math.max(1, Math.ceil((y - from) / (bed.length / 10))); for (let k = 0; k < n; k++) lines.push([from + ((y - from) * k) / n, from + ((y - from) * (k + 1)) / n]); });
      for (const [top, low] of lines) {
        if (low - top < 0.01) continue;
        const mid = (top + low) / 2, cross = [];
        points.forEach(([ax, ay], i) => { const [bx, by] = points[(i + 1) % points.length]; if (ay > mid === by > mid) return; const at = (y) => ax + ((bx - ax) * (y - ay)) / (by - ay); cross.push([at(mid), Math.min(at(top), at(low)), Math.max(at(top), at(low))]); });
        cross.sort((a, b) => a[0] - b[0]);
        let x = 0;
        for (let i = 0; i + 1 < cross.length; i += 2) { blocks.push({ x, y: top, width: cross[i][2] - x, length: low - top }); x = cross[i + 1][1]; }
        blocks.push({ x, y: top, width: bed.width - x, length: low - top });
      }
    }
    const wide = blocks.filter((b) => b.width > 0.01).map((b) => ({ x: b.x - EDGE, y: b.y - EDGE, width: b.width + 2 * EDGE, length: b.length + 2 * EDGE }));
    found.set(bed, emptySpots([room], wide).sort((a, b) => b.width * b.length - a.width * a.length).slice(0, 16));
  }
  return found.get(bed);
}

/** How many plants of a patch stand on soil. */
export function countOn(bed, area, columns, rows) {
  if (!isShaped(bed)) return columns * rows;
  const soil = soilTest(bed, EDGE);
  let count = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) if (soil(area.x + (area.width * (i + 0.5)) / columns, area.y + (area.length * (j + 0.5)) / rows)) count++;
  return count;
}

const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
export const surface = (points) => Math.abs(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y; }, 0)) / 2;

/** Does the line around it cross itself? */
export function tangled(points) {
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && crosses(points[i], points[i + 1], points[j], points[(j + 1) % n])) return true;
  return false;
}

/** Do two beds stand on the same ground? One may stand in the bend, or in a hole, of the other. */
export function bedsTouch(a, b) {
  if (!touching(a, b)) return false;
  if (!isShaped(a) && !isShaped(b)) return true;
  const around = (o, i) => cutoutsOf(o).some((c) => !c.round && i.x >= o.x + c.x && i.y >= o.y + c.y && i.x + i.width <= o.x + c.x + c.width && i.y + i.length <= o.y + c.y + c.length);
  if (around(a, b) || around(b, a)) return false;
  const lay = (o) => corners(o).map(([x, y]) => [x + o.x, y + o.y]), p = lay(a), q = lay(b);
  for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) if (crosses(p[i], p[(i + 1) % p.length], q[j], q[(j + 1) % q.length])) return true;
  // One within the other: look just inside the middle of every side.
  const within = (own, other) => own.some(([ax, ay], i) => {
    const [bx, by] = own[(i + 1) % own.length], long = Math.hypot(bx - ax, by - ay) || 1, mx = (ax + bx) / 2, my = (ay + by) / 2;
    return [1, -1].some((s) => { const x = mx - (s * (by - ay)) / long, y = my + (s * (bx - ax)) / long; return insideOf(own, x, y) && insideOf(other, x, y); });
  });
  return within(p, q) || within(q, p);
}

/** Turn corners in thousandths a quarter. */
export const turned = (points) => points.map(([x, y]) => [1000 - y, x]);

/** Give a bed these corners (cm in the garden): its box follows. Returns the fields that change. */
export function fitted(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x = Math.round(Math.min(...xs)), y = Math.round(Math.min(...ys)), width = Math.max(1, Math.round(Math.max(...xs) - x)), length = Math.max(1, Math.round(Math.max(...ys) - y));
  const part = (value, from, size) => Math.max(0, Math.min(1000, Math.round(((value - from) * 1000) / size)));
  const outline = points.map((p) => [part(p[0], x, width), part(p[1], y, length)]);
  const box = outline.length === 4 && outline.every(([a, b]) => (a === 0 || a === 1000) && (b === 0 || b === 1000)) && new Set(outline.map(String)).size === 4;
  return { x, y, width, length, outline: box ? null : outline };
}

/** Leave out the points of a line that lie less than `off` beside it. */
export function thin(points, off) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) { const d = long ? Math.abs(side(a, b, points[i])) / long : Math.hypot(points[i][0] - a[0], points[i][1] - a[1]); if (d > far) { far = d; at = i; } }
  return far > off ? [...thin(points.slice(0, at + 1), off).slice(0, -1), ...thin(points.slice(at), off)] : [a, b];
}

/** Make a line drawn by hand into at most MOST_CORNERS corners, or null when it does not go around anything. */
export function tidied(line) {
  if (line.length < 3) return null;
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), big = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  let points = [];
  for (let off = big / 100; ; off *= 1.3) {
    points = thin([...line, line[0]], off).slice(0, -1);
    // Begin and end of the line hardly ever meet exactly.
    while (points.length > 3 && Math.hypot(points.at(-1)[0] - points[0][0], points.at(-1)[1] - points[0][1]) < big / 25) points.pop();
    if (points.length <= MOST_CORNERS) break;
  }
  if (tangled(points)) {
    // The ends ran past each other: keep the biggest loop.
    let best = null;
    for (let i = 0; i < points.length - 1; i++) for (let j = i + 2; j < points.length; j++) {
      if (!crosses(points[i], points[i + 1], points[j], points[(j + 1) % points.length])) continue;
      const loop = points.slice(i + 1, j + 1);
      if (loop.length > 2 && !tangled(loop) && (!best || surface(loop) > surface(best))) best = loop;
    }
    if (!best) return null;
    points = best;
  }
  return points.length > 2 && surface(points) >= 900 ? points : null;
}
