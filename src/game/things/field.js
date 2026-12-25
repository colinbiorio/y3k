// field.js — WATER ON THE GROUND. What falls there from a pump, a stream or a tank that is full runs down the way the land falls, or
// along a ditch dug for it, whose trodden bed lets less through, and the ground drinks it as it goes: dry ground quickly, wet ground little by little. So a small flow
// waters a few steps of a ditch, then further as the near ground fills, and stops where the ground drinks all there is. Without
// water the ground dries again. A litre does here in minutes what takes days, since what grows here does too. Plain numbers.
export const HOLDS = 6, DRIES = 900, SOAK = 0.06, DEEP = 0.7;          // litres a dry square metre takes till it is wet through; seconds till it is dry again; litres a second it drinks at first; m a ditch may be cut into rising ground
const STEP = 0.5, MOST = 5000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WAYS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);

/** The way a ditch can run through these places: round what is high and what stands there. { pts: [[x, y, z]...] (y: its bed), stuck (m of the ground it could not cut through) } */
export function dig(floor, places, { sea = null, solid = () => false } = {}) {
  const line = [places[0]]; let bed = floor(...places[0]) - 0.12;
  for (let n = 1; n < places.length; n++) {
    const [a, b] = [places[n - 1], places[n]], far = Math.hypot(b[0] - a[0], b[1] - a[1]); if (far < 0.4) continue; const c = Math.max(1, far / 45), x0 = Math.min(a[0], b[0]) - 14 * c, z0 = Math.min(a[1], b[1]) - 14 * c, w = Math.ceil((Math.abs(a[0] - b[0]) / c) + 29), h = Math.ceil((Math.abs(a[1] - b[1]) / c) + 29);
    const X = (i) => x0 + i * c, Z = (j) => z0 + j * c, id = ([x, z]) => clamp(Math.round((z - z0) / c), 0, h - 1) * w + clamp(Math.round((x - x0) / c), 0, w - 1), ys = new Float64Array(w * h).fill(NaN), high = (k) => (Number.isNaN(ys[k]) ? (ys[k] = floor(X(k % w), Z((k / w) | 0)) + (solid(X(k % w), Z((k / w) | 0)) ? 1e3 : 0)) : ys[k]);
    // the least of length and of digging: a step costs its length, and far more the more it must be cut below the ground
    const s = id(a), e = id(b), cost = new Float64Array(w * h).fill(Infinity), from = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), heap = [[0, s]]; cost[s] = 0;
    const put = (v) => { let k = heap.push(v) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let k = 0; ;) { let m = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
    while (heap.length) { const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === e) break; const i = k % w, j = (k / w) | 0; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const p = i + dx, q = j + dz, m = q * w + p; if ((!dx && !dz) || p < 0 || q < 0 || p >= w || q >= h || done[m]) continue; const y = high(m), up = y > 900 ? (m === e || m === s ? 0 : 60) : Math.max(0, y - bed - 0.1) ** 2 * 40 + Math.max(0, y - (high(k) % 1000)) * 3, v = cost[k] + Math.hypot(dx, dz) * c * (1 + up); if (v < cost[m]) { cost[m] = v; from[m] = k; put([v, m]); } } }
    const way = []; for (let k = e; k !== -1 && k !== s; k = from[k]) way.push([X(k % w), Z((k / w) | 0)]); way.reverse(); if (way.length) way[way.length - 1] = b; line.push(...way);
  }
  // its corners rounded, and its bed never rising
  let l = line; for (let r = 0; r < 2 && l.length > 2; r++) l = [l[0], ...l.slice(0, -1).flatMap((p, i) => { const q = l[i + 1]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }), l.at(-1)];
  const pts = [[l[0][0], bed, l[0][1]]]; let left = STEP;
  for (let i = 1; i < l.length; i++) { const [x0, z0] = l[i - 1], [x1, z1] = l[i], d = Math.hypot(x1 - x0, z1 - z0); let u = left; for (; u <= d; u += STEP) { const x = x0 + (x1 - x0) * u / d, z = z0 + (z1 - z0) * u / d, y = floor(x, z); if (sea !== null && y < sea - 0.05) return { pts, stuck: 0 }; bed = Math.min(bed - STEP * 0.002, y - 0.12); if (y - bed > DEEP) return { pts, stuck: Math.round((y - bed) * 10) / 10 }; pts.push([x, bed, z]); if (pts.length > 400) return { pts, stuck: 0 }; } left = u - d; }
  return { pts, stuck: 0 };
}

/** The ground's water. step(dt, sources [{ x, y, z, q }], ditches [{ pts }], rain mm/h). at(x, z): 0 as dry as the land is, to 1, wet through. runs: where water is running now, for the eye: [{ pts: [[x, y, z, q]...], cut }] */
export function createField({ floor, sea = null }) {
  const F = { cells: new Map(), runs: [], rained: 0, seen: 0 }; let t = 0;
  const key = (x, z) => Math.floor(x) + ',' + Math.floor(z), get = (x, z) => F.cells.get(key(x, z)) || 0;
  F.at = (x, z) => { const i = Math.floor(x - 0.5), j = Math.floor(z - 0.5), u = x - 0.5 - i, v = z - 0.5 - j, m = (a, b) => F.cells.get((i + a) + ',' + (j + b)) || 0; return Math.max(F.rained, (m(0, 0) * (1 - u) + m(1, 0) * u) * (1 - v) + (m(0, 1) * (1 - u) + m(1, 1) * u) * v); };
  // so much ground drinks from so much water in so long; answers what is left of it
  function drink(x, z, wide, q, dt, had, share = 1) {
    for (let i = Math.floor(x - wide); i <= x + wide; i++) for (let j = Math.floor(z - wide); j <= z + wide; j++) {
      const k = i + ',' + j; if (had.has(k) || Math.hypot(i + 0.5 - x, j + 0.5 - z) > wide + 0.3) continue; if (q <= 0) return 0; had.add(k); const m = F.cells.get(k) || 0; if (!m && F.cells.size >= MOST) continue;
      const take = Math.min(q, (SOAK * (1 - m) + HOLDS / DRIES) * share); q -= take; F.cells.set(k, Math.min(1, m + take * dt / HOLDS)); }
    return q;
  }
  function run(s, ditches, dt, had) {
    let { x, z, q } = s, y = floor(x, z); const out = []; if (sea !== null && y < sea) return;
    for (let n = 0; n < 160 && q > 0.004; n++) {
      // a ditch in its way takes it: it goes down it to its end
      let D = null, at = 0, d = 1.3; for (const c of ditches) if (!c.used?.has(s)) c.pts.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) { d = e; D = c; at = i; } });
      if (D) { (D.used ||= new Set()).add(s); if (out.length) F.runs.push({ pts: [...out.splice(0), [x, y, z, q]], cut: false }); const cut = []; for (let i = at; i < D.pts.length && q > 0.004; i++) { const p = D.pts[i]; cut.push([p[0], p[1], p[2], q]); q = drink(p[0], p[2], 1.4, q, dt, had, 0.3); [x, y, z] = [p[0], floor(p[0], p[2]), p[2]]; } if (cut.length > 1) F.runs.push({ pts: cut, cut: true });
        // let out over a field at its end, it floods that evenly, and only what is left runs on
        if (D.wide) for (let r = 0.8; r <= D.wide && q > 0.004; r += 0.8) q = pond(x, z, y, r, q, dt, had); continue; }
      out.push([x, y, z, q]); q = drink(x, z, 0.7, q, dt, had); let low = y - 0.004, to = null; for (const [a, b] of WAYS) { const h = floor(x + a * STEP, z + b * STEP); if (h < low) { low = h; to = [x + a * STEP, z + b * STEP]; } }
      if (!to) { for (let r = 1.2; r < 9 && q > 0.004; r += 0.8) q = pond(x, z, y, r, q, dt, had); break; } if (sea !== null && low < sea) break; [x, z] = to; y = low;
    }
    if (out.length) F.runs.push({ pts: out, cut: false });
  }
  // where it can run no further it stands, and spreads over what is no higher
  function pond(x, z, y, r, q, dt, had) { for (let i = Math.floor(x - r); i <= x + r; i++) for (let j = Math.floor(z - r); j <= z + r; j++) { if (Math.hypot(i + 0.5 - x, j + 0.5 - z) > r || floor(i + 0.5, j + 0.5) > y + 0.25 + r * 0.06) continue; q = drink(i + 0.5, j + 0.5, 0.1, q, dt, had); if (q <= 0) return 0; } return q; }
  F.step = (dt, sources = [], ditches = [], rain = 0) => {
    if ((t += dt) < 1) return; const h = t; t = 0; F.runs = []; const had = new Set();
    F.rained = clamp(F.rained + h * (rain > 0.2 ? rain / 900 : -1 / DRIES), 0, 1);
    for (const s of [...sources].sort((a, b) => b.q - a.q)) run(s, ditches, h, had); for (const c of ditches) delete c.used;
    // it creeps from wet ground to dry beside it, and the air takes it
    if (F.cells.size) { F.seen += 1; const more = []; for (const [k, m] of F.cells) if (m > 0.3) { const [i, j] = k.split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = F.cells.get((i + a) + ',' + (j + b)) || 0, g = (m - o - 0.3) * 0.006 * h; if (g > 0) more.push([(i + a) + ',' + (j + b), g], [k, -g]); } }
      for (const [k, g] of more) if (F.cells.has(k) || F.cells.size < MOST) F.cells.set(k, clamp((F.cells.get(k) || 0) + g, 0, 1)); for (const [k, m] of F.cells) if (!had.has(k)) { const n = m - h / DRIES; if (n > 0.01) F.cells.set(k, n); else F.cells.delete(k); } }
  };
  /** for the time a page was shut: what still had water stays wet, the rest dries */
  F.keep = () => { const out = []; for (const [k, m] of F.cells) if (m > 0.05 && out.length < 1500) { const [i, j] = k.split(','); out.push([+i, +j, Math.round(m * 100)]); } return out; };
  F.restore = (list, dried = 0) => { for (const c of (Array.isArray(list) ? list : []).slice(0, 1500)) if (Array.isArray(c) && c.length === 3 && c.every(Number.isInteger)) { const m = clamp(c[2] / 100, 0, 1) - dried / DRIES; if (m > 0.01) F.cells.set(c[0] + ',' + c[1], m); } };
  return F;
}
