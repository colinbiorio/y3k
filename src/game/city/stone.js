// stone.js — THE TEMPLE, BUILT: plan.js's numbers as painted stone (build.js), in the city's frame. What is known, likely and
// made is told apart in CITY.md; here each part says what it is.
import { PYLON, HALL, GREAT, SMALL, QUAY, AVENUE, SETI, RAMESSES, TOWN, DOORS, RIVER, BEYOND, NEEDLES, SOUTH, LAKE, KHONSU, GIRDLE, rams, kings, columns, boxes, fires } from './plan.js';
import { kit, cavetto, torus, RUN } from './build.js';

const LIME = [0.84, 0.76, 0.615], SAND = [1, 0.97, 0.9], ROOF = [0.66, 0.55, 0.40], PAVE = [0.93, 0.87, 0.79], GOLD = [1.28, 0.93, 0.4], CEDAR = [0.62, 0.4, 0.24], GRANITE = [0.86, 0.6, 0.5], DARK = [0.35, 0.3, 0.27], BRICK = [0.43, 0.31, 0.2], CLAY = [0.52, 0.385, 0.255];
const L = PYLON.batter, up = (dx, dz) => { const l = Math.hypot(dx, 1, dz); return [dx / l, 1 / l, dz / l]; };

// a cornice and its moulding round the top of a block (x0..x1, z0..z1 at height y)
function crown(K, x0, x1, z0, z1, y, h, out, { sides = 'wesn', r = h * 0.11, cap = true, tint } = {}) {
  const p = cavetto(h, out, y + 2 * r - 0.02), q = torus(r, y), T = tint ? { tint } : {};
  const E = { w: [[x0, 0, z0], [x0, 0, z1], [-1, 0, 0]], e: [[x1, 0, z1], [x1, 0, z0], [1, 0, 0]], s: [[x0, 0, z1], [x1, 0, z1], [0, 0, 1]], n: [[x1, 0, z0], [x0, 0, z0], [0, 0, -1]] };
  for (const f of sides) { const [a, b, o] = E[f], next = { w: ['n', 's'], e: ['s', 'n'], s: ['w', 'e'], n: ['e', 'w'] }[f], m = [sides.includes(next[0]) ? -1 : 0, sides.includes(next[1]) ? 1 : 0]; for (const prof of [q, p]) K.along(a, b, o, prof, { m0: m[0], m1: m[1], u: Math.round((f === 'w' || f === 'e' ? z0 : x0) / 3.2) * 3.2, ...T }); }
  if (cap) K.panel([x0 - out, y + h + 2 * r - 0.02, z1 + out], [1, 0, 0], [0, 0, -1], x1 - x0 + 2 * out, z1 - z0 + 2 * out, { s: 'wash', tint: ROOF });
}
// a wall painted in rows (the `wall` sheet: 21 m of it, 14 high), as high as it is
function painted(K, o, right, w, h, { u = 0, flip = false, k = 1 } = {}) {
  const V = [0, 1, 0], top = 14 * k; K.panel(o, right, V, w, Math.min(h, top), { s: 'wall', u, k, flip });
  if (h > top + 0.05) for (let y = top; y < h - 0.05; ) { const d = Math.min(h - y, 1.06 * 1.35); K.panel([o[0], o[1] + y, o[2]], right, V, w, d, { s: 'strips', u, v: RUN.life[0], vh: 1.06, k: d / 1.06, uw: w / (d / 1.06) }); y += d; }
}

// ---- the gate: two towers leaning back, flagstaffs' grooves, a painted portal between them
function pylon(K) {
  const H = PYLON.tall, edge = (c, y) => Math.sign(c) * Math.min(Math.abs(c), PYLON.c1 - L * y), grooves = PYLON.masts.map((m) => [m - PYLON.groove[0] / 2, m + PYLON.groove[0] / 2]), G = PYLON.groove[2];
  for (const s of [-1, 1]) {
    const cuts = [PYLON.c0, ...grooves.flat(), 26.5, PYLON.c1].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const m0 = cuts[i], m1 = cuts[i + 1], cut = grooves.some(([a, b]) => Math.abs(a - m0) < 1e-6 && Math.abs(b - m1) < 1e-6), far = m0 >= 26.5 - 1e-6;
      // (the gods stand on the gate's side: the south tower's pictures are the north's in a mirror)
      const face = (y0, y1, paint, deep = 0) => { const c0 = s > 0 ? m0 : -m1, c1 = s > 0 ? m1 : -m0, at = (c, y) => [L * y + deep, y, edge(c, y)], U = (c, y) => paint.u(Math.abs(edge(c, y))); K.quad([at(c0, y0), at(c1, y0), at(c1, y1), at(c0, y1)], [[U(c0, y0), paint.v(y0)], [U(c1, y0), paint.v(y0)], [U(c1, y1), paint.v(y1)], [U(c0, y1), paint.v(y1)]], paint); };
      const scene = { s: far ? 'farSide' : 'gateSide', u: (m) => (far ? 49.7 : 26.5) - m, v: (y) => y }, frieze = { s: 'wall', u: (m) => m / 3.5, v: (y) => 12.86 + (y - 30) * (1.13 / 4) }, plain = { s: 'wash', tint: LIME, u: (m) => m, v: (y) => y };
      if (cut) { face(0, G, plain, PYLON.groove[1]); for (const [m, q] of [[m0, 1], [m1, -1]]) { const c = s * m, a0 = 0, a1 = PYLON.groove[1], w = s * q > 0; const p = [[a0, 0, c], [a1, 0, c], [a1 + L * G, G, c], [a0 + L * G, G, c]], uv = [[0, 0], [1.6, 0], [1.6, G], [0, G]]; K.quad(w ? p : [p[1], p[0], p[3], p[2]], w ? uv : [uv[1], uv[0], uv[3], uv[2]], { s: 'wash', tint: LIME }); } K.quad([[L * G + 1.6, G, s > 0 ? m0 : -m1], [L * G + 1.6, G, s > 0 ? m1 : -m0], [L * G, G, s > 0 ? m1 : -m0], [L * G, G, s > 0 ? m0 : -m1]], [[0, 0], [2, 0], [2, 2], [0, 2]], { s: 'wash', tint: LIME, n: [0, -1, 0] }); face(G, 30, scene); }
      else face(0, 30, scene);
      face(30, H, frieze);
    }
    // its far end, its back above the hall's roof, and what crowns it
    const e = PYLON.c1, t = e - L * H, z = (v) => s * v, end = [[0, 0, z(e)], [14.6, 0, z(e)], [14.6 - L * H, H, z(t)], [L * H, H, z(t)]], uv = [[0, 0], [14.6, 0], [14.6, H], [0, H]];
    K.quad(s > 0 ? end : [end[1], end[0], end[3], end[2]], s > 0 ? uv : [uv[1], uv[0], uv[3], uv[2]], { s: 'wash', tint: LIME });
    const back = (y) => 14.6 - L * y, b0 = 14.5, bk = [[back(b0), b0, z(e - L * b0)], [back(b0), b0, z(3.3)], [back(H), H, z(3.3)], [back(H), H, z(t)]], bu = [[0, b0], [44, b0], [44, H], [0, H]]; K.quad(s > 0 ? bk : [bk[1], bk[0], bk[3], bk[2]], s > 0 ? bu : [bu[1], bu[0], bu[3], bu[2]], { s: 'wash', tint: LIME });
    const inner = 3.3, z0 = s > 0 ? inner : -t, z1 = s > 0 ? t : -inner; crown(K, L * H, 14.6 - L * H, z0, z1, H, PYLON.cornice, PYLON.out, { r: 0.32 });
    // (its side over the gate)
    const sd = [[L * 26, 26, z(inner)], [14.6 - L * 26, 26, z(inner)], [14.6 - L * H, H, z(inner)], [L * H, H, z(inner)]]; K.quad(s > 0 ? [sd[1], sd[0], sd[3], sd[2]] : sd, [[0, 0], [11, 0], [11, 8], [0, 8]], { s: 'wash', tint: LIME });
    // the round moulding up its outer corners
    for (const a of [0, 1]) { const st = []; for (let i = 0; i <= 6; i++) { const y = (i / 6) * H; st.push([[a ? 14.6 - L * y : L * y, y, z(e - L * y)], 0.32, 0.32]); } K.body(st, { seg: 8, tint: [1.02, 0.86, 0.55], up: [1, 0, 0] }); }
  }
  // the portal: jambs standing out from the towers, a lintel, the winged sun over all
  const J = 6.4, P = PYLON.gate, T = PYLON.gateTop, F = -0.55;
  for (const s of [-1, 1]) {
    const c0 = s > 0 ? 3.3 : -J, w = J - 3.3;
    for (const [y, h] of [[0, 11.8], [11.8, P - 11.8]]) K.panel([F, y, c0], [0, 0, 1], [0, 1, 0], w, h, { s: 'wall', u: s > 0 ? 3.03 : 0.03, uw: 2.94, v: 1.06, flip: false });
    const out = s * J; K.quad(s > 0 ? [[F, 0, out], [2.2, 0, out], [2.2, T, out], [F, T, out]] : [[2.2, 0, out], [F, 0, out], [F, T, out], [2.2, T, out]], [[0, 0], [2.7, 0], [2.7, T], [0, T]], { s: 'wash', tint: LIME });
    // the way through: kings and gods on either hand, great doors of cedar and gold folded back against them
    const z = s * 3.3; K.panel(s > 0 ? [15.1, 0, z] : [F, 0, z], s > 0 ? [-1, 0, 0] : [1, 0, 0], [0, 1, 0], 15.1 - F, P, { s: 'gateSide', u: 3, flip: s < 0 });
    K.block(7.4, 10.5, s > 0 ? 3.02 : -3.26, s > 0 ? 3.26 : -3.02, 0.05, 19.2, { faces: 'wenst', paint: { s: 'stone', tint: GOLD } });
    for (const y of [1.2, 5.2, 9.6, 14, 18]) K.block(7.36, 10.54, s > 0 ? 2.96 : -3.28, s > 0 ? 3.28 : -2.96, y, y + 0.5, { faces: 'wenstb', paint: { tint: [0.8, 0.52, 0.2] } });
    for (const y of [2.1, 6.1, 10.5]) K.panel(s > 0 ? [10.3, y, 3.0] : [7.6, y, -3.0], s > 0 ? [-1, 0, 0] : [1, 0, 0], [0, 1, 0], 2.7, 2.9, { s: 'wall', u: 3.02, uw: 2.96, v: 1.07, vh: 2.85, tint: [1.25, 0.95, 0.5] });
  }
  K.panel([F, P, -J], [0, 0, 1], [0, 1, 0], 2 * J, T - P, { s: 'strips', v: RUN.sun[0] - 0, vh: 2.04, k: 1, tint: [1, 1, 1], u: 0 });
  K.quad([[F, P, -3.3], [15.1, P, -3.3], [15.1, P, 3.3], [F, P, 3.3]], [[0, 0], [0, 5], [6, 5], [6, 0]], { s: 'strips', tint: [1, 1, 1], n: [0, -1, 0] });
  crown(K, F, 14.6, -J, J, T, 2.3, 1.0, { sides: 'wsn', r: 0.25 });
}

// ---- the hall: walls, floor, the two heights of roof, the beams, the wall of windows
export const BAYS = Array.from({ length: 8 }, (_, j) => HALL.mid + (j - 3.5) * SMALL.step);
export const HOLES = (() => { const out = []; for (const s of [-1, 1]) for (const c of [19.95, 30.55, 41.15]) for (const j of [0, 2, 4, 6]) out.push([BAYS[j] + (c > 30 && c < 31 ? 5.5 : 0), s * c]); return out; })();
function hall(K) {
  const { a0, a1, c } = HALL, R = SMALL.beam, N = GREAT.beam;
  K.panel([a0 - 0.2, 0, c], [1, 0, 0], [0, 0, -1], a1 - a0 + 0.2, 2 * c, { s: 'stone', tint: PAVE, u: 1.3, v: 2.1 });
  // the west wall (the gate's back) and the east (the third gate's face), seen from within
  for (const s of [-1, 1]) {
    painted(K, s > 0 ? [a0, 0, c] : [a0, 0, -4.2], [0, 0, -1], c - 4.2, R, { u: s > 0 ? 3 : 0 });
    for (let i = 0; i < 16; i++) K.panel(s > 0 ? [a0, i * P0 / 16, 4.2] : [a0, i * P0 / 16, -3.3], [0, 0, -1], [0, 1, 0], 0.9, P0 / 16, { s: 'strips', u: 1.55 * i, v: RUN.life[0], vh: 1.06, uw: 0.76 });
    K.panel(s > 0 ? [a0, R, 12.9] : [a0, R, -3.3], [0, 0, -1], [0, 1, 0], 9.6, N - R + 1, { s: 'gateSide', u: 1.5, v: 11.6 });
    painted(K, s > 0 ? [a1, 0, 5.2] : [a1, 0, -c], [0, 0, 1], c - 5.2, R, { u: s > 0 ? 0 : 6 });
    K.panel(s > 0 ? [a1, R, 5.2] : [a1, R, -12.9], [0, 0, 1], [0, 1, 0], 7.7, N - R + 1, { s: 'farSide', u: 0.4, v: 11.6, flip: s > 0 });
  }
  K.panel([a0, P0, 3.3], [0, 0, -1], [0, 1, 0], 6.6, N - P0 + 1, { s: 'strips', u: 3.1, v: RUN.sun[0], vh: 2.04, uw: 6.6 });
  // the third gate's doorway: a frame, and doors shut (none but the priests went further)
  for (const s of [-1, 1]) K.block(a1 - 0.5, a1, s > 0 ? 3.4 : -5.2, s > 0 ? 5.2 : -3.4, 0, 16.6, { faces: 'wns', w: { s: 'strips', v: RUN.textA[0], vh: 1.3, uw: 1.8, u: 4 } });
  K.block(a1 - 0.5, a1, -5.2, 5.2, 14.2, 17, { faces: 'wb', w: { s: 'strips', v: RUN.sun[0], vh: 2.04, uw: 10.4, u: 1.2 } }); crown(K, a1 - 0.5, a1, -5.2, 5.2, 17, 1.5, 0.7, { sides: 'wsn', r: 0.16 });
  for (const s of [-1, 1]) {
    K.block(a1 - 0.16, a1 - 0.02, s > 0 ? 0.03 : -3.4, s > 0 ? 3.4 : -0.03, 0, 14.2, { faces: 'wns', paint: { tint: GOLD } });
    for (const y of [0.4, 3.9, 7.4, 10.9, 13.5]) K.block(a1 - 0.22, a1 - 0.1, s > 0 ? 0.05 : -3.4, s > 0 ? 3.4 : -0.05, y, y + 0.36, { faces: 'wtb', paint: { tint: [0.82, 0.5, 0.2] } });
    for (const y of [0.9, 4.4, 7.9]) K.panel([a1 - 0.18, y, s > 0 ? 0.3 : -3.2], [0, 0, 1], [0, 1, 0], 2.9, 2.85, { s: 'wall', u: s > 0 ? 3.03 : 0.03, uw: 2.94, v: 1.07, vh: 2.83, tint: [1.3, 0.98, 0.5] });
  }
  K.panel([a1, 17, -5.2], [0, 0, 1], [0, 1, 0], 10.4, N - 17 + 1, { s: 'gateSide', u: 1, v: 11.6 });
  // the side walls, in and out, and their doors
  const D = DOORS;
  for (const s of [-1, 1]) {
    const inA = s > 0 ? [a1, D.a + D.half, 1] : [a0, D.a - D.half, 1], z = s * c, zo = s * (c + HALL.wall), r = s > 0 ? [-1, 0, 0] : [1, 0, 0], ro = [-r[0], 0, 0];
    const len = D.a - D.half - a0; painted(K, [inA[0], 0, z], r, len, R, { u: 0 }); painted(K, [s > 0 ? D.a - D.half : D.a + D.half, 0, z], r, len, R, { u: 9 });
    K.panel([s > 0 ? D.a + D.half : D.a - D.half, D.tall, z], r, [0, 1, 0], 2 * D.half, R - D.tall, { s: 'wall', u: 12.1, v: D.tall });
    painted(K, [s > 0 ? a0 : a1, 0, zo], ro, len, R - 0.2, { u: 4 }); painted(K, [s > 0 ? D.a + D.half : D.a - D.half, 0, zo], ro, len, R - 0.2, { u: 0 }); K.panel([s > 0 ? D.a - D.half : D.a + D.half, D.tall, zo], ro, [0, 1, 0], 2 * D.half, R - 0.2 - D.tall, { s: 'wall', u: 6, v: D.tall });
    const z0 = Math.min(z, zo), z1 = Math.max(z, zo); K.quad([[D.a - D.half, 0, z1], [D.a - D.half, 0, z0], [D.a - D.half, D.tall, z0], [D.a - D.half, D.tall, z1]], [[0, 0], [2, 0], [2, 6], [0, 6]], { s: 'wash', tint: LIME }); K.quad([[D.a + D.half, 0, z0], [D.a + D.half, 0, z1], [D.a + D.half, D.tall, z1], [D.a + D.half, D.tall, z0]], [[0, 0], [2, 0], [2, 6], [0, 6]], { s: 'wash', tint: LIME }); K.quad([[D.a - D.half, D.tall, z0], [D.a + D.half, D.tall, z0], [D.a + D.half, D.tall, z1], [D.a - D.half, D.tall, z1]], [[0, 0], [3, 0], [3, 2], [0, 2]], { s: 'wash', tint: LIME, n: [0, -1, 0] });
    K.panel([D.a - D.half, 0.005, z1], [1, 0, 0], [0, 0, -1], 2 * D.half, z1 - z0, { s: 'stone', tint: PAVE });
    if (s < 0) K.block(D.a - D.half, D.a + D.half, z0 + 0.5, z1 - 0.8, 0, D.tall, { faces: 'ns', paint: { tint: CEDAR } });
    crown(K, a0, a1, s > 0 ? c : -c - HALL.wall, s > 0 ? c + HALL.wall : -c, SMALL.roof - 0.25, 1.5, 0.7, { sides: s > 0 ? 's' : 'n', r: 0.16, cap: false });
  }
  // the beams: over the great columns, and over every row of the lesser ones; a line of writing along each
  for (const z of GREAT.rows) K.block(a0, a1, z - 1.2, z + 1.2, GREAT.abacus, N, { faces: 'nsb', paint: { s: 'strips', v: RUN.textA[0], vh: 1.3, u: 0 }, b: { s: 'strips', v: RUN.textB[0] + 0.05, along: 1.2, u: 0 } });
  for (const s of [-1, 1]) for (const c1 of SMALL.rows) { const z = s * c1; K.block(a0, a1, z - 0.9, z + 0.9, SMALL.abacus, R, { faces: 'nsb', paint: { s: 'strips', v: RUN[c1 % 2 > 1 ? 'textA' : 'textB'][0], vh: 1.3, u: c1 }, b: { s: 'strips', v: RUN.textA[0] + 0.05, along: 1.2, u: c1 } }); }
  // the low roofs: a ceiling of stars (tint's fourth word is said by the sheet: 'stars' is drawn by the stone's own shader), light holes through it
  for (const s of [-1, 1]) {
    const c0 = 12.9, cuts = HOLES.filter(([, z]) => Math.sign(z) === s).map(([a, z]) => [a, Math.abs(z)]), h = 0.19;
    const xs = [...new Set([a0, a1, ...cuts.flatMap(([a]) => [a - h, a + h])])].sort((p, q) => p - q), zs = [...new Set([11.1, c, ...cuts.flatMap(([, z]) => [z - h, z + h])])].sort((p, q) => p - q);
    // rows of slabs between the lines of holes; a hole is left out
    for (let j = 0; j < zs.length - 1; j++) {
      const row = cuts.filter(([, z]) => z > zs[j] && z < zs[j + 1]).map(([a]) => a).sort((p, q) => p - q), parts = []; let at = a0; for (const a of row) { parts.push([at, a - h]); at = a + h; } parts.push([at, a1]);
      for (const [p, q] of parts) { const z0 = s > 0 ? zs[j] : -zs[j + 1], z1 = s > 0 ? zs[j + 1] : -zs[j]; K.quad([[p, R, z0], [q, R, z0], [q, R, z1], [p, R, z1]], [[p, z0], [q, z0], [q, z1], [p, z1]], { s: 'stone', tint: STARS, n: [0, -1, 0] }); K.panel([p, SMALL.roof, z1], [1, 0, 0], [0, 0, -1], q - p, z1 - z0, { s: 'stone', tint: SAND }); }
      for (const a of row) { const z0 = s > 0 ? zs[j] : -zs[j + 1], z1 = s > 0 ? zs[j + 1] : -zs[j]; for (const [p, q, n] of [[[a - h, z0], [a - h, z1], 1], [[a + h, z1], [a + h, z0], 1], [[a + h, z0], [a - h, z0], 1], [[a - h, z1], [a + h, z1], 1]]) K.quad([[q[0], R, q[1]], [p[0], R, p[1]], [p[0], SMALL.roof, p[1]], [q[0], SMALL.roof, q[1]]], [[0, 0], [0.4, 0], [0.4, 1.1], [0, 1.1]], { s: 'stone', tint: SAND }); }
    }
    void c0;
    // the wall of windows: sill, piers, lintel, and the stone bars, two rows of slits in each window
    const y0 = SMALL.roof, w0 = y0 + 0.55, w1 = 22.1, z0 = s > 0 ? 11.1 : -12.9, z1 = s > 0 ? 12.9 : -11.1, gz0 = s > 0 ? 11.7 : -12.3, gz1 = gz0 + 0.6, half = 2.1;
    K.block(a0, a1, z0, z1, y0 - 1.1, w0, { faces: 'nst', n: { s: 'strips', v: RUN.life[0], vh: 1.05, uw: 52 / 1.55 }, s: { s: 'strips', v: RUN.life[0], vh: 1.05, uw: 52 / 1.55 } }); K.block(a0, a1, z0, z1, w1, N, { faces: 'nsb', n: { s: 'strips', v: RUN.textB[0], vh: 0.7 }, s: { s: 'strips', v: RUN.textB[0], vh: 0.7 } });
    const edges = [a0, ...BAYS.flatMap((b) => [b - half, b + half]), a1]; for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.02) K.block(edges[i], edges[i + 1], z0, z1, w0, w1, { faces: 'wens', n: { s: 'south', u: i * 1.1, v: 6.95, vh: 2 * (w1 - w0) / 5.9 }, s: { s: 'south', u: i * 1.1, v: 6.95, vh: 2 * (w1 - w0) / 5.9 } });
    for (const b of BAYS) { const mid = (w0 + w1) / 2; for (const [p, q] of [[w0, w0 + 0.12], [mid - 0.16, mid + 0.16], [w1 - 0.12, w1]]) K.block(b - half, b + half, gz0, gz1, p, q, { faces: 'nstb', paint: { tint: SAND } }); for (let i = 0; i <= 9; i++) { const x = b - half + (i / 9) * 2 * half; K.block(Math.max(b - half, x - 0.12), Math.min(b + half, x + 0.12), gz0, gz1, w0, w1, { faces: 'wens', paint: { tint: SAND } }); } }
  }
  // the corner between the gate's tower, which is the narrower, and the hall's side wall
  for (const s of [-1, 1]) K.block(a0 - 2.2, a0 + 0.02, s > 0 ? 48.2 : -c - HALL.wall, s > 0 ? c + HALL.wall : -48.2, 0, SMALL.roof, { faces: 'wns', paint: { s: 'wall', u: 2, v: 0, k: 1 } });
  // the low roofs' tops reach over the side walls, and to the leaning backs of the gate and the third gate
  for (const s of [-1, 1]) { const y = SMALL.roof, z0 = s > 0 ? c - 0.05 : -c - HALL.wall - 0.25, z1 = s > 0 ? c + HALL.wall + 0.25 : -c + 0.05, w0 = s > 0 ? 11.1 : -c - HALL.wall - 0.25, w1 = s > 0 ? c + HALL.wall + 0.25 : -11.1; K.panel([a0 - 1.6, y, z1], [1, 0, 0], [0, 0, -1], a1 - a0 + 3.2, z1 - z0, { s: 'stone', tint: SAND }); for (const [p, q] of [[a0 - 1.6, a0 + 0.05], [a1 - 0.05, a1 + 1.6]]) K.panel([p, y - 0.004, w1], [1, 0, 0], [0, 0, -1], q - p, w1 - w0, { s: 'stone', tint: SAND }); }
  // the high roof: vultures on blue down the middle, stars to each side
  K.quad([[a0, N, -4.4], [a1, N, -4.4], [a1, N, 4.4], [a0, N, 4.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], { s: 'stone', tint: STARS, n: [0, -1, 0] });
  for (let i = 0; i < 6; i++) K.quad([[a0 + i * 8.6667, N - 0.01, -1.85 * 1.35], [a0 + (i + 1) * 8.6667, N - 0.01, -1.85 * 1.35], [a0 + (i + 1) * 8.6667, N - 0.01, 1.85 * 1.35], [a0 + i * 8.6667, N - 0.01, 1.85 * 1.35]], [[0, RUN.vultures[1]], [0, RUN.vultures[0]], [0, RUN.vultures[0]], [0, RUN.vultures[1]]].map((_, j) => [[i * 6.4, RUN.vultures[0]], [(i + 1) * 6.4, RUN.vultures[0]], [(i + 1) * 6.4, RUN.vultures[1]], [i * 6.4, RUN.vultures[1]]][j]), { s: 'strips', n: [0, -1, 0] });
  for (const s of [-1, 1]) K.quad([[a0, N, s > 0 ? 6.8 : -11.1], [a1, N, s > 0 ? 6.8 : -11.1], [a1, N, s > 0 ? 11.1 : -6.8], [a0, N, s > 0 ? 11.1 : -6.8]], [[0, 0], [1, 0], [1, 1], [0, 1]], { s: 'stone', tint: STARS, n: [0, -1, 0] });
  K.panel([a0 - 2, GREAT.roof, 12.9], [1, 0, 0], [0, 0, -1], a1 - a0 + 4, 25.8, { s: 'stone', tint: SAND }); for (const s of [-1, 1]) crown(K, a0, a1, -12.9, 12.9, N - 0.3, 1.5, 0.75, { sides: s > 0 ? 's' : 'n', r: 0.15, cap: false });
}
const P0 = PYLON.gate;
export const STARS = [-1, 0, 0];           // a colour no stone has: the shader paints the star ceiling there

// ---- columns, each kind once (stage.js sets them down many times)
export function columnKit(kind) {
  const K = kit(), great = kind === 'great', D = great ? GREAT : SMALL, seg = great ? 40 : 28, r = D.r, W = great ? 10.7 : 8.6, y0 = D.plinth, y1 = D.tall;
  K.turned(0, 0, [[0, D.foot, 0], [D.plinth - 0.1, D.foot, 0.5, true], [D.plinth, D.foot - 0.12, 0.6, true], [D.plinth, r * 0.7, 1.6, true]], { seg, s: 'stone', around: 12.8, tint: [0.96, 0.9, 0.82] });
  const swell = [[0, 0.86], [0.05, 0.95], [0.12, 1], [0.35, 0.995], [0.7, 0.96], [1, 0.925]].map(([t, k]) => [y0 + (y1 - y0) * t, r * k, (great ? 17.2 : 10.6) * t]);
  K.turned(0, 0, swell, { seg, s: great ? 'great' : kind, around: W });
  const n = r * 0.925;
  if (great) {
    const bell = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bell.push([y1 + (D.top - y1) * t, n + (D.rim - n) * Math.pow(t, 2.6) + 0.12 * Math.sin(t * Math.PI), 4.27 + 4.15 * t]); } bell.push([D.top + 0.1, D.rim - 0.05, 8.45, true], [D.top + 0.1, 0.9, 8.47, true]);
    K.turned(0, 0, bell, { seg, s: 'heads', around: 17 });
  } else {
    const bud = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bud.push([y1 + (D.top - y1) * t, n + (D.rim - n) * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2) - 0.42 * Math.pow(Math.max(0, (t - 0.3) / 0.7), 1.5), 1.57 + 2.6 * t]); }
    K.turned(0, 0, bud, { seg, s: 'heads', around: 8.5 });
  }
  const h = great ? 1.05 : 0.92, b0 = great ? D.top + 0.1 : D.top, q = 17 / 8; for (const [f, u] of [['w', 0], ['s', 1], ['e', 2], ['n', 3]]) K.block(-h, h, -h, h, b0, D.abacus, { faces: f, paint: { s: 'heads', u: u * q + 0.02, uw: q - 0.04, v: 0.02, vh: 1.4 } }); K.block(-h, h, -h, h, b0, D.abacus, { faces: 'b' });
  return K;
}

// ---- what the sculpted kings (statues.js) stand on: the block under them, their name along it
export function kingBase() {
  const K = kit(); K.block(-1.6, 1.6, -1.3, 1.3, 0, 0.72, { faces: 'wesnt', paint: { tint: GRANITE } }); return K;
}

// ---- before the gate and round the court
function needle(K, a, c, w, tall, y = 0) {
  const t = w * 0.66, h = tall - w * 1.35; for (const [f, dx, dz] of [['w', -1, 0], ['e', 1, 0], ['n', 0, -1], ['s', 0, 1]]) {
    const r = f === 'w' ? [0, 1] : f === 'e' ? [0, -1] : f === 'n' ? [-1, 0] : [1, 0], P = (k, e, Y, m = 0) => [a + dx * (k + m) + r[0] * e, Y, c + dz * (k + m) + r[1] * e], A = w / 2, B = t / 2;
    K.quad([P(A, -A, y), P(A, A, y), P(B, B, y + h), P(B, -B, y + h)], [[0, 0], [w, 0], [w, h], [0, h]], { s: 'stone', tint: GRANITE });
    K.quad([P(A, -A * 0.62, y + 0.3, 0.012), P(A, A * 0.62, y + 0.3, 0.012), P(B, B * 0.62, y + h - 0.3, 0.012), P(B, -B * 0.62, y + h - 0.3, 0.012)], [[0.1, RUN.textA[0]], [0.1, RUN.textA[1]], [Math.min(12.6, h * 1.2 / w), RUN.textA[1]], [Math.min(12.6, h * 1.2 / w), RUN.textA[0]]].map(([p, q]) => [12.7 - p, q]), { s: 'strips', tint: [1.0, 0.78, 0.62] });
    const top = [a, y + tall, c]; K.quad([P(B, -B, y + h), P(B, B, y + h), top, top], [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], { s: 'stone', tint: [1.7, 1.3, 0.62] });
  }
}
function temple(K, x0, x1, z0, z1, h, sides = 'wesn') { K.block(x0, x1, z0, z1, 0, h, { faces: sides, paint: { s: 'wall', k: h > 10 ? 1 : 1, v: h < 10 ? 1.06 + 2.95 * 2 - 0.28 : 0, u: 0 } }); crown(K, x0, x1, z0, z1, h, 1.1, 0.55, { r: 0.13 }); }
function door(K, a, z, dz, w, h, dark = DARK) { const t = 0.35, f = z + dz * t; K.block(a - w / 2 - 0.7, a - w / 2, Math.min(z, f), Math.max(z, f), 0, h + 0.8, { faces: 'wesnt', paint: { s: 'strips', v: RUN.textB[0], vh: 1.3, uw: 0.9 } }); K.block(a + w / 2, a + w / 2 + 0.7, Math.min(z, f), Math.max(z, f), 0, h + 0.8, { faces: 'wesnt', paint: { s: 'strips', v: RUN.textB[0], vh: 1.3, uw: 0.9, u: 2 } }); K.block(a - w / 2 - 0.7, a + w / 2 + 0.7, Math.min(z, f), Math.max(z, f), h, h + 1.1, { faces: 'wesnb', paint: { s: 'strips', v: RUN.sun[0], vh: 2.04, uw: 12.8 } }); crown(K, a - w / 2 - 0.7, a + w / 2 + 0.7, Math.min(z, f), Math.max(z, f), h + 1.1, 0.6, 0.35, { r: 0.09 }); K.panel(dz < 0 ? [a + w / 2, 0, z - 0.02] : [a - w / 2, 0, z + 0.02], dz < 0 ? [-1, 0, 0] : [1, 0, 0], [0, 1, 0], w, h, { tint: dark }); }
function court(K) {
  // the shrine Seti II gave the gods' boats: three rooms side by side, their doors to the south
  const S = SETI; temple(K, S.a0, S.a1, S.c0, S.c1, S.tall); for (const a of [-67.2, -61.5, -55.8]) door(K, a, S.c1, 1, 2.0, 3.9);
  // the temple of Ramesses III, set across the way: a small gate of its own, facing north
  const R = RAMESSES, m = (R.a0 + R.a1) / 2; K.block(R.a0 + 1.4, R.a1 - 1.4, R.c0 + 5, R.c1, 0, 9.4, { faces: 'wes', paint: { s: 'wall' } }); crown(K, R.a0 + 1.4, R.a1 - 1.4, R.c0 + 4, R.c1, 9.4, 1.1, 0.55, { r: 0.13 });
  for (const s of [-1, 1]) { const x0 = s < 0 ? R.a0 : m + 2.4, x1 = s < 0 ? m - 2.4 : R.a1; K.block(x0, x1, R.c0, R.c0 + 5, 0, R.tall, { faces: 'wesn', lean: 0.05, paint: { s: 'wash', tint: LIME }, n: { s: s < 0 ? 'gateSide' : 'gateSide', u: 11.7, uw: 11.3, v: 1.4, vh: 18.6 * 0.62, flip: s > 0 } }); const d = 0.05 * R.tall; crown(K, x0 + d, x1 - d, R.c0 + d, R.c0 + 5 - d, R.tall, 1.3, 0.65, { r: 0.18 }); }
  K.block(m - 2.4, m + 2.4, R.c0 + 0.6, R.c0 + 4, 7.6, 10.4, { faces: 'nsb', n: { s: 'strips', v: RUN.sun[0], vh: 2.04, uw: 8, u: 2.4 } }); crown(K, m - 2.4, m + 2.4, R.c0 + 0.6, R.c0 + 4, 10.4, 1, 0.5, { sides: 'ns', r: 0.12 }); for (const s of [-1, 1]) K.quad([[m + s * 2.4, 0, s > 0 ? R.c0 : R.c0 + 5], [m + s * 2.4, 0, s > 0 ? R.c0 + 5 : R.c0], [m + s * 2.4, 7.6, s > 0 ? R.c0 + 5 : R.c0], [m + s * 2.4, 7.6, s > 0 ? R.c0 : R.c0 + 5]].reverse(), [[0, 0], [5, 0], [5, 7.6], [0, 7.6]], { s: 'wall' });
  K.panel([m + 2.4, 0, R.c0 + 5.02], [-1, 0, 0], [0, 1, 0], 4.8, 7.6, { tint: CEDAR });
  // the way, paved, from the landing to the gate; and before the hall's gate, a floor
  K.panel([QUAY.a1, 0.02, 6.6], [1, 0, 0], [0, 0, -1], -QUAY.a1 - 0.5, 13.2, { s: 'stone', tint: PAVE }); K.panel([-14, 0.03, 12], [1, 0, 0], [0, 0, -1], 14, 24, { s: 'stone', tint: PAVE, u: 3 }); K.panel([-0.6, 0.035, 3.3], [1, 0, 0], [0, 0, -1], 15.4, 6.6, { s: 'stone', tint: PAVE });
  for (const r of rams) {
    const x0 = r.a - AVENUE.wide / 2, x1 = r.a + AVENUE.wide / 2, z0 = r.c - AVENUE.long / 2, z1 = r.c + AVENUE.long / 2, P = AVENUE.plinth, band = { s: 'strips', v: RUN.textB[0], vh: 1.3, uw: 8.6, u: ((r.a * 1.7) % 3 + 3) % 3 };
    K.block(x0, x1, z0, z1, 0, 0.42, { faces: 'wesn', paint: { tint: SAND } }); K.block(x0, x1, z0, z1, 0.42, 1.02, { faces: 'wesn', paint: band, n: { ...band, uw: 3.0 }, s: { ...band, uw: 3.0 } }); K.block(x0 - 0.05, x1 + 0.05, z0 - 0.05, z1 + 0.05, 1.02, P, { faces: 'wesntb', paint: { tint: SAND } });
  }
  // the landing over the river
  K.block(QUAY.a0, QUAY.a1, -QUAY.c, QUAY.c, RIVER.bed, QUAY.top, { faces: 'wesnt', paint: { tint: SAND } }); for (const s of [-1, 1]) { needle(K, QUAY.a1 - 2.5, s * 6, 0.95, 3.6, QUAY.top); K.block(QUAY.a0, QUAY.a1, s > 0 ? QUAY.c - 0.45 : -QUAY.c, s > 0 ? QUAY.c : -QUAY.c + 0.45, QUAY.top, QUAY.top + 0.5, { faces: 'wesnt', paint: { tint: SAND } }); }
  for (const b of boxes) if (b.k === 'step' || b.k === 'stair') K.block(b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, { faces: b.k === 'step' ? 'esnt' : 'wsnt', paint: { tint: SAND } });
  K.block(RIVER.shore - 0.6, RIVER.shore + 0.4, -60, -QUAY.c, RIVER.bed, 0.25, { faces: 'wnst', paint: { tint: SAND } }); K.block(RIVER.shore - 0.6, RIVER.shore + 0.4, QUAY.c + 5, 60, RIVER.bed, 0.25, { faces: 'wnst', paint: { tint: SAND } });
  // the stands of the fires
  for (const [a, y, c] of fires) K.turned(a, c, [[0, 0.34, 0], [0.12, 0.34, 0.2, true], [0.2, 0.12, 0.4], [y - 0.35, 0.09, 1.4], [y - 0.2, 0.2, 1.6], [y, 0.42, 1.9], [y + 0.03, 0.42, 2, true], [y - 0.06, 0.34, 2.1]], { seg: 14, tint: [1.0, 0.68, 0.3] });
}
// ---- the temple's own wall of brick, and what stands past the hall
function beyond(K) {
  const T = TOWN, tooth = (a, c, y, along) => { const w = 1.1, d = 0.5, h = 0.75, u = along ? [0, 1] : [1, 0], P = (e, k, q) => [a + u[0] * e + u[1] * k, y + q, c + u[1] * e + u[0] * k], n = 6, top = [[-w / 2, -0.1]]; for (let i = 0; i <= n; i++) { const t = Math.PI * (1 - i / n); top.push([Math.cos(t) * w / 2, h + Math.sin(t) * w / 2]); } top.push([w / 2, -0.1]);
    for (const k of [-1, 1]) for (let i = 1; i < top.length - 1; i++) { const f = [top[0], top[i], top[i + 1]].map(([e, q]) => P(e, k * d / 2, q)), flip = (along ? 1 : -1) * k > 0, t = flip ? [f[0], f[1], f[2], f[2]] : [f[2], f[1], f[0], f[0]]; K.quad(t, t.map((p) => [p[0] + p[2], p[1]]), { s: 'mud', tint: CLAY, n: along ? [k, 0, 0] : [0, 0, k] }); }
    for (let i = 0; i < top.length - 1; i++) { const [e0, q0] = top[i], [e1, q1] = top[i + 1], len = Math.hypot(e1 - e0, q1 - q0), q = [P(e0, -d / 2, q0), P(e0, d / 2, q0), P(e1, d / 2, q1), P(e1, -d / 2, q1)], nn = [-(q1 - q0) / len, (e1 - e0) / len], N = [u[0] * nn[0], nn[1], u[1] * nn[0]]; K.quad(along ? [q[3], q[2], q[1], q[0]] : q, q.map((p) => [p[0] + p[2], p[1]]), { s: 'mud', tint: CLAY, n: N }); } };
  const teeth = (x0, x1, z0, z1, y, sides) => { const step = 1.75, run = (p0, p1, f) => { const n = Math.max(1, Math.floor((p1 - p0 - 0.6) / step)), o = (p1 - p0 - (n - 1) * step) / 2; for (let i = 0; i < n; i++) f(p0 + o + i * step); }; if (sides.includes('w')) run(z0, z1, (c) => tooth(x0 + 0.3, c, y, true)); if (sides.includes('e')) run(z0, z1, (c) => tooth(x1 - 0.3, c, y, true)); if (sides.includes('n')) run(x0, x1, (a) => tooth(a, z0 + 0.3, y, false)); if (sides.includes('s')) run(x0, x1, (a) => tooth(a, z1 - 0.3, y, false)); };
  for (const b of boxes) if (b.k === 'brick' || b.k === 'pier') { const q = 0.06 * b.y1, mud = { s: b.k === 'pier' || b.y1 > T.tall + 1 ? 'mud' : 'brick', tint: BRICK }; K.block(b.x0, b.x1, b.z0, b.z1, b.y0 - 0.2, b.y1, { faces: 'wesnt', lean: 0.06, paint: mud, t: { s: 'mud', flat: true, tint: CLAY } });
    // (the teeth stand along the outer edge, and all round the gate's two towers)
    const tower = b.y1 > T.tall + 1; teeth(b.x0 + q, b.x1 - q, b.z0 + q, b.z1 - q, b.y1, tower ? 'wens' : b.z1 <= T.c0 + 1 ? 'n' : b.z0 >= T.c1 - 1 ? 's' : b.x0 >= T.a1 - 1 ? 'e' : 'w'); }
  // the four gates of the way south, painted on both faces, and Khonsu's temple with a gate of its own
  const towers = (x, z0, z1, half, gap, h) => { for (const s of [-1, 1]) { const a = Math.min(x + s * gap, x + s * half), b = Math.max(x + s * gap, x + s * half), w = b - a, d = 0.05 * h, pic = { s: 'gateSide', u: 0, uw: 23.2, v: 0, vh: Math.min(30, (23.2 * h) / w) }; K.block(a, b, z0, z1, 0, h, { faces: 'wesn', lean: 0.05, paint: { s: 'wash', tint: LIME }, n: { ...pic, flip: s > 0 }, s: { ...pic, flip: s < 0 } }); crown(K, a + d, b - d, z0 + d, z1 - d, h, 1.6, 0.8, { r: 0.22 }); }
    const g = gap + 0.05 * h, p0 = h * 0.52, p1 = h * 0.72, sun = { s: 'strips', v: RUN.sun[0], vh: 2.04, uw: 12.8 }; K.block(x - g, x + g, z0 + 1, z1 - 1, p0, p1, { faces: 'nsb', n: sun, s: sun }); crown(K, x - g, x + g, z0 + 1, z1 - 1, p1, 1.1, 0.55, { sides: 'ns', r: 0.13 }); };
  for (const g of SOUTH) { towers(g.a, g.c - g.thick / 2, g.c + g.thick / 2, g.wide / 2, 3, g.tall); for (const s of [-1, 1]) for (const k of [0.4, 0.74]) { const x = g.a + s * (3 + k * (g.wide / 2 - 3)), z = g.c + g.thick / 2 + 0.35, H = g.tall + 7; K.turned(x, z, [[0, 0.5, 0], [H - 1.4, 0.22, 6]], { seg: 9, tint: [0.66, 0.3, 0.19] }); K.turned(x, z, [[H - 1.4, 0.24, 0], [H - 0.3, 0.23, 1], [H, 0.02, 1.5]], { seg: 9, tint: [1.9, 1.45, 0.72] }); } K.panel([g.a - 5, 0.03, g.c + 30], [1, 0, 0], [0, 0, -1], 10, 60, { s: 'stone', tint: PAVE }); }
  { const k = KHONSU, m = (k.a0 + k.a1) / 2; temple(K, k.a0, k.a1, k.c0, k.c1, k.tall); towers(m, k.c1, k.c1 + k.gate.thick, k.gate.half, 2.2, k.gate.tall); }
  { const G = GIRDLE, w = { s: 'wall', tint: SAND }, t = { s: 'stone', tint: SAND }; for (const s of [-1, 1]) K.block(G.a0, G.a1, s > 0 ? G.c : -G.c - G.thick, s > 0 ? G.c + G.thick : -G.c, 0, G.tall, { faces: 'wesnt', paint: w, t }); K.block(G.a1 - G.thick, G.a1, -G.c, G.c, 0, G.tall, { faces: 'wet', paint: w, t }); }
  // the lake: walls down to its bed, a paved rim, and the steps the priests went down to wash
  { const k = LAKE, w = k.a1 - k.a0, d = k.c1 - k.c0, h = -k.bed, S = { s: 'stone', tint: SAND }, V = [0, 1, 0], R = 3.2; K.panel([k.a0, k.bed, k.c1], [0, 0, -1], V, d, h, S); K.panel([k.a1, k.bed, k.c0], [0, 0, 1], V, d, h, S); K.panel([k.a1, k.bed, k.c1], [-1, 0, 0], V, w, h, S); K.panel([k.a0, k.bed, k.c1], [1, 0, 0], [0, 0, -1], w, d, { s: 'mud', tint: [0.2, 0.19, 0.12] });
    for (const [x, z, a, b] of [[k.a0 - R, k.c0, w + 2 * R, R], [k.a0 - R, k.c1 + R, w + 2 * R, R], [k.a0 - R, k.c1, R, d], [k.a1, k.c1, R, d]]) K.panel([x, 0.025, z], [1, 0, 0], [0, 0, -1], a, b, { s: 'stone', tint: PAVE }); for (const b of boxes) if (b.k === 'lake') K.block(b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, { faces: 'st', paint: S }); }
  const E = { a0: HALL.a1, a1: HALL.a1 + 13, c: 52, h: 31 };
  K.block(E.a0, E.a1, -E.c, E.c, 0, E.h, { faces: 'wesn', lean: 0.05, paint: { s: 'wash', tint: LIME }, w: { s: 'farSide', v: 0, vh: 30, uw: 69.6 } }); { const d = 0.05 * E.h; crown(K, E.a0 + d, E.a1 - d, -E.c + d, E.c - d, E.h, 2, 1, { r: 0.28 }); }
  for (const b of BEYOND) { const lean = b.k === 'east' ? 0.05 : 0; K.block(b.x0, b.x1, b.z0, b.z1, 0, b.y1, { faces: 'wesn', lean, paint: b.k === 'east' ? { s: 'wash', tint: LIME } : { s: 'wall' } }); const d = lean * b.y1; crown(K, b.x0 + d, b.x1 - d, b.z0 + d, b.z1 - d, b.y1, 1.6, 0.8, { r: 0.2 }); }
  for (const n of NEEDLES) needle(K, n.a, n.c, n.w, n.tall);
}

// everything that stands still, in three lists: what is seen from the way, the hall, and what is past it
export function build() {
  const front = kit(), inside = kit(), back = kit(); pylon(front); court(front); hall(inside); beyond(back);
  return { front, inside, back, columns: columns.map((c) => c) };
}
export { kings, rams };
