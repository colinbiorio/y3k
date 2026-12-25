// rain.js — WHAT RAIN AND WIND DO TO WHAT IS BUILT. Pure numbers.
//  - A fire under the open sky goes out when more water comes to it than it can boil away: about 2 grams a square metre a second,
//    which is rain of some 7 mm an hour. Under a roof it burns on. What is wet does not catch.
//  - Water runs down what is built as it would: a thing is looked at from above as a small country, and what rains on it is
//    followed to its edge or into a hollow (the way a map's rivers and lakes are found: filled from the outside in). So a tub
//    under the eaves fills from the whole roof, by the litre, and weighs more as it does.
//  - A storm leans on the side a thing shows it: half the air's weight a cubic metre, by its speed squared.
import { MATTER } from '../../build.mjs';
import { nearest, ray } from './hull.js';

export const BOILS = 2, FILM = 90, LEAST = 2;      // g/m² a second a wood fire can boil away; g/m² more than that which put it out; litres that make a hollow worth filling
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = [0, 1, 0];
/** whether nothing built is over a point */
export function open(P, p, far = 40) { for (const b of P.bodies) { const dx = b.p[0] - p[0], dz = b.p[2] - p[2]; if (dx * dx + dz * dz > b.r * b.r || b.p[1] + b.r < p[1]) continue; for (const o of b.at) if (o.hi > p[1] && ray(o, p, UP, far)) return false; } return true; }
/** how much of a piece's top the sky sees: 0..1 */
export function bare(P, o) { let n = 0; const at = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]; const hx = Math.max(...o.v.map((v) => Math.abs(v[0] - o.p[0]))), hz = Math.max(...o.v.map((v) => Math.abs(v[2] - o.p[2]))); for (const [i, j] of at) { const x = o.p[0] + i * hx, z = o.p[2] + j * hz, h = ray(o, [x, o.hi + 0.5, z], [0, -1, 0], o.hi - o.lo + 1), y = h ? o.hi + 0.5 - h.t : o.hi; if (open(P, [x, y + 0.02, z])) n++; } return n / at.length; }

// (what lies still is asked again only when something was built or taken away, or after a while: a door may have opened over it)
const sky = (P, b, i) => { const x = b.parts[i], k = x.sky; if (k && b.asleep && k.s === P.stamp && k.n-- > 0) return k.v; const v = bare(P, b.at[i]); x.sky = { v, s: P.stamp, n: 20 + (x.uid % 20) }; return v; };

/** rain on what burns and what might: `rain` mm an hour, for `dt` seconds */
export function wets(P, rain, dt) {
  const fall = rain / 3.6; for (const b of P.bodies) b.parts.forEach((x, i) => {
    if (!MATTER[x.of].burn) return; if (!x.lit && !(fall > 0)) { if (x.rained) x.rained = Math.max(0, x.rained - dt * 0.4); return; }
    const f = fall > 0 ? fall * sky(P, b, i) : 0; if (x.lit) { x.rained = Math.max(0, (x.rained || 0) + (f - BOILS) * dt); if (x.rained > FILM) { x.lit = false; x.heat = 0; x.soaked = 60; P.events.push({ type: 'hiss', at: [...b.at[i].p], of: [x.of, null] }); } }
    else if (f > 0) { x.rained = Math.min(400, (x.rained || 0) + f * dt); if (x.rained > 40) x.soaked = Math.max(x.soaked || 0, Math.min(180, x.rained)); }
  });
}

/** A thing from above: where what rains on it goes. { pools: [{ x, z, floor, cap (L), area (m² that drain to it), levels }], runs: [{ x, y, z, area }] } */
export function drains(bodies, floor) {
  const V = bodies.flatMap((b) => b.at.flatMap((o) => o.v)); if (!V.length) return { pools: [], runs: [], cell: 0 };
  const x0 = Math.min(...V.map((v) => v[0])), x1 = Math.max(...V.map((v) => v[0])), z0 = Math.min(...V.map((v) => v[2])), z1 = Math.max(...V.map((v) => v[2])), c = clamp(Math.max(x1 - x0, z1 - z0) / 52, 0.03, 0.6), w = Math.ceil((x1 - x0) / c) + 4, d = Math.ceil((z1 - z0) / c) + 4, X = (i) => x0 + (i - 1.5) * c, Z = (j) => z0 + (j - 1.5) * c;
  const h = new Float64Array(w * d), on = new Int32Array(w * d).fill(-1), own = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h[j * w + i] = floor(X(i), Z(j));
  // a wall thinner than a square is still a wall: a square is as high as what stands nearest its middle, up to half a square off
  for (const b of bodies) b.at.forEach((o, k) => {
    const id = own.push({ b, i: k }) - 1, a0 = Math.max(0, Math.floor((Math.min(...o.v.map((v) => v[0])) - x0) / c + 1)), a1 = Math.min(w - 1, Math.ceil((Math.max(...o.v.map((v) => v[0])) - x0) / c + 2)), b0 = Math.max(0, Math.floor((Math.min(...o.v.map((v) => v[2])) - z0) / c + 1)), b1 = Math.min(d - 1, Math.ceil((Math.max(...o.v.map((v) => v[2])) - z0) / c + 2));
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = X(i), z = Z(j), s = o.hi + 0.5; let q = ray(o, [x, s, z], [0, -1, 0], s - o.lo + 0.1); if (!q) { const n = nearest(o, [x, (o.hi + o.lo) / 2, z]).p, dx = n[0] - x, dz = n[2] - z; if (Math.max(Math.abs(dx), Math.abs(dz)) > c * 0.51) continue; q = ray(o, [n[0] + dx * 1e-3 + Math.sign(o.p[0] - n[0]) * 1e-3, s, n[2] + Math.sign(o.p[2] - n[2]) * 1e-3], [0, -1, 0], s - o.lo + 0.1); if (!q) continue; } const y = s - q.t, n = j * w + i; if (y > h[n]) { h[n] = y; on[n] = id; } }
  });
  // filled from the outside in: the ground takes what comes to it, and every square is as high as the lowest way out of it
  const lev = new Float64Array(w * d).fill(Infinity), to = new Int32Array(w * d).fill(-1), order = [], heap = [], put = (n) => { let k = heap.push(n) - 1; while (k) { const p = (k - 1) >> 1; if (lev[heap[p]] <= lev[heap[k]]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let m = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < heap.length && lev[heap[q]] < lev[heap[m]]) m = q; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
  for (let n = 0; n < w * d; n++) if (on[n] < 0) { lev[n] = h[n]; put(n); }
  while (heap.length) { const n = pop(); order.push(n); const i = n % w, j = (n / w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b, m = q * w + p; if (p < 0 || q < 0 || p >= w || q >= d || lev[m] < Infinity) continue; lev[m] = Math.max(h[m], lev[n]); to[m] = n; put(m); } }
  const area = new Float64Array(w * d).fill(c * c), wet = (n) => on[n] >= 0 && lev[n] > h[n] + 0.012, lake = new Int32Array(w * d).fill(-1), pools = [], runs = new Map();
  for (const n of order) if (wet(n) && lake[n] < 0) { const cells = [n], k = pools.length; lake[n] = k; for (const m of cells) { const i = m % w, j = (m / w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (j + b) * w + i + a; if (i + a >= 0 && j + b >= 0 && i + a < w && j + b < d && lake[q] < 0 && wet(q) && Math.abs(lev[q] - lev[n]) < 1e-6) { lake[q] = k; cells.push(q); } } } pools.push({ cells, area: 0 }); }
  // from the farthest square back to the ground: each hands on what came to it. A hollow keeps what comes, until it is full
  for (let k = order.length - 1; k >= 0; k--) { const n = order[k], m = to[n]; if (m < 0) continue; if (lake[n] >= 0 && lake[m] !== lake[n]) pools[lake[n]].area += area[n]; area[m] += area[n]; if (on[n] >= 0 && on[m] < 0 && h[n] - h[m] > 0.25) { const key = `${Math.round(X(m % w) / 0.35)},${Math.round(Z((m / w) | 0) / 0.35)}`, r = runs.get(key) || { x: 0, z: 0, y: h[n], area: 0, k: 0 }; r.x += X(m % w); r.z += Z((m / w) | 0); r.k += 1; r.area += area[n]; runs.set(key, r); } }
  // what lands at a place runs down over the thing: into which hollow (its number), or off it and where
  const goes = (n) => { for (let k = 0; n >= 0 && k < order.length; k++) { if (lake[n] >= 0) return { lake: lake[n] }; if (on[n] < 0) return { out: [X(n % w), Z((n / w) | 0)] }; n = to[n]; } return null; }, exit = (x, z) => { const i = Math.round((x - x0) / c + 1.5), j = Math.round((z - z0) / c + 1.5); return i < 0 || j < 0 || i >= w || j >= d || on[j * w + i] < 0 ? null : goes(j * w + i); };
  return { cell: c, exit, runs: [...runs.values()].map((r) => ({ x: r.x / r.k, z: r.z / r.k, y: r.y, area: r.area })).sort((a, b) => b.area - a.area).slice(0, 48), pools: pools.map((q, k) => { const hs = q.cells.map((n) => h[n]).sort((a, b) => a - b), top = lev[q.cells[0]], cap = hs.reduce((n, v) => n + (top - v) * c * c * 1000, 0), low = q.cells.reduce((a, n) => (h[n] < h[a] ? n : a)), mid = q.cells.reduce((a, n) => [a[0] + X(n % w) / q.cells.length, a[1] + Z((n / w) | 0) / q.cells.length], [0, 0]); let e = q.cells[0]; while (e >= 0 && lake[e] === k) e = to[e]; const off = goes(e); return { x: mid[0], z: mid[1], lake: k, off, low: hs[0], top, cap, area: q.area, hs, c, on: own[on[low]], cells: q.cells.map((n) => [X(n % w), Z((n / w) | 0), h[n]]) }; }).filter((q) => q.cap > LEAST && q.top - q.low > 0.03) };
}
/** how high so many litres stand in it */
export function levelOf(q, L) { let left = L / 1000 / (q.c * q.c), y = q.low; for (let k = 0; k < q.hs.length; k++) { const up = (q.hs[k + 1] ?? q.top) - y, take = up * (k + 1); if (take >= left) return y + left / (k + 1); left -= take; y += up; } return q.top; }

// each of a list but those that are the same as one before it, which is looked for only near it
function once(list, same) { const by = new Map(), out = []; for (const q of list) { const i = Math.round(q.x), j = Math.round(q.z); let had = false; for (let a = -1; a < 2 && !had; a++) for (let b = -1; b < 2 && !had; b++) had = !!by.get(i + a + ',' + (j + b))?.some((o) => same(o, q)); if (had) continue; const k = i + ',' + j; by.has(k) ? by.get(k).push(q) : by.set(k, [q]); out.push(q); } return out; }

/** The rain on the things of a place. step() a frame; R.pools: { ...a pool, L (litres), y }, R.runs: where water comes off an edge */
export function createRain(T, { floor }) {
  const P = T.physics, R = { pools: [], runs: [] }, known = new Map(); let fresh = false, count = 0, wetT = 0, lookT = 0, leanT = 0;
  const sign = (bs) => bs.map((b) => [...b.p, ...b.q].map((v) => Math.round(v * 50)).join()).join('|') + bs.reduce((n, b) => n + b.parts.length, 0);
  // (what turns on a bearing holds no water, and would be looked at anew at every turn)
  const still = (b) => !P.hinges.some((h) => h.B === b), standing = (t) => T.bodies(t).filter(still), near = (t) => { const bs = standing(t); return P.bodies.filter((b) => bs.includes(b) || still(b) && bs.some((a) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) < a.r + b.r + 0.3)); };
  R.step = (dt, { rain = 0, wind = [0, 0, 0], leans = 0, snow = false } = {}) => {
    for (const b of P.bodies) b.bears = null; const bear = (b, i, x, F) => (b.bears ||= []).push({ i, x: [...x], F });
    if (!T.list.length) { R.pools = []; R.runs = []; known.clear(); T.field?.step(dt, [], [], snow ? 0 : rain); return; }
    if ((wetT -= dt) <= 0) { wetT = 0.5; if (rain > 0 || P.bodies.some((b) => b.parts.some((x) => x.rained))) wets(P, rain * (snow ? 0.5 : 1), 0.5); }
    // the hollows and the edges: looked at when it first rains on a thing, and again when it has moved. One thing at a time
    if ((lookT -= dt) <= 0 && (rain > 0.2 || R.pools.length || T.water?.list.length || T.list.some((t) => t.water))) { lookT = 0.4;
      for (const id of known.keys()) if (!T.at(id)) known.delete(id);
      for (const t of T.list) { if (known.get(t.id)?.at === P.stamp && T.bodies(t).every((b) => b.asleep)) continue; const bs = standing(t); if (t.t < 3 || !bs.length || bs.some((b) => b.wetness > 0.3 || Math.hypot(...b.v) > 0.4)) continue; const all = near(t), s = sign(all), k = known.get(t.id); if (k?.s === s) { k.at = P.stamp; continue; } const D = drains(all, floor), was = k?.pools || []; for (const q of D.pools) { const o = was.find((o) => Math.hypot(o.x - q.x, o.z - q.z) < 0.6 && o.L); q.L = Math.min(q.cap, o?.L ?? t.water?.shift() ?? 0); if (o) o.L = 0; } t.water = null; known.set(t.id, { s, pools: D.pools, runs: D.runs, exit: D.exit }); fresh = true; break; }
      if (fresh || known.size !== count) { fresh = false; count = known.size; const all = [...known.values()]; R.pools = once(all.flatMap((k) => k.pools), (o, q) => Math.hypot(o.x - q.x, o.z - q.z) < 0.25 && Math.abs(o.top - q.top) < 0.1); R.runs = once(all.flatMap((k) => k.runs), (o, r) => Math.hypot(o.x - r.x, o.z - r.z) < 0.2 && Math.abs(o.y - r.y) < 0.2); } }
    // a stream or a pump that lands in a hollow fills it
    // (and what it cannot hold, or what lands on the ground, runs on over the land: field.js)
    const over = [], ground = (x, z, q) => over.push({ x, z, q });
    for (const w of T.water?.list || []) {
      if ((T.at(parseInt(w.id, 10))?.t ?? 9) < 4.5) continue;          // (its hollows are not known yet)
      let into = null; for (const x of [...w.hits.map((h) => h.x), w.end]) { into = x && R.pools.find((q) => x[1] > q.low - 0.15 && x[1] < q.top + 0.3 && q.cells.some((c) => Math.abs(c[0] - x[0]) <= q.c && Math.abs(c[1] - x[2]) <= q.c)); if (into) break; }
      if (!into && w.end && w.end[1] - floor(w.end[0], w.end[2]) < 0.1) { ground(w.end[0], w.end[2], w.q); continue; }
      // from hollow to hollow, each full before it hands on, and down to the ground at last
      let k = null, go = null; if (into) k = [...known.values()].find((k) => k.pools.includes(into)); else for (const x of [w.end, ...w.hits.map((h) => h.x)]) { for (const o of known.values()) if (x && (go = o.exit?.(x[0], x[2]))) { k = o; break; } if (go) break; }
      for (let n = 0; n < 5; n++) { if (go?.out) { ground(go.out[0], go.out[1], w.q); break; } if (go) into = k.pools.find((q) => q.lake === go.lake); if (go && !into) into = null; if (!into) break; into.L = Math.min(into.cap, (into.L || 0) + w.q * dt); if (into.L < into.cap * 0.995) break; go = into.off; into = null; if (!go) break; }
    }
    T.field?.step(dt, over, T.ditches(), snow ? 0 : rain);
    for (const q of R.pools) { const b = q.on?.b; if (!b || !T.bodies({ id: b.thing }).includes(b)) { q.L = 0; continue; } if (rain > 0 && !snow) q.L = Math.min(q.cap, q.L + rain / 3600 * q.area * dt); if (Math.hypot(...b.v) > 0.8) q.L = Math.max(0, q.L - q.cap * dt); if (!q.L) continue; q.y = levelOf(q, q.L);
      // it weighs on what holds it
      if (q.L - (q.felt || 0) > 15) { q.felt = q.L; b.asleep = false; b.still = 0; } if (!b.asleep) bear(b, Math.min(q.on.i, b.parts.length - 1), [q.x, q.low, q.z], [0, -q.L * P.here.g, 0]); }
    for (const t of T.list) if (known.has(t.id)) t.holds = R.keep(t);
    // the storm
    if (leans <= 0) return; const v = Math.hypot(wind[0], wind[2]); if (v < leans) return; const u = [wind[0] / v, 0, wind[2] / v], press = 0.5 * P.here.air * 1.3 * v * v; const check = (leanT -= dt) <= 0; if (check) leanT = 0.6;
    for (const b of P.bodies) {
      if ((T.at(b.thing)?.t ?? 9) < 4 || b.wetness > 0) continue; if (b.asleep && !check) continue;
      if (check || !b.shown) b.shown = b.parts.map((x, i) => { const o = b.at[i], s = [u[2], 0, -u[0]], a = o.v.map((p) => p[0] * s[0] + p[2] * s[2]); return [(Math.max(...a) - Math.min(...a)) * (o.hi - o.lo) * 0.8, Math.min(...a), Math.max(...a)]; }).map((s, i, all) => { if (i === 0) { const wide = Math.max(...all.map((q) => q[2])) - Math.min(...all.map((q) => q[1])), sum = all.reduce((n, q) => n + q[0], 0); all.k = Math.min(1, wide * (b.hi - b.lo) * 0.8 / (sum || 1)); } return s[0] * all.k; });          // (one wall stands in the lee of another)
      if (b.asleep) { let F = 0, M = 0; b.at.forEach((o, i) => { const f = press * (b.shown[i] || 0); F += f; M += f * Math.max(0, o.p[1] - b.lo); }); const V = b.at.flatMap((o) => o.v.map((p) => (p[0] - b.p[0]) * u[0] + (p[2] - b.p[2]) * u[2])); if (M < b.m * P.here.g * Math.max(...V) * 0.8 && F < b.m * P.here.g * 0.35) continue; b.asleep = false; b.still = 0; }
      const go = b.v[0] * u[0] + b.v[2] * u[2], k = go >= v ? 0 : ((v - go) / v) ** 2; let F = 0;          // (what goes with the wind feels less of it)
      b.at.forEach((o, i) => { const f = press * k * (b.shown[i] || 0); if (f > 0.5) { F += f; bear(b, i, o.p, [u[0] * f, 0, u[2] * f]); } });
      // what stands in the ground is held by it at its foot: it tips before it slides
      if (F && b.lo < floor(b.p[0], b.p[2]) + 0.12) { const h = -Math.min(F, b.m * P.here.g); let low = 0; b.at.forEach((o, i) => { if (o.lo < b.at[low].lo) low = i; }); bear(b, low, [b.p[0], b.lo, b.p[2]], [u[0] * h, 0, u[2] * h]); }
    }
  };
  /** what the hollows of a thing hold, in litres */
  R.holds = (t) => (known.get(t.id)?.pools || []).reduce((n, q) => n + (q.L || 0), 0);
  R.keep = (t) => (known.get(t.id)?.pools || []).filter((q) => q.L > 0.5).map((q) => Math.round(q.L)).slice(0, 12);
  return R;
}
