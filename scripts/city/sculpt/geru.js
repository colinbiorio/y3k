// geru.js — GERU, THE CROCODILE: six metres, standing in the high walk, looking along +z; his measures are in src/game/city/geru-shape.js,
// his bones are named here and moved in src/game/city/geru.js, where his hide is painted. In four pieces: the body with its shields,
// crests and legs; the head over the mouth; the jaw under it (its own piece, so that he can open it); and his teeth and claws, which are
// told corner by corner. Kept with each corner: how much of a shield it is (`groove`), which part of him (`phase`: 0 trunk and tail, 1 legs, 2 head), and what (`kind`): 0 hide, 1 the gilded shields
// of the neck, 2 the inside of the mouth, 3 teeth, 4 claws.
import { clay, egg, cone, tube, loft, box, rule, norm, cross, mix, step01, clamp } from './clay.js';
import { TRUNK, TAIL, HEAD, HINGE, UPPER, LOWER, EYE, FORE, HIND, mouth, wide, halfAt, shields, crests } from '../../../src/game/city/geru-shape.js';

export const JOINTS = 10, tailAt = (i) => -0.5 - 0.29 * i;
function bones(M) {
  const b = {}, bone = (n, at, p = null) => (b[n] = M.bone(n, at, p));
  bone('root', [0, 0.55, -0.3]); bone('spine1', [0, 0.545, 0.1], 'root'); bone('spine2', [0, 0.54, 0.55], 'spine1'); bone('chest', [0, 0.55, 1.0], 'spine2'); bone('neck', [0, 0.575, 1.42], 'chest'); bone('head', HEAD, 'neck'); bone('jaw', HINGE, 'head');
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const m = ([x, y, z]) => [s * x, y, z]; bone('arm' + n, m(FORE[0]), 'chest'); bone('fore' + n, m(FORE[1]), 'arm' + n); bone('hand' + n, m(FORE[2]), 'fore' + n); bone('thigh' + n, m(HIND[0]), 'root'); bone('shin' + n, m(HIND[1]), 'thigh' + n); bone('foot' + n, m(HIND[2]), 'shin' + n); }
  for (let i = 0; i < JOINTS; i++) bone('tail' + i, [0, 0.56 - 0.004 * i, tailAt(i)], i ? 'tail' + (i - 1) : 'root'); return b;
}
const hide = (shield = 0, kind = 0, part = 0) => (x, y, z, q) => { q.groove = typeof shield === 'function' ? shield(x, y, z) : shield; q.kind = kind; q.phase = part; return [1, 1, 1]; };
// which bones a place along the spine has
const along = (b) => { const L = [...Array.from({ length: JOINTS }, (_, i) => [tailAt(i) - 0.145, b['tail' + i]]).reverse(), [-0.1, b.root], [0.33, b.spine1], [0.78, b.spine2], [1.2, b.chest], [1.6, b.neck], [1.86, b.head]]; return (x, y, z) => { const n = L.length - 1; if (z <= L[0][0]) return [[L[0][1], 1]]; if (z >= L[n][0]) return [[L[n][1], 1]]; let i = 0; while (z > L[i + 1][0]) i++; const t = step01(0, 1, (z - L[i][0]) / (L[i + 1][0] - L[i][0])); return [[L[i][1], 1 - t], [L[i + 1][1], t]]; }; };
// straight down onto what is there already, from above
const onto = (M, x, z, from = 1.1) => { let y = from; for (let i = 0; i < 60; i++) { const d = M.d(x, y, z); if (d < 0.0005) break; y -= Math.max(0.0004, d * 0.8); } return y; };
const slope = (M, x, y, z, e = 0.004) => norm([M.d(x + e, y, z) - M.d(x - e, y, z), M.d(x, y + e, z) - M.d(x, y - e, z), M.d(x, y, z + e) - M.d(x, y, z - e)]);

function body() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), L = (n) => (s) => b[n + (s > 0 ? 'L' : 'R')], spine = along(b), gullet = (x, y, z, q) => { q.groove = 0; q.phase = 0; q.kind = z > 1.8 && y > 0.492 && y < 0.625 && Math.abs(x) < 0.15 ? 2 : 0; return [1, 1, 1]; }, skin = { col: gullet, k: 0.06, weigh: spine };          // (the end of it that lies inside his mouth is the back of his mouth)
  M.put(loft(TRUNK.map(([z, y, w, h]) => [0, y, z, w, h]), { pow: 2.35, n: 5 }), skin); M.put(loft(TAIL.map(([z, y, w, h]) => [0, y, z, w, h]), { pow: 2.2, n: 5 }), skin);
  two(egg([0.182, 0.5, 1.64], [0.092, 0.094, 0.19]), { ...skin, k: 0.07 });          // the great muscles that shut his jaws, under and behind them
  M.put(loft([[0, 0.462, 1.42, 0.16, 0.085], [0, 0.466, 1.62, 0.15, 0.07], [0, 0.49, 1.8, 0.125, 0.045], [0, 0.505, 1.96, 0.1, 0.026]]), { col: gullet, k: 0.05, weigh: (x, y, z) => { const t = step01(1.6, 1.9, z); return [[b.neck, 1 - t], [b.jaw, t]]; } });          // his throat
  two(egg([0.27, 0.5, 1.2], [0.12, 0.15, 0.2]), { ...skin, k: 0.06, weigh: null, bone: b.chest }); two(egg([0.21, 0.52, -0.34], [0.125, 0.16, 0.22]), { ...skin, k: 0.06, weigh: null, bone: b.root });
  // ---- the legs
  const F = FORE, H = HIND, leg = (n, a, c, r, k = 0.03) => two(loft([[...a, r[0], r[1]], [...a.map((v, i) => mix(v, c[i], 0.5)), r[2], r[3]], [...c, r[4], r[5]]], { up: [0, 0, 1], n: 3 }), { col: hide(0, 0, 1), k, bone: L(n), skin: 0.05 });
  leg('arm', F[0], F[1], [0.11, 0.118, 0.098, 0.106, 0.077, 0.08], 0.07); leg('fore', F[1], F[2], [0.077, 0.081, 0.07, 0.072, 0.045, 0.047]);
  leg('thigh', H[0], H[1], [0.15, 0.165, 0.13, 0.146, 0.094, 0.1], 0.08); leg('shin', H[1], H[2], [0.092, 0.102, 0.084, 0.094, 0.05, 0.055]);
  const foot = (n, w, heel, toes, thick) => { two(loft([[w[0], w[1], w[2], 0.045, 0.045], [...heel, thick, 0.034], [heel[0] + 0.012, 0.028, heel[2] + 0.075, thick * 1.15, 0.026]], { n: 3 }), { col: hide(0, 0, 1), k: 0.025, bone: L(n), skin: 0.03 }); for (const [a, l, r] of toes) { const s = Math.sin(a), c = Math.cos(a), at = (t, y) => [heel[0] + 0.012 + s * l * t, y, heel[2] + 0.06 + c * l * t]; two(tube([[...at(0.12, 0.03), r * 1.1], [...at(0.5, 0.034), r], [...at(0.82, 0.024), r * 0.86], [...at(1, 0.017), r * 0.62]], 2), { col: hide(0, 0, 1), k: 0.012, bone: L(n), skin: 0.02 }); } };
  foot('hand', F[2], [0.5, 0.04, 1.19], HANDS, 0.05); foot('foot', H[2], [0.49, 0.045, -0.31], FEET, 0.058);
  two(egg([0.565, 0.02, -0.12], [0.085, 0.011, 0.105], [0.94, 0, -0.34], [0, 1, 0]), { col: hide(0, 0, 1), k: 0.012, bone: L('foot') });          // the web between the toes of the hind foot
  // ---- the shields, each set on the hide where it lies there; then the crests of the tail
  for (const [x, z, w, l, h, gold] of shields()) {
    const y = onto(M, x, z), n = slope(M, x, y, z), f = norm(cross([1, 0, 0], n)), s = cross(n, f), p = [x + n[0] * 0.002, y + n[1] * 0.002, z + n[2] * 0.002], at = (u, v) => [p[0] + f[0] * u * -1 + n[0] * v, p[1] + f[1] * u * -1 + n[1] * v, p[2] + f[2] * u * -1 + n[2] * v], o = { col: hide(1, gold ? 1 : 0), k: 0.007, weigh: spine, over: 0.003 };
    two(egg(p, [w, 0.0125, l], s, n), o); two(tube([[...at(-l * 0.86, 0.004), 0.006], [...at(-l * 0.1, h * 0.55), 0.0085], [...at(l * 0.52, h * 0.92), 0.008], [...at(l * 0.98, h * 0.5), 0.0045]], 2), { ...o, k: 0.018 });
  }
  for (const [x, z, h, l] of crests()) { const y = onto(M, x, z), o = { col: hide(0.8), k: 0.012, weigh: spine }, fin = (s) => { const lean = x ? 0.18 * s : 0; M.put(egg([s * x + lean * h * 0.4, y + h * 0.28, z], [0.0125, h * 0.5, l], [1, -lean, 0], [lean, 1, -0.22]), o); M.put(egg([s * x + lean * h * 0.8, y + h * 0.66, z - l * 0.34], [0.008, h * 0.42, l * 0.52], [1, -lean, 0], [lean, 1, -0.42]), o); }; if (x) { fin(1); fin(-1); } else fin(1); }
  return { M, lo: [-0.76, -0.004, -3.46], hi: [0.76, 1.0, 2.02], cell: 0.0125, tris: 21000, soft: 0.008, shut: 0.11, colourCare: 0, eps: 0.004, care: (x, y, z) => (y > 0.74 && z > -0.7 ? 1.5 : y < 0.07 ? 1.6 : z < -0.6 && y > 0.6 ? 1.6 : 1) };
}
const HANDS = [[-0.62, 0.115, 0.017], [-0.2, 0.16, 0.0185], [0.16, 0.175, 0.0185], [0.52, 0.155, 0.017], [0.98, 0.115, 0.0155]], FEET = [[-0.14, 0.235, 0.021], [0.14, 0.29, 0.0215], [0.42, 0.285, 0.02], [0.74, 0.225, 0.017]];

// ---- the head over the mouth
function upper() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), H = { col: hide(), k: 0.03, bone: b.head };
  M.put(loft([[1.735, 0.6, 0.076], [1.85, 0.6, 0.082], [1.97, 0.596, 0.08], [2.07, 0.592, 0.074], [2.17, 0.588, 0.068], [2.3, 0.585, 0.063], [2.38, 0.584, 0.059], [2.455, 0.584, 0.056], [2.535, 0.585, 0.058], [2.58, 0.584, 0.051], [2.602, 0.582, 0.038]].map(([z, y, h], i) => [0, y, z, wide(UPPER, z) - (i > 8 ? 0.004 : 0), h]), { pow: 2.7, n: 4 }), H);
  M.put(loft([[0, 0.664, 1.752, 0.122, 0.06], [0, 0.676, 1.85, 0.13, 0.066], [0, 0.674, 1.965, 0.11, 0.064], [0, 0.657, 2.07, 0.094, 0.058], [0, 0.64, 2.17, 0.085, 0.052], [0, 0.628, 2.3, 0.081, 0.046], [0, 0.619, 2.4, 0.063, 0.041], [0, 0.615, 2.5, 0.056, 0.04], [0, 0.611, 2.57, 0.047, 0.033]], { pow: 2.5, n: 4 }), { ...H, k: 0.035 });
  two(egg([0.114, 0.724, 1.79], [0.03, 0.024, 0.062]), { ...H, k: 0.022 }); two(egg([0.19, 0.624, 1.82], [0.045, 0.05, 0.11]), { ...H, k: 0.035 });
  two(egg([0.097, 0.724, 1.998], [0.05, 0.05, 0.072], [0.96, 0, -0.28], [0, 1, 0]), { ...H, k: 0.024 }); two(tube([[0.066, 0.757, 2.058, 0.009], [0.1, 0.769, 2.034, 0.0125], [0.121, 0.768, 1.99, 0.0125], [0.12, 0.753, 1.942, 0.009]], 3), { ...H, k: 0.016 });          // each eye on its mound, under a brow of bone
  two(tube([[0.078, 0.708, 2.08, 0.011], [0.07, 0.69, 2.16, 0.0095], [0.058, 0.671, 2.26, 0.007]], 3), { ...H, k: 0.02 });          // the low ridges down from them
  for (const [x, y, z, r] of [[0.034, 0.68, 2.2, 0.015], [0.053, 0.674, 2.285, 0.018], [0.022, 0.665, 2.34, 0.014], [0.096, 0.642, 2.29, 0.019], [0.115, 0.634, 2.12, 0.017], [0.044, 0.655, 2.42, 0.012]]) two(egg([x, y - 0.004, z], [r, r * 0.6, r * 1.25]), { ...H, k: 0.018 });          // lumps, as an old one has
  M.put(egg([0, 0.637, 2.548], [0.056, 0.036, 0.047]), { ...H, k: 0.02 }); two(tube([[0.009, 0.675, 2.572, 0.0042], [0.0195, 0.6755, 2.563, 0.0074], [0.0235, 0.6735, 2.545, 0.007], [0.018, 0.672, 2.528, 0.0036]], 3), { op: -1, k: 0.004 });          // the nostrils
  two(tube([[0.146, 0.718, 1.952, 0.004], [0.14, 0.726, 1.9, 0.0066], [0.14, 0.723, 1.84, 0.0066], [0.142, 0.712, 1.785, 0.004]], 3), { op: -1, k: 0.007 }); two(egg([0.047, 0.754, 1.86], [0.021, 0.013, 0.036]), { op: -1, k: 0.016 });          // the ears, shut; the two hollows of the skull
  // the sockets and the lids
  const E = EYE.at, o = norm(EYE.out), up = norm([-o[0] * o[1], 1 - o[1] * o[1], -o[2] * o[1]]), sd = cross(up, o); two(egg(E, [0.032, 0.032, 0.032]), { op: -1, k: 0.002 }); const past = (t) => [0, 1, 2].map((k) => E[k] + o[k] * t); two(loft([[...past(0), 0.023, 0.0135], [...past(0.034), 0.0275, 0.017], [...past(0.07), 0.041, 0.03]], { up, n: 1 }), { op: -1, k: 0.004 }); const rim = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, u = Math.cos(a) * 0.029, v = Math.sin(a) * 0.0185 + 0.001, w = Math.sqrt(Math.max(0, 0.0345 ** 2 - u * u - v * v)); rim.push([0, 1, 2].map((k) => E[k] + sd[k] * u + up[k] * v + o[k] * w).concat(0.0048)); } two(tube(rim, 1), { ...H, k: 0.005 }); two(tube(rim.slice(1, 9).map(([x, y, z, r]) => [x, y + 0.004, z, r + 0.003]), 1), { ...H, k: 0.008 });
  // the lip, in waves; what is inside it is the roof of the mouth
  const lip = 0.018; M.cut(rule([0, 0.4, 2.1], 1e9, (x, y, z) => { const e = mouth(z), inn = clamp((wide(UPPER, z) - Math.abs(x)) / lip - 0.4, 0, 1); return (y - e - 0.017 * inn * inn * (3 - 2 * inn)) * 0.9; }), { k: 0.004 });
  for (const p of M.parts) if (p.op > 0) p.col = (x, y, z, q) => { const inn = wide(UPPER, z) - Math.abs(x) > 0.012 && y < mouth(z) + 0.021 && z < 2.6; q.groove = 0; q.kind = inn ? 2 : 0; q.phase = 2; return [1, 1, 1]; };
  return { M, lo: [-0.23, 0.53, 1.66], hi: [0.23, 0.79, 2.65], cell: 0.0062, tris: 9000, soft: 0.004, shut: 0.05, colourCare: 0, eps: 0.0022, care: (x, y, z) => (Math.hypot(Math.abs(x) - 0.115, y - 0.731, z - 2.004) < 0.062 ? 6 : z > 2.5 && y > 0.63 ? 3 : 1) };
}
// ---- the jaw
function lower() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), H = { col: hide(), k: 0.03, bone: b.jaw };
  M.put(loft(LOWER.map(([z, w], i) => [0, [0.553, 0.553, 0.551, 0.549, 0.548, 0.548, 0.548, 0.549, 0.551, 0.552][i], z, w, [0.082, 0.083, 0.075, 0.064, 0.056, 0.05, 0.049, 0.044, 0.035, 0.024][i]]), { pow: 2.7, n: 4 }), H); two(egg([0.172, 0.535, 1.74], [0.05, 0.06, 0.12]), { ...H, k: 0.04 });
  const lip = 0.02; M.cut(rule([0, 0.7, 2.1], 1e9, (x, y, z) => { const e = mouth(z) - 0.0015, inn = clamp((wide(LOWER, z) - Math.abs(x)) / lip - 0.55, 0, 1), deep = 0.03 * step01(2.56, 2.4, z); return (e - deep * inn * inn * (3 - 2 * inn) - y) * 0.85; }), { k: 0.004 });
  M.put(loft([[0, 0.53, 1.8, 0.13, 0.034], [0, 0.531, 1.95, 0.118, 0.03], [0, 0.529, 2.12, 0.088, 0.026], [0, 0.527, 2.26, 0.062, 0.021], [0, 0.524, 2.34, 0.04, 0.015]], { n: 3 }), { ...H, k: 0.012 });          // the tongue, which he cannot put out
  for (const p of M.parts) if (p.op > 0) p.col = (x, y, z, q) => { const inn = wide(LOWER, z) - Math.abs(x) > 0.013 && y > mouth(z) - 0.04 && z < 2.585; q.groove = 0; q.kind = inn ? 2 : 0; q.phase = 2; return [1, 1, 1]; };
  return { M, lo: [-0.22, 0.455, 1.6], hi: [0.22, 0.6, 2.63], cell: 0.0068, tris: 5200, soft: 0.004, shut: 0.05, colourCare: 0, eps: 0.0024, care: (x, y, z) => (z > 2.4 ? 1.6 : 1) };
}
// ---- the teeth and the claws, corner by corner: a bent cone of a few sides
function sharp(M0) {
  const P = [], N = [], K = [], G = [], B = [], F = [], id = Object.fromEntries(M0.bones.map((q, i) => [q.name, i]));
  const spike = (at, dir, bend, long, r, bone, kind, sides = 6, rings = 3) => { const d = norm(dir), s = norm(cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), t = cross(d, s), base = P.length / 3, c = (u) => [0, 1, 2].map((k) => at[k] + d[k] * long * u + bend[k] * long * u * u); for (let i = 0; i < rings; i++) { const u = i / rings, m = c(u), w = r * Math.pow(1 - u, 0.72); for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2, n = [0, 1, 2].map((k) => s[k] * Math.cos(a) + t[k] * Math.sin(a)); P.push(...m.map((v, k) => v + n[k] * w)); N.push(...norm(n.map((v, k) => v + d[k] * (r / long) * 0.9))); K.push(kind); G.push(u); B.push(bone); } } P.push(...c(1)); N.push(...norm(d.map((v, k) => v + bend[k]))); K.push(kind); G.push(1); B.push(bone); for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) { const a = base + i * sides + j, b = base + i * sides + ((j + 1) % sides), e = a + sides, f = b + sides; F.push(a, b, e, b, f, e); } const last = base + (rings - 1) * sides; for (let j = 0; j < sides; j++) F.push(last + j, last + ((j + 1) % sides), base + rings * sides); };
  for (const s of [1, -1]) {
    // above: five in the tip, thirteen behind the notch; below: fifteen, the fourth the largest, standing in the notch
    const up = [[2.606, 0.6], [2.588, 0.8], [2.565, 1.05], [2.538, 1.5], [2.508, 0.9], [2.422, 0.75], [2.392, 0.95], [2.358, 1.15], [2.325, 1.4], [2.29, 1.7], [2.25, 1.15], [2.21, 0.9], [2.168, 0.95], [2.126, 1.1], [2.084, 1.2], [2.04, 1.05], [1.998, 0.9], [1.955, 0.75]], low = [[2.592, 1.15], [2.565, 0.7], [2.522, 0.75], [2.458, 1.6], [2.408, 0.8], [2.375, 0.65], [2.342, 0.65], [2.306, 0.65], [2.27, 0.8], [2.23, 1.05], [2.189, 1.15], [2.147, 0.95], [2.105, 0.85], [2.062, 0.8], [2.018, 0.7]];
    for (const [z, k] of up) { const e = 0.004, x = wide(UPPER, z) - 0.009, turn = clamp((wide(UPPER, z - e) - wide(UPPER, z + e)) / (2 * e), -0.5, 2.5), front = z > 2.6 ? 0.55 : 1; spike([s * x * front, mouth(z) + 0.006, z], [s * 0.16, -1, 0.05 + 0.06 * turn], [-s * 0.14, 0, -0.16], 0.0235 * k + 0.008, 0.0052 * Math.sqrt(k) + 0.0012, id.head, 3); }
    for (const [z, k] of low) { const x = wide(LOWER, z) - 0.002; spike([s * x * (z > 2.585 ? 0.62 : 1), mouth(z) - 0.008, z], [s * 0.3, 1, 0.06], [-s * 0.1, 0, -0.14], 0.022 * k + 0.008, 0.005 * Math.sqrt(k) + 0.0012, id.jaw, 3); }
    const claws = (toes, hx, hz, bone, n) => toes.slice(0, n).forEach(([a, l, r]) => { const S = Math.sin(a), C = Math.cos(a); spike([s * (hx + 0.012 + S * (l * 0.97)), 0.019, hz + 0.06 + C * (l * 0.97)], [s * S, 0.12, C], [0, -0.42, 0], 0.052, r * 0.55, bone, 4, 6, 4); });
    claws(HANDS, 0.5, 1.19, id[s > 0 ? 'handL' : 'handR'], 3); claws(FEET, 0.49, -0.31, id[s > 0 ? 'footL' : 'footR'], 3);
  }
  // (told the same way round for both sides: a corner list on the right hand side is turned over where its skin faces in)
  const n = P.length / 3, sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; for (let f = 0; f < F.length; f += 3) { const [a, c, e] = [F[f], F[f + 1], F[f + 2]], nn = cross(sub(at(c), at(a)), sub(at(e), at(a))), m = [0, 1, 2].map((k) => N[3 * a + k] + N[3 * c + k] + N[3 * e + k]); if (nn[0] * m[0] + nn[1] * m[1] + nn[2] * m[2] < 0) { F[f + 1] = e; F[f + 2] = c; } }
  const W = new Float32Array(4 * n), Bi = new Uint8Array(4 * n); for (let i = 0; i < n; i++) { W[4 * i] = 1; Bi[4 * i] = B[i]; }
  return { mesh: { n, F, P: Float64Array.from(P), N: Float32Array.from(N), C: new Float32Array(3 * n).fill(1), C2: new Float32Array(3 * n), stripe: new Float32Array(n), groove: Float32Array.from(G), phase: new Float32Array(n), shut: new Float32Array(n).fill(1), kind: Float32Array.from(K), bones: M0.bones, B: Bi, W } };
}
export const geru = () => { const all = [body(), upper(), lower()]; return [...all, sharp(all[0].M)]; };
void cone; void box; void halfAt;
