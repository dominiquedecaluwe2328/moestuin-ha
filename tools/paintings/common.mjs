import * as THREE from './node_modules/three/build/three.module.js';
export { THREE };
const W = 1280, H = 720;
export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(26, W / H, .1, 50);
cam.position.set(0, 1.05, 2.6); cam.lookAt(0, .12, 0);
scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x5b4330, 1.25));
export const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.position.set(-2.2, 3.2, 1.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = window.SHR || 6; sun.shadow.bias = -0.0005;
Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 });
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdfe9ff, .5); fill.position.set(2, 1, 2); scene.add(fill);
export let seed = 7; export function reseed(v) { seed = v; } export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const c = (h) => new THREE.Color(h);
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c2 = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c2 - a) * s(yf) + (a - b - c2 + d) * s(xf) * s(yf); }
function fbm(x, y) { let v = 0, a = .5; for (let o = 0; o < 5; o++) { v += a * vnoise(x, y); x *= 2.1; y *= 2.1; a *= .5; } return v; }
export function addSoil() {
// --- soil: a bumpy, crumbly bed with real light and shadow ---
window.SOIL = window.SOIL || {};
const S = Object.assign({ size: 7, seg: 420, dark: '#2f2219', light: '#6b5440', z0: -2.5 }, window.SOIL);
const sg = new THREE.PlaneGeometry(S.size, S.size, S.seg, S.seg); sg.rotateX(-Math.PI / 2);
const sp = sg.attributes.position; const scol = [];
for (let i = 0; i < sp.count; i++) {
  const x = sp.getX(i), z = sp.getZ(i);
  const n = fbm(x * 3, z * 3), m = fbm(x * 18 + 5, z * 18), k = fbm(x * 60, z * 60);
  sp.setY(i, (n - .5) * .06 + (m - .5) * .018 + (k - .5) * .006);
  const cc = c(S.dark).lerp(c(S.light), Math.min(1, Math.max(0, (m - .3) * 1.6 + (k - .5) * .5)));
  scol.push(cc.r, cc.g, cc.b);
}
sg.setAttribute('color', new THREE.Float32BufferAttribute(scol, 3)); sg.computeVertexNormals();
const soil = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
soil.receiveShadow = true; soil.position.z = S.z0 + S.size / 2; scene.add(soil);
// clods and crumbs
const clodG = new THREE.IcosahedronGeometry(1, 3);
const cp = clodG.attributes.position;
for (let i = 0; i < cp.count; i++) { const f = .8 + .45 * fbm(cp.getX(i) * 1.7 + 3, cp.getY(i) * 1.7 + cp.getZ(i) * 1.3); cp.setXYZ(i, cp.getX(i) * f, cp.getY(i) * f * .45, cp.getZ(i) * f); }
clodG.computeVertexNormals();
const clods = new THREE.InstancedMesh(clodG, new THREE.MeshStandardMaterial({ roughness: 1 }), 900); clods.count = window.SOIL && window.SOIL.clods || 450;
const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
for (let i = 0; i < 900; i++) {
  const x = (rnd() - .5) * 4, z = S.z0 + rnd() * 4.2, r = .006 + Math.pow(rnd(), 3) * .03;
  q.setFromEuler(e3.set(rnd() * 3, rnd() * 3, rnd() * 3));
  mtx.compose(new THREE.Vector3(x, r * .3, z), q, new THREE.Vector3(r, r, r));
  clods.setMatrixAt(i, mtx); clods.setColorAt(i, c(S.dark).lerp(c(S.light), rnd() * 1.1));
}
clods.castShadow = clods.receiveShadow = true; scene.add(clods);
scene.fog = new THREE.Fog(new THREE.Color(S.fog || '#7d6a58'), 2.4, 5.2);
}


export function leaf({ L, Wd, elev, curl, cup, ruf, freq, base, mid, edge, az, r0 = 0, teeth = 0, depth = 0, shape = 'round', rough = .5, veinAmt = .0, bump = .006, ribAmt = .55, roll = 0, ribColor = '#f4f8dc', ground = true, nu = 40, nv = 60 }) {
  const pos = [], col = [], idx = [];
  const ph = rnd() * 6;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    let w;
    if (shape === 'round') { const e = 1 - Math.pow((v - .6) / .4, 2); w = Math.max(Wd * Math.sqrt(Math.max(0, e)), Wd * .1 * (1 - v)); }
    else { w = Wd * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, .7))), .9) * 1.05; }
    if (teeth) w *= 1 - depth * Math.pow((v * teeth) % 1, 1.6) * Math.min(1, v * 4);
    // centreline: starts at elevation, curls outward/down along the length
    const ang = elev - curl * v;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1;
      const edgeF = Math.max(0, (Math.abs(u) - .45) / .55);
      const wave = ruf * edgeF * edgeF * (Math.sin(v * freq + ph + u * 2) + .45 * Math.sin(v * freq * 2.3 + ph * 2)) * (.4 + v);
      const tipWave = ruf * Math.pow(v, 6) * Math.sin(u * freq * .6 + ph) * .8;
      // position in leaf frame (x across, s along, n normal)
      const x = u * w;
      const n = cup * u * u * w + wave + tipWave + bump * Math.sin(x * 70 + v * 9) * Math.sin(v * 45 + u * 5);
      pos.push([x, v, n, ang]);
      // colour: pale base and midrib, greener toward the edge and tip
      const t = Math.min(1, .25 * v + .75 * Math.abs(u) * (.4 + .6 * v));
      const cc = t < .5 ? c(base).lerp(c(mid), t / .5) : c(mid).lerp(c(edge), (t - .5) / .5);
      const rib = Math.exp(-Math.pow(u / .05, 2)) * (1 - v) * ribAmt;
      const vein = Math.pow(Math.max(0, Math.cos((v * 9 - Math.abs(u) * 3.2) * Math.PI)), 30) * veinAmt * (1 - Math.abs(u));
      cc.lerp(c(ribColor), Math.min(1, rib + vein));
      const shade = .92 + .08 * Math.sin(v * freq + ph);
      col.push(cc.r * shade, cc.g * shade, cc.b * shade);
    }
  }
  // integrate the centreline so the leaf arcs smoothly
  const verts = [];
  for (let j = 0; j <= nv; j++) {
    let y = 0, z = 0;
    for (let k = 0; k < j; k++) { const a = pos[k * (nu + 1)][3]; y += Math.sin(a) * L / nv; z += Math.cos(a) * L / nv; }
    for (let i = 0; i <= nu; i++) {
      const [x, , n, a] = pos[j * (nu + 1) + i];
      // normal of the centreline in the (y,z) plane
      const ny = Math.cos(a), nz = -Math.sin(a);
      verts.push(x, ground ? Math.max(.035 + Math.abs(x) * .02, y + n * ny) : y + n * ny, z + n * nz + r0);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.rotation.order = 'YXZ'; mesh.rotation.y = az; mesh.rotation.z = roll;
  return mesh;
}

export function hashF(x, y) { return hash(x, y); }
export { fbm };
export function finish() { if (!window.NOWHITE) renderer.setClearColor(0xffffff, 1); renderer.render(scene, cam); window.done = true; }

// ---------- shared helpers for the crop scenes ----------
export function shadowGround(op = .45) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: op }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); return g;
}
export function view(p, l) { cam.position.set(...p); cam.lookAt(...l); }
// Surface of revolution around the y axis. prof(t) -> [radius, y], t 0..1 from bottom to top.
// col(t, a, x, y, z) -> THREE.Color. deform(t, a) -> radial factor.
export function lathe(prof, col, { na = 64, nt = 80, deform = null, mat = {} } = {}) {
  const pos = [], cl = [], idx = [];
  for (let j = 0; j <= nt; j++) {
    const t = j / nt, [r0, y] = prof(t);
    for (let i = 0; i <= na; i++) {
      const a = i / na * Math.PI * 2, r = r0 * (deform ? deform(t, a) : 1);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, y, z); const cc = col(t, a, x, y, z); cl.push(cc.r, cc.g, cc.b);
    }
  }
  for (let j = 0; j < nt; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; idx.push(a, a + na + 1, a + 1, a + 1, a + na + 1, a + na + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }, mat)));
  m.castShadow = m.receiveShadow = true; return m;
}
export function tube(points, r, color, { hairs = 0, rough = .65, r1 = null } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 48, r, 10, false);
  if (r1 !== null) { const p = geo.attributes.position; const n = 49; // taper
    for (let i = 0; i < p.count; i++) { const seg = Math.floor(i / 11), t = seg / (n - 1), c0 = curve.getPoint(Math.min(1, t));
      const f = 1 + (r1 / r - 1) * t; p.setXYZ(i, c0.x + (p.getX(i) - c0.x) * f, c0.y + (p.getY(i) - c0.y) * f, c0.z + (p.getZ(i) - c0.z) * f); }
    geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough }));
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  if (hairs) {
    const hm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0004, .0002, r * .8, 3), new THREE.MeshStandardMaterial({ color: '#d4e0bc', roughness: .8, transparent: true, opacity: .6 }), hairs);
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < hairs; i++) { const p = curve.getPoint(rnd()), a = rnd() * 6.28; const dir = new THREE.Vector3(Math.cos(a), rnd() - .5, Math.sin(a)).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); mt.compose(p.clone().add(dir.clone().multiplyScalar(r * 1.15)), q, new THREE.Vector3(1, 1, 1)); hm.setMatrixAt(i, mt); }
    g.add(hm);
  }
  g.curve = curve; return g;
}
export function mix(a, b, t) { return c(a).lerp(c(b), t); }
let _ctex = null;
export function contact(x, z, rx, rz, op = .55) {
  if (!_ctex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(40,28,16,1)'); gr.addColorStop(.5, 'rgba(40,28,16,.55)'); gr.addColorStop(1, 'rgba(40,28,16,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); _ctex = new THREE.CanvasTexture(cv); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: _ctex, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(rx * 2, rz * 2, 1); m.position.set(x, .002, z); m.renderOrder = -1; scene.add(m); return m;
}
export function smoothProfile(P, R) {
  const curve = new THREE.SplineCurve(P.map(p => new THREE.Vector2(p[0] * R, p[1] * R)));
  return t => { const v = curve.getPoint(t); return [Math.max(0, v.x), v.y]; };
}
