// feast.js — A FEAST DAY, SEEN. ../../feasts.mjs says what day it is in each of the three cities; on a feast this file puts up what
// is there that day and on no other, and takes it down after. CITY.md "The day, and the feasts" says what of it is known.
//
//  - KARNAK: great bouquets between the rams, and bread and flowers on stands. On the two great feasts the boat-shrine of Amun is carried
//    from the hall to the river and home again, on the shoulders of shaven priests, veiled, as it always was: nobody saw who was in it.
//    Its bearers are Remet, as everybody in the city is. It goes by the world's clock, so whoever is there sees it at the same place.
//  - BABYLON: green fronds and streamers along the great street and at the landing, tables set out before the temple. Nobody is led out along
//    the street: whether anybody was, in this year, is not known.
//  - TYRE: rows of small lamps along the quays, streamers over the market, and at the waking of Melqart one great fire before the temple.
//
// It is fetched on a feast day only.
import * as THREE from 'three';
import { heap } from './remet-things.js';
import { flames } from './flames.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), at = (x, y, z, yaw = 0, k = 1, tilt = 0, roll = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, roll, 'YXZ')), typeof k === 'number' ? V(k, k, k) : V(...k)), into = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);
const GOLD = '#c8952f', GOLD2 = '#9a6a1c', LEAF = '#5f8436', LEAF2 = '#86a34c', LINEN = '#e8decb', CLAY = '#a5613a', WOOD = '#6e4a2c', CRUST = '#a8713a', RED = '#8d2f1e', BLUE = '#244f7a', PURPLE = '#5b1238';
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- small things, standing on 0 at `m`
/** a bouquet as tall as a man: papyrus heads, lotus and cornflower bound to a staff */
function bouquet(K, m, r) {
  const p = (x, y, z) => { const v = V(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; }; K.turned([[0, 0], [0.2, 0], [0.24, 0.14], [0.17, 0.42], [0.2, 0.46], [0.14, 0.46], [0, 0.4]], CLAY, m, 12, { low: 0.3 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.05 + 0.2 * r(), h = 1.35 + 0.65 * r(), x = Math.cos(a) * k, z = Math.sin(a) * k; K.rod(p(x * 0.4, 0.4, z * 0.4), p(x, h, z), 0.013, LEAF, 0.009, 5); const q = into(m, at(x, h, z, i, 1, 0.12 * Math.sin(i * 2), 0.12 * Math.cos(i * 3))); K.turned([[0.012, -0.02], [0.03, 0.03], [0.062, 0.09], [0.112, 0.135], [0.09, 0.15], [0, 0.128]], i % 3 ? LEAF2 : LEAF, q, 13, { low: 0.45, rough: 0.3 }); }
  for (const [y, n, c] of [[0.62, 8, '#e9e2d2'], [0.92, 9, '#4a6fae'], [1.2, 7, '#e3b9b4']]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + y; const q = into(m, at(Math.cos(a) * 0.16, y, Math.sin(a) * 0.16, PI / 2 - a, 1, 0.75)); for (let k = 0; k < 7; k++) K.put(new THREE.ConeGeometry(0.024, 0.15, 4, 1).scale(1, 1, 0.4).translate(0, 0.075, 0), c, into(q, at(0, 0, 0, k * 0.9, 1, k ? 0.5 : 0)), { low: 0.5 }); K.ball(0.026, LEAF, into(q, at(0, 0.01, 0)), {}, 6); }
}
/** a stand with what is offered: loaves, fruit, a jar, flowers over all */
function table(K, m, r, tint = WOOD) {
  for (const x of [-0.42, 0.42]) for (const z of [-0.2, 0.2]) K.box(0.06, 0.72, 0.06, tint, into(m, at(x, 0.36, z))); K.box(1.12, 0.06, 0.62, tint, into(m, at(0, 0.75, 0)));
  for (let i = 0; i < 12; i++) K.put(new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.32, 1), CRUST, into(m, at(-0.36 + (i % 4) * 0.15, 0.81 + Math.floor(i / 4) * 0.055, -0.08 + 0.1 * r(), r() * 6)), { rough: 0.3 });
  for (let i = 0; i < 16; i++) K.ball(0.035, i % 3 ? '#4a2740' : '#b06a2a', into(m, at(0.24 + 0.1 * (r() - 0.5) * 2, 0.81 + 0.03 * (i % 3), 0.1 * (r() - 0.5) * 2)), {}, 6); K.turned([[0, 0], [0.09, 0.02], [0.12, 0.16], [0.07, 0.3], [0.09, 0.34], [0, 0.33]], CLAY, into(m, at(0.45, 0.78, 0.08)), 12);
  for (let i = 0; i < 5; i++) K.put(new THREE.SphereGeometry(0.045, 7, 5).scale(1, 0.7, 1), i % 2 ? '#4a6fae' : '#e9e2d2', into(m, at(-0.45 + i * 0.2, 0.83, 0.27)));
}
/** cut palm fronds bound to a stake, bending over */
function sheaf(K, m, tall, r) { const n = 5; K.rod(...[[0, -0.2, 0], [0, tall * 0.34, 0]].map((p) => V(...p).applyMatrix4(m).toArray()), 0.06, WOOD, 0.05, 7); for (let i = 0; i < n; i++) frond(K, into(m, at(0, tall * 0.14, 0, i / n * 2 * PI + r())), tall * (0.78 + 0.2 * r()), r); K.put(new THREE.TorusGeometry(0.11, 0.035, 6, 14).rotateX(PI / 2), RED, into(m, at(0, tall * 0.3, 0))); }
function frond(K, m, tall, r) {
  const p = (x, y, z) => { const v = V(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; }, S = (u) => [0.55 * tall * u * u * 0.6, tall * (u - 0.16 * u * u), 0], n = 7; for (let i = 0; i < n; i++) K.rod(p(...S(i / n)), p(...S((i + 1) / n)), 0.03 * (1 - 0.8 * i / n), LEAF2, 0.03 * (1 - 0.8 * (i + 1) / n), 5);
  for (let i = 3; i < 19; i++) { const u = i / 19, [x, y] = S(u), l = 0.8 * Math.sin(PI * Math.min(1, u * 0.9 + 0.12)) * (0.85 + 0.3 * r()); for (const s of [-1, 1]) K.put(new THREE.ConeGeometry(0.055, l, 4, 1).scale(1, 1, 0.3).translate(0, l / 2, 0), i % 3 ? LEAF : LEAF2, into(m, at(x, y, 0, 0, 1, s * 1.05, -0.62 - 0.5 * u))); }
}
/** a line of small cloths from one place to another, hanging in the middle: `p`, `q` [x, y, z] */
function line(K, p, q, sag, tints) {
  const n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.62), S = (u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - sag * 4 * u * (1 - u), p[2] + (q[2] - p[2]) * u], yaw = -Math.atan2(q[2] - p[2], q[0] - p[0]);
  for (let i = 0; i < n; i++) K.rod(S(i / n), S((i + 1) / n), 0.014, WOOD, 0.014, 4); for (let i = 1; i < n; i++) { const [x, y, z] = S(i / n); const l = 0.5 + 0.35 * Math.abs(Math.sin(i * 1.9)), c = tints[i % tints.length], e = 0.22 * Math.sin(i * 2.3); K.box(0.17, l, 0.012, c, at(x, y - l / 2, z, yaw, 1, e * 0.5), { rough: 0.14 }); K.box(0.15, l * 0.6, 0.012, c, at(x, y - l * 1.28, z, yaw, 1, e), { rough: 0.14 }); }
}
/** a pole with a streamer, and what it carries on top */
function standard(K, m, tall, cloth, top) {
  const p = (x, y, z) => { const v = V(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; }; K.rod(p(0, -0.3, 0), p(0, tall, 0), 0.05, WOOD, 0.035, 8);
  for (let i = 0; i < 8; i++) K.box(0.62 - 0.03 * i, 0.29, 0.014, i > 5 ? GOLD : cloth, into(m, at(0.34 + 0.03 * Math.sin(i * 1.2), tall - 0.35 - i * 0.25, 0.03 * Math.sin(i * 1.7), 0.3 * Math.sin(i * 0.9), 1, 0, 0.04 * Math.sin(i * 1.3))), { rough: 0.16 });
  if (top === 'moon') { K.put(new THREE.TorusGeometry(0.26, 0.045, 8, 20, PI).rotateZ(PI), GOLD, into(m, at(0, tall + 0.32, 0)), { rough: 0.05 }); K.put(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18).rotateX(PI / 2), GOLD, into(m, at(0, tall + 0.34, 0)), { rough: 0.05 }); } else K.ball(0.09, GOLD, into(m, at(0, tall + 0.05, 0)));
}
const LAMP = [[0, 0], [0.07, 0], [0.1, 0.03], [0.11, 0.055], [0.09, 0.06], [0, 0.03]], lamp = (K, x, y, z) => K.turned(LAMP, CLAY, at(x, y, z), 9, { low: 0.2 });

/** The boat that is a shrine, on its two poles: 0 is where its bearers' soles are, and it lies along x. */
export function barque() {
  const K = heap(), n = 26, H = 1.44, p = (u) => { const t = u * 2 - 1; return [t * 2.75, H + 0.34 + 0.62 * Math.abs(t) ** 3.2, 0]; }, w = (u) => 0.3 * (1 - 0.72 * Math.abs(u * 2 - 1) ** 2.2);
  for (const z of [-0.6, 0.6]) K.rod([-3.5, H, z], [3.5, H, z], 0.055, GOLD2, 0.055, 9); for (const x of [-1.5, -0.5, 0.5, 1.5]) K.box(0.1, 0.08, 1.3, GOLD2, at(x, H + 0.05, 0)); K.box(3.5, 0.07, 0.74, GOLD, at(0, H + 0.13, 0), { rough: 0.05 });
  for (let i = 0; i < n; i++) K.rod(p(i / n), p((i + 1) / n), w(i / n), i % 6 === 2 ? BLUE : GOLD, w((i + 1) / n), 12);
  // a ram's head with a disc and a broad collar, at both ends: whichever way it is carried, one looks ahead
  for (const s of [-1, 1]) { const m = at(s * 2.86, H + 1.2, 0, s > 0 ? 0 : PI); K.ball(0.18, GOLD, into(m, at(0, 0.02, 0, 0, [1.05, 1, 0.8])), { rough: 0.05 }, 16); K.put(new THREE.CylinderGeometry(0.085, 0.15, 0.3, 14).rotateZ(-PI / 2 - 0.55), GOLD, into(m, at(0.17, -0.08, 0, 0, [1, 1, 0.8])), { rough: 0.05 }); K.ball(0.088, GOLD, into(m, at(0.3, -0.16, 0, 0, [1, 0.95, 0.85])), { rough: 0.05 }, 12); for (const z of [-1, 1]) { K.put(new THREE.TorusGeometry(0.14, 0.048, 9, 22, PI * 1.55), GOLD2, into(m, at(-0.03, -0.07, z * 0.17, z * 0.25, 1, 0, 0.9)), { rough: 0.05 }); K.ball(0.022, '#0e0b0a', into(m, at(0.12, 0.05, z * 0.115)), {}, 6); }
    K.put(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 22).rotateX(PI / 2).rotateY(PI / 2), GOLD, into(m, at(-0.02, 0.32, 0)), { rough: 0.05 }); for (let i = 0; i < 3; i++) K.put(new THREE.TorusGeometry(0.2 + i * 0.07, 0.034, 6, 20, PI).rotateZ(PI).rotateY(PI / 2), [BLUE, RED, GOLD][i], into(m, at(0.03 - i * 0.02, -0.12, 0)), { rough: 0.08 }); }
  // the shrine amidships, and the cloth that is always drawn round it
  K.box(1.5, 0.08, 0.78, GOLD, at(0, H + 0.62, 0), { rough: 0.05 }); { const g = new THREE.CylinderGeometry(1, 1.04, 1.08, 72, 6, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), q = 1 / (Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6) ** (1 / 6), f = 1 + 0.035 * Math.sin(a * 22 + 1.3 * Math.sin(a * 3)) * (0.7 - P.getY(i)); P.setX(i, Math.cos(a) * q * f * 0.68); P.setZ(i, Math.sin(a) * q * f * 0.35); } g.computeVertexNormals(); K.put(g, LINEN, at(0, H + 1.2, 0), { rough: 0.05, low: 0.12 }); }
  K.box(1.52, 0.09, 0.82, GOLD, at(0, H + 1.78, 0), { rough: 0.05 }); K.put(new THREE.CylinderGeometry(0.42, 0.42, 1.44, 20, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.42, 0.95), GOLD, at(0, H + 1.82, 0, 0, 1, PI / 2 - PI / 2), { rough: 0.05 }); for (let i = 0; i < 9; i++) K.put(new THREE.ConeGeometry(0.035, 0.13, 6), i % 2 ? BLUE : RED, at(-0.68 + i * 0.17, H + 1.88, 0.42));
  for (const x of [-0.86, 0.86]) { K.rod([x, H + 0.5, 0], [x, H + 1.9, 0], 0.022, GOLD, 0.018, 6); K.ball(0.05, GOLD, at(x, H + 1.93, 0)); } for (const s of [-1, 1]) K.rod([s * 2.2, H + 0.62, 0.24], [s * 1.95, H - 0.15, 0.62], 0.02, WOOD, 0.02, 6);
  return K.done();
}

// ---- the way of the boat: from the hall, out of the gate, between the rams to the landing; a rest; and home. One time for everybody
export const WAY = { from: 56, to: -154, pace: 0.62, rest: 75, halts: [30, -62, -110], halt: 16 };
/** where it is at an instant: { a, dir: the way its bearers face (-1 to the river, 1 home), v } */
export function boatAt(ms) {
  const W = WAY, long = W.from - W.to, legs = [W.from, ...W.halts, W.to], go = long / W.pace + W.halts.length * W.halt, all = 2 * (go + W.rest); let t = ((ms / 1000) % all + all) % all; const back = t >= go + W.rest; if (back) t -= go + W.rest; const l = back ? [...legs].reverse() : legs, dir = back ? 1 : -1;
  for (let i = 0; i + 1 < l.length; i++) { const d = Math.abs(l[i + 1] - l[i]) / W.pace; if (t < d) return { a: l[i] + dir * W.pace * t, dir, v: W.pace }; t -= d; const stay = i + 2 < l.length ? W.halt : W.rest; if (t < stay) return { a: l[i + 1], dir, v: 0 }; t -= stay; } return { a: l.at(-1), dir, v: 0 };
}

// ---- what is put up, by city: { mesh pieces into K, fires [x, y, z, size] }
const SETS = {
  async karnak(K, F, lite) { const { AVENUE } = await import('./plan.js'), r = dice(5), n = Math.floor((AVENUE.a1 - AVENUE.a0) / (AVENUE.step * (lite ? 4 : 2))); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = AVENUE.a0 + 5 + i * AVENUE.step * (lite ? 4 : 2), c = s * (AVENUE.c - 2.6); i % 3 === 1 ? table(K, at(a, 0, c, PI / 2), r) : bouquet(K, at(a, 0, c, r() * 6, 1.3), r); if (i % 3 === 1) { lamp(K, a - 0.9, 0, c); F.push([a - 0.9, 0.08, c, 0.16]); } } for (const s of [-1, 1]) bouquet(K, at(-4.5, 0, s * 2.7, 0, 1.7), r); },
  async babylon(K, F, lite, great) {
    const { WAYS, groundAt, levelOf, xz, TURN } = await import('../babylon/plan.js'), r = dice(9), put = (u, v, yaw = 0, k = 1, y = groundAt(u, v)) => { const [x, z] = xz(u, v); return at(x, y - 0.03, z, TURN + yaw, k); }, light = (u, v, y = groundAt(u, v)) => { const [x, z] = xz(u, v); lamp(K, x, y, z); F.push([x, y + 0.08, z, 0.2]); };
    const [w, [u0, v0], [, v1]] = WAYS[0]; if (great) for (let v = v0 + 60, i = 0; v < v1; v += lite ? 36 : 18, i++) for (const s of [-1, 1]) { const u = u0 + s * (w - 1.2); if (i % 2) standard(K, put(u, v), 5.2, [RED, BLUE, '#a87a2c'][(i >> 1) % 3]); else sheaf(K, put(u, v), 3.6 + 0.6 * r(), r); if (i % 2) light(u - s * 0.8, v); if (s > 0 && i % 2) { const e = [-1, 1].map((k) => { const [x, z] = xz(u0 + k * (w - 1.2), v); return [x, groundAt(u0 + k * (w - 1.2), v) + 5, z]; }); line(K, e[0], e[1], 0.8, [RED, LINEN, BLUE, '#a87a2c']); } }
    for (const [u, v] of [[-303, 140], [-303, 150], [-486, 140], [-486, 150]]) { if (great) sheaf(K, put(u, v), 3.4, r); light(u + 1, v); } const y = levelOf('court'); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { table(K, put(42 + i * 13, 218 + s * 7, 0, 1, y), r); light(43 + i * 13, 218 + s * 7 + 0.9, y); if (great) i % 2 ? standard(K, put(48.5 + i * 13, 218 + s * 7.5, 0, 1, y), 5, i % 4 === 1 ? RED : BLUE) : sheaf(K, put(48.5 + i * 13, 218 + s * 7.5, 0, 1, y), 3.4, r); }
    const z = levelOf('ziggurat'); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { light(s * 5.2, 24 + i * 8, z); if (great) i % 2 ? standard(K, put(s * 7, 24 + i * 8, 0, 1, z), 5, i % 4 === 1 ? RED : BLUE) : sheaf(K, put(s * 7, 24 + i * 8, 0, 1, z), 3.6, r); } },
  async tyre(K, F, lite, great) {
    const { HARBOUR, PLACES, STREETS, edgeAt, from, landAt, levelOf } = await import('../tyre/plan.js'), r = dice(3); for (const h of Object.values(HARBOUR)) { const n = lite ? 22 : 56; for (let i = 0; i <= n; i++) { const t = h.at + h.half * 0.9 * (i / n * 2 - 1), d = edgeAt(t) - 1, x = Math.cos(t) * d, z = Math.sin(t) * d, y = landAt(x, z); lamp(K, x, y, z); F.push([x, y + 0.08, z, 0.26]); } }
    const M = PLACES.market; for (let i = 0; i < 8; i++) { const [x, z] = from(M, i % 2 ? 24.5 : -24.5, -24 + (i >> 1) * 16); standard(K, at(x, landAt(x, z), z, M.yaw), 5, [PURPLE, RED, BLUE, PURPLE][(i >> 1) % 4], 'moon'); if (i % 2) { const [a, b] = from(M, -24.5, -24 + (i >> 1) * 16); line(K, [a, landAt(a, b) + 4.8, b], [x, landAt(x, z) + 4.8, z], 1.5, [PURPLE, LINEN, RED, LINEN]); } } void STREETS;
    const T = PLACES.temple, y = levelOf.temple + 0.9; for (const s of [-1, 1]) { const [x, z] = from(T, 25, s * 9); standard(K, at(x, y, z, T.yaw), 5, PURPLE, 'moon'); for (let i = 0; i < 3; i++) { const [p, q] = from(T, 6 + i * 5, s * 14); table(K, at(p, y, q, T.yaw), r); } }
    if (great) { const [x, z] = from(T, 14, 5); for (let i = 0; i < 14; i++) { const a = i * 2.4, k = 0.9 - 0.02 * i; K.rod([x + Math.cos(a) * k, y, z + Math.sin(a) * k], [x - Math.cos(a) * 0.16, y + 1.5, z - Math.sin(a) * 0.16], 0.09, '#3b2a1e', 0.06, 7); } F.push([x, y + 0.5, z, 3.4], [x + 0.3, y + 0.3, z - 0.3, 2.4], [x - 0.3, y + 0.3, z + 0.2, 2.6]); } },
};

/** `home`, `feast` (../../feasts.mjs), `root`: the city's own; `adopt(material)`: how the city lights what is not its own; `time`, `glow`: its
 *  fires' uniforms; `people`: Remet's bodies (remet.js), for the bearers; `when()`: the world's clock; `mark`: 'city' or 'earth' */
export async function createFeast({ home, feast, root, time, glow, adopt = () => {}, dress = () => {}, people = null, when, lite = false, mark = 'earth', again = () => {} }) {
  const K = heap(), F = [], own = new THREE.Group(); await SETS[home](K, F, lite, !!feast.great); if (home === 'karnak' && /^(valley|opet)$/.test(feast.id)) { K.box(2.1, 0.84, 0.5, '#b9a680', at(WAY.from, 0.42, 0)); K.box(2.3, 0.1, 0.62, '#c9b792', at(WAY.from, 0.05, 0)); for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) { lamp(K, WAY.from + x, 0, z); F.push([WAY.from + x, 0.08, z, 0.22]); } }          // where it rests at night
  const stuff = mark === 'city' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.5 }) : new THREE.MeshLambertMaterial({ vertexColors: true }); adopt(stuff); const geos = [K.done()], still = new THREE.Mesh(geos[0], stuff); still.castShadow = still.receiveShadow = true; still.userData[mark] = true; own.add(still);
  const fire = flames(time, glow, F); fire.frustumCulled = false; fire.userData[mark] = true; own.add(fire); root.add(own); own.name = 'feast';
  const bears = home === 'karnak' && !!people && /^(valley|opet)$/.test(feast.id);
  let boat = null, gilt = null, crew = [], gone = false;
  if (bears) {
    gilt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.28, envMapIntensity: 0.8 }); adopt(gilt); boat = new THREE.Mesh(barque(), gilt); geos.push(boat.geometry); boat.castShadow = true; boat.userData[mark] = true; own.add(boat); const rows = lite ? 3 : 5;
    const priest = (i, more) => { const b = people.add({ tone: ['#a5663f', '#8c5334', '#b5764e', '#744731'][i % 4], linen: '#ece5d6', sash: '#e4dcc8', hair: 'bare', long: true, collar: i % 5 === 0, tall: 0.965 + 0.012 * (i % 3), seed: i * 1.37 + 0.2, ...more }); dress(b.mat); b.S.carry = 'none'; return b; };
    for (let i = 0; i < rows; i++) for (const s of [-1, 1]) { const b = priest(i * 2 + (s > 0 ? 1 : 0)); b.S.carry = 'shoulder'; crew.push({ b, along: (i - (rows - 1) / 2) * (lite ? 2 : 1.3), side: s * 0.6, pole: true }); }
    crew.push({ b: priest(11, { sash: '#8d3b22' }), along: 4.9, side: 0, ahead: true });
  }
  let last = -1; again();
  return {
    feast, get boat() { return boat; }, crew, fires: F.length,
    /** `eye`: in the city's frame; `night`: 0 by day, 1 at night */
    update(dt, t, eye, night) {
      fire.visible = night > 0.01; if (!boat || gone) return; const sleeps = night > 0.9, w = sleeps ? { a: WAY.from, dir: -1, v: 0 } : boatAt(when()), d = Math.abs(w.a - eye.x), near = d < 170; boat.visible = near; for (const c of crew) c.b.group.visible = near && !sleeps; if (!near) return;
      const yaw = w.dir * PI / 2, sway = w.v ? 0.012 * Math.sin(t * 4.1) : 0; boat.position.set(w.a, sleeps ? -0.6 : w.v ? 0.012 * Math.abs(Math.sin(t * 4.1)) : 0, 0); boat.rotation.set(sway, 0, 0);
      if (sleeps) return; const every = d > 60 ? 3 : 1; last++; crew.forEach((c, i) => {
        const S = c.b.S, back = c.along * w.dir; S.yaw = yaw; S.v = w.v; S.pose = 'stand'; S.p.set(w.a + back, 0, c.side + (c.pole ? 0.2 * Math.sin(yaw) : 0)); c.b.far(Math.hypot(S.p.x - eye.x, S.p.z - eye.z) > 26); c.owed = (c.owed || 0) + dt; if ((last + i) % every === 0) { c.b.update(Math.min(c.owed, 0.1), t); c.owed = 0; } });
    },
    dispose() { gone = true; root.remove(own); for (const g of geos) g.dispose(); fire.geometry.dispose(); fire.material.dispose(); stuff.dispose(); gilt?.dispose(); if (people) for (const { b } of crew) { people.group.remove(b.group); const i = people.all.indexOf(b); if (i >= 0) people.all.splice(i, 1); b.dispose(); } crew = []; },
  };
}
