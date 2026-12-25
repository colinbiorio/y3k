// room-light.js — HOW MUCH OF THE SKY A ROOM SEES (things-art.js draws by it). Round the house a person is at, the air is divided into
// small cells; the walls fill some of them; and for each way the light of the sky comes, it is carried from cell to cell until something
// stands in its way. So a room is dark but for its windows and its open door, by the size they truly have. Glass lets it through.
// The sun itself is not in it: its shadows are drawn (island/terrain.js, earth/land.js). Pure numbers.
import { nearest, sub, tmv } from './hull.js';

export const CELL = 0.25, MOST = 40, SIDES = 2.1;               // m; cells to a side; a wall in the open sees half the sky, and counts as lit in full
const WAYS = []; for (const [up, n] of [[0.12, 8], [0.45, 8], [0.8, 5]]) for (let i = 0; i < n; i++) { const a = (i + up) / n * 2 * Math.PI, s = Math.sqrt(1 - up * up); WAYS.push([Math.cos(a) * s, up, Math.sin(a) * s]); }

/** `solids`: [placed hull, how thin it is] of all that light does not go through; `lo`, `hi`: the corners of what they are of. Work is done in pieces: `step(ms)` until it answers true */
export function createRoom(solids, lo, hi) {
  const c = Math.max(CELL, ...[0, 1, 2].map((k) => (hi[k] - lo[k]) / (MOST - 5))), min = lo.map((v, k) => v - (k === 1 ? 1 : 2) * c), dim = hi.map((v, k) => Math.max(4, Math.min(MOST, Math.ceil((v + 2 * c - min[k]) / c)))), [w, h, d] = dim, N = w * h * d;
  const free = new Uint8Array(N).fill(1), sum = new Float32Array(N), T = new Float32Array(N), R = { cell: c, min, dim, data: null, solid: 0 }; let at = 0, way = 0;
  const id = (i, j, k) => i + w * (j + h * k), mid = (i, k) => min[k] + (i + 0.5) * c;
  const wall = ([o, thin]) => {
    const near = Math.max(0.02, c * 0.52 - thin / 2);
    const r = [0, 1, 2].map((k) => { const vs = o.v.map((v) => v[k]), e = o.hull.ball ? o.hull.r : 0, a = Math.min(...vs, o.p[k] - e), b = Math.max(...vs, o.p[k] + e); return [Math.max(0, Math.floor((a - min[k]) / c - 1)), Math.min(dim[k] - 1, Math.ceil((b - min[k]) / c + 0.5))]; });
    const half = [0, 1, 2].map((k) => (o.hull.ball ? o.hull.r : Math.max(...o.hull.verts.map((v) => Math.abs(v[k]))))), box = o.hull.verts.length === 8 && o.hull.faces.length === 6;          // (a box is told at once; the rest are asked closely)
    for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) { const n = id(x, y, z); if (!free[n]) continue; const q = [mid(x, 0), mid(y, 1), mid(z, 2)], e = tmv(o.m, sub(q, o.p)), out = Math.hypot(...e.map((v, k) => Math.max(0, Math.abs(v) - half[k]))); if (out < near && (box || nearest(o, q).d < near)) { free[n] = 0; R.solid += 1; } }
  };
  // one way: each cell sees what the point one cell toward the light sees, if it is free itself
  const carry = (v) => {
    const m = Math.max(...v.map(Math.abs)), s = v.map((q) => q / m), order = (k, n) => (s[k] > 0 ? [n - 1, -1, -1] : [0, n, 1]), [x0, x1, dx] = order(0, w), [y0, y1, dy] = order(1, h), [z0, z1, dz] = order(2, d), I = s.map(Math.floor), F = s.map((q, k) => q - I[k]);
    const see = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d ? 1 : T[id(x, y, z)]);
    for (let z = z0; z !== z1; z += dz) for (let y = y0; y !== y1; y += dy) for (let x = x0; x !== x1; x += dx) {
      const n = id(x, y, z); if (!free[n]) { T[n] = 0; continue; } let t = 0;
      for (let a = 0; a < 2; a++) { const fa = a ? F[0] : 1 - F[0]; if (!fa) continue; for (let b = 0; b < 2; b++) { const fb = b ? F[1] : 1 - F[1]; if (!fb) continue; for (let e = 0; e < 2; e++) { const fe = e ? F[2] : 1 - F[2]; if (fe) t += fa * fb * fe * see(x + I[0] + a, y + I[1] + b, z + I[2] + e); } } }
      T[n] = t; sum[n] += t / WAYS.length;
    }
  };
  // what comes in goes about the room, from wall to wall; kept beside it, whether the cell is air at all
  const finish = () => {
    let v = Float32Array.from(sum, (q) => Math.min(1, q * SIDES)); const v0 = v;
    for (let r = 0; r < 14; r++) { const o = new Float32Array(N); for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = id(x, y, z); if (!free[n]) continue; let t = 0; for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + e; t += X < 0 || Y < 0 || Z < 0 || X >= w || Y >= h || Z >= d ? v0[n] : free[id(X, Y, Z)] ? v[id(X, Y, Z)] : v[n] * 0.7; } o[n] = v0[n] + (1 - v0[n]) * 0.6 * t / 6; } v = o; }
    R.v = v; R.free = free; R.data = new Uint8Array(N * 2); for (let n = 0; n < N; n++) { R.data[n * 2] = free[n] ? Math.round(v[n] * 255) : 0; R.data[n * 2 + 1] = free[n] ? 255 : 0; }
  };
  R.step = (ms = 3) => { if (R.data) return true; const t = performance.now(); do { if (at < solids.length) wall(solids[at++]); else if (way < WAYS.length) carry(WAYS[way++]); else { finish(); return true; } } while (performance.now() - t < ms); return false; };
  /** 0..1: how much of the sky's light is at a place (1 outside of it all) */
  R.at = (p) => { if (!R.v) return 1; const q = p.map((x, k) => Math.floor((x - min[k]) / c)); if (q.some((x, k) => x < 0 || x >= dim[k])) return 1; let n = id(...q); if (free[n]) return R.v[n]; let best = 0; for (const e of [1, -1, w, -w, w * h, -w * h]) if (free[n + e]) best = Math.max(best, R.v[n + e]); return best; };
  return R;
}
