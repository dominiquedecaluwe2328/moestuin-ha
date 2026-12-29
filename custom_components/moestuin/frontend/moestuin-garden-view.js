/* The living drawing of the garden: every plant on its own spot, through the seasons.
 *
 * <moestuin-garden-view> draws beds and plants on a canvas, from above or at an angle, in the
 * watercolour style of the app. It stores nothing itself. Set `looks` and `data`, and listen to:
 *   garden-bed    {id | null}                        a bed was opened or closed
 *   garden-move   {id, x, y}                         a bed was dragged
 *   garden-area   {bed, plants: [{plant, area}]}     plants got another spot in their bed
 *   garden-time   {date}                             the slider moved
 *   garden-screen {full}                             full screen was asked for, or closed again
 * Home Assistant and the website use this same file.
 */
const INK = "#5b4632";
const BOX = 16; // height of a raised edge in cm
const RAISED = 45; // the same for a raised bed
const EDGE = 5; // width of the plank around a bed in cm

const TEXT = {
  nl: {
    top: "Van boven", angle: "Schuin", view: "Aanzicht", all: "Hele tuin", move: "Bakken verplaatsen", undo: "Ongedaan maken",
    play: "Speel het seizoen af", stop: "Stop", today: "Vandaag", moment: "Moment in het jaar", drawing: "Tekening van je moestuin",
    pick: "Tik op een bak om in te zoomen.", drag: "Sleep een bak naar een andere plek.", hint: "Sleep het vak om het te verplaatsen, of trek aan de gele punt om het groter of kleiner te maken.",
    empty: "Hier staat nog niets.", taken: "Daar staat al iets. Het vak is teruggezet.", noroom: "Daar is geen ruimte meer voor.", full: "Dit past niet meer in de bak.",
    wider: "Breder", narrower: "Smaller", longer: "Langer", shorter: "Korter", done: "Klaar",
    plants: (n, r) => `${n} ${n === 1 ? "plant" : "planten"} in ${r} ${r === 1 ? "rij" : "rijen"}`, spacing: (a, b) => `${a} cm uit elkaar, rijen ${b} cm`,
    good: (l) => `Staat goed bij ${l}.`, bad: (l) => `Staat liever niet bij ${l}.`, and: "en",
    screen: "Volledig scherm", close: "Sluiten", friends: "Goede buren", enemies: "Liever niet naast",
    planned: (d) => `vanaf ${d}`, grows: "groeit", ripe: "oogsten", bloom: "bloeit", over: "voorbij",
    early: "begin", half: "half", late: "eind",
  },
  en: {
    top: "From above", angle: "At an angle", view: "View", all: "Whole garden", move: "Move beds", undo: "Undo",
    play: "Play the season", stop: "Stop", today: "Today", moment: "Moment in the year", drawing: "Drawing of your garden",
    pick: "Tap a bed to zoom in.", drag: "Drag a bed to another spot.", hint: "Drag the patch to move it, or pull the yellow dot to resize it.",
    empty: "Nothing here yet.", taken: "Something already grows there. The patch was put back.", noroom: "There is no room for that.", full: "This no longer fits in the bed.",
    wider: "Wider", narrower: "Narrower", longer: "Longer", shorter: "Shorter", done: "Done",
    plants: (n, r) => `${n} ${n === 1 ? "plant" : "plants"} in ${r} ${r === 1 ? "row" : "rows"}`, spacing: (a, b) => `${a} cm apart, rows ${b} cm`,
    good: (l) => `Grows well next to ${l}.`, bad: (l) => `Better not next to ${l}.`, and: "and",
    screen: "Full screen", close: "Close", friends: "Good neighbours", enemies: "Keep away from",
    planned: (d) => `from ${d}`, grows: "growing", ripe: "harvest", bloom: "in bloom", over: "finished",
    early: "early", half: "mid", late: "late",
  },
  fr: {
    top: "Vue de dessus", angle: "De biais", view: "Vue", all: "Tout le potager", move: "Déplacer les planches", undo: "Annuler",
    play: "Voir la saison défiler", stop: "Arrêter", today: "Aujourd'hui", moment: "Moment de l'année", drawing: "Dessin de votre potager",
    pick: "Touchez une planche pour zoomer.", drag: "Faites glisser une planche vers un autre endroit.", hint: "Faites glisser la zone pour la déplacer, ou tirez sur le point jaune pour changer sa taille.",
    empty: "Rien ici pour l'instant.", taken: "La place est déjà prise. La zone a été remise à sa place.", noroom: "Il n'y a plus assez de place.", full: "Cela ne tient plus dans la planche.",
    wider: "Plus large", narrower: "Moins large", longer: "Plus long", shorter: "Plus court", done: "Terminé",
    plants: (n, r) => `${n} ${n === 1 ? "plante" : "plantes"} sur ${r} ${r === 1 ? "rang" : "rangs"}`, spacing: (a, b) => `${a} cm d'écart, rangs à ${b} cm`,
    good: (l) => `Bon voisinage : ${l}.`, bad: (l) => `À éloigner de : ${l}.`, and: "et",
    screen: "Plein écran", close: "Fermer", friends: "Bons voisins", enemies: "À éloigner de",
    planned: (d) => `dès ${d}`, grows: "pousse", ripe: "à récolter", bloom: "en fleur", over: "terminé",
    early: "début", half: "mi-", late: "fin",
  },
  de: {
    top: "Von oben", angle: "Schräg", view: "Ansicht", all: "Ganzer Garten", move: "Beete verschieben", undo: "Rückgängig",
    play: "Saison abspielen", stop: "Stopp", today: "Heute", moment: "Zeitpunkt im Jahr", drawing: "Zeichnung deines Gartens",
    pick: "Tippe auf ein Beet, um hineinzuzoomen.", drag: "Ziehe ein Beet an eine andere Stelle.", hint: "Ziehe die Fläche, um sie zu verschieben, oder ziehe am gelben Punkt, um die Größe zu ändern.",
    empty: "Hier wächst noch nichts.", taken: "Dort wächst schon etwas. Die Fläche wurde zurückgesetzt.", noroom: "Dafür ist kein Platz mehr.", full: "Das passt nicht mehr ins Beet.",
    wider: "Breiter", narrower: "Schmaler", longer: "Länger", shorter: "Kürzer", done: "Fertig",
    plants: (n, r) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"} in ${r} ${r === 1 ? "Reihe" : "Reihen"}`, spacing: (a, b) => `${a} cm Abstand, Reihen ${b} cm`,
    good: (l) => `Gute Nachbarn: ${l}.`, bad: (l) => `Besser nicht neben: ${l}.`, and: "und",
    screen: "Vollbild", close: "Schließen", friends: "Gute Nachbarn", enemies: "Nicht neben",
    planned: (d) => `ab ${d}`, grows: "wächst", ripe: "ernten", bloom: "blüht", over: "vorbei",
    early: "Anfang", half: "Mitte", late: "Ende",
  },
};

const PALETTE = {
  g: ["#39752f", "#559542", "#80b557"], d: ["#2f6f37", "#458b42", "#69a552"], l: ["#5f9f3f", "#86bd50", "#bcdb78"], b: ["#4d8272", "#6f9f86", "#a3c69c"],
  s: ["#56796a", "#7c9b84", "#a9bfa2"], k: ["#2c4a45", "#41655a", "#64877a"], p: ["#5d3560", "#7c4b7e", "#a273a0"], r: ["#6f2740", "#93385a", "#c47a90"],
};

const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, f) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * f).toString(16).padStart(2, '0'); }).join('');

function smooth(c, p) {
  c.beginPath(); const L = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(p[L - 1], p[0]); c.moveTo(...s);
  for (let i = 0; i < L; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % L])); c.closePath();
}
// Paint: a light wash, darker where the pigment pools at the edge, and a thin ink line on top.
function wash(c, col, x0, y0, x1, y1, px, ink = .75) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, mix(col, '#2c3a1c', .22)); g.addColorStop(.45, col); g.addColorStop(1, mix(col, '#fffbe6', .34));
  c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.lineWidth = 5 * px; c.strokeStyle = mix(col, '#22301a', .45); c.globalAlpha = .3; c.stroke(); c.restore();
  c.lineWidth = px; c.strokeStyle = INK; c.globalAlpha = ink; c.stroke(); c.globalAlpha = 1;
}
// A leaf from (x, y) in direction a (radians).
function leaf(c, x, y, a, len, wid, col, px, o = {}) {
  const e = o.edge, r = o.r || Math.random, n = e === 'ruffle' || e === 'curl' ? 15 : e === 'lobe' || e === 'saw' ? 11 : e === 'palm' ? 9 : 7, pts = [], ph = r() * 6;
  const prof = t => e === 'round' || e === 'palm' ? Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) : e === 'ruffle' || e === 'curl' || e === 'wave' ? Math.sin(Math.PI * Math.min(1, t ** .75)) ** .6 * (.45 + .65 * t) : Math.sin(Math.PI * t ** .8) ** .85;
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) {
    const t = s > 0 ? i / n : 1 - i / n; let w = prof(t) * wid / 2;
    if (e === 'ruffle') w *= 1 + .13 * Math.sin(t * 34 + ph * s); else if (e === 'curl') w *= .85 + .34 * Math.sin(t * 40 + ph * s); else if (e === 'lobe') w *= i % 2 ? 1.25 : .5; else if (e === 'palm') w *= i % 2 ? 1.12 : .84; else if (e === 'saw') w *= i % 2 ? 1.1 : .9; else if (e === 'wave') w *= 1 + .06 * Math.sin(t * 16 + ph);
    const u = t * len, b = (o.bend || 0) * t * t * len; pts.push([x + Math.cos(a) * u - Math.sin(a) * (w * s + b), y + Math.sin(a) * u + Math.cos(a) * (w * s + b)]);
  }
  const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len;
  smooth(c, pts); wash(c, col, x, y, X, Y, px);
  if (len / px > 9) { // veins
    c.strokeStyle = o.vein || mix(col, '#fffce0', .5); c.globalAlpha = .75; c.lineWidth = px * (o.vein ? 2 : 1.3); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len * .5 - Math.sin(a) * (o.bend || 0) * len * .25, y + Math.sin(a) * len * .5 + Math.cos(a) * (o.bend || 0) * len * .25, x + Math.cos(a) * len * .86 - Math.sin(a) * (o.bend || 0) * len * .74, y + Math.sin(a) * len * .86 + Math.cos(a) * (o.bend || 0) * len * .74);
    if (len / px > 20) for (let i = 1; i < 5; i++) for (const s of [1, -1]) { const t = i / 5.5, bx = x + Math.cos(a) * len * t, by = y + Math.sin(a) * len * t, q = prof(t + .1) * wid * .33; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + s * .9) * q, by + Math.sin(a + s * .9) * q); }
    c.stroke(); c.globalAlpha = 1;
  }
}
function blob(c, x, y, rx, ry, col, px, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); wash(c, col, x + rx * .7, y + ry * .7, x - rx * .8, y - ry * .8, px); if (rx / px > 3) { c.fillStyle = '#fff'; c.globalAlpha = .6; c.beginPath(); c.ellipse(x - rx * .35, y - ry * .4, rx * .25, ry * .18, a, 0, 7); c.fill(); c.globalAlpha = 1; } }
function flower(c, x, y, r, col, px, mid = '#e8a51c') { for (let i = 0; i < 5; i++) { const a = i * 1.257; blob(c, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * .4, col, px, a); } c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * .28, 0, 7); c.fill(); }
function stroke(c, pts, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(...pts.slice(2)); c.stroke(); }
function frond(c, x, y, a, len, col, px, up) {
  const bx = x + Math.cos(a) * len, by = y + Math.sin(a) * len + (up ? len * .12 : 0); stroke(c, [x, y, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .6, bx, by], mix(col, '#3a3a1a', .25), px * 1.4);
  for (let i = 1; i < 7; i++) for (const s of [1, -1]) { const t = i / 6.3, q = len * .3 * (1.15 - t), X = x + (bx - x) * t, Y = y + (by - y) * t; for (const k of [.55, 1.05]) stroke(c, [X, Y, X + Math.cos(a + s * k) * q * .6, Y + Math.sin(a + s * k) * q * .6, X + Math.cos(a + s * k * .8) * q, Y + Math.sin(a + s * k * .8) * q], col, Math.max(px * 1.5, len * .035)); }
}

const accentAt = (c, k, x, y, px, r, side) => {
  if (k.m === "pod") leaf(c, x, y, side ? 1.4 + r() * 0.4 : r() * 6, 9, 1.8, k.a, px, { r });
  else if (k.m === "bloom") flower(c, x, y, k.r, k.a, px);
  else if (k.m === "long") { c.save(); c.translate(x, y); c.rotate(side ? 1.45 : r() * 6); blob(c, 8, 0, 10, 2.7, k.a, px); c.restore(); }
  else blob(c, x, y, k.r, k.r, k.a, px);
};

// Describe a plant for the painter: colours, size and what it bears.
function describe(look, spacing) {
  const [shape, palette, w, h, o = {}] = look || ["bush", "g", Math.min(90, spacing + 6), Math.min(90, 15 + spacing), {}];
  return { t: shape, c: PALETTE[palette] || PALETTE.g, d: w, h, edge: o.edge, n: o.n, a: o.a, m: o.m, r: o.m === "bloom" ? Math.min(o.r || 3, w * 0.13) : o.r || 3, f: o.f || (o.m === "flower" ? o.a : null), v: o.v, big: o.big || 1, p: o.p };
}

// Paint one plant around (0, 0) from above. g = growth 0..1, ripe = can be picked, open = in flower.
function paintTop(c, k, g, ripe, open, r, px) {
  const R = (k.d / 2) * (0.16 + 0.84 * g ** 0.85), C = k.c, o = { edge: k.edge, vein: k.v, r }, off = r() * 6;
  const bears = ripe && k.a && k.m !== "flower" && k.m !== "root" && k.m !== "ear";
  if (g < 0.14 && k.t !== "tree") { for (let i = 0; i < 2; i++) leaf(c, 0, 0, off + i * 3.1, Math.max(2, Math.min(R, 7)), Math.max(1.4, Math.min(R, 7) * 0.7), C[2], px, { r }); return; }
  const ring = (n, rad, len, w, col, j = 0.25) => { const s = r() * 6; for (let i = 0; i < n; i++) { const a = s + (i * 6.283) / n; leaf(c, Math.cos(a) * rad, Math.sin(a) * rad, a + (r() - 0.5) * j, len * (0.88 + r() * 0.2), w, col, px, { ...o, bend: (r() - 0.5) * 0.25 }); } };
  const dots = (n, big) => { const size = Math.min(big, R * 0.26); for (let i = 0; i < n; i++) { const a = off + i * 2.4, q = R * (0.15 + r() * 0.65); flower(c, Math.cos(a) * q, Math.sin(a) * q, size, k.f, px); } };
  if (k.t === "rosette") {
    const n = k.n || 7, slim = Boolean(k.n);
    if (k.m === "root" && ripe) blob(c, 0, 0, R * 0.32, R * 0.32, k.a, px);
    ring(n, R * 0.04, R * 0.97, R * (slim ? 0.74 : 0.92), C[0]); ring(n, R * 0.02, R * 0.72, R * (slim ? 0.5 : 0.74), C[1]);
    if (!slim) { ring(6, 0, R * 0.5, R * 0.56, C[2]); ring(4, 0, R * 0.28, R * 0.34, mix(C[2], "#fff8c8", 0.35)); }
    if (k.m === "root" && ripe) blob(c, 0, 0, R * 0.2, R * 0.2, k.a, px);
    if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2.1) * R * 0.3, Math.sin(off + i * 2.1) * R * 0.3, px, r);
  } else if (k.t === "cabbage") {
    ring(7, R * 0.08, R * 0.92, R * 0.95, C[0]); ring(6, R * 0.05, R * 0.7, R * 0.82, C[1]);
    if (g > 0.55) {
      const q = R * 0.42 * Math.min(1, (g - 0.3) / 0.6), col = k.a || C[2]; blob(c, 0, 0, q, q, col, px);
      if (k.a) for (let i = 0; i < 14; i++) { const a = off + i * 2.4, u = q * 0.85 * Math.sqrt(i / 14); blob(c, Math.cos(a) * u, Math.sin(a) * u, q * 0.24, q * 0.22, col, px * 0.7); }
      else for (let i = 0; i < 5; i++) stroke(c, [q * 0.1, q * 0.5, Math.cos(off + i) * q * 0.5, Math.sin(off + i) * q * 0.5, Math.cos(off + i * 1.25) * q * 0.9, Math.sin(off + i * 1.25) * q * 0.9], mix(C[2], "#ffffff", 0.6), px);
    } else ring(4, 0, R * 0.4, R * 0.45, C[2]);
  } else if (k.t === "kale") {
    ring(8, R * 0.1, R * 0.9, R * (k.edge ? 0.56 : 0.32), C[0]); ring(7, R * 0.05, R * 0.66, R * (k.edge ? 0.5 : 0.28), C[1]); ring(5, 0, R * 0.4, R * 0.36, C[2]);
  } else if (k.t === "feather") {
    if (ripe && k.m === "root") blob(c, 0, 0, k.r * 0.6, k.r * 0.6, k.a, px);
    for (let i = 0; i < 9; i++) frond(c, 0, 0, off + i * 0.7 + r() * 0.2, R * (0.75 + r() * 0.3), C[i % 3], px);
    if (k.f && open) dots(5, Math.max(1.6, R * 0.13));
  } else if (k.t === "strap" || k.t === "grass") {
    const n = k.n || (k.t === "grass" ? 12 : 7);
    for (let i = 0; i < n; i++) leaf(c, 0, 0, off + (i * 6.283) / n + r() * 0.3, R * (0.7 + r() * 0.4), Math.max(0.9, Math.min(4, (R * 1.1) / n)), C[i % 3], px, { r, bend: (r() - 0.5) * 0.6 });
    if (k.m === "root" && g > 0.5) blob(c, 0, 0, 2.6 * g, 2.6 * g, k.a, px);
    if (k.m === "ear" && ripe) for (let i = 0; i < 4; i++) leaf(c, 0, 0, off + i * 1.6, R * 0.75, 2.2, k.a, px, { r });
    if (k.f && open) dots(5, Math.max(1.5, R * 0.16)); else if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2) * R * 0.4, Math.sin(off + i * 2) * R * 0.4, px, r);
  } else if (k.t === "fan") {
    const a = 0.5 + r() * 0.5; for (let i = 0; i < 7; i++) leaf(c, 0, 0, a + (i % 2 ? 3.14 : 0) + (r() - 0.5) * 0.6, R * (1.05 - i * 0.1), R * 0.2, C[i % 3], px, { r, bend: (r() - 0.5) * 0.3 });
    if (k.a) blob(c, 0, 0, 1.7, 1.7, k.a, px);
  } else if (k.t === "corn") {
    for (let i = 0; i < 9; i++) leaf(c, 0, 0, off + i * 2.75, R * (1.05 - i * 0.05), R * 0.2, C[i % 3], px, { r, bend: (r() - 0.5) * 0.5 });
    if (g > 0.75) for (let i = 0; i < 7; i++) stroke(c, [0, 0, Math.cos(i) * R * 0.14, Math.sin(i) * R * 0.14, Math.cos(i * 0.9) * R * 0.3, Math.sin(i * 0.9) * R * 0.3], "#d6b25c", 1.2);
  } else if (k.t === "needle") {
    for (let i = 0; i < 26; i++) { const a = off + i * 2.4, L = R * (1 - i / 34); for (let j = 1; j < 9; j++) for (const s of [1, -1]) { const x = (Math.cos(a) * L * j) / 9, y = (Math.sin(a) * L * j) / 9; stroke(c, [x, y, x, y, x + Math.cos(a + s * 0.8) * 3.4, y + Math.sin(a + s * 0.8) * 3.4], C[(i + j) % 3], Math.max(px, 0.7)); } }
    if (k.f && open) dots(12, Math.max(1.4, R * 0.08));
  } else if (k.t === "squash") {
    for (let i = 0; i < 11; i++) { const a = off + i * 2.4, q = R * (0.68 - i * 0.045); stroke(c, [0, 0, Math.cos(a) * q * 0.5, Math.sin(a) * q * 0.4, Math.cos(a) * q, Math.sin(a) * q], k.v || C[2], R * 0.03); }
    for (let i = 0; i < 11; i++) { const a = off + i * 2.4, q = R * (0.5 - i * 0.035), l = R * (0.62 - i * 0.02); leaf(c, Math.cos(a) * q, Math.sin(a) * q, a, l, l * 1.05, C[i % 3], px, o); }
    if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2.1) * R * 0.42, Math.sin(off + i * 2.1) * R * 0.42, px, r);
    if (!k.v && g > 0.75) for (let i = 0; i < 2; i++) flower(c, Math.cos(off + 1 + i * 2.6) * R * 0.28, Math.sin(off + 1 + i * 2.6) * R * 0.28, 7, "#f5b92a", px, "#d98613");
  } else if (k.t === "tree") {
    for (let i = 0; i < 90; i++) { const a = off + i * 2.4, l = Math.max(9, R * 0.3), q = R * 0.86 * Math.sqrt(1 - i / 90) - (i / 90) * l * 0.5; leaf(c, Math.cos(a) * q, Math.sin(a) * q, a + (r() - 0.5) * 1.6, l, l * 0.6, C[Math.min(2, ((i / 90) * 3 + r() * 0.8) | 0)], px, o); }
    if (bears) for (let i = 0; i < 16; i++) { const a = off + i * 2.4, q = R * 0.85 * Math.sqrt(r()); accentAt(c, k, Math.cos(a) * q, Math.sin(a) * q, px, r); }
  } else { // bush, cushion, vine, tall
    const small = k.t === "cushion", n = k.t === "vine" ? 24 : small ? 90 : 20, b = k.big, L = small ? Math.max(2.6, R * 0.24) : R * (k.t === "vine" ? 0.62 : 0.56) * b, reach = small ? 0.86 : (1 - 0.56 * b) * 1.05;
    const wide = k.edge === "lobe" ? 0.8 : k.edge === "round" || k.edge === "palm" ? 0.95 : 0.62;
    for (let i = 0; i < n; i++) { const a = off + i * 2.4, q = R * reach * Math.sqrt(1 - i / n) - (i / n) * L * 0.4; leaf(c, Math.cos(a) * q, Math.sin(a) * q, a + (r() - 0.5) * 0.7, L * (1 - (i / n) * 0.45), L * wide * (1 - (i / n) * 0.4), C[Math.min(2, ((i / n) * 3 + r() * 0.8) | 0)], px, o); }
    if (k.f && open) dots(small ? 9 : 4, small ? 1.6 : 2.6);
    if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < (k.t === "vine" ? 7 : k.t === "tall" ? 1 : 5); i++) { const a = off + i * 2.4, q = k.t === "tall" ? 0 : R * (0.25 + r() * 0.5); accentAt(c, k, Math.cos(a) * q, Math.sin(a) * q, px, r); }
  }
}

// Paint one plant from the side, standing on (0, 0).
function paintSide(c, k, g, ripe, open, r, px) {
  const f = 0.14 + 0.86 * g ** 0.85, H = k.h * f, W = (k.d / 2) * f, C = k.c, o = { edge: k.edge, vein: k.v, r }, U = -Math.PI / 2;
  const bears = ripe && k.a && k.m !== "flower" && k.m !== "root" && k.m !== "ear";
  if (g < 0.14 && k.t !== "tree") { stroke(c, [0, 0, 0, -1, 0, -2.5], C[1], Math.max(px, 0.7)); for (const s of [-1, 1]) leaf(c, 0, -2.3, U + s * 1.1, 3.4, 2, C[2], px, { r }); return; }
  const fan = (n, a, len, w, col, y0 = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, an = t * a + (r() - 0.5) * 0.15; leaf(c, t * W * 0.1, y0, U + an, len * (0.9 + r() * 0.18) * (1 + Math.abs(Math.sin(an)) * Math.max(-0.3, Math.min(0.8, W / H - 1))), w, col, px, { ...o, bend: t * 0.3 }); } };
  const crown = (n, big) => { const size = Math.min(big, W * 0.26); for (let i = 0; i < n; i++) flower(c, (r() - 0.5) * W * 1.3, -H * (0.6 + r() * 0.4), size, k.f, px); };
  if (k.t === "rosette") {
    const n = k.n || 7, slim = Boolean(k.n); fan(n, slim ? 0.8 : 1.35, H, W * (slim ? 0.8 : 1), C[0]); fan(Math.max(2, n - 1), slim ? 0.6 : 1.2, H * 0.8, W * (slim ? 0.7 : 0.85), C[1]); if (!slim) fan(4, 0.8, H * 0.62, W * 0.6, C[2]);
    if (k.m === "root" && ripe) blob(c, 0, -W * 0.12, W * 0.32, W * 0.28, k.a, px); if (k.f && open) crown(3, 2.4); if (bears) accentAt(c, k, 0, -H * 0.95, px, r, 1);
  } else if (k.t === "cabbage") {
    fan(7, 1.4, H, W, C[0]);
    if (g > 0.5) { blob(c, 0, -H * 0.5, W * 0.46, H * 0.44, k.a || C[2], px); if (k.a) for (let i = 0; i < 12; i++) blob(c, (r() - 0.5) * W * 0.75, -H * (0.6 + r() * 0.3), W * 0.11, W * 0.1, k.a, px * 0.7); }
    fan(6, 1.35, H * 0.62, W * 0.85, C[1]);
  } else if (k.t === "kale") {
    stroke(c, [0, 0, 1, -H * 0.3, 0, -H * 0.5], "#9fb383", 3 * f); if (bears) for (let i = 0; i < 12; i++) accentAt(c, k, (i % 2 ? 1 : -1) * (2 + r() * 2), -H * (0.08 + i * 0.045), px, r, 1);
    for (let i = 0; i < 4; i++) fan(6 - i, 1.7 - i * 0.3, W * (1.05 - i * 0.1), W * (k.edge ? 0.5 : 0.28), C[Math.min(2, i)], -H * (0.25 + i * 0.15));
  } else if (k.t === "feather") {
    if (ripe && k.m === "root") blob(c, 0, -k.r * 0.2, k.r * 0.7, k.r * 0.6, k.a, px); for (let i = 0; i < 8; i++) frond(c, 0, 0, U + (i / 7 - 0.5) * 1.5, H * (0.8 + r() * 0.25), C[i % 3], px, 1); if (k.f && open) crown(4, Math.max(2, W * 0.14));
  } else if (k.t === "strap" || k.t === "grass") {
    const n = k.n || (k.t === "grass" ? 10 : 7); for (let i = 0; i < n; i++) leaf(c, 0, -1, U + (i / (n - 1) - 0.5) * 1.2, H * (0.75 + r() * 0.28), Math.max(1.2, 2.6 * f), C[i % 3], px, { r, bend: (i / (n - 1) - 0.5) * 0.5 });
    if (k.m === "root" && g > 0.5) blob(c, 0, -1.6, 3 * g, 2.7 * g, k.a, px); if (k.m === "ear" && ripe) for (let i = 0; i < 3; i++) leaf(c, (i - 1) * W * 0.3, -H * 0.82, U + (i - 1) * 0.25, H * 0.16, 3, k.a, px, { r });
    if (k.f && open) crown(4, Math.max(2, W * 0.16)); else if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, (i - 1) * W * 0.5, -H * (0.85 + r() * 0.15), px, r, 1);
  } else if (k.t === "fan") {
    stroke(c, [0, 0, 0, -H * 0.15, 0, -H * 0.3], "#e9ecd4", 3.4 * f); for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; leaf(c, 0, -H * (0.18 + i * 0.025), U + s * (0.95 - i * 0.1), H * 0.72, 4 * f, C[i % 3], px, { r, bend: s * 0.35 }); }
  } else if (k.t === "corn") {
    stroke(c, [0, 0, 1, -H * 0.5, 0, -H * 0.92], C[1], 3 * f); for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; leaf(c, 0, -H * (0.08 + i * 0.1), U + s * (0.9 - i * 0.05), W * 1.25, 5.5 * f, C[i % 3], px, { r, bend: s * 0.55 }); }
    if (g > 0.75) for (let i = -2; i <= 2; i++) stroke(c, [0, -H * 0.9, i * 2, -H * 0.97, i * 4.5, -H * (1.04 - Math.abs(i) * 0.02)], "#d6b25c", 1.2); if (ripe && k.a) for (const s of [-1, 1]) leaf(c, s * 1.5, -H * (0.4 + s * 0.05), U + s * 0.4, 19, 7, k.a, px, { r });
  } else if (k.t === "needle") {
    for (let i = 0; i < 15; i++) { const a = U + (i / 14 - 0.5) * 1.9, L = H * (0.7 + r() * 0.35); stroke(c, [0, 0, Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.4, Math.cos(a) * L, Math.sin(a) * L], "#8a745a", px * 1.4); for (let j = 3; j < 14; j++) for (const s of [1, -1]) { const x = (Math.cos(a) * L * j) / 13, y = (Math.sin(a) * L * j) / 13; stroke(c, [x, y, x, y, x + Math.cos(a + s * 0.8) * 4, y + Math.sin(a + s * 0.8) * 4], C[(i + j) % 3], Math.max(px, 0.7)); } if (k.f && open) for (let j = 0; j < 4; j++) blob(c, Math.cos(a) * L * (1 - j * 0.06), Math.sin(a) * L * (1 - j * 0.06), 1.8, 1.6, k.f, px); }
  } else if (k.t === "squash") {
    for (let i = 0; i < 11; i++) { const t = (i % 2 ? 1 : -1) * (1 - i / 12), y = -H * (0.35 + 0.5 * (i / 11)); stroke(c, [0, 0, t * W * 0.36, y * 1.1, t * W * 0.72, y], k.v || C[2], k.v ? 3 : 1.8); }
    for (let i = 0; i < 11; i++) { const t = (i % 2 ? 1 : -1) * (1 - i / 12), y = -H * (0.38 + 0.45 * (i / 11)); leaf(c, t * W * 0.6, y + 4, U + t * 1.25, W * 0.52, W * 0.56, C[i % 3], px, o); }
    if (bears) for (const s of [-1, 1]) k.m === "long" ? accentAt(c, k, s * 12 - 8, -4, px, () => 0.02) : accentAt(c, k, s * W * 0.3, -k.r * 0.8, px, r, 1); if (!k.v && g > 0.75) flower(c, W * 0.1, -H * 0.3, 7, "#f5b92a", px, "#d98613");
  } else if (k.t === "vine" || k.t === "tall") {
    if (k.t === "vine") stroke(c, [2, 0, 2, -k.h * 0.5, 2, -k.h * 1.06], "#b99463", 2); stroke(c, [0, 0, -3, -H * 0.5, 0, -H], C[0], 2.2);
    const n = Math.round(5 + 11 * g), wide = k.edge === "lobe" ? 0.62 : k.edge ? 0.85 : 0.6; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, l = W * (0.95 - (i / n) * 0.45); leaf(c, 0, (-H * (i + 1)) / n, U + s * (1.15 + r() * 0.5), l, l * wide, C[i % 3], px, { ...o, bend: s * 0.2 }); }
    if (k.t === "tall") { if (k.a && open) flower(c, 0, -H, k.r, k.a, px, "#7a4a22"); }
    else {
      if (k.f && open) for (let i = 0; i < 4; i++) flower(c, (i % 2 ? 1 : -1) * W * 0.3, -H * (0.45 + i * 0.14), 3, k.f, px);
      if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, y = -H * (0.14 + i * 0.12); if (k.m === "long") { if (i % 2) accentAt(c, k, s * 9, y - 8, px, r, 1); } else if (k.m === "ball") for (const q of [0, 1, 2]) blob(c, s * (7 + q * 2), y + q * k.r * 1.4, k.r, k.r, q === 2 && i > 3 ? mix(k.a, "#f0b050", 0.5) : k.a, px); else accentAt(c, k, s * W * 0.35, y, px, r, 1); }
    }
  } else if (k.t === "tree") {
    stroke(c, [0, 0, 1, -H * 0.2, 0, -H * 0.5], "#8a6a4a", Math.max(5, W * 0.09)); for (const s of [-1, 1]) stroke(c, [0, -H * 0.3, s * W * 0.2, -H * 0.45, s * W * 0.4, -H * 0.6], "#8a6a4a", Math.max(3, W * 0.05));
    for (let i = 0; i < 80; i++) { const a = r() * 6.283, q = Math.sqrt(r()), l = Math.max(9, W * 0.28); leaf(c, Math.cos(a) * q * W * 0.8, -H * 0.66 + Math.sin(a) * q * H * 0.3, U + Math.cos(a) * q * 1.6, l, l * 0.6, C[Math.min(2, ((i / 80) * 3) | 0)], px, o); }
    if (bears) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(r()) * 0.9; accentAt(c, k, Math.cos(a) * q * W * 0.85, -H * 0.66 + Math.sin(a) * q * H * 0.3, px, r, 1); }
  } else { // bush, cushion
    const small = k.t === "cushion", n = small ? 60 : 20, b = k.big; for (let i = -2; i <= 2; i++) stroke(c, [0, 0, i * W * 0.1, -H * 0.3, i * W * 0.26, -H * 0.55], C[0], 1.2);
    for (let i = 0; i < n; i++) { const t = r() * 2 - 1, v = i / n, x = t * W * (small ? 0.9 : 0.62) * (1 - v * 0.25), y = -H * (0.82 - v * 0.68) * (1 - t * t * 0.25), l = small ? Math.max(2.6, W * 0.22) : W * 0.55 * b; leaf(c, x, y, U + t * 1.3 + (r() - 0.5) * 0.5, l, l * (k.edge === "round" ? 0.95 : 0.6), C[2 - Math.min(2, (v * 3) | 0)], px, o); }
    if (k.f && open) crown(small ? 8 : 4, small ? 1.6 : 2.6); if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < 5; i++) accentAt(c, k, (i - 2) * W * 0.34, -H * ((k.m === "bloom" ? 0.45 : 0.2) + r() * 0.55), px, r, 1);
  }
}

// ---------- time ----------

const DAY = 86400000;
const dayOf = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };
const isoOf = (day) => new Date(Math.round(day) * DAY).toISOString().slice(0, 10);
const at = (year, month) => Date.UTC(year, month - 1, 1) / DAY; // month may run past 12
const monthOf = (day) => new Date(day * DAY).getUTCMonth() + 1;
const yearOf = (day) => new Date(day * DAY).getUTCFullYear();
const SEASON = [0.6, 0.6, 0.7, 0.8, 0.95, 1, 1, 1, 1, 0.9, 0.75, 0.6]; // how full a perennial stands, per month

// When a plant is in the ground, can be picked, and is finished (day numbers).
export function lifeOf(plant, look, today) {
  const m = plant.months || {}, harvest = m.harvest || [], sown = m.sow_outdoors || [], out = m.plant_out || [];
  const forever = Boolean(look?.p), direct = !out.length && sown.length > 0;
  const until = (start) => {
    // Sown plants need their full time; young plants already had part of it.
    const least = start + Math.min(300, Math.max(21, (plant.days || 60) * (direct ? 0.8 : 0.55)));
    let ready = least;
    if (harvest.length) {
      for (let i = 0; i < 24; i++) { const first = at(yearOf(start), monthOf(start) + i), last = at(yearOf(start), monthOf(start) + i + 1); if (harvest.includes(monthOf(first + 5)) && last > least) { ready = Math.max(least, first); break; } }
    }
    let end = ready + 30;
    for (let i = 0; harvest.length && i < 12; i++) { const next = at(yearOf(ready), monthOf(ready) + i); if (!harvest.includes(monthOf(next + 5))) break; end = at(yearOf(ready), monthOf(ready) + i + 1); }
    return { start, ready, end: Math.max(end, ready + 21), forever, direct };
  };
  if (plant.start) {
    const life = until(dayOf(plant.start));
    if (plant.gone) life.end = dayOf(plant.gone);
    else life.end = Math.max(life.end, today + 1); // it stands there until you say it is gone
    return life;
  }
  const months = out.length ? out : sown.length ? sown : m.sow_indoors || [];
  if (forever || !months.length) return { ...until(at(yearOf(today), months[0] || 3)), forever: true, planned: true };
  // Not in the ground yet: the first start that is still to come, or this season's if that is still running.
  const starts = [-1, 0, 1].flatMap((y) => months.map((month) => at(yearOf(today) + y, month) + 10)).sort((a, b) => a - b);
  const runs = starts.filter((s, i) => i === 0 || monthOf(s) !== (monthOf(starts[i - 1]) % 12) + 1);
  const next = runs.find((s) => until(s).end > today + 30) ?? starts.at(-1);
  return { ...until(next < today && starts.some((s) => s >= today && s - next < 120) ? starts.find((s) => s >= today) : next), planned: true };
}

// In the south the seasons are half a year apart from those in the north.
const seasonOf = (day, south) => (south ? ((monthOf(day) + 5) % 12) + 1 : monthOf(day));

function stateAt(life, look, plant, day, south) {
  if (life.forever) {
    if (plant.start && day < life.start) return null;
    if (plant.gone && day > life.end) return null;
    const age = plant.start && !life.planned ? Math.min(1, 0.45 + (day - life.start) / 400) : 1, month = seasonOf(day, south);
    return { g: age * SEASON[month - 1], ripe: (plant.months?.harvest || []).includes(monthOf(day)) && age > 0.6, open: month >= 5 && month <= 9, seed: false };
  }
  if (day < life.start || day > life.end) return null;
  const g = Math.min(1, (day - life.start) / Math.max(1, life.ready - life.start));
  const ripe = day >= life.ready;
  return { g, ripe, open: g > 0.75, seed: life.direct && day - life.start < 12 };
}

// ---------- layout ----------

const rim = (b) => (b?.location === "raised" ? RAISED : BOX); // how high the soil lies
const inner = (b) => ({ x: EDGE, y: EDGE, w: Math.max(5, b.width - 2 * EDGE), h: Math.max(5, b.length - 2 * EDGE) });
const crossing = (a, b) => a.life.forever || b.life.forever || (a.life.start < b.life.end && b.life.start < a.life.end);
const touching = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const rows = (q) => { const nx = Math.max(1, Math.floor((q.w + 0.5) / q.sp)), ny = Math.max(1, Math.floor((q.h + 0.5) / q.row)); return { nx, ny, n: nx * ny }; };

// Give the plants of a bed a spot. A saved spot counts; the others share what is left.
export function layout(bed, patches) {
  const room = inner(bed), fit = (q) => { q.w = Math.min(q.w, room.w); q.h = Math.min(q.h, room.h); q.x = Math.max(room.x, Math.min(q.x, room.x + room.w - q.w)); q.y = Math.max(room.y, Math.min(q.y, room.y + room.h - q.h)); };
  const placed = [], open = [];
  for (const q of patches) if (q.area) { Object.assign(q, { x: q.area.x, y: q.area.y, w: q.area.width, h: q.area.length }); fit(q); placed.push(q); } else open.push(q);
  if (!placed.length && open.length) {
    // Side by side along the longest side; crops that follow each other may share a strip.
    const strips = [];
    for (const q of [...open].sort((a, b) => a.life.start - b.life.start)) { const free = open.length > 3 && strips.find((s) => s.every((o) => !crossing(o, q))); if (free) free.push(q); else strips.push([q]); }
    const long = room.w >= room.h, size = (long ? room.w : room.h) / strips.length;
    strips.forEach((s, i) => s.forEach((q) => Object.assign(q, long ? { x: room.x + i * size, y: room.y, w: size, h: room.h } : { x: room.x, y: room.y + i * size, w: room.w, h: size })));
    return patches;
  }
  for (const q of open) {
    const sizes = [[Math.max(q.sp, 60), Math.max(q.row, 50)], [q.sp, q.row], [Math.min(q.sp, 25), Math.min(q.row, 25)], [10, 10]];
    find: for (const [w, h] of sizes) {
      const o = { w: Math.min(w, room.w), h: Math.min(h, room.h), life: q.life }, step = Math.max(5, Math.round(Math.max(room.w, room.h) / 60));
      for (o.y = room.y; o.y + o.h <= room.y + room.h + 0.1; o.y += step) for (o.x = room.x; o.x + o.w <= room.x + room.w + 0.1; o.x += step) if (!placed.some((p) => crossing(p, o) && touching(p, o))) { Object.assign(q, { x: o.x, y: o.y, w: o.w, h: o.h }); placed.push(q); break find; }
    }
    if (q.w === undefined) { Object.assign(q, { x: room.x, y: room.y, w: Math.min(20, room.w), h: Math.min(20, room.h), full: true }); }
  }
  return patches;
}

// ---------- the element ----------

const canvasOf = (w, h) => { const o = document.createElement("canvas"); o.width = Math.max(1, Math.ceil(w)); o.height = Math.max(1, Math.ceil(h)); return o; };
const el = (tag, props = {}, ...children) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); e.append(...children.filter((c) => c != null)); return e; };
const clamp = (v, a, z) => Math.max(a, Math.min(z, v));

const CSS = `
:host { display: block; --gv-ink: #1b2f22; --gv-soft: #53665a; --gv-bg: #fffdf6; --gv-line: #d5dfcf; --gv-tint: #eaf3df; --gv-green: #2f7a35; --gv-bad: #b3341d; color: var(--gv-ink); }
:host([dark]) { --gv-ink: #eaf3e2; --gv-soft: #a9bfae; --gv-bg: #23301f; --gv-line: #41543a; --gv-tint: #2a3a25; --gv-green: #9ad67a; --gv-bad: #ff9c86; }
[hidden] { display: none !important; }
#stage { position: relative; border-radius: 16px; overflow: hidden; background: #fbf6e9; }
canvas { display: block; width: 100%; height: 400px; max-height: var(--gv-height, max(320px, min(66vh, 620px))); touch-action: pan-y; }
button { font: inherit; font-weight: 700; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid var(--gv-line); background: var(--gv-bg); color: var(--gv-ink); cursor: pointer; }
button:focus-visible, input:focus-visible { outline: 3px solid #ffc93c; outline-offset: 2px; }
button:disabled { opacity: 0.45; cursor: default; }
button[aria-pressed="true"] { background: #14432f; border-color: #14432f; color: #fff; }
.bar, .chips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.bar { margin-bottom: 10px; }
.seg { display: flex; margin-inline-start: auto; }
.seg button:first-child { border-radius: 20px 0 0 20px; }
.seg button:last-child { border-radius: 0 20px 20px 0; border-inline-start: 0; }
#time { margin-top: 10px; padding: 8px 14px 10px; border-radius: 16px; background: var(--gv-tint); }
#time .bar { margin: 0; justify-content: space-between; }
output { font-weight: 800; font-size: 1.1rem; }
input[type="range"] { width: 100%; height: 30px; margin: 0; accent-color: var(--gv-green); }
#ticks { display: flex; font-size: 13px; color: var(--gv-soft); }
#ticks span { flex: 1; overflow: hidden; }
#info { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
#info p { margin: 0; }
#info b.name { font-size: 1.1rem; }
.soft { color: var(--gv-soft); font-size: 0.9rem; }
.quiet { background: none; }
#play { padding: 0 12px; line-height: 0; }
.good { color: var(--gv-green); font-weight: 700; }
.bad { color: var(--gv-bad); font-weight: 700; }
.wait { margin: 0; padding: 8px 12px; border-radius: 12px; background: #fdeccd; color: #6d4506; }
:host([dark]) .wait { background: #45391f; color: #f4cd85; }
:host([fill]) { display: flex; flex-direction: column; height: 100%; min-height: 0; }
:host([fill]) #stage { flex: 1; min-height: 160px; }
:host([fill]) canvas { position: absolute; inset: 0; height: 100%; max-height: none; }
:host([fill]) #info { height: 150px; overflow-y: auto; flex: none; }
.chips small { font-weight: 400; color: var(--gv-soft); margin-inline-start: 6px; }
`;

export class MoestuinGardenView extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>
      <div class="bar"><button id="back"></button><button id="undo"></button><button id="screen"></button><div class="seg" role="group"><button id="v0"></button><button id="v1"></button></div></div>
      <div id="stage"><canvas role="img"></canvas></div>
      <div id="time"><div class="bar"><output></output><span class="chips"><button id="now"></button><button id="play"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor"/></svg></button></span></div><input id="when" type="range" min="0" step="1"><div id="ticks" aria-hidden="true"></div></div>
      <div id="info" aria-live="polite"></div>`;
    this._el = (q) => root.querySelector(q);
    this._cv = root.querySelector("canvas");
    this._c = this._cv.getContext("2d");
    Object.assign(this, { _beds: [], _size: { width: 700, length: 450 }, _bed: null, _plant: null, _view: 0, _tilt: 0, _moving: false, _drag: null, _hist: [], _msg: "", _store: new Map(), _cam: null, _W: 0, _H: 0, _dpr: 1, _raf: 0, _last: 0, _timer: 0, _lang: "nl", _day: null, _today: 0 });
    this._still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._bind();
  }

  connectedCallback() {
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this._cv);
    this._fit();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._stop();
  }

  set looks(value) { this._looks = value; this._store.clear(); if (this._data) this.data = this._data; }

  /** {language, dark, today, size, beds, plants, bed, full}. With `full` (true or false) there is a full screen button. */
  set data(data) {
    this._data = data;
    if (this._drag?.on) return; // never pull a patch from under someone's finger
    this._lang = TEXT[data.language] ? data.language : "en";
    this.toggleAttribute("dark", Boolean(data.dark));
    this.toggleAttribute("fill", Boolean(data.full));
    const today = dayOf(data.today);
    if (today !== this._today) {
      this._today = today;
      // From October on the drawing runs through to the end of next year, so the coming season is in view.
      const month = monthOf(today), year = yearOf(today);
      this._from = month >= 10 ? at(year, 10) : at(year, 1);
      this._to = month >= 10 ? at(year + 2, 1) - 1 : at(year + 1, 1) - 1;
      this._day = this._day === null ? today : clamp(this._day, this._from, this._to);
    }
    this._size = data.size;
    this._beds = data.beds.map((b) => {
      const patches = data.plants.filter((p) => p.bed_id === b.id).map((p) => {
        const look = this._looks?.[p.crop_id] || this._looks?.[p.icon], sp = Math.max(1, p.spacing || 30), k = describe(look, sp);
        return { id: p.id, plant: p, area: p.area, sp, row: Math.max(1, p.row || sp), k, key: look ? p.crop_id || p.icon : `?${sp}`, life: lifeOf(p, k, today) };
      });
      return { ...b, patches: layout(b, patches) };
    });
    if (data.bed !== undefined && data.bed !== this._bed) { this._bed = data.bed; this._plant = null; this._msg = ""; }
    if (this._bed && !this._beds.some((b) => b.id === this._bed)) this._bed = null;
    if (!this._patch()) this._plant = null;
    if (this.isConnected) this._fit();
    this._ui();
  }

  /** Show another day (YYYY-MM-DD). */
  set date(iso) { this._day = clamp(dayOf(iso), this._from, this._to); this._ui(); }

  /** True while a bed or patch is being dragged: do not move the element then. */
  get dragging() { return Boolean(this._drag); }

  get _t() { return TEXT[this._lang]; }
  _open() { return this._beds.find((b) => b.id === this._bed) || null; }
  _patch() { return this._open()?.patches.find((q) => q.id === this._plant) || null; }
  _state(q, day = this._day) { return stateAt(q.life, q.k, q.plant, day, this._data?.south); }
  // Plants of the open bed that are not there on this day (still to come, or finished). They are drawn as an empty
  // spot, so a plant that was just added can always be found. Spots that another plant has now are left out.
  _absent(b) {
    const here = b.patches.filter((q) => this._state(q)), taken = [...here];
    return b.patches.filter((q) => {
      if (here.includes(q) || (q !== this._patch() && taken.some((o) => touching({ ...o, x: o.x + 0.5, y: o.y + 0.5, w: o.w - 1, h: o.h - 1 }, q)))) return false;
      taken.push(q);
      return true;
    });
  }
  _fire(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })); }

  // ---------- camera ----------

  get _ky() { return 1 - 0.4 * this._tilt; }
  get _kz() { return 0.85 * this._tilt; }
  _X(x) { return (x - this._cam.x) * this._cam.s + this._W / 2; }
  _Y(y, z = 0) { return ((y - this._cam.y) * this._ky - z * this._kz) * this._cam.s + this._H / 2; }
  _back(sx, sy, z = 0) { return [(sx - this._W / 2) / this._cam.s + this._cam.x, ((sy - this._H / 2) / this._cam.s + z * this._kz) / this._ky + this._cam.y]; }

  // Width and length of what is drawn, in cm.
  _extent() { return [Math.max(this._size.width, ...this._beds.map((e) => e.x + e.width)), Math.max(this._size.length, ...this._beds.map((e) => e.y + e.length))]; }
  _tall(e) { return e.location === "greenhouse" ? 195 : Math.max(40, ...e.patches.map((q) => q.k.h * 0.9 + rim(e))); }
  // How far plants and glass stick out above the back of the garden at an angle (a = how flat the ground lies).
  _headroom(a) { return Math.max(0, ...this._beds.map((e) => this._tall(e) * 0.85 - e.y * a)); }

  _target() {
    const b = this._open(), t = this._view, a = 1 - 0.4 * t, r = b ? [b.x, b.y, b.width, b.length] : [0, 0, ...this._extent()];
    const up = t * (b ? this._tall(b) * 0.85 : this._headroom(a));
    const pad = b ? 22 : 26, h = r[3] * a + up + pad * 2, s = Math.min(this._W / (r[2] + pad * 2), (this._H - 34) / h, 4.2);
    return { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 - (up / 2 - 12 / s) / a, s: Math.max(0.02, s) };
  }

  _fit() {
    // As tall as the garden needs at this width, from above and at an angle.
    const wide = this._cv.clientWidth, [w, h] = this._extent();
    const need = Math.round(Math.max(280, (Math.max(h, h * 0.6 + this._headroom(0.6)) + 52) * Math.min(4.2, wide / (w + 52)) + 34));
    const height = this.hasAttribute("fill") ? "" : `${need}px`; // on a full screen it takes what there is
    if (wide && this._cv.style.height !== height) this._cv.style.height = height;
    const r = this._cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this._cam && r.width === this._W && r.height === this._H && dpr === this._dpr) return this._kick(); // put back after a redraw of the card
    this._dpr = dpr;
    this._W = r.width; this._H = r.height;
    this._cv.width = Math.round(r.width * this._dpr); this._cv.height = Math.round(r.height * this._dpr);
    this._cam = this._target(); this._tilt = this._view;
    this._draw();
  }

  _kick() { if (!this._raf && this.isConnected) { this._last = 0; this._raf = requestAnimationFrame((n) => this._frame(n)); } }

  _frame(now) {
    this._raf = 0;
    if (!this._cam || !this._W) return;
    const t = this._target(), f = this._still || !this._last ? (this._still ? 1 : 0.12) : 1 - Math.exp(-Math.min(120, now - this._last) / 110);
    this._last = now;
    let m = Math.abs(this._view - this._tilt);
    this._tilt += (this._view - this._tilt) * f;
    for (const i of ["x", "y", "s"]) { const d = t[i] - this._cam[i]; this._cam[i] += d * f; m += Math.abs(d) / (i === "s" ? 1 : 100); }
    if (m < 0.004) { this._cam = t; this._tilt = this._view; }
    this._draw();
    if (m >= 0.004) this._raf = requestAnimationFrame((n) => this._frame(n));
  }

  // ---------- painting ----------

  _memo(key, make) {
    if (!this._store.has(key)) { if (this._store.size > 500) this._store.clear(); this._store.set(key, make()); }
    return this._store.get(key);
  }

  _grain() {
    return this._memo("grain", () => { const o = canvasOf(256, 256), g = o.getContext("2d"), d = g.createImageData(256, 256), r = rng(5); for (let i = 0; i < d.data.length; i += 4) { const v = 214 + r() * 41; d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v - 6; d.data[i + 3] = 70; } g.putImageData(d, 0, 0); return o; });
  }

  _lawn(w, h) {
    const m = seasonOf(this._day, this._data?.south), base = m < 3 || m > 11 ? "#c3cc9c" : m < 5 ? "#b9cd8e" : m < 9 ? "#a9cc78" : m < 11 ? "#b5c477" : "#c0c48a";
    return this._memo(`lawn${w}x${h}${base}`, () => {
      const S = Math.min(1.6, 1500 / Math.max(w, h)), u = Math.max(1, Math.max(w, h) / 760), o = canvasOf((w + 120) * S, (h + 120) * S), g = o.getContext("2d"), r = rng(9), p = [];
      g.scale(S, S); g.translate(60, 60);
      for (let i = 0; i < 80; i++) { const t = (i / 80) * 4, k = t | 0, f = t - k, j = r() * 20; p.push(k === 0 ? [f * w, -22 - j] : k === 1 ? [w + 22 + j, f * h] : k === 2 ? [(1 - f) * w, h + 22 + j] : [-22 - j, (1 - f) * h]); }
      smooth(g, p); g.fillStyle = base; g.globalAlpha = 0.75; g.fill(); g.save(); g.clip();
      for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, R = (25 + r() * 80) * u, q = g.createRadialGradient(x, y, 0, x, y, R), col = r() < 0.5 ? "#fdfbe0" : mix(base, "#4f8a3c", 0.55); q.addColorStop(0, col); q.addColorStop(0.8, col); q.addColorStop(1, `${col}00`); g.globalAlpha = 0.1; g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
      g.globalAlpha = 0.45; g.strokeStyle = "#4d7a35"; g.lineWidth = 0.8 * u;
      for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; g.beginPath(); for (const d of [-2.4, 0, 2.4]) { g.moveTo(x + d * 0.4 * u, y); g.lineTo(x + d * u, y - (4 + r() * 3) * u); } g.stroke(); }
      g.restore(); g.globalAlpha = 0.35; g.strokeStyle = "#5d8a3e"; g.lineWidth = 2; smooth(g, p); g.stroke(); return o;
    });
  }

  _soil(w, h) {
    return this._memo(`soil${w}x${h}`, () => {
      const S = Math.min(2, 1200 / Math.max(w, h)), o = canvasOf(w * S, h * S), g = o.getContext("2d"), r = rng(w * 7 + h), n = Math.min(4000, w * h);
      g.scale(S, S); g.fillStyle = "#a27a55"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < Math.min(300, (w * h) / 500); i++) { g.globalAlpha = 0.13; g.fillStyle = r() < 0.55 ? "#6d4a2e" : "#d9b78d"; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 26, 6 + r() * 16, r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < Math.min(n, (w * h) / 45); i++) { g.globalAlpha = 0.4; g.fillStyle = r() < 0.7 ? "#5d3f27" : "#ecd3ac"; g.beginPath(); g.arc(r() * w, r() * h, 0.3 + r() * 0.8, 0, 7); g.fill(); }
      g.globalAlpha = 0.25; g.strokeStyle = "#4b301b"; g.lineWidth = 9; g.strokeRect(0, 0, w, h); return o;
    });
  }

  _sprite(q, st, i) {
    const up = this._tilt > 0.5, stage = Math.round(st.g * 9), va = i % 3, k = q.k;
    // One picture per size step, sharp enough for the zoom level we are heading for.
    const want = Math.min(this._target().s * this._dpr, 900 / Math.max(k.d * 1.5, up ? k.h * 1.35 : 1)), sc = 2 ** (Math.round(Math.log2(want) * 2) / 2);
    return this._memo(`${q.key}|${stage}|${st.ripe}|${st.open}|${up}|${va}|${sc}`, () => {
      const w = k.d * 1.5 + 10, h = up ? k.h * 1.35 + 14 : w, o = canvasOf(w * sc, h * sc), g = o.getContext("2d"), base = up ? h - Math.min(9, k.d * 0.3 + 3) : h / 2;
      g.scale(sc, sc); g.translate(w / 2, base); g.lineJoin = "round";
      let seed = va * 97; for (const ch of q.key) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
      (up ? paintSide : paintTop)(g, k, stage / 9, st.ripe, st.open, rng(seed), Math.max(0.28, 0.8 / sc));
      return { o, w, h, base };
    });
  }

  _poly(pts, fill, a = 1, line = null, lw = 1, la = 1) {
    const c = this._c; c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](this._X(p[0]), this._Y(p[1], p[2] || 0))); c.closePath();
    if (fill) { c.globalAlpha = a; c.fillStyle = fill; c.fill(); } if (line) { c.globalAlpha = la; c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } c.globalAlpha = 1;
  }

  _drawBed(b) {
    const c = this._c, { x, y, width: w, length: h } = b, s = this._cam.s, ky = this._ky, tilt = this._tilt, on = b.id === this._bed, pot = b.location === "pot", glass = b.location === "greenhouse" || b.location === "cold_frame";
    if (this._X(x + w) < -80 || this._X(x) > this._W + 80 || this._Y(y + h) < -40 || this._Y(y) > this._H + 260 * s) return;
    const z = pot ? Math.min(34, w * 0.6) : rim(b), deep = z / BOX, T = Math.min(EDGE, w / 8, h / 8), ink = Math.max(1, s * 0.55), box = (px, py, pw, ph, pz) => [[px, py, pz], [px + pw, py, pz], [px + pw, py + ph, pz], [px, py + ph, pz]];
    const edge = this._drag?.bed === b.id && this._drag.bad ? "#c22f17" : b.warn ? "#d0603a" : INK, bold = edge === INK ? ink : Math.max(3, ink * 2);
    if (pot) {
      const cx = this._X(x + w / 2), rx = (w / 2) * s, cy = this._Y(y + h / 2, z), ry = (h / 2) * s * ky, by = this._Y(y + h / 2, 0);
      c.globalAlpha = 0.2; c.fillStyle = "#3a3a20"; c.beginPath(); c.ellipse(cx + 8 * s, by + 6 * s, rx, ry, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      if (tilt > 0.02) { c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx - rx * 0.72, by); c.ellipse(cx, by, rx * 0.72, ry * 0.72, 0, Math.PI, 0, true); c.lineTo(cx + rx, cy); c.closePath(); wash(c, "#c8714a", cx + rx, by, cx - rx, cy, ink); }
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); wash(c, "#d5835b", cx + rx, cy + ry, cx - rx, cy - ry, bold);
      c.save(); c.beginPath(); c.ellipse(cx, cy, rx * 0.84, ry * 0.84, 0, 0, 7); c.clip(); c.drawImage(this._soil(60, 60), cx - rx, cy - ry, rx * 2, ry * 2); c.restore();
    } else {
      this._poly(box(x + 4 + 3 * deep, y + 4 + 3 * deep, w + 3, h + 3, 0), "#3a3a20", 0.2);
      if (glass) this._glass(b, 0);
      if (tilt > 0.02) {
        this._poly([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, 0], [x, y + h, 0]], "#b98c5c", 1, edge, bold, 0.8); this._poly([[x, y + h, z / 2], [x + w, y + h, z / 2], [x + w, y + h, 0], [x, y + h, 0]], "#8d6238", 0.22, INK, ink * 0.6, 0.5);
        const step = Math.max(40, w / 30); for (let gx = x + step * 0.6; gx + 20 < x + w; gx += step) this._poly([[gx, y + h, z * 0.75], [gx + 20, y + h, z * 0.72]], null, 0, "#7a5531", ink * 0.6, 0.5);
        for (let gz = BOX; gz < z - 5; gz += BOX) this._poly([[x, y + h, gz], [x + w, y + h, gz]], null, 0, INK, ink * 0.8, 0.6); // the planks of a raised bed
      }
      this._poly(box(x, y, w, h, z), "#cfa671", 1, edge, bold, 0.85); c.drawImage(this._soil(w, h), this._X(x + T), this._Y(y + T, z), (w - 2 * T) * s, (h - 2 * T) * s * ky); this._poly(box(x + T, y + T, w - 2 * T, h - 2 * T, z), null, 0, INK, ink * 0.8, 0.7);
      for (const [a, d] of [[0, 0], [w, 0], [w, h], [0, h]]) this._poly([[x + a, y + d, z], [x + a + (a ? -T : T), y + d + (d ? -T : T), z]], null, 0, INK, ink * 0.7, 0.6);
    }
    const here = b.patches.map((q) => [q, this._state(q)]).filter((e) => e[1]), focus = on ? this._patch() : null;
    if (on && !pot) for (const [q] of here) {
      const sel = q === focus, tie = !sel && focus ? this._tie(focus, q) : 0, col = sel ? (this._drag?.bad ? "#c22f17" : "#fff3c4") : tie > 0 ? "#d6f59a" : tie < 0 ? "#ff8a70" : "#f6e6c6";
      c.setLineDash(sel ? [] : [6, 5]); this._poly(box(x + q.x + 1, y + q.y + 1, q.w - 2, q.h - 2, z), col, sel || tie ? 0.34 : 0.08, col, sel ? 3 : 1.6, 0.95); c.setLineDash([]);
    }
    if (on && !pot) for (const q of this._absent(b)) {
      const sel = q.id === this._plant, col = sel ? (this._drag?.bad ? "#c22f17" : "#fff3c4") : "#f6e6c6";
      c.setLineDash([3, 5]); this._poly(box(x + q.x + 1, y + q.y + 1, q.w - 2, q.h - 2, z), col, sel ? 0.34 : 0.14, col, sel ? 3 : 1.6, 0.7); c.setLineDash([]);
    }
    const list = [];
    for (const [q, st] of here) {
      const n = rows(q); let nx = n.nx, ny = n.ny; while (nx * ny > 700) { nx = Math.ceil(nx / 2); ny = Math.ceil(ny / (ny > 6 ? 2 : 1)); } // very full patches are drawn a little thinner
      const dx = q.w / nx, dy = q.h / ny;
      for (let j = 0; j < ny; j++) {
        const py = y + q.y + dy * (j + 0.5); if (st.seed) this._poly([[x + q.x + 3, py, z], [x + q.x + q.w - 3, py, z]], null, 0, "#5a3b22", Math.max(2, 3 * s), 0.4);
        for (let i = 0; i < nx; i++) {
          const m = i + j * nx, px = x + q.x + dx * (i + 0.5) + Math.sin(m * 12.9 + q.x) * q.sp * 0.05;
          if (st.seed) { c.fillStyle = "#f3e2b8"; c.beginPath(); c.arc(this._X(px), this._Y(py, z), Math.max(1, s * 0.9), 0, 7); c.fill(); } else list.push([q, st, m, px, py + Math.sin(m * 7.7) * q.sp * 0.04]);
        }
      }
    }
    list.sort((a, e) => a[4] - e[4] || a[2] - e[2]);
    c.fillStyle = "#3d2814";
    for (const [q, st, , px, py] of list) { const R = q.k.d * 0.5 * (0.16 + 0.84 * st.g); c.globalAlpha = q.sp < 12 ? 0.07 : 0.2; c.beginPath(); c.ellipse(this._X(px + R * 0.16), this._Y(py + R * 0.16, z), R * s, R * s * ky * (tilt > 0.5 ? 0.7 : 1), 0, 0, 7); c.fill(); }
    const v = tilt > 0.5 ? 0.85 : 1;
    for (const [q, st, m, px, py] of list) { const p = this._sprite(q, st, m); c.globalAlpha = focus && focus !== q ? 0.8 : 1; c.drawImage(p.o, this._X(px) - (p.w / 2) * s, this._Y(py, z) - p.base * s * v, p.w * s, p.h * s * v); }
    c.globalAlpha = 1; if (glass) this._glass(b, 1);
  }

  // Panes of a greenhouse, or the low lid of a cold frame.
  _glass(b, front) {
    const { x, y, width: w, length: h } = b, frame = b.location === "cold_frame", my = frame ? y : y + h / 2, w1 = frame ? 26 : 142, r1 = frame ? 52 : 206, a = this._bed ? 0.4 : 1, n = Math.max(2, Math.round(w / 64)), L = Math.max(1.2, this._cam.s * 2), d = [], pane = (p, f, o) => this._poly(p, f, o);
    if (this._tilt < 0.5) {
      if (!front) return; pane([[x, y, BOX], [x + w, y, BOX], [x + w, y + h, BOX], [x, y + h, BOX]], "#dff1ee", 0.2 * a);
      for (let i = 0; i <= n; i++) d.push([[x + (w * i) / n, y, BOX], [x + (w * i) / n, y + h, BOX]]); d.push([[x, y, BOX], [x + w, y, BOX]], [[x, y + h, BOX], [x + w, y + h, BOX]]); if (!frame) d.push([[x, my, BOX], [x + w, my, BOX]]);
      for (const l of d) { this._poly(l, null, 0, INK, L + 1.4, 0.45 * a); this._poly(l, null, 0, "#ffffff", L, 0.9 * a); } return;
    }
    const y0 = front ? y + h : y, E = Math.min(1, (this._tilt - 0.5) * 2) * a; if (frame && !front) return;
    pane([[x, y0, 0], [x + w, y0, 0], [x + w, y0, w1], [x, y0, w1]], "#d3ebe8", 0.2 * E); pane([[x, y0, w1], [x + w, y0, w1], [x + w, my, r1], [x, my, r1]], "#eef8f5", 0.22 * E);
    if (front) for (const gx of [x, x + w]) d.push([[gx, y, 0], [gx, y, frame ? r1 : w1]], [[gx, y, frame ? r1 : w1], [gx, my, r1]]);
    for (let i = 0; i <= n; i++) { const gx = x + (w * i) / n; d.push([[gx, y0, 0], [gx, y0, w1]], [[gx, y0, w1], [gx, my, r1]]); }
    d.push([[x, y0, w1], [x + w, y0, w1]], [[x, my, r1], [x + w, my, r1]]);
    for (const l of d) { this._poly(l, null, 0, INK, L + 1.4, 0.4 * E); this._poly(l, null, 0, "#fffef8", L, 0.95 * E); }
  }

  _tag(text, x, y, o = {}) {
    const c = this._c, fs = o.fs || 14; c.font = `700 ${fs}px ${getComputedStyle(this).fontFamily}`;
    const w = c.measureText(text).width + 16, h = fs + 11; x = clamp(x, w / 2 + 3, Math.max(w / 2 + 3, this._W - w / 2 - 3)); y = Math.min(this._H - h - 3, y);
    c.fillStyle = o.bg || "#fffdf4"; c.strokeStyle = INK; c.lineWidth = 1; c.globalAlpha = 0.95; c.beginPath(); c.roundRect(x - w / 2, y, w, h, 7); c.fill(); c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1;
    c.fillStyle = o.fg || "#2d2a1c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y + h / 2 + 0.5);
  }

  _draw() {
    if (!this._W || !this._cam || this._day === null) return;
    const c = this._c, s = this._cam.s, [w, h] = this._extent();
    c.setTransform(this._dpr, 0, 0, this._dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = "#fbf6e9"; c.fillRect(0, 0, this._W, this._H);
    c.drawImage(this._lawn(w, h), this._X(-60), this._Y(-60), (w + 120) * s, (h + 120) * s * this._ky);
    for (const b of [...this._beds].sort((p, q) => p.y + p.length - q.y - q.length)) this._drawBed(b);
    c.globalCompositeOperation = "multiply"; c.fillStyle = c.createPattern(this._grain(), "repeat"); c.fillRect(0, 0, this._W, this._H); c.globalCompositeOperation = "source-over";
    const b = this._open(), small = this._W < 500;
    if (!b) {
      // Names that would cover another name are left out; the buttons below the drawing have them all.
      const fs = small ? 12 : 15, taken = []; c.font = `700 ${fs}px ${getComputedStyle(this).fontFamily}`;
      for (const e of this._beds) {
        const mark = `${e.warn ? "⚠️ " : ""}${e.dry ? "💧 " : ""}`, wide = Math.max(44, e.width * s + 12); let name = e.name;
        while (name.length > 3 && c.measureText(mark + name).width + 14 > wide) name = `${name.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
        if (name.length < 4 && name !== e.name) name = "";
        if (!name && !mark) continue;
        const x = this._X(e.x + e.width / 2), y = this._Y(e.y + e.length) + 3, w2 = c.measureText(mark + name).width / 2 + 8;
        if (taken.some((o) => Math.abs(o.x - x) < o.w + w2 && Math.abs(o.y - y) < fs + 11)) continue;
        taken.push({ x, y, w: w2 }); this._tag((mark + name).trim(), x, y, { fs });
      }
      return;
    }
    const pot = b.location === "pot";
    const absent = this._absent(b);
    for (const q of b.patches) {
      const away = absent.includes(q); if (!away && !this._state(q)) continue; if (away && pot) continue; const wide = pot ? 400 : q.w * s, n = rows(q).n, sel = q.id === this._plant; const cold = q.plant.start && q.plant.tip?.cold ? "❄️ " : ""; let t = `${cold}${q.plant.name} · ${away ? this._doing(q) : n}`; c.font = `700 14px ${getComputedStyle(this).fontFamily}`;
      if (c.measureText(t).width + 20 > wide) t = cold + q.plant.name; while (t.length > 3 && c.measureText(t).width + 18 > wide) t = `${t.replace(/…$/, "").slice(0, -1)}…`;
      this._tag(t, this._X(b.x + q.x + q.w / 2), this._Y(b.y + q.y + q.h, rim(b)) - 15, sel ? { bg: "#14432f", fg: "#ffffff" } : away ? { bg: "#efe6cd", fg: "#5d5540" } : {});
      if (sel && !pot) { c.fillStyle = "#ffc93c"; c.strokeStyle = "#2b2300"; c.lineWidth = 1.5; c.beginPath(); c.arc(this._X(b.x + q.x + q.w), this._Y(b.y + q.y + q.h, rim(b)), 9, 0, 7); c.fill(); c.stroke(); }
    }
  }

  // ---------- neighbours, words ----------

  // 1 = good neighbours, -1 = bad neighbours, 0 = neither.
  _tie(a, b) {
    const x = a.plant, y = b.plant, has = (p, list, q) => (p[list] || []).includes(q.crop_id);
    if (!x.crop_id || !y.crop_id || x.crop_id === y.crop_id || !crossing(a, b)) return 0;
    return has(x, "enemies", y) || has(y, "enemies", x) ? -1 : has(x, "friends", y) || has(y, "friends", x) ? 1 : 0;
  }

  _say(day) {
    const d = new Date(day * DAY), name = new Intl.DateTimeFormat(this._lang, { month: "long", timeZone: "UTC" }).format(d), n = d.getUTCDate(), part = n < 11 ? this._t.early : n < 21 ? this._t.half : this._t.late;
    return `${part}${part.endsWith("-") ? "" : " "}${name}`;
  }

  _names(list) { const n = [...new Set(list)]; return n.length > 1 ? `${n.slice(0, -1).join(", ")} ${this._t.and} ${n.at(-1)}` : n[0]; }

  _doing(q) {
    const st = this._state(q), t = this._t;
    if (!st) return this._day < q.life.start ? t.planned(this._say(q.life.start)) : t.over;
    if (["picked", "over"].includes(q.plant.state) && this._day >= this._today) return t.over;
    // Herbs that stay for years have no harvest months: pick what you need.
    if (q.plant.state === "pick") return t.grows;
    return st.ripe ? (q.k.m === "bloom" ? t.bloom : t.ripe) : t.grows;
  }

  // ---------- controls ----------

  _bind() {
    const $ = this._el, cv = this._cv, spot = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    $("#back").onclick = () => this._go(null);
    $("#undo").onclick = () => this._undo();
    $("#screen").onclick = () => this._fire("garden-screen", { full: !this._data.full });
    $("#v0").onclick = () => { this._view = 0; this._ui(); };
    $("#v1").onclick = () => { this._view = 1; this._ui(); };
    $("#now").onclick = () => { this._stop(); this._setDay(this._today); };
    $("#play").onclick = () => (this._timer ? this._stop() : this._play());
    $("#when").oninput = (e) => { this._stop(); this._setDay(this._from + Number(e.target.value)); };
    // Only hold back scrolling when a touch starts on something that can be dragged.
    cv.addEventListener("touchstart", (e) => { const p = this._cam && this._pick(...spot(e.touches[0])); if (p && (this._moving || (p.patch && p.patch === this._plant))) e.preventDefault(); }, { passive: false });
    cv.addEventListener("pointerdown", (e) => { if (!this._cam) return; const [sx, sy] = spot(e), p = this._pick(sx, sy); this._drag = { ...p, none: !p, sx, sy, from: this._back(sx, sy, BOX) }; if (p) try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
    cv.addEventListener("pointermove", (e) => this._dragging(e, ...spot(e)));
    cv.addEventListener("pointerup", () => this._drop(false));
    cv.addEventListener("pointercancel", () => this._drop(true));
    this.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._bed) { e.stopPropagation(); if (this._plant) this._select(null); else this._go(null); } });
  }

  _go(id) { this._bed = id; this._plant = null; this._msg = ""; this._moving = false; this._ui(); this._fire("garden-bed", { id }); }
  _select(id) { this._plant = id; this._msg = ""; this._ui(); }
  _setDay(day) { this._day = clamp(day, this._from, this._to); if (this._open()?.location === "pot" && this._patch() && !this._state(this._patch())) this._plant = null; this._ui(); this._fire("garden-time", { date: isoOf(this._day) }); }
  _stop() { clearInterval(this._timer); this._timer = 0; this._playing(); }
  _playing() { const text = this._timer ? this._t.stop : this._t.play, b = this._el("#play"); b.title = text; b.setAttribute("aria-label", text); b.querySelector("path").setAttribute("d", this._timer ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3l15 9-15 9z"); }
  _play() { if (this._day > this._to - 10) this._setDay(this._from); this._plant = null; this._timer = setInterval(() => { if (this._day >= this._to) return this._stop(); this._setDay(this._day + 7); }, 260); this._ui(); }

  _pick(sx, sy) {
    const b = this._open(), [x, y] = this._back(sx, sy, rim(b));
    if (b) {
      const q = this._patch(); if (q && b.location !== "pot" && Math.hypot(this._X(b.x + q.x + q.w) - sx, this._Y(b.y + q.y + q.h, rim(b)) - sy) < 24) return { patch: q.id, size: true };
      const spots = b.location === "pot" ? [] : this._absent(b), inside = b.patches.filter((o) => (this._state(o) || spots.includes(o)) && x >= b.x + o.x && x <= b.x + o.x + o.w && y >= b.y + o.y && y <= b.y + o.y + o.h); return inside.length ? { patch: (inside.find((o) => o === q) || inside[0]).id } : null;
    }
    const near = 10 / this._cam.s, e = [...this._beds].reverse().find((o) => x >= o.x - near && x <= o.x + o.width + near && y >= o.y - near - this._view * 25 && y <= o.y + o.length + near + 14); return e ? { bed: e.id } : null;
  }

  _dragging(e, sx, sy) {
    const d = this._drag; if (!this._cam) return;
    if (!d) { if (e.pointerType === "mouse") { const p = this._pick(sx, sy); this._cv.style.cursor = !p ? "default" : p.size ? "nwse-resize" : this._moving || p.patch === this._plant ? "grab" : "pointer"; } return; }
    if (d.none || (!d.on && Math.hypot(sx - d.sx, sy - d.sy) < 6)) return;
    if (d.patch ? d.patch !== this._plant && e.pointerType !== "mouse" : !this._moving) return;
    const [x, y] = this._back(sx, sy, BOX), dx = Math.round((x - d.from[0]) / 5) * 5, dy = Math.round((y - d.from[1]) / 5) * 5;
    if (d.patch) {
      const b = this._open(), q = b.patches.find((o) => o.id === d.patch); if (b.location === "pot") return;
      if (!d.on) { d.on = true; d.old = { x: q.x, y: q.y, w: q.w, h: q.h }; this._plant = q.id; }
      const o = d.old, room = inner(b);
      if (d.size) { q.w = clamp(o.w + dx, Math.min(q.sp, o.w, room.w), room.x + room.w - o.x); q.h = clamp(o.h + dy, Math.min(q.row, o.h, room.h), room.y + room.h - o.y); }
      else { q.x = clamp(o.x + dx, room.x, room.x + room.w - q.w); q.y = clamp(o.y + dy, room.y, room.y + room.h - q.h); }
      d.bad = this._clash(b, q);
    } else {
      const b = this._beds.find((o) => o.id === d.bed); if (!d.on) { d.on = true; d.old = { x: b.x, y: b.y }; }
      b.x = clamp(d.old.x + dx, 0, Math.max(0, this._size.width - b.width)); b.y = clamp(d.old.y + dy, 0, Math.max(0, this._size.length - b.length));
      const as = (p) => ({ x: p.x, y: p.y, w: p.width, h: p.length }); d.bad = this._beds.some((o) => o !== b && touching(as(o), as(b)));
    }
    this._ui();
  }

  _clash(b, q) { return b.patches.some((o) => o !== q && !o.full && crossing(o, q) && touching({ ...o, x: o.x + 0.5, y: o.y + 0.5, w: o.w - 1, h: o.h - 1 }, q)); }

  _drop(cancelled) {
    const d = this._drag; this._drag = null; if (!d) return;
    if (d.on) {
      const b = d.patch ? this._open() : this._beds.find((o) => o.id === d.bed), q = d.patch && b?.patches.find((o) => o.id === d.patch), thing = q || b;
      if (thing && (d.bad || cancelled)) { Object.assign(thing, d.old); this._msg = cancelled ? "" : this._t.taken; }
      else if (q) this._place(b, q, d.old);
      else if (b) { this._hist.push({ bed: b.id, x: d.old.x, y: d.old.y }); this._fire("garden-move", { id: b.id, x: Math.round(b.x), y: Math.round(b.y) }); }
      return this._ui();
    }
    if (cancelled) return;
    if (d.patch) this._select(d.patch); else if (d.bed && !this._moving) this._go(d.bed); else if (this._bed) this._select(null);
  }

  // Save the spot of a patch. The other plants without a spot are fixed too, so they stay where they are drawn.
  _place(b, q, old) {
    this._msg = ""; this._hist.push({ patch: q.id, in: b.id, old });
    this._keep(b, [q, ...b.patches.filter((o) => o !== q && !o.area && !o.full)]);
  }

  _keep(b, patches) {
    const plants = patches.map((q) => {
      q.area = { x: Math.round(q.x), y: Math.round(q.y), width: Math.max(1, Math.round(q.w)), length: Math.max(1, Math.round(q.h)) };
      q.full = false;
      return { plant: q.id, area: q.area };
    });
    this._fire("garden-area", { bed: b.id, plants });
  }

  _undo() {
    const h = this._hist.pop(); if (!h) return; this._msg = "";
    if (h.bed) { const b = this._beds.find((o) => o.id === h.bed); if (b) { Object.assign(b, { x: h.x, y: h.y }); this._fire("garden-move", { id: b.id, x: h.x, y: h.y }); } }
    else { const b = this._beds.find((o) => o.id === h.in), q = b?.patches.find((o) => o.id === h.patch); if (q) { Object.assign(q, h.old); this._keep(b, [q]); } }
    this._ui();
  }

  // Buttons do the same as pulling the yellow dot: one plant or row more or less.
  _resize(cols, lines) {
    const b = this._open(), q = this._patch(), room = inner(b), n = rows(q), old = { x: q.x, y: q.y, w: q.w, h: q.h };
    if (cols) q.w = Math.min(room.w, Math.max(1, n.nx + cols) * q.sp); if (lines) q.h = Math.min(room.h, Math.max(1, n.ny + lines) * q.row);
    q.x = clamp(q.x, room.x, room.x + room.w - q.w); q.y = clamp(q.y, room.y, room.y + room.h - q.h);
    if (this._clash(b, q) || ((cols > 0 || lines > 0) && rows(q).n <= n.n)) { Object.assign(q, old); this._msg = this._t.noroom; } else this._place(b, q, old);
    this._ui();
  }

  _ui() {
    if (!this._data || this._day === null) return;
    const $ = this._el, t = this._t, b = this._open(), q = this._patch(), set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
    set("#back", t.all); set("#screen", this._data.full ? t.close : t.screen); $("#screen").hidden = this._data.full === undefined; set("#undo", t.undo); set("#v0", t.top); set("#v1", t.angle); set("#now", t.today); this._playing();
    $("#back").hidden = !b; $("#undo").hidden = !this._hist.length; $("#v0").setAttribute("aria-pressed", !this._view); $("#v1").setAttribute("aria-pressed", Boolean(this._view));
    $(".seg").setAttribute("aria-label", t.view); this._cv.setAttribute("aria-label", t.drawing); $("#now").disabled = this._day === this._today;
    const say = this._day === this._today ? t.today : this._say(this._day), full = `${say[0].toUpperCase()}${say.slice(1)}${yearOf(this._day) !== yearOf(this._today) ? ` ${yearOf(this._day)}` : ""}`;
    set("output", full); const when = $("#when"); when.max = this._to - this._from; when.value = this._day - this._from; when.setAttribute("aria-label", t.moment); when.setAttribute("aria-valuetext", full);
    const months = Math.round((this._to + 1 - this._from) / 30.4), ticks = Array.from({ length: months }, (_, i) => new Intl.DateTimeFormat(this._lang, { month: months > 12 || this._W < 480 ? "narrow" : "short", timeZone: "UTC" }).format(new Date(at(yearOf(this._from), monthOf(this._from) + i) * DAY)));
    if ($("#ticks").textContent !== ticks.join("")) $("#ticks").replaceChildren(...ticks.map((m) => el("span", {}, m)));
    if (!this._drag?.on) this._info(b, q);
    this._kick();
  }

  _info(b, q) {
    const t = this._t, box = this._el("#info"), msg = this._msg ? el("p", { class: "bad" }, this._msg) : null, kids = [];
    if (!b) { if (this._beds.length) kids.push(el("p", { class: "soft" }, this._moving ? t.drag : t.pick), msg, el("div", { class: "chips" }, ...(this._moving ? [] : this._beds.map((e) => el("button", { onclick: () => this._go(e.id) }, e.name))), el("button", { class: "quiet", "aria-pressed": String(this._moving), onclick: () => { this._moving = !this._moving; this._msg = ""; this._ui(); } }, this._moving ? t.done : t.move))); }
    else if (q) {
      const n = rows(q), near = b.patches.filter((o) => o !== q), good = near.filter((o) => this._tie(q, o) > 0).map((o) => o.plant.name), bad = near.filter((o) => this._tie(q, o) < 0).map((o) => o.plant.name), pot = b.location === "pot";
      kids.push(el("p", {}, el("b", { class: "name" }, q.plant.name), el("span", { class: "soft" }, ` ${this._doing(q)}`)), el("p", {}, `${t.plants(n.n, n.ny)}. ${t.spacing(Math.round(q.sp), Math.round(q.row))}.`));
      if (good.length) kids.push(el("p", { class: "good" }, t.good(this._names(good)))); if (bad.length) kids.push(el("p", { class: "bad" }, t.bad(this._names(bad))));
      if (q.plant.tip) kids.push(el("p", { class: q.plant.tip.level === "wait" ? "wait" : "soft" }, `${q.plant.tip.cold ? "❄️ " : ""}${q.plant.tip.text}`));
      if (q.plant.good?.length) kids.push(el("p", { class: "soft" }, el("b", { class: "good" }, `${t.friends}: `), q.plant.good.join(", ")));
      if (q.plant.bad?.length) kids.push(el("p", { class: "soft" }, el("b", { class: "bad" }, `${t.enemies}: `), q.plant.bad.join(", ")));
      if (q.full) kids.push(el("p", { class: "bad" }, t.full)); kids.push(msg); if (!pot) kids.push(el("p", { class: "soft" }, t.hint));
      const size = (text, cols, lines, off) => el("button", { onclick: () => this._resize(cols, lines), disabled: off }, text);
      kids.push(el("div", { class: "chips" }, ...(pot ? [] : [size(t.wider, 1, 0), size(t.narrower, -1, 0, n.nx < 2), size(t.longer, 0, 1), size(t.shorter, 0, -1, n.ny < 2)]), el("button", { onclick: () => this._select(null) }, t.done)));
    } else {
      kids.push(msg, b.patches.length ? null : el("p", { class: "soft" }, t.empty));
      kids.push(el("div", { class: "chips" }, ...b.patches.map((o) => el("button", { onclick: () => { if (!this._state(o)) { this._plant = o.id; this._setDay((o.life.start + o.life.ready) / 2); this._plant = o.id; } this._select(o.id); } }, o.plant.name, el("small", {}, o.plant.start && o.plant.tip ? `${o.plant.tip.cold ? "❄️ " : ""}${o.plant.tip.short}` : this._doing(o))))));
    }
    box.replaceChildren(...kids.filter(Boolean));
  }
}

if (!customElements.get("moestuin-garden-view")) customElements.define("moestuin-garden-view", MoestuinGardenView);
