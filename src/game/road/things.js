// things.js — WHAT STANDS ALONG THE SEA ROAD, BUILT: plan.js's boxes, houses, pyramids and trees, with the mason's kit (../city/build.js)
// and the stuffs of Tyre (../tyre/stuff.js). No picture is fetched.
import * as THREE from 'three';
import { kit } from '../city/build.js';
import { boatKit } from '../city/around.js';
import { fig, house, palm, ship } from '../tyre/build.js';
import { hazed } from './sky.js';
import { BOATS, BOXES, GROWS, HOUSES, OBELISKS, PYRAMIDS, SPHINX, TOMBS, dice, spot, wayAt } from './plan.js';

const UP = [0, 1, 0], TAU = Math.PI * 2, CASING = [0.90, 0.86, 0.76], SANDSTONE = [0.66, 0.53, 0.35], LIME = [0.78, 0.73, 0.62], BRICK = [0.34, 0.24, 0.15], GRANITE = [0.42, 0.22, 0.17], RED = [0.50, 0.12, 0.05], GOLD = [0.85, 0.56, 0.16];
const box = (K, b, fn) => { const k = kit(); fn(k); K.add(k, [b.x, 0, b.z], b.yaw); };

function pyramid(K, p) {
  const a = p.side / 2, n = 10, y0 = p.y - 3, at = (t) => a * (1 - t) + (3 / p.h) * a * (1 - t), k = kit(); for (let f = 0; f < 4; f++) { const q = kit(); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, w0 = at(t0), w1 = Math.max(0.02, at(t1)), Y0 = y0 + (p.h + 3) * t0, Y1 = y0 + (p.h + 3) * t1; q.quad([[-w0, Y0, w0], [w0, Y0, w0], [w1, Y1, w1], [-w1, Y1, w1]], [[-w0, Y0], [w0, Y0], [w1, Y1], [-w1, Y1]], { s: 'ashlar', tint: p.name === 'Menkaure' && t1 < 0.32 ? GRANITE : CASING }); } k.add(q, [0, 0, 0], f * Math.PI / 2); } K.add(k, [p.x, 0, p.z], 0);
}
function sphinx(K, p) {
  const c = [0.62, 0.50, 0.32], k = kit(), st = (l) => l.map(([z, y, w, h]) => [[0, y, z], w, h, c]); k.body(st([[-36, 3, 4, 4], [-32, 4, 6.4, 6.6], [-20, 4, 5.4, 7], [-4, 4.6, 5.2, 7.4], [8, 5.4, 5.6, 8.4], [14, 5, 5, 8]]), { seg: 16, s: 'mud' }); for (const s of [-1, 1]) k.body([[[s * 4.2, 1, 8], 2.1, 2.2, c], [[s * 4.2, 1, 22], 1.9, 2, c], [[s * 4.2, 0.9, 33], 1.7, 1.6, c]], { seg: 9, s: 'mud', power: 0.6 });
  k.body([[[0, 10, 9.6], 3.6, 3.6, c], [[0, 13, 10], 2.7, 2.9, c], [[0, 15.2, 10.6], 2.5, 2.8, [0.60, 0.31, 0.19]], [[0, 17.6, 10.6], 2.4, 2.7, [0.60, 0.31, 0.19]], [[0, 19.3, 9.8], 1.8, 2, c]], { seg: 14, s: 'mud', up: [0, 0, 1] });
  for (const s of [-1, 1]) k.body([[[s * 1.4, 19.4, 9.2], 1.4, 2.2, c], [[s * 3.0, 17.2, 9], 1.0, 2.2, c], [[s * 3.9, 13.6, 9.3], 1.1, 2.1, c], [[s * 3.4, 11.4, 10], 0.9, 1.4, c]], { seg: 8, s: 'mud', up: [0, 0, 1] }); K.add(k, [p.x, p.y, p.z], Math.PI / 2);
}
const flag = (K, x, y, z, h, c) => { K.turned(x, z, [[y, 0.34, 0], [y + h, 0.16, 0]], { seg: 7, s: 'plank', tint: [0.36, 0.18, 0.09] }); for (const g of [1, -1]) { const p = [[x, y + h - 7, z], [x + 1.1, y + h - 7.4, z], [x + 1.1, y + h - 0.6, z], [x, y + h - 0.3, z]]; K.quad(g > 0 ? p : [p[1], p[0], p[3], p[2]], [[0, 0], [1, 0], [1, 7], [0, 7]], { s: 'cloth', tint: c }); } };
function stones(K, b, lite) {
  const h = b.y1 - b.y0; box(K, b, (k) => {
    if (b.of === 'pylon') { const t = SANDSTONE, l = 0.06; k.block(-b.hx, b.hx, -b.hz, b.hz, b.y0, b.y1, { lean: l, paint: { s: 'ashlar', tint: t, flat: true } }); const e = l * h, X = b.hx - e, Z = b.hz - e; k.block(-X - 0.5, X + 0.5, -Z - 0.5, Z + 0.5, b.y1, b.y1 + 1.3, { faces: 'wesntb', paint: { s: 'ashlar', tint: LIME, flat: true } }); k.block(-X - 0.2, X + 0.2, -Z - 0.2, Z + 0.2, b.y1 - 0.5, b.y1, { faces: 'wesntb', paint: { s: 'mud', tint: RED, flat: true } });
      // what was carved and painted on it, from this far: bands and tall figures
      for (const g of [1, -1]) for (let i = 0; i < 3; i++) { const x = (i - 1) * b.hx * 0.52, y = b.y0 + 1.5 + h * 0.18, H = h * 0.52, zz = (Y) => g * (b.hz - l * (Y - b.y0) + 0.05), w = b.hx * 0.17, p = [[x - w * g, y, zz(y)], [x + w * g, y, zz(y)], [x + w * 0.7 * g, y + H, zz(y + H)], [x - w * 0.7 * g, y + H, zz(y + H)]]; k.quad(p, [[0, 9], [1, 9], [1, 12], [0, 12]], { s: 'mud', tint: i === 1 ? [0.46, 0.20, 0.10] : [0.62, 0.52, 0.34] }); }
      if (!lite || h > 15) for (const x of [-0.45, 0.45]) flag(k, x * b.hx, b.y0 + 1.5, b.hz + 0.6, h * 1.18, x < 0 ? RED : [0.72, 0.68, 0.58]); return; }
    if (b.of === 'brick') { k.block(-b.hx, b.hx, -b.hz, b.hz, b.y0, b.y1, { lean: 0.05, paint: { s: 'mud', tint: BRICK, flat: true } }); return; }
    if (b.of === 'white') { k.block(-b.hx, b.hx, -b.hz, b.hz, b.y0, b.y1, { paint: { s: 'mud', tint: [0.88, 0.85, 0.78], flat: true, v: 6 } }); const long = b.hx > b.hz, L = Math.max(b.hx, b.hz); for (let u = -L + 2; u < L; u += 6) long ? k.block(u - 1, u + 1, -b.hz - 0.7, b.hz + 0.7, b.y0, b.y1 + 0.5, { paint: { s: 'mud', tint: [0.90, 0.87, 0.80], flat: true, v: 6 } }) : k.block(-b.hx - 0.7, b.hx + 0.7, u - 1, u + 1, b.y0, b.y1 + 0.5, { paint: { s: 'mud', tint: [0.90, 0.87, 0.80], flat: true, v: 6 } }); return; }
    if (b.of === 'stub') { k.block(-b.hx, b.hx, -b.hz, b.hz, b.y0, b.y1, { paint: { s: 'mud', tint: [0.44, 0.33, 0.21], flat: true } }); return; }
    const t = b.of === 'lintel' ? SANDSTONE : LIME; k.block(-b.hx, b.hx, -b.hz, b.hz, b.y0, b.y1, { paint: { s: 'ashlar', tint: t, flat: true } }); k.block(-b.hx - 0.4, b.hx + 0.4, -b.hz - 0.4, b.hz + 0.4, b.y1 - 1, b.y1 + 0.2, { faces: 'wesntb', paint: { s: 'ashlar', tint: SANDSTONE, flat: true } }); if (b.of === 'temple' && b.hx > 8) for (let x = -b.hx + 2; x < b.hx - 1; x += 3.4) k.block(x, x + 1.4, b.hz, b.hz + 0.35, b.y0, b.y1 - 1, { faces: 'wesn', paint: { s: 'mud', tint: (Math.round(x) & 1) ? [0.55, 0.42, 0.26] : LIME } });
  });
}
function papyrusKit(lite) { const K = kit(), R = dice(4); for (let i = 0; i < (lite ? 7 : 13); i++) { const a = R() * TAU, r = R() * 0.9, h = 3.0 + R() * 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r, lx = x + Math.cos(a) * 0.5 * R(), lz = z + Math.sin(a) * 0.5 * R(), g = [0.085 + 0.03 * R(), 0.16 + 0.04 * R(), 0.045]; K.body([[[x, 0, z], 0.045, 0.045, g], [[lx, h, lz], 0.025, 0.025, g]], { seg: 3, s: 'leaf' }); for (let k = 0; k < 9; k++) { const b = k / 9 * TAU + R(), c = Math.cos(b), s = Math.sin(b), l = 0.55 + 0.2 * R(), p = [[lx, h, lz], [lx + c * l * 0.55 - s * 0.05, h + 0.36, lz + s * l * 0.55 + c * 0.05], [lx + c * l, h + 0.18, lz + s * l], [lx + c * l * 0.55 + s * 0.05, h + 0.36, lz + s * l * 0.55 - c * 0.05]]; for (const q of [p, [p[0], p[3], p[2], p[1]]]) K.quad(q, [[0, 0], [1, 0], [1, 1], [0, 1]], { s: 'leaf', tint: [0.17, 0.21, 0.065], n: UP }); } } return K; }

export async function createThings({ scene, S, sky, lite, alive }) {
  const root = new THREE.Group(), geos = [], many = [], stuff = hazed(S.dress(S.material()), sky.U); scene.add(root); const breath = () => new Promise((r) => setTimeout(r, 0));
  const put = (K) => { if (!K.triangles) return null; const g = K.geometry(), o = new THREE.Mesh(g, stuff); geos.push(g); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.road = true; root.add(o); return o; };
  const stop = () => { scene.remove(root); for (const g of geos) g.dispose(); for (const o of many) o.dispose(); stuff.dispose(); };
  for (const p of PYRAMIDS) { const K = kit(); pyramid(K, p); if (p.name === 'Khafre') sphinx(K, SPHINX); put(K); }
  const parts = new Map(), of = (x, z) => { const k = `${Math.round(x / 260)},${Math.round(z / 260)}`; if (!parts.has(k)) parts.set(k, kit()); return parts.get(k); };
  for (const b of BOXES) stones(of(b.x, b.z), b, lite); for (const h of HOUSES) of(h.x, h.z).add(house(h, true), [h.x, h.y, h.z], h.yaw); await breath(); if (!alive()) { stop(); return null; }
  for (const o of OBELISKS) { const k = kit(), w = o.h * 0.045; k.block(-w * 1.6, w * 1.6, -w * 1.6, w * 1.6, -1, 0.9, { paint: { s: 'ashlar', tint: GRANITE, flat: true } }); k.block(-w, w, -w, w, 0.9, o.h * 0.94, { lean: 0.012, faces: 'wesn', paint: { s: 'mud', tint: [0.50, 0.27, 0.20], v: 9 } }); const e = w - 0.012 * (o.h * 0.94 - 0.9); k.block(-e, e, -e, e, o.h * 0.94, o.h, { lean: e / (o.h * 0.06) * 0.98, paint: { s: 'metal', tint: GOLD } }); of(o.x, o.z).add(k, [o.x, o.y, o.z], o.yaw); }
  for (const t of TOMBS) { const k = kit(), w = t.w; const c = [0.56, 0.46, 0.29], d = 0.35; k.block(-w - 0.7, w + 0.7, -7, d, -1.4, 0, { faces: 'wesnt', paint: { s: 'mud', tint: c, flat: true } }); k.block(-w - 0.7, w + 0.7, -7, d, 0, 4.0, { faces: 'wesnt', paint: { s: 'mud', tint: c, flat: true } }); k.panel([-w, 0, d + 0.05], [1, 0, 0], UP, 2 * w, 3.3, { s: 'mud', tint: [0.03, 0.022, 0.017], v: 9 }); for (const x of [-w * 0.36, w * 0.36]) k.turned(x, d + 0.12, [[0, 0.34, 0], [3.3, 0.27, 0]], { seg: 7, s: 'mud', tint: [0.62, 0.52, 0.35] }); of(t.x, t.z).add(k, [t.x, t.y, t.z], t.yaw); }
  // Tyre, as it is seen from the sea behind: a hill of roofs, and its two pillars
  { const K = of(-60, -300), R = dice(6); for (let i = 0; i < 90; i++) { const a = R() * TAU, r = 120 * Math.sqrt(R()), x = -60 + Math.cos(a) * r, z = -310 + Math.sin(a) * r, h = 7 + R() * 9 + (1 - r / 120) * 9, w = 4 + R() * 3; K.block(x - w, x + w, z - w, z + w, -1, h, { paint: { s: 'mud', tint: [0.60 + R() * 0.12, 0.53 + R() * 0.1, 0.42], flat: true } }); } K.block(-190, 70, -186, -180, -2, 7, { paint: { s: 'ashlar', tint: LIME, flat: true } }); for (const [x, m] of [[-58, GOLD], [-48, [0.02, 0.30, 0.13]]]) K.turned(x, -240, [[0, 1.2, 0], [33, 1, 0], [33, 0.01, 0]], { seg: 12, s: 'metal', tint: m }); }
  for (const K of parts.values()) { put(K); await breath(); if (!alive()) { stop(); return null; } }
  // what grows, in stretches of its own so that what is far behind is not drawn
  const KIT = { papyrus: papyrusKit(lite), palm: (() => { const K = kit(); palm(K, 0, 0, 0, 9, 5); return K; })(), tree: (() => { const K = kit(); fig(K, 0, 0, 0, 1.5, 3); return K; })() }, G = Object.fromEntries(Object.entries(KIT).map(([k, K]) => { const g = K.geometry(); geos.push(g); return [k, g]; })), beds = new Map();
  const leaf = S.dress(S.material({ side: THREE.DoubleSide }), { key: 'road-leaf', add: 'if ( aSheet > 12.5 && aSheet < 13.5 ) { float w3 = max( 0.0, position.y - 1.0 ) * 0.012; transformed.x += w3 * sin( uTime * 1.5 + instanceMatrix[ 3 ].x * 0.2 + position.y ); transformed.z += w3 * sin( uTime * 1.1 + instanceMatrix[ 3 ].z * 0.2 ); }' });
  hazed(leaf, sky.U);
  GROWS.forEach((g, i) => { if (lite && i % 2) return; const k = `${g[0]}|${Math.round(g[1] / 190)},${Math.round(g[3] / 190)}`; if (!beds.has(k)) beds.set(k, []); beds.get(k).push(g); }); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3();
  for (const [k, l] of beds) { const o = new THREE.InstancedMesh(G[k.split('|')[0]], leaf, l.length); l.forEach(([, x, y, z, s, a], i) => o.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, a), Z.set(s, s, s)))); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; o.userData.road = true; many.push(o); root.add(o); }
  // boats, each on its way or at its bank
  const bg = [boatKit(16).geometry(), ship(0, true).geometry(), ship(1, true).geometry()]; geos.push(...bg); const fleet = BOATS.map((b) => { const o = new THREE.Mesh(bg[b.k], stuff); o.castShadow = true; o.userData.road = true; root.add(o); return { ...b, o }; });
  // birds over the reeds: white, in loose rounds of their own
  const bk = kit(); for (const s of [-1, 1]) for (const g of [1, -1]) { const p = [[0, 0, 0.32], [s * 0.62, 0, 0.12], [s * 1.0, 0, -0.18], [0, 0, -0.26]], q = (s > 0) === (g > 0) ? p : [...p].reverse(); bk.quad(q, [[0, 0], [1, 0], [1, 1], [0, 1]], { s: 'mud', tint: [0.86, 0.85, 0.80], n: [0, g, 0] }); } bk.body([[[0, 0, -0.45], 0.05, 0.05, [0.8, 0.8, 0.76]], [[0, 0, 0.1], 0.1, 0.09, [0.86, 0.85, 0.80]], [[0, 0.02, 0.6], 0.03, 0.03, [0.08, 0.07, 0.07]]], { seg: 5, s: 'mud' });
  const birdG = bk.geometry(), birdM = S.dress(S.material(), { key: 'road-bird', add: 'transformed.y += abs( position.x ) * 0.75 * sin( uTime * 7.0 + float( gl_InstanceID ) * 1.7 );' }), FL = [[1.3, 1, 60, 9], [2.7, 1, 30, 9], [7.2, -1, 30, 26], [7.9, 1, 25, 26], [8.4, -1, 50, 18], [10.0, 1, 30, 12], [12.2, -1, 10, 12], [15.3, 1, 10, 12], [18.3, -1, 0, 14]], B = []; geos.push(birdG); { const R = dice(12); for (const [u, side, e, n] of FL) { const p = spot(u, side, e); for (let i = 0; i < n; i++) B.push({ x: p.x, z: p.z, r: 16 + R() * 34, h: 7 + R() * 15, a: R() * TAU, w: (0.16 + R() * 0.1) * (R() < 0.8 ? 1 : -1) }); } }
  hazed(birdM, sky.U); const birds = new THREE.InstancedMesh(birdG, birdM, B.length); birds.frustumCulled = false; birds.userData.road = true; many.push(birds); root.add(birds); const e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1.15, 1.15, 1.15);
  let was = -1; const move = fleet.map(() => 0);
  return {
    root, stuff, read: () => ({ meshes: root.children.length }),
    update(t, night, at) {
      const dt = was < 0 ? 0 : Math.min(0.1, t - was); was = t; birds.visible = night < 0.6;
      if (birds.visible) { B.forEach((b, i) => { const a = b.a + t * b.w, x = b.x + Math.cos(a) * b.r + 14 * Math.sin(t * 0.05 + b.r), z = b.z + Math.sin(a) * b.r; e.set(0, -a + (b.w > 0 ? 0 : Math.PI), b.w > 0 ? -0.25 : 0.25); birds.setMatrixAt(i, M.compose(P.set(x, b.h + Math.sin(t * 0.4 + b.a) * 1.2, z), Q.setFromEuler(e), one)); }); birds.instanceMatrix.needsUpdate = true; }
      fleet.forEach((b, i) => { move[i] += b.v * dt * (1 - night * 0.8); const s = b.s + move[i], w = wayAt(s), c = Math.cos(w.yaw), q = Math.sin(w.yaw), x = w.x + c * b.off, z = w.z - q * b.off; b.o.position.set(x, 0.06 * Math.sin(t * 0.8 + i) - (b.k ? 0 : 0.1), z); b.o.rotation.set(0, w.yaw + (b.v < 0 ? Math.PI : 0) - (b.k ? 0 : Math.PI / 2) + 0.03 * Math.sin(t * 0.3 + i), 0.02 * Math.sin(t * 0.6 + i * 2)); b.o.visible = !at || Math.hypot(x - at.x, z - at.z) < 900; });
    },
    dispose() { stop(); leaf.dispose(); birdM.dispose(); },
  };
}
