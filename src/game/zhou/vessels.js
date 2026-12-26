// vessels.js — THE GREAT BRONZES of the Zhou, in the mason's kit: the round cauldron on three legs (ding), the bowl on its square foot (gui) and
// the four-sided cauldron (fangding), and the face that is on all of them. A metre is a metre here; each is set down as large as it should be.
import { kit } from '../city/build.js';
import '../tyre/build.js';
import './stuff.js';

export const GOLD = [0.60, 0.385, 0.135], DEEP = [0.34, 0.205, 0.075];
const TAU = Math.PI * 2;
/** THE FACE, set on whatever `at(a, h, out)` says is a surface: a across it, h up it, out from it (all in the face's own measure, about 1 wide).
 *  Horns that curl, brows, a ridge for a nose, a jaw that opens to either side; and no lower lip, for there never was one. `eyes`: also those */
export function face(K, at, { k = 1, tint = GOLD, seg = 7, eyes = true, nor = [0, 0, 1], rich = false } = {}) {
  // a line of points made round: three more between each two
  const round = (l) => (rich ? l.flatMap((p, i) => { if (i === l.length - 1) return [p]; const a = l[Math.max(0, i - 1)], d = l[Math.min(l.length - 1, i + 2)], b = p, c = l[i + 1]; return [0, 0.25, 0.5, 0.75].map((t) => [0, 1, 2].map((j) => { const [q, w, e, r] = [a, b, c, d].map((s) => s[j] ?? 1); return 0.5 * (2 * w + (e - q) * t + (2 * q - 5 * w + 4 * e - r) * t * t + (3 * w - q - 3 * e + r) * t * t * t); })); }) : l);
  const tube = (l, w) => K.body(round(l).map(([a, h, r = 1]) => [at(a, h, 0.012 * k), w * r * k, 0.034 * r * k, tint]), { seg, s: 'cast', up: nor });
  tube([[0, -0.24, 0.7], [0, -0.05, 1.1], [0, 0.16, 0.9], [0, 0.27, 0.4]], 0.032);
  for (const s of [-1, 1]) {
    tube([[s * 0.07, 0.17, 0.7], [s * 0.18, 0.235, 1.1], [s * 0.31, 0.24, 1.1], [s * 0.41, 0.19, 1], [s * 0.43, 0.115, 0.8], [s * 0.37, 0.10, 0.4]], 0.036);          // a horn
    tube([[s * 0.09, 0.085, 0.5], [s * 0.2, 0.125, 0.9], [s * 0.32, 0.075, 0.4]], 0.018);          // a brow
    tube([[s * 0.045, -0.17, 0.7], [s * 0.15, -0.135, 1.1], [s * 0.28, -0.15, 1.1], [s * 0.36, -0.215, 0.9], [s * 0.31, -0.26, 0.6], [s * 0.255, -0.235, 0.35]], 0.03);          // the jaw, curled at its end
    tube([[s * 0.42, 0.03, 0.4], [s * 0.475, -0.02, 1], [s * 0.45, -0.09, 0.4]], 0.026);          // an ear
    if (rich) { // standing in the air it is all there is, so all of it is there: the curls the bronze has for a ground, the fangs, the body that runs off to either side
      const curl = (a, h, w, turn, dir = 1, n = 9) => tube(Array.from({ length: n }, (_, i) => { const t = turn + dir * i * 0.95, q = w * (1 - i / (n + 1)); return [s * (a + Math.cos(t) * q), h + Math.sin(t) * q, 0.9 - 0.06 * i]; }), 0.0125);
      curl(0.28, 0.185, 0.052, 2.6, -1); curl(0.135, 0.02, 0.036, 0.4, 1, 8); curl(0.325, 0.0, 0.05, 1.2, -1); curl(0.195, -0.083, 0.03, 3.6, 1, 7); curl(0.105, 0.255, 0.04, 3.4, 1, 8); curl(0.40, -0.13, 0.036, 2.2, -1, 7); curl(0.085, -0.10, 0.026, 0.2, -1, 6);
      tube([[s * 0.05, -0.02, 0.8], [s * 0.075, -0.06, 1.2], [s * 0.05, -0.085, 0.5]], 0.018); for (const x of [0.10, 0.165, 0.23]) tube([[s * x, -0.165, 1], [s * (x + 0.006), -0.2, 0.8], [s * (x - 0.008), -0.238, 0.15]], 0.017);
      tube([[s * 0.47, 0.17, 0.5], [s * 0.56, 0.21, 1], [s * 0.67, 0.17, 1], [s * 0.76, 0.09, 0.9], [s * 0.86, 0.09, 0.8], [s * 0.90, 0.16, 0.6], [s * 0.85, 0.20, 0.4]], 0.030); tube([[s * 0.53, 0.12, 0.6], [s * 0.6, 0.04, 1], [s * 0.6, -0.08, 0.9], [s * 0.53, -0.16, 0.8], [s * 0.60, -0.2, 0.6], [s * 0.66, -0.17, 0.3]], 0.024); curl(0.68, 0.085, 0.05, 0.8, 1, 8); curl(0.79, 0.165, 0.032, 4.4, 1, 7);
    }
    if (eyes) K.ball(at(s * 0.195, 0.0, 0.0), [0.072 * k, 0.05 * k, 0.045 * k], { tint: tint.map((c) => c * 1.25), seg: 9 });
  } return K;
}
const roundly = (r, y, k) => (s) => (a, h, out) => { const t = a * k / r; return [Math.sin(t) * (r + out) * s, y + h * k, Math.cos(t) * (r + out) * s]; };
const B = { s: 'bronze', tint: GOLD, around: 3 }, P = -1;
/** how high the face's middle is on each, how far out, and how large it is there (mu.js looks out from it) */
export const FACE = { ding: { y: 0.60, out: 0.385, k: 0.62, round: true }, gui: { y: 0.42, out: 0.36, k: 0.5, round: true }, fangding: { y: 0.63, out: 0.305, k: 0.72, round: false } };
export function ding({ fine = true, eyes = true } = {}) {
  const K = kit(), seg = fine ? 28 : 12; K.turned(0, 0, [[0.335, 0.02, P], [0.35, 0.18, P], [0.40, 0.30, P], [0.47, 0.36, P], [0.47, 0.361, 0.01], [0.60, 0.385, 0.14], [0.74, 0.378, 0.29], [0.74, 0.378, P], [0.80, 0.374, P, 1], [0.80, 0.41, P, 1], [0.835, 0.41, P, 1], [0.835, 0.35, P, 1], [0.60, 0.345, P], [0.42, 0.25, P], [0.40, 0.01, P]], { ...B, seg });
  for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + Math.PI / 3, c = Math.sin(t), s = Math.cos(t); K.turned(c * 0.24, s * 0.24, [[-0.02, 0.055, P], [0.04, 0.052, P], [0.18, 0.045, P], [0.32, 0.075, P], [0.45, 0.085, P]], { ...B, seg: fine ? 10 : 6 }); }
  for (const s of [-1, 1]) K.body([[[s * 0.38, 0.80, -0.1], 0.022, 0.03, GOLD], [[s * 0.385, 1.0, -0.1], 0.022, 0.03, GOLD], [[s * 0.39, 1.04, 0], 0.022, 0.03, GOLD], [[s * 0.385, 1.0, 0.1], 0.022, 0.03, GOLD], [[s * 0.38, 0.80, 0.1], 0.022, 0.03, GOLD]], { seg: 6, s: 'cast', up: [1, 0, 0] });
  if (fine) for (const s of [1, -1]) face(K, roundly(0.385, 0.60, 0.62)(s), { k: 0.62, eyes, nor: [0, 0, s] }); return K;
}
export function gui({ fine = true, eyes = true } = {}) {
  const K = kit(), seg = fine ? 28 : 12, b = 0.27; K.block(-b, b, -b, b, -0.02, 0.2, { faces: 'wesnt', paint: { s: 'bronze', tint: GOLD, v: fine ? 0.01 : P, vh: 0.2, flat: true }, t: { v: P, flat: true } });
  K.turned(0, 0, [[0.2, 0.24, P], [0.215, 0.25, P], [0.26, 0.235, P], [0.30, 0.27, P], [0.34, 0.335, P], [0.34, 0.336, 0.01], [0.42, 0.36, 0.1], [0.50, 0.335, 0.19], [0.50, 0.335, P], [0.57, 0.325, P], [0.60, 0.35, P, 1], [0.615, 0.35, P, 1], [0.60, 0.31, P], [0.45, 0.32, P], [0.34, 0.22, P], [0.32, 0.01, P]], { ...B, seg });
  for (const s of [-1, 1]) { const l = [[0.33, 0.53], [0.44, 0.56], [0.50, 0.48], [0.49, 0.38], [0.42, 0.32], [0.33, 0.35]]; K.body(l.map(([x, y], i) => [[s * x, y, 0], i === 1 ? 0.045 : 0.032, i === 1 ? 0.045 : 0.032, GOLD]), { seg: 7, s: 'bronze', up: [0, 0, 1] }); K.body([[[s * 0.47, 0.35, 0], 0.03, 0.028, GOLD], [[s * 0.475, 0.24, 0], 0.03, 0.03, GOLD], [[s * 0.44, 0.22, 0], 0.028, 0.02, GOLD]], { seg: 6, s: 'cast', up: [0, 0, 1] }); }
  if (fine) for (const s of [1, -1]) face(K, roundly(0.36, 0.42, 0.5)(s), { k: 0.5, eyes, nor: [0, 0, s] }); return K;
}
export function fangding({ fine = true, eyes = true } = {}) {
  const K = kit(), X = 0.40, Z = 0.30, pat = { s: 'bronze', tint: GOLD, v: fine ? 0.01 : P, flat: true }, plain = { s: 'bronze', tint: GOLD, v: P, vh: 0.001, flat: true };
  K.block(-X, X, -Z, Z, 0.40, 0.86, { faces: 'wesnb', paint: pat, b: plain }); for (const [y0, y1, o] of [[0.86, 0.92, 0.035], [0.385, 0.42, 0.012]]) K.block(-X - o, X + o, -Z - o, Z + o, y0, y1, { faces: 'wesnb', paint: plain });
  { const a = X - 0.03, b = Z - 0.03, y = 0.92, lo = 0.44; for (const [x0, x1, z0, z1] of [[-X - 0.035, X + 0.035, b, Z + 0.035], [-X - 0.035, X + 0.035, -Z - 0.035, -b], [-X - 0.035, -a, -b, b], [a, X + 0.035, -b, b]]) K.block(x0, x1, z0, z1, y - 0.01, y, { faces: 't', t: plain, paint: plain }); K.panel([-a, lo, -b], [1, 0, 0], [0, 1, 0], 2 * a, y - lo, plain); K.panel([a, lo, b], [-1, 0, 0], [0, 1, 0], 2 * a, y - lo, plain); K.panel([-a, lo, b], [0, 0, -1], [0, 1, 0], 2 * b, y - lo, plain); K.panel([a, lo, -b], [0, 0, 1], [0, 1, 0], 2 * b, y - lo, plain); K.quad([[-a, lo, b], [a, lo, b], [a, lo, -b], [-a, lo, -b]], [[0, P], [1, P], [1, P], [0, P]], { s: 'bronze', tint: DEEP }); }
  for (const i of [-1, 1]) for (const j of [-1, 1]) { K.turned(i * 0.31, j * 0.215, [[-0.02, 0.062, P], [0.03, 0.058, P], [0.2, 0.05, P], [0.33, 0.07, P], [0.41, 0.08, P]], { ...B, seg: fine ? 10 : 6 }); if (fine) for (let q = 0; q < 4; q++) K.block(i * (X + 0.012) - 0.02, i * (X + 0.012) + 0.02, j * (Z + 0.012) - 0.02, j * (Z + 0.012) + 0.02, 0.43 + q * 0.11, 0.52 + q * 0.11, { faces: 'wesntb', paint: plain }); }
  for (const s of [-1, 1]) K.body([[[s * 0.41, 0.91, -0.12], 0.025, 0.035, GOLD], [[s * 0.41, 1.1, -0.12], 0.025, 0.035, GOLD], [[s * 0.41, 1.15, 0], 0.025, 0.035, GOLD], [[s * 0.41, 1.1, 0.12], 0.025, 0.035, GOLD], [[s * 0.41, 0.91, 0.12], 0.025, 0.035, GOLD]], { seg: 6, s: 'cast', up: [1, 0, 0] });
  if (fine) for (const s of [1, -1]) face(K, (a, h, o) => [a * 0.72 * s, 0.63 + h * 0.72, (0.305 + o) * s], { k: 0.72, eyes, nor: [0, 0, s] }); return K;
}
export const VESSEL = { ding, gui, fangding };
