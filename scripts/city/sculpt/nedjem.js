// nedjem.js — NEDJEM, THE CAT: long-legged, long-necked, big-eared, as Egypt's cats were (they came of the wildcat of
// those parts). Standing, looking along +z, 0.32 m at the shoulder; her bones are named here and moved in
// src/game/city/nedjem.js, where her coat is painted, and her eyes, her earring and her collar are put on. Here is only her
// shape, how long her fur is (`groove`, 0 to 1) and which skin is bare (`kind` 2). In two pieces that share the neck: the
// head is much the finer.
import { clay, egg, ball, cone, tube, loft, box, norm, mix, step01, clamp } from './clay.js';

const TAIL = []; for (let i = 0; i <= 8; i++) { const t = i / 8; TAIL.push([0, 0.27 - 0.055 * Math.sin(t * 1.5), -0.212 - 0.305 * t]); }
// the head is told at its own size, about its joint, then set on the neck a little larger
export const HEAD = [0, 0.342, 0.194], WAS = [0, 0.356, 0.198], BIG = 1.13, hp = ([x, y, z]) => [HEAD[0] + (x - WAS[0]) * BIG, HEAD[1] + (y - WAS[1]) * BIG, HEAD[2] + (z - WAS[2]) * BIG];
function bones(M) {
  const b = {}, bone = (n, at, p = null) => (b[n] = M.bone(n, at, p));
  bone('root', [0, 0.268, -0.165]); bone('spine1', [0, 0.28, -0.1], 'root'); bone('spine2', [0, 0.282, -0.02], 'spine1'); bone('chest', [0, 0.277, 0.06], 'spine2'); bone('neck', [0, 0.295, 0.135], 'chest'); bone('neck2', [0, 0.32, 0.17], 'neck'); bone('head', HEAD, 'neck2'); bone('jaw', hp([0, 0.352, 0.222]), 'head');
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    bone('ear' + n, hp([s * 0.028, 0.39, 0.205]), 'head'); bone('scap' + n, [s * 0.03, 0.29, 0.095], 'chest'); bone('arm' + n, [s * 0.043, 0.232, 0.128], 'scap' + n); bone('fore' + n, [s * 0.045, 0.168, 0.086], 'arm' + n); bone('hand' + n, [s * 0.045, 0.056, 0.1], 'fore' + n);
    bone('thigh' + n, [s * 0.036, 0.254, -0.168], 'root'); bone('shin' + n, [s * 0.05, 0.178, -0.108], 'thigh' + n); bone('meta' + n, [s * 0.048, 0.088, -0.202], 'shin' + n); bone('foot' + n, [s * 0.048, 0.024, -0.18], 'meta' + n);
  }
  for (let i = 0; i < 8; i++) bone('tail' + i, TAIL[i], i ? 'tail' + (i - 1) : 'root'); return b;
}
const fur = (l, k = 0) => (x, y, z, q) => { q.groove = typeof l === 'function' ? l(x, y, z) : l; q.kind = k; return [1, 1, 1]; };
const neck = (M, b) => M.put(loft([[0, 0.268, 0.112, 0.037, 0.05], [0, 0.291, 0.143, 0.031, 0.0395], [0, 0.316, 0.17, 0.0275, 0.0335], [0, 0.338, 0.19, 0.0278, 0.032]], { up: [0, 0, 1] }), { col: fur(0.55), k: 0.022, weigh: (x, y) => { const t = clamp((y - 0.283) / 0.056, 0, 1) * 2; return t < 1 ? [[b.neck, 1 - t], [b.neck2, t]] : [[b.neck2, 2 - t], [b.head, t - 1]]; } });

function body() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), L = (n) => (s) => b[n + (s > 0 ? 'L' : 'R')], along = (v) => (x, y, z) => { const n = v.length - 1; let i = 0; while (i < n - 1 && z > v[i + 1][0]) i++; const [z0, b0] = v[i], [z1, b1] = v[i + 1], t = step01(0, 1, (z - z0) / (z1 - z0)); return [[b0, 1 - t], [b1, t]]; };
  const coat = fur((x, y) => mix(0.55, 0.95, step01(0.215, 0.18, y))), leg = fur((x, y) => mix(0.2, 0.45, step01(0.08, 0.2, y)));
  M.put(loft([[0, 0.25, -0.232, 0.018, 0.022], [0, 0.256, -0.205, 0.036, 0.042], [0, 0.26, -0.165, 0.044, 0.054], [0, 0.265, -0.1, 0.042, 0.052], [0, 0.26, -0.03, 0.0455, 0.057], [0, 0.254, 0.04, 0.05, 0.066], [0, 0.256, 0.1, 0.047, 0.067], [0, 0.268, 0.14, 0.036, 0.05], [0, 0.28, 0.158, 0.026, 0.034]]), { col: coat, k: 0.02, weigh: along([[-0.17, b.root], [-0.085, b.spine1], [-0.005, b.spine2], [0.075, b.chest], [0.15, b.neck]]) });
  M.put(egg([0, 0.225, 0.115], [0.03, 0.042, 0.036]), { col: coat, k: 0.025, bone: b.chest }); neck(M, b);
  two(egg([0.034, 0.27, 0.098], [0.021, 0.056, 0.038], [1, 0, 0], [0, 0.96, -0.28]), { col: coat, k: 0.022, bone: L('scap'), skin: 0.012 });
  two(loft([[0.04, 0.245, 0.122, 0.02, 0.032], [0.044, 0.21, 0.112, 0.0175, 0.026], [0.045, 0.172, 0.088, 0.0142, 0.019]], { up: [0, 0, 1] }), { col: leg, k: 0.016, bone: L('arm'), skin: 0.009 });
  two(loft([[0.045, 0.174, 0.085, 0.013, 0.0175], [0.0455, 0.135, 0.091, 0.0122, 0.0148], [0.045, 0.09, 0.0965, 0.0102, 0.0115], [0.045, 0.054, 0.1, 0.0098, 0.0108]], { up: [0, 0, 1] }), { col: leg, k: 0.01, bone: L('fore'), skin: 0.007 });
  two(loft([[0.045, 0.054, 0.1, 0.0098, 0.0105], [0.045, 0.03, 0.103, 0.0125, 0.0125], [0.045, 0.018, 0.112, 0.0148, 0.0135]], { up: [0, 0, 1] }), { col: leg, k: 0.008, bone: L('hand'), skin: 0.007 });
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.0074; two(cone([0.045 + u * 0.9, 0.016, 0.112], [0.045 + u * 1.15, 0.0098, 0.1295 - Math.abs(i - 1.5) * 0.0028], 0.0072, 0.0064), { col: leg, k: 0.0022, bone: L('hand') }); two(cone([0.048 + u * 0.9, 0.015, -0.168], [0.048 + u * 1.12, 0.0095, -0.1465 - Math.abs(i - 1.5) * 0.0026], 0.007, 0.0062), { col: leg, k: 0.0022, bone: L('foot') }); }
  two(loft([[0.026, 0.264, -0.184, 0.024, 0.042], [0.037, 0.243, -0.163, 0.026, 0.049], [0.044, 0.212, -0.138, 0.0235, 0.042], [0.049, 0.178, -0.11, 0.0165, 0.025]], { up: [0, 0, 1] }), { col: coat, k: 0.022, bone: L('thigh'), skin: 0.012 });
  two(loft([[0.05, 0.182, -0.108, 0.0158, 0.022], [0.05, 0.156, -0.136, 0.014, 0.0195], [0.049, 0.122, -0.172, 0.0102, 0.013], [0.048, 0.092, -0.2, 0.0088, 0.0108]], { up: [0, 0, 1] }), { col: leg, k: 0.01, bone: L('shin'), skin: 0.007 }); two(ball([0.048, 0.096, -0.2085], 0.0068), { col: leg, k: 0.008, bone: L('meta') });
  two(loft([[0.048, 0.092, -0.202, 0.009, 0.0108], [0.048, 0.055, -0.194, 0.009, 0.01], [0.048, 0.026, -0.186, 0.0114, 0.0114]], { up: [0, 0, 1] }), { col: leg, k: 0.007, bone: L('meta'), skin: 0.007 }); two(loft([[0.048, 0.022, -0.186, 0.0115, 0.012], [0.048, 0.017, -0.166, 0.0145, 0.0125]], { n: 1 }), { col: leg, k: 0.008, bone: L('foot'), skin: 0.007 });
  M.put(tube(TAIL.map((p, i) => [...p, 0.0128 - 0.004 * (i / 8)]), 3), { col: fur((x, y, z) => mix(0.7, 0.95, clamp((-0.212 - z) / 0.305, 0, 1))), k: 0.016, weigh: (x, y, z) => { const t = clamp((-0.212 - z) / 0.305, 0, 0.9999) * 8 - 0.5, i = clamp(Math.floor(t), 0, 7), f = clamp(t - i, 0, 1), id = (j) => b['tail' + clamp(j, 0, 7)]; return t < 0 ? [[b.root, clamp(-t, 0, 1)], [b.tail0, 1 - clamp(-t, 0, 1)]] : [[id(i), 1 - f], [id(i + 1), f]]; } });
  M.cut(box([0, 0.4, 0.3], [0.2, 0.066, 0.2], 0.0005), { k: 0.0005 });
  return { M, lo: [-0.075, -0.004, -0.545], hi: [0.075, 0.355, 0.23], cell: 0.0042, tris: 7600, soft: 0.0022, shut: 0.045, colourCare: 0, care: (x, y) => (y < 0.03 ? 3 : y < 0.12 ? 1.5 : 1) };
}
function head() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), L = (n) => (s) => b[n + (s > 0 ? 'L' : 'R')], g = BIG, st = (l) => l.map(([x, y, z, ...r]) => [...hp([x, y, z]), ...r.map((v) => v * g)]);
  const E = (c, r, X, Y) => egg(hp(c), r.map((v) => v * g), X, Y), F = { col: fur((x, y, z) => { const u = (z - HEAD[2]) / BIG + WAS[2]; return mix(0.34, 0.07, step01(0.212, 0.252, u)); }), bone: b.head, skin: 0.006 }, bare = fur(0, 2);
  neck(M, b);
  M.put(E([0, 0.374, 0.2085], [0.0362, 0.0312, 0.0385]), { ...F, k: 0.016 }); two(E([0.019, 0.3605, 0.2165], [0.0195, 0.0185, 0.0235]), { ...F, k: 0.013 }); M.put(loft(st([[0, 0.389, 0.221, 0.018, 0.012], [0, 0.3805, 0.2395, 0.0118, 0.0098], [0, 0.3705, 0.2565, 0.009, 0.0082], [0, 0.3655, 0.2645, 0.0072, 0.0064]])), { ...F, k: 0.01 });
  two(loft(st([[0.0065, 0.386, 0.2375, 0.0045, 0.0038], [0.0185, 0.3862, 0.2375, 0.0065, 0.0042], [0.03, 0.38, 0.2275, 0.005, 0.004]]), { up: [0, 1, 0] }), { ...F, k: 0.008 });          // the ridge over each eye, a little frowning
  M.put(E([0, 0.3572, 0.247], [0.0168, 0.0115, 0.018]), { ...F, k: 0.009 }); two(E([0.0076, 0.3562, 0.2585], [0.0089, 0.0073, 0.0082]), { ...F, k: 0.0035 }); M.put(loft(st([[0, 0.3472, 0.224, 0.0145, 0.008], [0, 0.3462, 0.243, 0.0098, 0.0068], [0, 0.3474, 0.2545, 0.0064, 0.0056]])), { ...F, k: 0.006, bone: b.jaw });
  M.put(loft(st([[-0.0052, 0.3672, 0.2648, 0.0024, 0.0022], [-0.0026, 0.3672, 0.2674, 0.0029, 0.003], [0, 0.3664, 0.2682, 0.0033, 0.0036], [0.0026, 0.3672, 0.2674, 0.0029, 0.003], [0.0052, 0.3672, 0.2648, 0.0024, 0.0022]]), { up: [0, 1, 0], n: 3 }), { col: bare, k: 0.0022, bone: b.head });
  two(egg(hp([0.0036, 0.3658, 0.2698]), [0.0011 * g, 0.0009 * g, 0.0026 * g], [1, 0, 0.35], [0, 1, 0.2]), { op: -1, k: 0.0012 }); M.cut(tube(st([[0, 0.3628, 0.2698, 0.0008], [0, 0.3572, 0.2684, 0.001], [0, 0.3532, 0.2656, 0.001]]), 2), { k: 0.0018 }); two(tube(st([[0, 0.3533, 0.2656, 0.001], [0.0062, 0.3508, 0.2628, 0.0012], [0.013, 0.3522, 0.2555, 0.0011], [0.0172, 0.3552, 0.2468, 0.0006]]), 3), { op: -1, k: 0.0018 });
  // the sockets (her eyes are put in later) and the lids round them, their outer corners up
  two(E([0.0188, 0.3745, 0.2405], [0.0112, 0.0086, 0.011], [0.93, 0.16, -0.34], [-0.1, 1, 0]), { op: -1, k: 0.0022 }); const lid = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, u = Math.cos(a) * 0.0112, v = Math.sin(a) * 0.0082 * (1 - 0.18 * Math.cos(a)); lid.push([0.0188 + u * 0.9 - 0.0002, 0.3745 + v + u * 0.2, 0.2438 - Math.max(0, u) * 0.52 - Math.abs(v) * 0.12, 0.0013]); } two(tube(st(lid).map(([x, y, z, r]) => { for (let q = 0; q < 6; q++) { const e = 4e-4, d = M.d(x, y, z), n = norm([M.d(x + e, y, z) - M.d(x - e, y, z), M.d(x, y + e, z) - M.d(x, y - e, z), M.d(x, y, z + e) - M.d(x, y, z - e)]); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; } return [x, y, z, r * 1.15]; }), 1), { col: bare, k: 0.0022, bone: b.head });
  const ear = (dz, w) => st([[0.0232, 0.391, 0.209 + dz, 0.0182 * w, 0.0064 * w], [0.0272, 0.406, 0.2088 + dz, 0.0172 * w, 0.0054 * w], [0.0322, 0.424, 0.207 + dz, 0.0122 * w, 0.004 * w], [0.0362, 0.4395, 0.2042 + dz, 0.0058 * w, 0.0028 * w], [0.0382, 0.448, 0.2022 + dz, 0.0016, 0.0016]]);
  two(loft(ear(0, 1), { up: [0, 0.1, 1] }), { col: fur((x, y, z) => { const u = [(x) / BIG, (y - HEAD[1]) / BIG + WAS[1], (z - HEAD[2]) / BIG + WAS[2]]; return mix(0.16, 0.02, step01(0.2082, 0.2112, u[2] + (u[1] - 0.41) * 0.12)); }), k: 0.005, bone: L('ear'), skin: 0.004 }); two(loft(ear(0.0062, 0.84).slice(0, 4), { up: [0, 0.1, 1] }), { op: -1, k: 0.0022 });
  M.cut(box([0, 0.2, 0.1], [0.2, 0.108, 0.3], 0.0005), { k: 0.0005 });
  return { M, lo: [-0.06, 0.3, 0.1], hi: [0.06, 0.452, 0.284], cell: 0.0016, tris: 8400, soft: 0.0012, shut: 0.02, colourCare: 0, eps: 0.0006, care: (x, y, z) => (z > HEAD[2] + 0.035 ? 6 : y > 0.385 ? 2 : 1) };
}
export const nedjem = () => [body(), head()];
