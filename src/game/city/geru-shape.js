// geru-shape.js — GERU'S MEASURES: a crocodile six metres long, standing, looking along +z, his middle over the origin. What sculpts
// him (scripts/city/sculpt/geru.js), what moves him (geru.js) and what lets somebody stand on his back (geru-life.js) read the same
// tables. No page, no three.
//
// Known, of the largest of his kind: the head a seventh of the length, the tail near half of it; about seventeen rows of shields along
// the back, six large ones on the neck; two crests on the tail that become one two thirds of the way down.
export const BELLY = 0.238, LINE = 0.605;          // on his standing body: how high his belly is, and where the water comes to when he floats
export const LONG = { nose: 2.62, tail: -3.4 };
// the trunk and the tail: [z, how high its middle is, half its width, half its height]
export const TRUNK = [[1.93, 0.578, 0.112, 0.066], [1.72, 0.588, 0.212, 0.172], [1.5, 0.578, 0.252, 0.2], [1.26, 0.566, 0.298, 0.23], [0.98, 0.552, 0.372, 0.264], [0.65, 0.54, 0.44, 0.29], [0.3, 0.536, 0.462, 0.297], [-0.05, 0.544, 0.418, 0.284], [-0.35, 0.558, 0.336, 0.256], [-0.62, 0.564, 0.268, 0.236]];
export const TAIL = [[-0.42, 0.562, 0.296, 0.24], [-0.8, 0.56, 0.236, 0.222], [-1.2, 0.552, 0.186, 0.2], [-1.65, 0.542, 0.142, 0.178], [-2.1, 0.534, 0.102, 0.15], [-2.55, 0.527, 0.068, 0.118], [-2.95, 0.522, 0.042, 0.086], [-3.25, 0.52, 0.025, 0.056], [-3.4, 0.52, 0.013, 0.03]];
const at = (T, z, k) => { const n = T.length - 1; if (z >= T[0][0]) return T[0][k]; if (z <= T[n][0]) return T[n][k]; let i = 0; while (T[i + 1][0] > z) i++; const u = (T[i][0] - z) / (T[i][0] - T[i + 1][0]), s = u * u * (3 - 2 * u); return T[i][k] + (T[i + 1][k] - T[i][k]) * s; };
const of = (z, k) => (z > -0.52 ? at(TRUNK, z, k) : at(TAIL, z, k));
/** How wide he is (half of it) and how high his back is, at a place along him. */
export const halfAt = (z) => of(z, 2), backAt = (z) => of(z, 1) + of(z, 3);
// the head: where it turns on the neck, where the jaw turns on it; and the line of the mouth, which goes in waves under the great teeth
export const HEAD = [0, 0.6, 1.76], HINGE = [0, 0.574, 1.752];
export const mouth = (z) => 0.566 + 0.004 * Math.sin((z - 1.8) * 9) - 0.013 * Math.exp(-(((z - 2.3) / 0.055) ** 2)) - 0.008 * Math.exp(-(((z - 2.08) / 0.05) ** 2)) - 0.007 * Math.exp(-(((z - 2.545) / 0.035) ** 2)) + 0.014 * Math.exp(-(((z - 2.455) / 0.028) ** 2)) + 0.012 * Math.exp(-(((z - 1.8) / 0.09) ** 2));
// half the width of the upper jaw, and of the lower, along the head
export const UPPER = [[1.72, 0.222], [1.85, 0.216], [1.97, 0.186], [2.07, 0.158], [2.17, 0.137], [2.3, 0.139], [2.38, 0.113], [2.455, 0.083], [2.535, 0.1], [2.585, 0.084], [2.615, 0.05]], LOWER = [[1.7, 0.206], [1.85, 0.2], [1.97, 0.172], [2.1, 0.139], [2.25, 0.117], [2.38, 0.099], [2.45, 0.093], [2.53, 0.081], [2.58, 0.06], [2.602, 0.034]];
export const wide = (T, z) => { const n = T.length - 1; if (z <= T[0][0]) return T[0][1]; if (z >= T[n][0]) return T[n][1]; let i = 0; while (T[i + 1][0] < z) i++; const u = (z - T[i][0]) / (T[i + 1][0] - T[i][0]), s = u * u * (3 - 2 * u); return T[i][1] + (T[i + 1][1] - T[i][1]) * s; };
// his eyes, and which way each looks when he looks nowhere: out, a little forward, a little up
export const EYE = { at: [0.108, 0.731, 2.004], r: 0.031, out: [0.86, 0.2, 0.47] };
// the shields: on the neck four and two; along the back rows of six, fewer where he is narrow. [x, z, half its width, half its length, how high its keel is]
export const NECK = [[0.056, 1.5, 0.05, 0.056, 0.036], [0.166, 1.488, 0.046, 0.052, 0.032], [0.06, 1.385, 0.052, 0.054, 0.034]];
export const ROWS = Array.from({ length: 17 }, (_, i) => 1.13 - i * 0.1);
export const shields = () => { const out = []; for (const [x, z, w, l, h] of NECK) out.push([x, z, w, l, h, 1]); for (const [x, z] of [[0.045, 1.705], [0.13, 1.69]]) out.push([x, z, 0.033, 0.03, 0.018, 0]); ROWS.forEach((z, i) => { const k = Math.pow(halfAt(z) / 0.462, 0.75), n = i < 2 || i > 14 ? 2 : 3; for (let j = 0; j < n; j++) out.push([(0.072 + 0.136 * j) * k, z - 0.006 * (j % 2), 0.058 * k, 0.045, [0.02, 0.027, 0.03][j] * (0.8 + 0.2 * k), 0]); }); return out; };
// the tail's crests: two, drawing together; then one. [x, z, how high, half its length]
export const crests = () => { const out = []; for (let i = 0; i < 18; i++) { const u = i / 17, z = -0.66 - i * 0.084; out.push([0.148 * (1 - u) ** 0.85 + 0.02, z, 0.04 + 0.075 * u ** 0.8, 0.044]); } for (let i = 0; i < 16; i++) { const u = i / 15; out.push([0, -2.172 - i * 0.077, 0.118 - 0.066 * u, 0.042 - 0.006 * u]); } return out; };
// the legs, standing: shoulder, elbow, wrist; hip, knee, ankle (of the left; the right is the same on the other side)
export const FORE = [[0.3, 0.5, 1.22], [0.5, 0.4, 1.06], [0.49, 0.105, 1.16]], HIND = [[0.215, 0.52, -0.33], [0.5, 0.43, -0.13], [0.48, 0.13, -0.3]];
