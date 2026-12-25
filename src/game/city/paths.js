// paths.js — THE WAY FROM ANYWHERE TO ANYWHERE IN THE CITY, on foot, for whoever has to know it (Seshem). The ground on this side of the
// river is laid out in squares of a metre, each looked at only when a way first comes by it: is there room to stand, and how high is it.
// The shortest way over them is found, a little away from the walls, and pulled straight wherever one square can be seen from another.
// No page, no three: the suite walks the ways it finds. The frame is plan.js's.
import { GREAT, SMALL, landAt, near } from './plan.js';
import { figs, palms } from './town.js';

const A0 = -188, C0 = -330, W = 500, H = 700, ROOM = 0.42, RISE = 0.45, UNKNOWN = 0, OPEN = 1, SHUT = 2;
const state = new Uint8Array(W * H), high = new Float32Array(W * H), trees = new Map();
for (const [list, r] of [[palms, 0.45], [figs, 0.8]]) for (const t of list) { const k = `${Math.floor(t.a / 4)},${Math.floor(t.c / 4)}`; if (!trees.has(k)) trees.set(k, []); trees.get(k).push([t.a, t.c, r]); }
const tree = (a, c) => { const i = Math.floor(a / 4), j = Math.floor(c / 4); for (let x = i - 1; x <= i + 1; x++) for (let z = j - 1; z <= j + 1; z++) for (const [p, q, r] of trees.get(`${x},${z}`) || []) if (Math.hypot(a - p, c - q) < r + 0.3) return true; return false; };

/** How high a foot stands at a place, for one whose feet are now at `y`: the ground, or a step or a floor no more than a step above. */
export function footing(a, c, y = 0) { let h = landAt(a, c); for (const b of near(a, c).boxes) if (a > b.x0 && a < b.x1 && c > b.z0 && c < b.z1 && b.y1 > h && b.y1 < Math.max(y, h) + 0.5) h = b.y1; return h; }
function look(a, c) {
  const land = landAt(a, c); if (land < -0.35) return null; let h = land; const G = near(a, c);
  for (const b of G.boxes) if (a > b.x0 && a < b.x1 && c > b.z0 && c < b.z1 && b.y1 > h && b.y1 < 1) h = b.y1;
  for (const b of G.boxes) if (a > b.x0 - ROOM && a < b.x1 + ROOM && c > b.z0 - ROOM && c < b.z1 + ROOM && b.y1 > h + RISE && b.y0 < h + 1.1) return null;
  for (const q of G.round) if (Math.hypot(a - q.a, c - q.c) < (q.great ? GREAT.foot : SMALL.foot) + ROOM) return null;
  return tree(a, c) ? null : h;
}
const inside = (i, j) => i >= 0 && j >= 0 && i < W && j < H, cell = (a, c) => [Math.floor(a - A0), Math.floor(c - C0)];
function open(i, j) { if (!inside(i, j)) return false; const k = j * W + i; if (state[k] === UNKNOWN) { const h = look(A0 + i + 0.5, C0 + j + 0.5); state[k] = h === null ? SHUT : OPEN; high[k] = h ?? 0; } return state[k] === OPEN; }
/** Is there room to stand there? */
export const roomAt = (a, c) => open(...cell(a, c));
/** The nearest place to one that has room, up to `far` m off; or null. */
export function nearestRoom(a, c, far = 8) { const [i, j] = cell(a, c); if (open(i, j)) return [a, c]; let best = null, d = far + 1; for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) { const q = Math.hypot(x, y); if (q < d && open(i + x, j + y)) { d = q; best = [A0 + i + x + 0.5, C0 + j + y + 0.5]; } } return best; }
/** Can one walk straight from one place to another? */
export function straight(p, q) {
  const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.12)); let was = null;
  for (let k = 0; k <= n; k++) { const [i, j] = cell(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n); if (!open(i, j)) return false; const h = high[j * W + i]; if (was !== null && Math.abs(h - was) > RISE) return false; was = h; } return true;
}

const cost = new Float32Array(W * H), from = new Int32Array(W * H), stamp = new Uint32Array(W * H), done = new Uint32Array(W * H); let turn = 0;
/** The way from one place to another as points on the ground, without the first; or null when there is none. */
export function findWay(p, q) {
  p = nearestRoom(...p); q = nearestRoom(...q); if (!p || !q) return null; if (straight(p, q)) return [q];
  turn++; const [i0, j0] = cell(...p), [i1, j1] = cell(...q), goal = j1 * W + i1, start = j0 * W + i0, heap = [], key = []; const far = (i, j) => { const x = Math.abs(i - i1), y = Math.abs(j - j1); return Math.max(x, y) + 0.4142 * Math.min(x, y); };
  const push = (k, f) => { let n = heap.length; heap.push(k); key.push(f); while (n) { const u = (n - 1) >> 1; if (key[u] <= f) break; heap[n] = heap[u]; key[n] = key[u]; n = u; } heap[n] = k; key[n] = f; };
  const pop = () => { const top = heap[0], k = heap.pop(), f = key.pop(), m = heap.length; if (m) { let n = 0; for (;;) { let u = 2 * n + 1; if (u >= m) break; if (u + 1 < m && key[u + 1] < key[u]) u++; if (key[u] >= f) break; heap[n] = heap[u]; key[n] = key[u]; n = u; } heap[n] = k; key[n] = f; } return top; };
  cost[start] = 0; stamp[start] = turn; from[start] = -1; push(start, far(i0, j0));
  while (heap.length) {
    const k = pop(); if (done[k] === turn) continue; done[k] = turn; if (k === goal) break; const i = k % W, j = (k - i) / W;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      if ((!x && !y) || !open(i + x, j + y)) continue; const m = (j + y) * W + i + x; if (done[m] === turn || Math.abs(high[m] - high[k]) > RISE) continue; if (x && y && !(open(i + x, j) && open(i, j + y))) continue;
      const wall = open(i + x + 1, j + y) && open(i + x - 1, j + y) && open(i + x, j + y + 1) && open(i + x, j + y - 1) ? 0 : 0.7, c = cost[k] + (x && y ? 1.4142 : 1) + wall; if (stamp[m] === turn && cost[m] <= c) continue; stamp[m] = turn; cost[m] = c; from[m] = k; push(m, c + far(i + x, j + y));
    }
  }
  if (done[goal] !== turn) return null; const cells = []; for (let k = goal; k >= 0; k = from[k]) cells.push([A0 + (k % W) + 0.5, C0 + Math.floor(k / W) + 0.5]); cells.reverse(); cells[0] = p; cells[cells.length - 1] = q;
  const out = []; let at = 0; while (at < cells.length - 1) { let to = at + 1, hop = 1; while (at + to - at < cells.length) { const n = Math.min(cells.length - 1, to + hop); if (n === to || !straight(cells[at], cells[n])) { if (hop === 1) break; hop = Math.max(1, hop >> 1); if (n === to) break; continue; } to = n; hop = Math.min(64, hop * 2); } out.push(cells[to]); at = to; }
  return out;
}
export const wayLong = (p, way) => { let l = 0; for (const q of way) { l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return l; };
