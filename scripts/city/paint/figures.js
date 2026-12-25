// figures.js — WHO STANDS ON THE WALLS: kings offering, the gods of Thebes, the barque and its bearers, vultures, the winged
// disc, plants. Each is set on the old grid: eighteen squares from the sole to the hairline, feet in profile, shoulders
// full on, the head in profile with the eye full on. Drawn facing right, one unit to a square; `at` puts one on a wall.
import { C, outline as O, poly, rect, disc, limb } from './ink.js';
import { put } from './signs.js';
const L = { ink: C.line, k: C.black };
const TAU = Math.PI * 2;
export const at = (S, x, y, tall, face, fn) => S.with(x, y, (face * tall) / 18, tall / 18, () => fn(S));

const tint = (hex, k) => { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), t = k > 0 ? 255 : 0, a = Math.abs(k); return `rgb(${n.map((v) => Math.round(v + (t - v) * a)).join(',')})`; };
const arc = (x, y, rx, ry, a, b) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, a, b); return p; };
const curve = (...pts) => O(pts, false);

// ---- parts of a body
function legPath(hx, ax) {
  const X = (y) => ax + ((hx - ax) * (y - 1)) / 8.6, f = [[9.6, 1.0], [8, 0.98], [6.7, 0.84], [6.1, 0.92], [5.5, 0.64], [4.3, 0.52], [3, 0.42], [1.9, 0.36], [1.3, 0.44]], b = [[0.95, 0.6], [1.7, 0.42], [2.6, 0.64], [3.6, 1.0], [4.4, 1.08], [5.3, 0.82], [6.1, 0.74], [7, 0.9], [8.4, 1.1], [9.6, 1.15]];
  return O([...f.map(([y, k]) => [X(y) + k, y]), [ax + 1.0, 0.98], [ax + 1.8, 0.6], [ax + 2.4, 0.42], [ax + 2.72, 0.2], [ax + 2.6, 0, 1], [ax - 0.7, 0, 1], [ax - 0.92, 0.32], ...b.map(([y, k]) => [X(y) - k, y])]);
}
const TORSO = O([[1.2, 10.7], [1.3, 12], [1.72, 13.7], [1.92, 14.5], [2.35, 14.9], [2.95, 15.35], [2.82, 16.0], [1.9, 16.28], [0.95, 16.45], [0.72, 16.9], [0.7, 17.5], [-0.85, 17.5], [-0.88, 16.9], [-1.05, 16.45], [-1.9, 16.28], [-2.82, 16.0], [-2.95, 15.35], [-2.35, 14.9], [-1.86, 14.4], [-1.42, 12.6], [-1.25, 10.7]]);
const WOMAN = O([[1.05, 10.7], [0.98, 11.8], [1.15, 13.1], [1.75, 13.75], [1.95, 14.2], [1.62, 14.75], [2.15, 15.0], [2.6, 15.45], [2.4, 16.0], [1.5, 16.25], [0.8, 16.45], [0.62, 16.9], [0.62, 17.5], [-0.75, 17.5], [-0.78, 16.9], [-0.95, 16.45], [-1.6, 16.25], [-2.45, 16.0], [-2.6, 15.45], [-2.05, 14.9], [-1.55, 14.2], [-1.2, 12.6], [-1.05, 10.7]]);
const HEAD = O([[0.5, 16.7], [0.62, 16.98], [0.98, 16.98], [1.13, 17.12], [1.08, 17.3], [1.17, 17.38], [1.05, 17.46], [1.18, 17.56], [1.06, 17.68], [1.42, 17.82], [1.34, 17.98], [1.05, 18.28], [1.06, 18.6], [0.85, 19.05], [0.2, 19.42], [-0.7, 19.35], [-1.35, 18.75], [-1.38, 17.95], [-1.0, 17.3], [-0.85, 16.7]]);
function face(S, { skin, ear = true, brow = C.black } = {}) {
  S.part(HEAD, skin);
  // the eye, whole, lined with black and drawn out toward the ear; the brow over it
  const eye = O([[1.0, 18.1, 1], [0.72, 18.27], [0.42, 18.24], [0.16, 18.12, 1], [0.44, 18.0], [0.76, 18.0]]);
  S.wash(eye, C.white); S.line(eye, L.k, 0.07, 0.3); S.wash(disc(0.62, 18.13, 0.12), L.k);
  S.line(curve([0.2, 18.12], [-0.12, 18.08], [-0.42, 18.1]), L.k, 0.09, 0.3); S.line(curve([1.04, 18.42], [0.66, 18.55], [0.1, 18.47], [-0.35, 18.38]), brow, 0.11, 0.3);
  S.line(curve([1.13, 17.45], [0.92, 17.43], [0.74, 17.47]), L.ink, 0.05, 0.3); S.line(curve([1.14, 17.76], [1.02, 17.74], [0.98, 17.84]), L.ink, 0.045, 0);
  if (ear) { const e = O([[-0.28, 18.25], [-0.52, 18.32], [-0.68, 18.12], [-0.6, 17.85], [-0.4, 17.62], [-0.28, 17.72], [-0.24, 18.0]]); S.part(e, skin, { lw: 0.05 }); S.line(curve([-0.38, 18.15], [-0.52, 18.1], [-0.48, 17.9]), L.ink, 0.04, 0); }
  S.line(curve([0.6, 16.5], [0.35, 16.6], [0.1, 16.55]), L.ink, 0.035, 0);
}
const HANDS = {
  open: [[-0.1, 0.33], [0.35, 0.36], [0.5, 0.66], [0.85, 0.74], [0.92, 0.6], [0.72, 0.34], [1.15, 0.27], [1.8, 0.14], [1.84, -0.04], [1.05, -0.26], [0.35, -0.38], [-0.1, -0.34]],
  flat: [[-0.1, 0.33], [0.4, 0.33], [1.0, 0.24], [1.85, 0.1], [1.88, -0.06], [1.05, -0.2], [0.75, -0.52], [0.5, -0.5], [0.35, -0.36], [-0.1, -0.33]],
  fist: [[-0.1, 0.36], [0.35, 0.52], [0.85, 0.44], [1.05, 0.05], [0.88, -0.42], [0.35, -0.52], [-0.1, -0.36]],
};
const turnTo = (pts, [x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([u, v, k]) => [x + u * c - v * s, y + u * s + v * c, k]); };
function arm(S, skin, sh, el, wr, hand = 'fist', bend = 0, bands = true) {
  const a = Math.atan2(wr[1] - el[1], wr[0] - el[0]) + bend;
  S.union([limb(sh, el, 0.72, 0.5), limb(el, wr, 0.5, 0.35), O(turnTo(HANDS[hand], wr, a))], skin);
  if (hand === 'fist') for (const k of [0.32, 0.54, 0.76]) { const [p, q] = turnTo([[k, -0.42], [k + 0.04, 0.1]], wr, a); S.line(curve(p, q), L.ink, 0.035, 0); }
  if (bands) {
    const band = (p, q, t, r, w, col) => { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, b = Math.atan2(q[1] - p[1], q[0] - p[0]); S.part(poly(...turnTo([[-w, r], [w, r], [w, -r], [-w, -r]], [x, y], b)), col, { lw: 0.045, deep: 0 }); };
    band(sh, el, 0.52, 0.63, 0.24, C.gold); band(sh, el, 0.52, 0.6, 0.09, C.blue); band(el, wr, 0.86, 0.42, 0.2, C.gold); band(el, wr, 0.86, 0.4, 0.07, C.red);
  }
}
// the broad collar: rings of colour round the neck, the outermost a row of drops
function collar(S, clip = TORSO, k = 1, skin = null) {
  S.clip(clip, () => {
    const rows = [[2.75, 2.15, C.white], [2.6, 2.02, C.blue], [2.25, 1.74, C.gold], [2.12, 1.63, C.red], [1.8, 1.38, C.gold], [1.68, 1.28, C.green], [1.36, 1.02, C.gold], [1.24, 0.92, C.blue], [0.94, 0.68, C.white]];
    for (const [a, b, c] of rows) { S.wash(disc(0, 16.62, a * k, b * k), c); S.line(arc(0, 16.62, a * k, b * k, Math.PI, TAU), L.k, 0.035, 0.4); }
    if (skin) S.wash(disc(0, 16.75, 0.92 * k, 0.6 * k), skin);
    for (let i = 0; i <= 26; i++) { const t = Math.PI + (i / 26) * Math.PI; S.wash(disc(Math.cos(t) * 2.42 * k, 16.62 + Math.sin(t) * 1.88 * k, 0.09, 0.13), i % 2 ? C.gold : C.white); }
  });
}

// ---- what they wear on their heads
function uraeus(S, x, y, h = 1.25) { put(S, 'I12', x, y, h * 0.62, h, { colour: C.gold, flip: true, lines: 1, deep: 1 }); }
function blueCrown(S) {
  const p = O([[1.02, 18.42, 1], [1.28, 19.1], [1.3, 20.0], [0.75, 21.05], [-0.35, 21.6], [-1.65, 21.1], [-2.35, 20.0], [-2.2, 19.0], [-1.7, 18.3], [-1.5, 17.5], [-1.05, 17.0, 1], [-0.72, 17.5], [-0.62, 18.38, 1], [0.1, 18.5]]);
  S.part(p, C.blue);
  S.clip(p, () => { for (let y = 17; y < 21.6; y += 0.46) for (let x = -2.4 + ((y * 10) % 2 ? 0.23 : 0); x < 1.3; x += 0.46) { S.wash(disc(x, y, 0.13), C.gold); S.wash(disc(x, y, 0.06), C.blue); } });
  S.line(curve([1.28, 19.3], [0.2, 19.35], [-1.0, 19.75], [-1.75, 20.9]), C.gold, 0.13); S.line(curve([1.02, 18.44], [0.1, 18.52], [-0.62, 18.4], [-0.75, 17.5], [-1.05, 17.05]), C.gold, 0.16);
  S.line(curve([-1.25, 17.3], [-2.0, 16.6], [-2.2, 15.4], [-2.5, 14.0]), C.red, 0.2); S.line(curve([-1.25, 17.2], [-1.75, 16.2], [-1.75, 15.0], [-2.0, 13.7]), C.red, 0.2);
  S.line(curve([1.24, 19.55], [0.85, 20.1], [0.35, 20.5], [0.0, 20.35]), C.gold, 0.11); uraeus(S, 0.98, 18.55, 1.5);
}
function nemes(S) {
  const p = O([[1.06, 18.35, 1], [1.0, 18.9], [0.5, 19.5], [-0.5, 19.7], [-1.5, 19.2], [-1.95, 18.1], [-2.3, 16.9], [-2.35, 16.2, 1], [-1.4, 15.9], [-0.4, 14.3, 1], [0.6, 14.2, 1], [0.62, 15.6], [0.25, 16.7], [-0.1, 17.6], [-0.35, 18.35, 1], [0.3, 18.48]]);
  S.part(p, C.gold);
  S.clip(p, () => { for (let y = 13.9; y < 20; y += 0.44) S.line(curve([-2.6, y - 0.55], [-0.8, y], [1.2, y + 0.08]), C.blue, 0.2, 0.2); });
  S.line(curve([1.06, 18.38], [0.3, 18.5], [-0.35, 18.38]), C.gold, 0.2); uraeus(S, 0.95, 18.6, 1.4);
  S.part(O([[-1.6, 16.0], [-1.95, 13.9], [-1.7, 12.6], [-1.35, 13.9], [-1.15, 15.9]]), C.gold, { lw: 0.05 });
}
function pschent(S, y0 = 18.45) {
  S.with(0, y0 - 18.45, 1, 1, () => {
    S.part(O([[0.98, 19.4], [1.05, 21.2], [0.62, 22.9], [0.42, 24.0], [0.1, 24.65], [-0.45, 24.5], [-0.62, 23.8], [-0.5, 22.9], [-1.0, 21.4], [-1.25, 19.6]]), C.white);
    S.part(O([[1.08, 18.45, 1], [1.4, 20.35, 1], [-0.95, 20.5, 1], [-1.65, 24.1, 1], [-2.15, 24.05, 1], [-2.05, 20.2], [-1.6, 18.45, 1], [0, 18.6]]), C.red);
    S.line(curve([0.9, 20.4], [1.35, 21.6], [2.0, 22.3], [2.2, 22.9], [1.75, 23.1], [1.6, 22.7]), C.red, 0.12);
  });
}
function plumes(S) {
  // Amun's: a low crown, two tall falcon feathers in blocks of colour, a disc before them, and the ribbon that falls behind
  S.line(curve([-1.25, 19.0], [-1.95, 16.0], [-2.1, 10.0], [-2.35, 1.2]), C.red, 0.2);
  for (const dx of [-1.02, 0.03]) {
    const p = O([[dx + 0.98, 19.4, 1], [dx + 1.12, 22.4], [dx + 1.08, 25.0], [dx + 0.72, 26.0], [dx + 0.26, 25.9], [dx + 0.05, 24.8], [dx + 0.02, 19.4, 1]]);
    S.part(p, C.white);
    S.clip(p, () => { const cols = [C.blue, C.green, C.red, C.gold]; for (let i = 0, y = 19.4; y < 26; y += 0.6, i++) { S.wash(rect(dx, y + 0.06, 0.52, 0.5), cols[i % 4]); S.wash(rect(dx + 0.58, y + 0.06, 0.62, 0.5), cols[(i + 2) % 4]); } S.line(curve([dx + 0.54, 19.4], [dx + 0.56, 25.9]), L.k, 0.06); });
    S.line(p, L.ink);
  }
  S.part(disc(0.55, 20.05, 0.62), C.red);
  S.part(O([[1.1, 18.4, 1], [1.3, 19.75, 1], [-1.3, 19.75, 1], [-1.42, 18.0, 1], [-0.95, 17.5, 1], [-0.62, 18.38, 1], [0.1, 18.5]]), C.gold);
  S.line(curve([1.12, 18.6], [0.1, 18.68], [-0.7, 18.6]), C.red, 0.1);
}
function longWig(S, colour = C.blue) {
  const p = O([[1.02, 18.42, 1], [0.95, 19.0], [0.35, 19.55], [-0.6, 19.6], [-1.5, 19.0], [-1.72, 17.6], [-1.8, 15.6], [-1.75, 13.8, 1], [-1.05, 13.75, 1], [-1.0, 15.6], [-0.55, 16.4], [-0.1, 15.6], [0.0, 13.6, 1], [0.9, 13.6, 1], [0.9, 15.4], [0.45, 16.6], [-0.05, 17.5], [-0.32, 18.35, 1], [0.3, 18.52]]);
  S.part(p, colour);
  S.clip(p, () => { for (let x = -1.9; x < 1.2; x += 0.24) S.line(curve([x * 0.55, 19.7], [x * 0.9, 18], [x, 16], [x, 13.4]), L.k, 0.05, 0.35); });
  for (const y of [14.05, 14.35]) { S.line(curve([-1.78, y], [-1.02, y]), C.gold, 0.1, 0); S.line(curve([0, y], [0.9, y]), C.gold, 0.1, 0); }
}
function vultureCap(S) {
  const p = O([[1.0, 18.5, 1], [0.95, 19.1], [0.3, 19.65], [-0.7, 19.7], [-1.62, 19.0], [-1.85, 17.6], [-1.75, 16.6], [-1.3, 16.9], [-0.9, 17.6], [-0.55, 18.45, 1], [0.2, 18.6]]);
  S.part(p, C.gold);
  S.clip(p, () => { for (let i = 0; i < 9; i++) S.line(curve([0.7 - i * 0.1, 19.7], [-0.4 - i * 0.15, 18.9 - i * 0.1], [-1.1 - i * 0.12, 17.6 - i * 0.12], [-1.4 - i * 0.1, 16.4]), i % 2 ? C.blue : C.red, 0.12, 0.3); });
  S.part(O([[0.95, 18.7], [1.25, 19.0], [1.6, 19.2], [1.75, 19.0], [1.6, 18.85], [1.4, 18.7], [1.15, 18.4]]), C.gold, { lw: 0.05 });
}
const beard = (S, god) => S.part(god ? O([[0.95, 17.0], [1.12, 16.6], [1.22, 15.9], [1.55, 15.3], [1.85, 15.15], [1.62, 14.98], [1.2, 15.25], [0.88, 15.95], [0.72, 16.9]]) : O([[1.0, 17.0], [1.12, 16.4], [1.2, 15.5, 1], [0.85, 15.45, 1], [0.76, 16.3], [0.7, 16.95]]), C.blue, { lw: 0.05 });

// ---- what they wear
function kilt(S) {        // a king's: pleated linen, the stiff front, the coloured pendant with its cobras, the bull's tail
  S.line(curve([-1.25, 10.9], [-2.1, 9.0], [-2.25, 5.5], [-2.0, 2.6]), C.blue, 0.3); S.line(curve([-2.0, 3.3], [-2.05, 2.4], [-1.85, 1.6]), L.k, 0.42);
  const robe = O([[-1.2, 11, 1], [-1.9, 8.5], [-2.5, 4.0, 1], [0.8, 3.7, 1], [2.9, 5.8], [1.3, 11, 1]]); S.part(robe, null, { deep: 0.8 }); S.col.save(); S.col.globalAlpha = 0.62; S.wash(robe, C.veil); S.col.restore();
  S.clip(robe, () => { for (let i = 0; i < 12; i++) S.line(curve([-1.0 + i * 0.16, 11], [-2.0 + i * 0.36, 7], [-2.7 + i * 0.48, 3.5]), tint(C.veil, -0.22), 0.04, 0.3); });
  const k = O([[1.25, 11.1, 1], [1.8, 9.4], [2.25, 6.5, 1], [-1.85, 6.15, 1], [-1.75, 8.6], [-1.3, 11.1, 1]]); S.part(k, C.white);
  S.clip(k, () => { for (let i = 0; i < 14; i++) S.line(curve([1.2, 10.9], [0.2 - i * 0.1, 9 - i * 0.05], [-2.2 + i * 0.28, 5.9]), C.gold, 0.055, 0.45); });
  const a = O([[0.75, 10.8, 1], [4.05, 7.5, 1], [3.75, 6.35, 1], [0.95, 5.85, 1]]); S.part(a, C.white); S.clip(a, () => { for (let i = 0; i < 12; i++) S.line(curve([0.9, 10.7], [2.0 + i * 0.2, 5.6 + i * 0.2]), C.gold, 0.055, 0.45); });
  const d = O([[0.2, 10.9, 1], [0.95, 10.9, 1], [1.45, 6.2, 1], [0.35, 6.05, 1]]); S.part(d, C.gold);
  S.clip(d, () => { for (let y = 10.6, i = 0; y > 6.6; y -= 0.36, i++) S.wash(rect(0.1, y, 1.5, 0.25), [C.blue, C.red, C.green][i % 3]); });
  put(S, 'I12', 0.95, 5.55, 0.62, 1.1, { colour: C.gold, flip: true }); put(S, 'I12', 0.25, 5.5, 0.62, 1.1, { colour: C.gold }); S.wash(disc(1.24, 6.72, 0.17), C.red); S.wash(disc(0.52, 6.68, 0.17), C.red);
  belt(S);
}
function belt(S, y = 10.72) { S.part(poly([-1.36, y], [1.36, y], [1.3, y + 0.62], [-1.3, y + 0.62]), C.gold, { lw: 0.05 }); for (let x = -1.2; x < 1.25; x += 0.3) S.wash(rect(x, y + 0.14, 0.17, 0.34), Math.round(x * 10) % 2 ? C.blue : C.red); }
function godsKilt(S) {
  S.line(curve([-1.25, 10.9], [-2.0, 9.0], [-2.1, 5.5], [-1.8, 2.8]), C.blue, 0.26);
  const k = O([[1.25, 11.0, 1], [1.95, 9.2], [2.3, 6.7, 1], [0.6, 6.9], [-1.85, 6.4, 1], [-1.8, 8.6], [-1.3, 11.0, 1]]); S.part(k, C.gold);
  S.clip(k, () => { for (let i = 0; i < 16; i++) S.line(curve([1.1, 10.8], [0.1 - i * 0.12, 8.8], [-2.4 + i * 0.32, 6.0]), C.white, 0.1, 0.4); });
  belt(S);
}
function corselet(S) { const p = O([[1.2, 11.2, 1], [1.4, 12.6], [1.75, 13.9, 1], [-1.55, 13.9, 1], [-1.35, 12.6], [-1.25, 11.2, 1]]); S.part(p, C.green, { deep: 0.9 }); S.clip(p, () => { for (let y = 11.1, r = 0; y < 14; y += 0.34, r++) for (let x = -2 + (r % 2) * 0.2; x < 2; x += 0.4) { S.wash(O([[x, y], [x + 0.2, y + 0.3], [x + 0.4, y], [x + 0.2, y - 0.08]]), r % 3 ? C.gold : C.red); } }); for (const [a, b] of [[0.9, 0.7], [-0.8, -0.6]]) S.line(curve([a, 13.9], [b, 15.6]), C.gold, 0.26); }
function sheath(S, colour, net = C.gold) {
  const p = O([[1.35, 13.35, 1], [1.05, 12.2], [1.2, 10.9], [1.55, 9.4], [1.42, 6.5], [1.32, 1.35, 1], [-0.98, 1.35, 1], [-1.1, 6], [-1.6, 9.2], [-1.15, 11.4], [-1.28, 13.35, 1]]);
  S.part(p, colour);
  S.clip(p, () => { for (let i = -6; i < 22; i++) { S.line(curve([-2, i * 0.75], [2, i * 0.75 + 2.6]), net, 0.06, 0.25); S.line(curve([2, i * 0.75], [-2, i * 0.75 + 2.6]), net, 0.06, 0.25); } for (const y of [1.4, 1.85, 12.6]) S.wash(rect(-2, y, 4, 0.28), y > 12 ? C.gold : C.blue); });
  S.line(p, L.ink); S.line(curve([1.0, 13.3], [0.75, 15.8]), colour, 0.34); S.line(curve([-0.95, 13.3], [-0.75, 15.8]), colour, 0.34); belt(S, 10.5);
}

// ---- what they hold
const was = (S, x, y0 = 0, y1 = 16.4) => put(S, 'S40', x - 0.72, y0, 1.7, y1 - y0, { colour: C.gold, flip: true, deep: 1 });
const ankh = (S, x, y, h = 2.6) => put(S, 'S34', x - h * 0.24, y, h * 0.48, h, { deep: 1 });

// ---- the king, before a god: striding, both arms out, what he brings on his hands
export function king(S, { crown = 'blue', gift = 'jars' } = {}) {
  const sk = C.skin;
  S.part(legPath(0.5, 2.55), sk); 
  if (gift === 'pray') arm(S, sk, [2.3, 15.35], [4.3, 12.7], [6.6, 15.4], 'open', 0.5); else arm(S, sk, [2.3, 15.35], [3.4, 11.9], [6.4, 13.5], gift === 'jars' ? 'fist' : 'open', gift === 'jars' ? 0 : -0.35);
  S.part(legPath(-0.6, -2.2), sk);
  kilt(S); S.part(TORSO, sk); collar(S, TORSO, 1, sk);
  S.line(curve([1.0, 11.6], [0.8, 11.9]), L.ink, 0.05, 0.2);
  face(S, { skin: sk }); beard(S, false);
  if (crown === 'blue') blueCrown(S); else if (crown === 'nemes') nemes(S); else { S.part(O([[0.95, 18.9, 1], [-0.3, 19.3], [-1.3, 18.8], [-1.35, 17.8], [-0.5, 18.2]]), C.white, { lw: 0.04 }); pschent(S); uraeus(S, 1.0, 18.7, 1.4); }
  if (gift === 'pray') arm(S, sk, [-2.25, 15.35], [2.4, 12.3], [5.2, 14.9], 'open', 0.5); else arm(S, sk, [-2.25, 15.35], [-0.2, 11.8], [5.0, 12.6], gift === 'jars' ? 'fist' : 'open', gift === 'jars' ? 0 : -0.1);
  if (gift === 'jars') { put(S, 'W24', 6.6, 13.3, 1.5, 1.45, { colour: C.blue }); put(S, 'W24', 5.3, 12.4, 1.5, 1.45, { colour: C.blue }); }
  if (gift === 'maat') { put(S, 'V30', 5.6, 13.2, 2.2, 0.75); put(S, 'C10', 5.75, 13.95, 2.0, 3.2, { flip: true }); }
  if (gift === 'flowers') { put(S, 'M16', 5.0, 12.8, 3.6, 5.0, {}); }
  if (gift === 'incense') { S.part(limb([5.2, 12.9], [8.6, 14.0], 0.16, 0.22), C.gold); put(S, 'R7', 8.0, 14.1, 1.3, 1.9, {}); }
}
// Amun-Ra, king of the gods: his skin blue, as they painted him after the troubles; or Thoth, with the ibis's head
export function amun(S, { head = 'amun' } = {}) {
  const sk = head === 'amun' ? C.blue : C.skin;
  S.part(legPath(0.5, 2.55), sk); arm(S, sk, [2.3, 15.35], [3.3, 11.9], [5.3, 12.4], 'fist');
  was(S, 5.95); S.part(legPath(-0.6, -2.2), sk); godsKilt(S); S.part(TORSO, sk); corselet(S); collar(S, TORSO, 1, sk);
  if (head === 'amun') { face(S, { skin: sk }); beard(S, true); plumes(S); }
  else {
    longWig(S, C.blue);
    S.part(O([[0.6, 16.9], [0.95, 17.6], [1.2, 18.1], [2.2, 17.85], [3.2, 17.0], [3.75, 15.7], [3.5, 15.65], [2.95, 16.6], [1.9, 17.35], [0.95, 17.2], [0.4, 16.2], [-0.3, 16.2]]), C.black, { lw: 0.05 });
    S.part(O([[1.25, 18.15], [1.05, 18.8], [0.4, 19.2], [-0.35, 18.95], [-0.5, 18.3], [0.0, 17.7], [0.7, 17.55]]), C.white, { lw: 0.05 }); S.wash(disc(0.55, 18.45, 0.17), C.red); S.wash(disc(0.55, 18.45, 0.09), L.k);
    S.part(O([[-1.5, 20.6, 1], [-1.0, 19.75], [0, 19.5], [1.0, 19.75], [1.5, 20.6, 1], [0.8, 20.1], [0, 19.95], [-0.8, 20.1]]), C.gold); S.part(disc(0, 21.15, 1.05), C.gold);
  }
  arm(S, sk, [-2.25, 15.35], [-2.95, 11.9], [-2.75, 8.5], 'fist'); ankh(S, -2.62, 5.35, 2.7);
}
export function mut(S, { colour = C.red } = {}) {
  const sk = C.woman;
  for (const ax of [0.55, -0.45]) S.part(legPath(ax + 0.1, ax), sk);
  arm(S, sk, [2.0, 15.4], [3.0, 12.0], [5.0, 12.5], 'fist'); put(S, 'M13', 4.7, 0, 1.75, 16.2, { deep: 1 });
  S.part(WOMAN, sk); sheath(S, colour); collar(S, WOMAN, 0.86, sk); face(S, { skin: sk, ear: false }); longWig(S); vultureCap(S); pschent(S, 19.2);
  arm(S, sk, [-2.0, 15.4], [-2.6, 11.9], [-2.45, 8.5], 'fist'); ankh(S, -2.3, 5.35, 2.7);
}
export function khonsu(S) {
  const p = O([[1.0, 16.3], [2.3, 15.6], [2.35, 14.2], [1.75, 11.5], [1.75, 9.3], [1.35, 5], [1.25, 1.6], [2.5, 0.7], [3.1, 0.3], [3.0, 0, 1], [-1.3, 0, 1], [-1.25, 1.5], [-1.35, 5], [-1.75, 9.3], [-1.5, 11.5], [-2.2, 14.2], [-2.2, 15.6], [-1.05, 16.3]]);
  put(S, 'S40', 2.2, 0, 1.5, 17.0, { colour: C.gold, flip: true, deep: 1 });
  S.part(p, C.white); S.clip(p, () => { for (let i = 0; i < 20; i++) S.line(curve([-3, i * 0.85], [3, i * 0.85 + 1.4]), tint(C.white, -0.16), 0.05, 0.3); });
  S.line(p, L.ink); collar(S, p, 1, C.skin); S.union([O(turnTo(HANDS.fist, [2.0, 12.6], 0.2)), O(turnTo(HANDS.fist, [2.0, 11.2], 0.2))], C.skin);
  put(S, 'S38', 0.9, 9.6, 1.0, 6.3, { colour: C.gold, flip: true, deep: 0.6 });
  face(S, { skin: C.skin }); beard(S, true);
  S.part(O([[1.06, 18.45, 1], [0.95, 19.05], [0.2, 19.5], [-0.75, 19.42], [-1.45, 18.75], [-1.45, 17.85], [-1.1, 17.3], [-0.65, 17.9], [-0.45, 18.42, 1]]), C.blue);
  S.part(O([[-0.35, 18.6], [-0.75, 18.4], [-1.0, 17.2], [-1.2, 15.8], [-1.7, 15.1], [-2.2, 15.35], [-1.9, 15.6], [-1.6, 16.3], [-1.55, 17.6], [-1.2, 18.7]]), L.k, { lw: 0.05 }); uraeus(S, 0.95, 18.6, 1.3);
  S.part(O([[-1.6, 21.0, 1], [-1.1, 20.0], [0, 19.65], [1.1, 20.0], [1.6, 21.0, 1], [0.85, 20.35], [0, 20.15], [-0.85, 20.35]]), C.gold); S.part(disc(0, 21.35, 1.12), C.gold);
}

// ---- the priests who carried the barque: heads shaved, long linen, a pole on their shoulders
export function priest(S, { skin = C.skin } = {}) {
  S.part(legPath(0.5, 2.1), skin); S.part(legPath(-0.6, -1.9), skin);
  S.part(TORSO, skin);
  const r = O([[1.5, 13.4, 1], [1.7, 10], [2.5, 3.2, 1], [-2.6, 2.7, 1], [-1.75, 9], [-1.45, 13.4, 1]]); S.part(r, C.white); S.clip(r, () => { for (let i = 0; i < 10; i++) S.line(curve([-1.2 + i * 0.28, 13.4], [-2.6 + i * 0.55, 2.5]), tint(C.white, -0.2), 0.045, 0.4); }); S.line(r, L.ink);
  face(S, { skin }); arm(S, skin, [2.3, 15.35], [3.1, 13.0], [1.9, 15.6], 'fist', 0, false); arm(S, skin, [-2.25, 15.35], [-2.5, 11.9], [-1.4, 8.9], 'flat', 0, false);
}
// the barque of Amun under its white veil, ram's heads at bow and stern; 22 long, on its poles at y = 0
export function barque(S) {
  S.part(rect(-15, -0.35, 30, 0.7), C.gold); S.part(rect(-15, -1.5, 30, 0.45), C.gold);
  const hull = O([[-11.5, 5.4, 1], [-10.6, 3.0], [-7.5, 1.2], [-2, 0.5], [2, 0.5], [7.5, 1.2], [10.6, 3.0], [11.5, 5.4, 1], [10.0, 4.2], [7.0, 2.9], [0, 2.5], [-7.0, 2.9], [-10.0, 4.2]]); S.part(hull, C.gold);
  S.clip(hull, () => { for (let x = -11; x < 11; x += 1.0) S.wash(rect(x, 1.1 + 0.018 * x * x, 0.62, 0.5), [C.blue, C.red, C.green][Math.abs(Math.round(x)) % 3]); });
  for (const f of [1, -1]) S.with(11.1 * f, 4.4, f, 1, () => {
    S.part(O([[-1.4, -0.5], [-0.2, 1.2], [1.4, 0.6], [1.7, -0.9], [0.6, -2.3], [-0.9, -1.9]]), C.blue); for (const [k, c] of [[1.5, C.gold], [1.15, C.red], [0.8, C.gold], [0.5, C.green]]) S.line(arc(0.2, 0.2, k, k * 1.1, -2.6, 0.2), c, 0.28, 0.4);
    ram(S, 0.1, 0.6, 0.62);
  });
  S.part(rect(-4.4, 2.5, 8.8, 7.2), C.gold); S.part(O([[-4.9, 9.6, 1], [4.9, 9.6, 1], [5.2, 11.0, 1], [-5.2, 11.0, 1]]), C.gold); for (let x = -5; x < 5; x += 0.5) S.wash(rect(x + 0.08, 9.75, 0.32, 1.1), [C.blue, C.green, C.red][Math.abs(Math.round(x * 2)) % 3]);
  const veil = O([[-5.2, 2.7, 1], [-4.8, 9.2, 1], [1.6, 9.2, 1], [1.2, 2.7, 1]]); S.part(veil, C.white); S.clip(veil, () => { for (let i = 0; i < 18; i++) S.line(curve([-4.8 + i * 0.36, 9.3], [-5.3 + i * 0.36, 2.6]), tint(C.white, -0.18), 0.06, 0.4); put(S, 'G14', -3.6, 4.4, 3.4, 3.4, { lines: 1 }); }); S.line(veil, L.ink);
  put(S, 'C12', 1.75, 3.2, 2.5, 5.2, { flip: true }); for (const x of [-8.6, 7.6]) put(S, 'R8', x, 2.9, 1.2, 4.6, {}); put(S, 'S45', 6.2, 2.7, 1.2, 1.6, {});
}
export function ram(S, x, y, k) {
  S.with(x, y, k, k, () => {
    S.part(O([[-1.6, 0], [-1.7, 2.2], [-0.9, 3.7], [0.4, 4.0], [1.5, 3.3], [2.9, 2.2], [3.5, 1.4], [3.3, 0.85], [2.3, 0.8], [1.2, 0.9], [0.9, 0]]), C.gold);
    S.line(curve([-0.4, 3.6], [-1.6, 3.2], [-2.0, 2.0], [-1.2, 1.1], [0, 1.2], [0.5, 2.0], [0.2, 2.6]), C.blue, 0.62); S.wash(disc(1.2, 2.55, 0.24, 0.17), C.white); S.wash(disc(1.25, 2.55, 0.12), L.k);
    S.part(disc(0.1, 5.0, 1.05), C.red);
  });
}

// ---- wings: rows of feathers, small over the shoulder and long at the edge
function wing(S, len, drop, dir) {
  const cols = [C.blue, C.green, C.red, C.blue], tip = [dir * len, -drop];
  const rows = [[1.0, 14, 1.0, C.white], [0.7, 12, 0.72, C.white], [0.42, 9, 0.44, C.white]];
  rows.forEach(([depth, n, reach], r) => { for (let i = n; i >= 0; i--) { const t = i / n, x = dir * len * t * (0.45 + 0.55 * reach), y = -drop * t * 0.35 - 0.02 * len * Math.sin(t * Math.PI), long = len * 0.34 * depth * (1 - 0.35 * t), a = -Math.PI / 2 + dir * (0.12 + 0.85 * t * t), e = [x + Math.cos(a) * long, y + Math.sin(a) * long], w = (len / n) * 0.62; S.part(limb([x, y], e, w * 0.9, w * 0.72), cols[(i + r) % 4], { lw: S.lw, deep: 1 - r * 0.2 }); } });
  S.part(limb([0, 0], [tip[0] * 0.92, -drop * 0.32], len * 0.06, len * 0.035), C.gold);
}
export function vulture(S, span, { colour = C.gold } = {}) {
  S.with(0, 0, span / 10, span / 10, () => {
    wing(S, 5, 1.2, 1); wing(S, 5, 1.2, -1);
    for (let i = -3; i <= 3; i++) S.part(limb([i * 0.12, -1.0], [i * 0.42, -3.4 + Math.abs(i) * 0.12], 0.16, 0.24), i % 2 ? C.blue : C.red);
    const b = O([[0, 0.9], [0.62, 0.3], [0.66, -0.7], [0, -1.5], [-0.66, -0.7], [-0.62, 0.3]]); S.part(b, colour); S.clip(b, () => { for (let y = -1.6, r = 0; y < 1; y += 0.24, r++) for (let x = -0.9 + (r % 2) * 0.13; x < 0.9; x += 0.26) S.line(arc(x, y, 0.13, 0.13, Math.PI, TAU), C.red, 0.045, 0.3); });
    S.part(O([[-0.2, 0.7], [0.12, 1.5], [0.25, 1.85], [0.75, 1.9], [1.05, 1.62], [0.95, 1.5], [0.62, 1.6], [0.45, 1.35], [0.3, 0.7]]), colour); S.wash(disc(0.52, 1.74, 0.07), L.k);
    for (const f of [1, -1]) { S.part(limb([f * 0.35, -1.0], [f * 1.0, -1.85], 0.1, 0.08), C.gold); put(S, 'V9', f * 1.15 - 0.42, -2.7, 0.84, 0.95, { colour: C.gold }); }
  });
}
export function wingedDisc(S, span) {
  S.with(0, 0, span / 20, span / 20, () => {
    for (const dir of [1, -1]) {
      const n = 26, cols = [C.blue, C.green, C.red];
      [[1.0, 1.9], [0.8, 1.25], [0.6, 0.7]].forEach(([reach, deep], r) => { for (let i = n; i >= 0; i--) { const t = i / n, x = dir * (1.2 + 8.6 * t * reach), y = 0.75 - 0.25 * t; S.part(limb([x, y], [x + dir * (0.18 + 0.9 * t * t), y - deep * (1.25 - 0.55 * t)], 0.22, 0.19), cols[(i + r) % 3], { lw: 0.03, deep: 1 - 0.2 * r }); } });
      S.part(limb([dir, 0.8], [dir * 9.8, 0.42], 0.24, 0.12), C.gold);
      S.line(curve([dir * 0.6, -0.9], [dir * 1.3, -1.5], [dir * 1.7, -0.9], [dir * 1.55, 0.2]), C.gold, 0.3); put(S, 'I12', dir * 1.7 - 0.55, -0.6, 1.1, 1.9, { flip: dir > 0, colour: C.gold });
    }
    S.part(disc(0, 0, 1.25), C.red); S.line(disc(0, 0, 1.25), C.gold, 0.12);
  });
}

// ---- a king's names in their rings: a ring `wide` across from (x, y) up, its plumes and disc over it, gold under it
export function cartouche(S, x, y, wide, tall, text, columnOf, { crown = true, base = true, rtl = false, fill = C.white } = {}) {
  const r = wide / 2, p = new Path2D(); p.moveTo(x, y + r); p.arc(x + r, y + r, r, Math.PI, TAU); p.lineTo(x + wide, y + tall - r); p.arc(x + r, y + tall - r, r, 0, Math.PI); p.closePath();
  S.part(p, C.gold, { lw: wide * 0.05 }); const q = new Path2D(), g = wide * 0.09, r2 = r - g; q.moveTo(x + g, y + r); q.arc(x + r, y + r, r2, Math.PI, TAU); q.lineTo(x + wide - g, y + tall - r); q.arc(x + r, y + tall - r, r2, 0, Math.PI); q.closePath();
  S.part(q, fill, { lw: wide * 0.03, deep: 0.5 }); S.part(rect(x - wide * 0.06, y - g * 1.4, wide * 1.12, g * 1.3), C.gold, { lw: wide * 0.03 });
  columnOf(S, text, x + wide * 0.15, y + tall - r * 0.6, wide * 0.7, { len: tall - r * 1.2, fill: true, rtl });
  if (base) put(S, 'S12', x - wide * 0.2, y - wide * 0.62, wide * 1.4, wide * 0.5, {});
  if (crown) { const t = y + tall, h = wide * 1.05; for (const d of [-1, 1]) { const f = O([[x + r, t, 1], [x + r + d * wide * 0.36, t + h * 0.45], [x + r + d * wide * 0.3, t + h * 0.95], [x + r + d * wide * 0.12, t + h], [x + r, t + h * 0.85, 1]]); S.part(f, d > 0 ? C.green : C.blue, { lw: wide * 0.03 }); S.clip(f, () => { for (let k = 0; k < 8; k++) S.line(curve([x + r, t + k * h * 0.13], [x + r + d * wide * 0.4, t + k * h * 0.13 + h * 0.06]), C.gold, wide * 0.02, 0.3); }); } S.part(disc(x + r, t + wide * 0.17, wide * 0.19), C.red, { lw: wide * 0.03 }); }
}

// ---- plants and borders
export function papyrus(S, x, y, tall, { open = true, c = C.green } = {}) {
  S.part(limb([x, y], [x, y + tall * 0.72], tall * 0.022, tall * 0.015), c, { lw: S.lw * 0.8 });
  const t = y + tall * 0.7, w = open ? tall * 0.2 : tall * 0.07, h = tall * 0.24, u = O(open ? [[x, t, 1], [x + w * 0.35, t + h * 0.45], [x + w, t + h, 1], [x, t + h * 1.1], [x - w, t + h, 1], [x - w * 0.35, t + h * 0.45]] : [[x, t, 1], [x + w, t + h * 0.55], [x, t + h, 1], [x - w, t + h * 0.55]]);
  S.part(u, c, { lw: S.lw * 0.8 }); S.clip(u, () => { for (let i = -3; i <= 3; i++) S.line(curve([x, t], [x + i * w * 0.3, t + h]), C.gold, S.lw, 0.3); S.wash(rect(x - w, t + h * 0.86, 2 * w, h * 0.3), C.red); }); S.line(u, L.ink, S.lw * 0.8);
}
export function leaves(S, x0, y, len, tall, n) {       // the sheath of leaves at a papyrus stem's foot: one in another
  const step = len / n;
  for (let i = 0; i < n; i++) { const m = x0 + (i + 0.5) * step; [[1, C.green], [0.78, C.gold], [0.6, C.blue], [0.42, C.white], [0.24, C.red]].forEach(([k, c], r) => S.part(O([[m - (step / 2) * k, y, 1], [m - (step / 2) * k * 0.72, y + tall * k * 0.55], [m, y + tall * k, 1], [m + (step / 2) * k * 0.72, y + tall * k * 0.55], [m + (step / 2) * k, y, 1]]), c, { lw: S.lw, deep: r ? 0.55 : 0.9 })); }
}
export function rekhyt(S, x, y, k) { put(S, 'V30', x, y, k, k * 0.3, {}); put(S, 'G24', x + k * 0.06, y + k * 0.3, k * 0.86, k * 0.86, {}); put(S, 'N14', x + k * 0.62, y + k * 0.86, k * 0.34, k * 0.34, { colour: C.gold }); }
export function kheker(S, x, y, len, tall, n) {
  const w = len / n;
  for (let i = 0; i < n; i++) { const m = x + (i + 0.5) * w; S.part(O([[m - w * 0.3, y, 1], [m - w * 0.24, y + tall * 0.34], [m - w * 0.1, y + tall * 0.46], [m - w * 0.36, y + tall * 0.8], [m - w * 0.3, y + tall, 1], [m, y + tall * 0.78, 1], [m + w * 0.3, y + tall, 1], [m + w * 0.36, y + tall * 0.8], [m + w * 0.1, y + tall * 0.46], [m + w * 0.24, y + tall * 0.34], [m + w * 0.3, y, 1]]), i % 2 ? C.blue : C.green, { lw: S.lw }); S.part(disc(m, y + tall * 0.44, w * 0.13), C.red, { lw: S.lw * 0.7, deep: 0.4 }); S.wash(rect(m - w * 0.28, y + tall * 0.06, w * 0.56, tall * 0.07), C.gold); S.wash(rect(m - w * 0.27, y + tall * 0.18, w * 0.54, tall * 0.06), C.red); }
}
export function table(S) {      // a stand of offerings with a bouquet on it, 7 tall
  S.part(O([[-0.75, 0, 1], [-0.28, 1.6], [-0.3, 4.6], [-0.85, 5.3, 1], [0.85, 5.3, 1], [0.3, 4.6], [0.28, 1.6], [0.75, 0, 1]]), C.gold); put(S, 'W14', -0.55, 5.3, 1.1, 2.6, { colour: C.blue }); put(S, 'M16', -1.9, 7.2, 3.8, 3.6, {});
}
