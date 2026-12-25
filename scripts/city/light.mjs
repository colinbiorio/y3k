// light.mjs — THE CITY'S LIGHT, RECKONED BEFOREHAND: how much of the sky's light, of the Sun's come back off the stone, and
// of the fires', reaches every place in the hall and round the temple, and from which way. Rays are sent out every way
// from each cell of two boxes against the very walls a body walks between (src/game/city/plan.js), with the windows' stone
// bars and the holes in the low roofs put in (stone.js says where); what they meet is lit in its turn by what was reckoned
// the round before, three rounds. Written for src/game/city/maps.js (loadLight) and light.js (cityBox).
//   node scripts/city/light.mjs [--rays 256] [--quick]      about a minute on four threads; src/game/city/art/light-<in|out>-<sky|pale|dusk|fire>.pack
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { boxes, columns, HALL, GREAT, SMALL, PYLON, DOORS, RIVER, fires, toCity, landAt } from '../../src/game/city/plan.js';

const PARTS = ['sky', 'pale', 'dusk', 'fire'], NP = PARTS.length, F = 6 * NP;          // for each part: E (r g b), then the mean way (a y c), weighted
const STEP = SMALL.step, BAYS = Array.from({ length: 8 }, (_, j) => HALL.mid + (j - 3.5) * STEP), HOLES = []; for (const s of [-1, 1]) for (const c of [19.95, 30.55, 41.15]) for (const j of [0, 2, 4, 6]) HOLES.push([BAYS[j] + (c > 30 && c < 31 ? 5.5 : 0), s * c]);
export const GRIDS = [{ n: [39, 12, 78], o: [HALL.a0, 0, -HALL.c - 0.1], s: [52, 24, 103.2] }, { n: [70, 11, 40], o: [-192, 0, -60], s: [280, 44, 156] }];
// what colour each thing gives back, on the whole (the painted sheets' own means)
const RHO = { floor: [0.43, 0.34, 0.23], wall: [0.46, 0.37, 0.25], column: [0.47, 0.36, 0.23], stars: [0.08, 0.10, 0.17], lime: [0.60, 0.52, 0.40], brick: [0.30, 0.215, 0.14], dust: [0.50, 0.39, 0.25], water: [0.03, 0.035, 0.03], dark: [0.2, 0.16, 0.12] };
const COL = Object.values(RHO), KIND = Object.fromEntries(Object.keys(RHO).map((k, i) => [k, i]));

// ---- the solids: plan.js's, with the wall of windows opened
const solids = []; for (const b of boxes) { if (b.k === 'windows' || b.k === 'step' || b.k === 'stair') continue; solids.push({ ...b, m: b.k === 'brick' ? KIND.brick : b.k === 'side' || b.k === 'east' ? KIND.wall : b.k === 'ram' || b.k === 'king' ? KIND.lime : KIND.lime, roof: b.k === 'roof' }); }
for (const s of [-1, 1]) {
  const z0 = s > 0 ? 11.1 : -12.9, z1 = s > 0 ? 12.9 : -11.1, w0 = SMALL.roof + 0.55, w1 = 22.1, half = 2.1, g0 = s > 0 ? 11.7 : -12.3, add = (x0, x1, y0, y1, a = z0, b = z1) => solids.push({ x0, x1, y0, y1, z0: a, z1: b, m: KIND.wall }), edges = [HALL.a0, ...BAYS.flatMap((b) => [b - half, b + half]), HALL.a1];
  add(HALL.a0, HALL.a1, SMALL.roof - 1.1, w0); add(HALL.a0, HALL.a1, w1, GREAT.beam); for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] > edges[i] + 0.02) add(edges[i], edges[i + 1], w0, w1);
  for (const b of BAYS) { const mid = (w0 + w1) / 2; add(b - half, b + half, mid - 0.16, mid + 0.16, g0, g0 + 0.6); for (let i = 0; i <= 9; i++) { const x = b - half + (i / 9) * 2 * half; add(Math.max(b - half, x - 0.12), Math.min(b + half, x + 0.12), w0, w1, g0, g0 + 0.6); } }
}
for (const c of GREAT.rows) solids.push({ x0: HALL.a0, x1: HALL.a1, z0: c - 1.2, z1: c + 1.2, y0: GREAT.abacus, y1: GREAT.beam, m: KIND.wall }); for (const s of [-1, 1]) for (const c of SMALL.rows) solids.push({ x0: HALL.a0, x1: HALL.a1, z0: s * c - 0.9, z1: s * c + 0.9, y0: SMALL.abacus, y1: SMALL.beam, m: KIND.wall });
const CELL = 4, A0 = -208, C0 = -170, NA = 118, NC = 92, lists = Array.from({ length: NA * NC }, () => ({ b: [], r: [] })), into = (x0, x1, z0, z1, key, it) => { for (let i = Math.max(0, Math.floor((x0 - A0) / CELL)); i <= Math.min(NA - 1, Math.floor((x1 - A0) / CELL)); i++) for (let j = Math.max(0, Math.floor((z0 - C0) / CELL)); j <= Math.min(NC - 1, Math.floor((z1 - C0) / CELL)); j++) lists[i * NC + j][key].push(it); };
solids.forEach((b) => into(b.x0, b.x1, b.z0, b.z1, 'b', b)); columns.forEach((q) => { const D = q.great ? GREAT : SMALL; into(q.a - D.rim, q.a + D.rim, q.c - D.rim, q.c + D.rim, 'r', { a: q.a, c: q.c, D }); });
let stamp = 0; for (const b of solids) b.seen = 0;
const hit = { t: 0, n: [0, 0, 0], m: 0 };
// the first thing a line meets; false when it is the sky. `any`: only whether it meets something before `far`
function trace(ox, oy, oz, dx, dy, dz, far = 900, any = false) {
  let best = far, nx = 0, ny = 0, nz = 0, m = -1; const id = ++stamp, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
  if (dy < 0) { const t = (0 - oy) * iy; if (t > 0 && t < best) { const a = ox + dx * t; if (a > RIVER.shore) { best = t; nx = 0; ny = 1; nz = 0; const c = oz + dz * t; m = a > HALL.a0 && a < HALL.a1 && Math.abs(c) < HALL.c ? KIND.floor : KIND.dust; } else { const t2 = (RIVER.level - oy) * iy; if (t2 < best) { best = t2; ny = 1; m = KIND.water; } } if (any) return true; } }
  let i = Math.floor((ox - A0) / CELL), j = Math.floor((oz - C0) / CELL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1; let ti = ((i + (dx > 0 ? 1 : 0)) * CELL + A0 - ox) * ix, tj = ((j + (dz > 0 ? 1 : 0)) * CELL + C0 - oz) * iz; const di = Math.abs(CELL * ix), dj = Math.abs(CELL * iz);
  for (let guard = 0; guard < 260; guard++) {
    if (i < 0 || j < 0 || i >= NA || j >= NC) { if ((i < 0 && si < 0) || (j < 0 && sj < 0) || (i >= NA && si > 0) || (j >= NC && sj > 0)) break; } else {
      const L = lists[i * NC + j];
      for (let q = 0; q < L.b.length; q++) { const b = L.b[q]; if (b.seen === id) continue; b.seen = id;
        let t0 = (b.y0 - oy) * iy, t1 = (b.y1 - oy) * iy, ax = 1; if (t0 > t1) { const s = t0; t0 = t1; t1 = s; } if (t1 < 0 || t0 > best) continue;
        let u0 = (b.x0 - ox) * ix, u1 = (b.x1 - ox) * ix; if (u0 > u1) { const s = u0; u0 = u1; u1 = s; } if (u0 > t0) { t0 = u0; ax = 0; } if (u1 < t1) t1 = u1; if (t0 > t1) continue;
        u0 = (b.z0 - oz) * iz; u1 = (b.z1 - oz) * iz; if (u0 > u1) { const s = u0; u0 = u1; u1 = s; } if (u0 > t0) { t0 = u0; ax = 2; } if (u1 < t1) t1 = u1; if (t0 > t1 || t1 < 1e-4 || t0 >= best) continue; if (t0 < 1e-4) { if (t0 < -1e-3) t0 = 1e-4; else continue; }
        if (b.roof) { const lo = (SMALL.beam - oy) * iy, up = (SMALL.roof - oy) * iy; let open = false; for (const [a, c] of HOLES) if (Math.abs(ox + dx * lo - a) < 0.19 && Math.abs(oz + dz * lo - c) < 0.19 && Math.abs(ox + dx * up - a) < 0.19 && Math.abs(oz + dz * up - c) < 0.19) { open = true; break; } if (open) continue; }
        best = t0; nx = ax === 0 ? -Math.sign(dx) : 0; ny = ax === 1 ? -Math.sign(dy) : 0; nz = ax === 2 ? -Math.sign(dz) : 0; m = b.roof && ny < 0 ? KIND.stars : b.k === 'high' && ny < 0 ? KIND.stars : b.m; if (any && best < far) return true; }
      for (let q = 0; q < L.r.length; q++) { const c = L.r[q], D = c.D, px = ox - c.a, pz = oz - c.c, A = dx * dx + dz * dz; if (A < 1e-12) continue; const B = px * dx + pz * dz; for (const [R, y0, y1] of [[D.r, 0, D.tall], [D.rim * 0.86, D.tall, D.top], [1, D.top, D.abacus]]) { const C = px * px + pz * pz - R * R, k = B * B - A * C; if (k <= 0) continue; const t = (-B - Math.sqrt(k)) / A; if (t < 1e-4 || t >= best) continue; const y = oy + dy * t; if (y < y0 || y > y1) continue; best = t; nx = (px + dx * t) / R; ny = 0; nz = (pz + dz * t) / R; m = KIND.column; if (any) return true; } }
    }
    if (Math.min(ti, tj) > best) break; if (ti < tj) { i += si; ti += di; } else { j += sj; tj += dj; }
  }
  if (m < 0) return false; hit.t = best; hit.n[0] = nx; hit.n[1] = ny; hit.n[2] = nz; hit.m = m; return true;
}
// which way the Sun stands: its height and its bearing (from north, by east), at the hours stage.js keeps
const sunAt = (alt, az) => { const h = (alt * Math.PI) / 180, b = (az * Math.PI) / 180, [a, c] = toCity(Math.sin(b) * Math.cos(h), -Math.cos(b) * Math.cos(h)); return [a, Math.sin(h), c]; }, SUNS = [sunAt(21.5, 227.8), sunAt(4.6, 240.8)];
const inHall = (a, y, c) => a > HALL.a0 - 0.6 && a < HALL.a1 + 0.1 && Math.abs(c) < HALL.c + 0.1 && y < (Math.abs(c) < 12 ? GREAT.beam + 0.15 : SMALL.beam + 0.15);
const solidAt = (a, y, c) => { if (y < landAt(a) && a < RIVER.shore) return true; const i = Math.floor((a - A0) / CELL), j = Math.floor((c - C0) / CELL); if (i < 0 || j < 0 || i >= NA || j >= NC) return false; for (const b of lists[i * NC + j].b) if (a > b.x0 && a < b.x1 && y > b.y0 && y < b.y1 && c > b.z0 && c < b.z1) return true; for (const q of lists[i * NC + j].r) if (y < q.D.abacus && Math.hypot(a - q.a, c - q.c) < q.D.r) return true; return false; };
// what one box says of a place, on a face turned n (light.js, cityBox): adds rho/pi times it to `out`
const T8 = new Float64Array(F); function look(g, vol, a, y, c, n, rho, out) {
  const [na, ny, nc] = g.n, u = Math.max(0, Math.min(na - 1.001, ((a - g.o[0]) / g.s[0]) * na - 0.5)), v = Math.max(0, Math.min(ny - 1.001, ((y - g.o[1]) / g.s[1]) * ny - 0.5)), w = Math.max(0, Math.min(nc - 1.001, ((c - g.o[2]) / g.s[2]) * nc - 0.5)), i = Math.floor(u), j = Math.floor(v), k = Math.floor(w), fu = u - i, fv = v - j, fw = w - k; T8.fill(0);
  for (let q = 0; q < 8; q++) { const s = (q & 1 ? fu : 1 - fu) * (q & 2 ? fv : 1 - fv) * (q & 4 ? fw : 1 - fw); if (s < 1e-4) continue; const at = F * (((k + (q >> 2)) * ny + j + ((q >> 1) & 1)) * na + i + (q & 1)); for (let e = 0; e < F; e++) T8[e] += s * vol[at + e]; }
  for (let p = 0; p < NP; p++) { const o = 6 * p, r = Math.min(0.97, Math.max(0.001, Math.hypot(T8[o + 3], T8[o + 4], T8[o + 5]))), k2 = 0.5 * (1 + Math.max(-1, Math.min(1, (T8[o + 3] * n[0] + T8[o + 4] * n[1] + T8[o + 5] * n[2]) / r))), P = 1 + 2 * r, A = (1 - r) / (1 + r), s = (A + (1 - A) * (P + 1) * Math.pow(k2, P)) / Math.PI; for (let e = 0; e < 3; e++) out[3 * p + e] += rho[e] * T8[o + e] * s; }
}
// places the outside is seen through from within: [axis square to it, where, two ranges, samples]
const PORTALS = []; for (const s of [-1, 1]) for (const b of BAYS) PORTALS.push([2, s * 12, [b - 2.1, b + 2.1], [SMALL.roof + 0.55, 22.1], 9]); PORTALS.push([0, HALL.a0, [-3.3, 3.3], [0, 20], 20], [2, HALL.c + 0.02, [DOORS.a - DOORS.half, DOORS.a + DOORS.half], [0, DOORS.tall], 6]); for (const [a, c] of HOLES) PORTALS.push([1, SMALL.beam, [a - 0.19, a + 0.19], [c - 0.19, c + 0.19], 1]);
let seed = 1; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// light come along one ray (each part's three colours into `out`): from the sky, or off what it met; first: with the Sun straight on it
const L = new Float64Array(3 * NP); function ray(o, d, vols, { first, bounce, sky }) {
  L.fill(0); if (!trace(o[0], o[1], o[2], d[0], d[1], d[2])) { if (sky && d[1] > 0) L[0] = L[1] = L[2] = 1 / Math.PI; return; }
  const t = hit.t, n = [hit.n[0], hit.n[1], hit.n[2]], rho = COL[hit.m], x = o[0] + d[0] * t + n[0] * 0.01, y = o[1] + d[1] * t + n[1] * 0.01, z = o[2] + d[2] * t + n[2] * 0.01;
  if (first) for (let s = 0; s < 2; s++) { const S = SUNS[s], co = n[0] * S[0] + n[1] * S[1] + n[2] * S[2]; if (co > 0 && !trace(x, y, z, S[0], S[1], S[2], 500, true)) for (let e = 0; e < 3; e++) L[3 * (s + 1) + e] += (rho[e] * co) / Math.PI; }
  if (bounce) { const q = [x + n[0] * 0.55, y + n[1] * 0.55, z + n[2] * 0.55]; if (inHall(...q)) { if (vols[0]) look(GRIDS[0], vols[0], ...q, n, rho, L); } else if (vols[1]) look(GRIDS[1], vols[1], x + n[0] * 1.6, y + n[1] * 1.6, z + n[2] * 1.6, n, rho, L); }
}
const through = (o, d) => { for (const [ax, at, r1, r2] of PORTALS) { const t = (at - o[ax]) / (d[ax] || 1e-12); if (t <= 0 || t > hitFar) continue; const p = ax === 0 ? [o[2] + d[2] * t, o[1] + d[1] * t] : ax === 2 ? [o[0] + d[0] * t, o[1] + d[1] * t] : [o[0] + d[0] * t, o[2] + d[2] * t]; if (p[0] > r1[0] && p[0] < r1[1] && p[1] > r2[0] && p[1] < r2[1]) return true; } return false; }; let hitFar = 1e9;

if (!isMainThread) {
  const { shared, rays } = workerData, vols = shared.map((s) => new Float32Array(s.vol)), src = shared.map((s) => new Float32Array(s.src)), next = shared.map((s) => new Float32Array(s.next)), bad = shared.map((s) => new Uint8Array(s.bad));
  parentPort.on('message', ({ g, from, to, what }) => {
    const G = GRIDS[g], [na, ny, nc] = G.n, acc = new Float64Array(F), dst = what === 'source' ? src[g] : next[g], put = (d, w) => { for (let p = 0; p < NP; p++) { let l = 0; for (let e = 0; e < 3; e++) { const v = L[3 * p + e] * w; acc[6 * p + e] += v; l += v * [0.2126, 0.7152, 0.0722][e]; } acc[6 * p + 3] += l * d[0]; acc[6 * p + 4] += l * d[1]; acc[6 * p + 5] += l * d[2]; } };
    for (let c = from; c < to; c++) {
      const i = c % na, j = Math.floor(c / na) % ny, k = Math.floor(c / (na * ny)); let o = [G.o[0] + ((i + 0.5) / na) * G.s[0], G.o[1] + ((j + 0.5) / ny) * G.s[1], G.o[2] + ((k + 0.5) / nc) * G.s[2]]; seed = (c * 7919 + (what === 'source' ? 13 : 7 + what * 101) * 104729) | 0; acc.fill(0);
      if (solidAt(...o)) { const t = [[0.4, 0, 0], [-0.4, 0, 0], [0, 0, 0.4], [0, 0, -0.4], [0, 0.4, 0], [0, -0.4, 0]].map((s) => o.map((v, e) => v + (s[e] * G.s[e]) / G.n[e])).find((p) => !solidAt(...p)); if (!t) { bad[g][c] = 1; continue; } o = t; }
      const inside = g === 0 && inHall(...o), N = rays, turn = rnd() * 6.2832, off = rnd();
      for (let r = 0; r < N; r++) { const y = 1 - (2 * (r + off)) / N, q = Math.sqrt(Math.max(0, 1 - y * y)), a = r * 2.399963 + turn, d = [Math.cos(a) * q, y, Math.sin(a) * q]; if (what === 'source') { if (inside) { hitFar = trace(...o, ...d) ? hit.t : 1e9; if (through(o, d)) continue; } ray(o, d, vols, { first: true, bounce: false, sky: !inside }); } else { if (inside) { hitFar = trace(...o, ...d) ? hit.t : 1e9; if (through(o, d)) continue; } ray(o, d, vols, { first: false, bounce: true, sky: false }); } put(d, Math.PI / N); }
      if (what === 'source') {
        // through each window, door and hole: the sky, and what stands outside in the light
        if (inside) for (const [ax, at, r1, r2, m] of PORTALS) for (let q = 0; q < m; q++) { const s = r1[0] + ((q + rnd()) / m) * (r1[1] - r1[0]), t = r2[0] + rnd() * (r2[1] - r2[0]), p = ax === 0 ? [at, t, s] : ax === 2 ? [s, t, at] : [s, at, t], d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l; const area = (r1[1] - r1[0]) * (r2[1] - r2[0]), dw = (area * Math.abs(d[ax])) / Math.max(0.3, l * l) / m; if (trace(...o, ...d, l + 3, false) && hit.t < l - 0.31) continue; ray(o, d, [null, vols[1]], { first: true, bounce: true, sky: true }); put(d, Math.min(dw, 1.5) / 4); }
        // the fires, straight
        L.fill(0); for (const [a, y, z] of fires) { const d = [a - o[0], y + 0.55 - o[1], z - o[2]], l = Math.hypot(...d); if (l > 70) continue; d[0] /= l; d[1] /= l; d[2] /= l; if (trace(...o, ...d, Math.max(0, l - 0.7), true)) continue; L[9] = L[10] = L[11] = 1 / Math.max(1.2, l * l); put(d, 0.25); }
      }
      for (let e = 0; e < F; e++) dst[F * c + e] = acc[e];
    }
    parentPort.postMessage('done');
  });
} else if (process.argv[1]?.endsWith('light.mjs')) {
  const args = process.argv.slice(2), quick = args.includes('--quick'), rays = args.includes('--rays') ? +args[args.indexOf('--rays') + 1] : quick ? 96 : 320, t0 = Date.now(), shared = GRIDS.map((g) => { const n = g.n[0] * g.n[1] * g.n[2]; return { cells: n, vol: new SharedArrayBuffer(4 * F * n), src: new SharedArrayBuffer(4 * F * n), next: new SharedArrayBuffer(4 * F * n), bad: new SharedArrayBuffer(n) }; }), threads = 4, crew = Array.from({ length: threads }, () => new Worker(new URL(import.meta.url), { workerData: { shared, rays } }));
  const run = (g, what) => new Promise((ok) => { const n = shared[g].cells, size = Math.ceil(n / 60); let at = 0, busy = 0; const give = (w) => { if (at >= n) { if (!busy) ok(); return; } const from = at; at = Math.min(n, at + size); busy++; w.once('message', () => { busy--; give(w); }); w.postMessage({ g, from, to: at, what }); }; crew.forEach(give); });
  // the mean way is kept as a share of the whole (between 0 and 1); cells in the stone take their neighbours'; a little smoothing
  const settle = (g, sumOf) => {
    const G = GRIDS[g], [na, ny, nc] = G.n, n = shared[g].cells, V = new Float32Array(shared[g].vol), bad = Uint8Array.from(new Uint8Array(shared[g].bad)), R = sumOf(), at = (i, j, k) => (k * ny + j) * na + i;
    for (let round = 0; round < 4; round++) { const was = Uint8Array.from(bad); for (let k = 0; k < nc; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const c = at(i, j, k); if (!was[c]) continue; let w = 0; const s = new Float64Array(F); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const a = i + x, b = j + y, e = k + z; if (a < 0 || b < 0 || e < 0 || a >= na || b >= ny || e >= nc || was[at(a, b, e)]) continue; w++; for (let f = 0; f < F; f++) s[f] += R[F * at(a, b, e) + f]; } if (w) { for (let f = 0; f < F; f++) R[F * c + f] = s[f] / w; bad[c] = 0; } } }
    const B = new Float32Array(R.length), same = g === 0 ? (p, q) => { const c0 = Math.abs(G.o[2] + ((p[2] + 0.5) / nc) * G.s[2]), c1 = Math.abs(G.o[2] + ((q[2] + 0.5) / nc) * G.s[2]), y0 = ((p[1] + 0.5) / ny) * G.s[1], y1 = ((q[1] + 0.5) / ny) * G.s[1]; return inHall(20, y0, c0) === inHall(20, y1, c1); } : () => true;
    for (let k = 0; k < nc; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { let w = 0; const c = at(i, j, k), s = new Float64Array(F); for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = i + x, b = j + y, e = k + z; if (a < 0 || b < 0 || e < 0 || a >= na || b >= ny || e >= nc) continue; const u = (x ? 0.3 : 1) * (y ? 0.3 : 1) * (z ? 0.3 : 1); if (u < 1 && !same([i, j, k], [a, b, e])) continue; const q = F * at(a, b, e); w += u; for (let f = 0; f < F; f++) s[f] += u * R[q + f]; } for (let f = 0; f < F; f++) B[F * c + f] = s[f] / w; }
    for (let c = 0; c < n; c++) for (let p = 0; p < NP; p++) { const o = F * c + 6 * p, l = 0.2126 * B[o] + 0.7152 * B[o + 1] + 0.0722 * B[o + 2]; for (let e = 0; e < 3; e++) { V[o + e] = B[o + e]; V[o + 3 + e] = l > 1e-12 ? B[o + 3 + e] / l : 0; } }
  };
  const plus = (g) => () => { const a = new Float32Array(shared[g].src), b = new Float32Array(shared[g].next), r = new Float32Array(a.length); for (let i = 0; i < a.length; i++) r[i] = a[i] + b[i]; return r; }, only = (g) => () => Float32Array.from(new Float32Array(shared[g].src));
  for (const g of [1, 0]) { await run(g, 'source'); settle(g, only(g)); console.log(['hall', 'outside'][g], 'straight', ((Date.now() - t0) / 1000).toFixed(1), 's'); for (let k = 1; k <= (quick ? 1 : 3); k++) { await run(g, k); settle(g, plus(g)); console.log('  round', k, ((Date.now() - t0) / 1000).toFixed(1), 's'); } }
  for (const w of crew) w.terminate();
  // kept as one file for each box and each light (src/game/city/pack.js, maps.js), so that whichever is wanted first can be asked for first
  const { enlog } = await import('../../src/game/city/light-code.js'), { packLight } = await import('../../src/game/city/pack.js'); let size = 0;
  GRIDS.forEach((G, g) => { const V = new Float32Array(shared[g].vol), n = shared[g].cells; PARTS.forEach((name, p) => { const e = new Uint8Array(3 * n), d = new Int8Array(3 * n); for (let c = 0; c < n; c++) for (let k = 0; k < 3; k++) { e[3 * c + k] = enlog(V[F * c + 6 * p + k]); d[3 * c + k] = Math.max(-127, Math.min(127, Math.round(V[F * c + 6 * p + 3 + k] * 127))); } const buf = packLight([{ box: g, n: G.n, o: G.o, s: G.s, parts: { [name]: { e, d } } }]); size += buf.length; writeFileSync(new URL(`../../src/game/city/art/light-${['in', 'out'][g]}-${name}.pack`, import.meta.url), buf); }); });
  const at = (g, a, y, c, p) => { const G = GRIDS[g], q = [a, y, c].map((v, i) => Math.max(0, Math.min(G.n[i] - 1, Math.floor(((v - G.o[i]) / G.s[i]) * G.n[i])))), o = F * ((q[2] * G.n[1] + q[1]) * G.n[0] + q[0]) + 6 * p, V = new Float32Array(shared[g].vol); return [...V.slice(o, o + 6)].map((v) => +v.toFixed(5)); };
  for (const [name, g, a, y, c] of [['open court', 1, -60, 1.7, 0], ['nave, floor', 0, 40.6, 1.7, 0], ['nave, high', 0, 40.6, 19, 0], ['side hall', 0, 43.3, 1.7, 30], ['far corner', 0, 63, 1.7, -48]]) console.log(name.padEnd(12), PARTS.map((p, i) => `${p} ${at(g, a, y, c, i).slice(0, 3).join(' ')} way ${at(g, a, y, c, i).slice(3).map((v) => v.toFixed(2)).join(' ')}`).join(' | '));
  console.log((size / 1024).toFixed(0), 'KB', ((Date.now() - t0) / 1000).toFixed(1), 's'); void PYLON;
}
