// stream.js — WATER LED TO A PLACE, AND FALLING. A design may have a stream (../../build.mjs): so many litres a second, brought along
// a trough from higher ground and let go at its end. From there it falls as anything falls, and what it lands on is pushed by
// what the water loses in speed (its mass a second, times how much faster it comes than the thing goes), so a wheel under
// it turns, and turns no faster than the water. What burns is put out by it. Pure numbers.
import { add, dot, len, mul, mv, nearest, ray, sub } from './hull.js';
import { spinOf } from './hinge.js';
import { originOf, speedAt } from './physics.js';

export const RHO = 1000, FLOOR = 0.02; const TICKS = 3, DT = 0.035, STEPS = 90, SLIDES = 0.5;      // kg/m³; how often its way is looked for again; the parts of its fall (s); how much of its fall in the trough is speed

/** is there ground near that stands higher than its mouth, for water to come down from */
export function source(floor, x, z, y) { for (const r of [25, 50, 100, 180, 300, 450]) for (let k = 0; k < 16; k++) if (floor(x + r * Math.cos(k * Math.PI / 8), z + r * Math.sin(k * Math.PI / 8)) > y + 0.5) return true; return false; }
/** which piece its end lies on: the nearest of what does not turn, if there is one */
export const holderOf = (s, pieces, at) => { let best = 0, d = Infinity; at.forEach((o, i) => { const k = nearest(o, s.b).d + (pieces[i].turn || pieces[i].wheel || pieces[i].loose ? 50 : 0); if (k < d) { d = k; best = i; } }); return best; };

/** the way it goes now: { pts, v (its speed at each), hits: [{ b, i, x, v }], end }, or null when its trough has fallen. `bodies`: its thing's; `all`: everything */
export function wayOfWater(s, bodies, all, { g, floor, sea }) {
  let host = null; for (const b of bodies) if (b.parts.some((x) => x.i === s.on)) host = b; if (!host) return null;
  const o = originOf(host), a = add(o, mv(host.R, s.a)), b = add(o, mv(host.R, s.b)), l = len(sub(b, a)); if (b[1] > a[1] + 0.06 + l * 0.05 || mv(host.R, [0, 1, 0])[1] < 0.6) return null;
  const v0 = Math.sqrt(1 + 2 * g * Math.max(0, a[1] - b[1]) * SLIDES), pts = [a, b], vs = [v0, v0], hits = []; let p = b, v = mul(sub(b, a), v0 / Math.max(1e-6, l)), skip = null, since = 0, end = null;
  for (let k = 0; k < STEPS && !end; k++) {
    const d = add(mul(v, DT), [0, -g * DT * DT / 2, 0]); let t = 1, hit = null;
    for (const c of all) { const m = sub(c.p, p); if (dot(m, m) > (c.r + len(d) + 0.05) ** 2) continue; for (let i = 0; i < c.at.length; i++) { if ((c === host && k < 4) || (skip === c.parts[i] && since < 5)) continue; const h = ray(c.at[i], p, d, t); if (h) { t = h.t; hit = { b: c, i, n: h.n }; } } }
    const q = add(p, d, t), low = floor(q[0], q[2]), bed = sea !== null && sea > low ? sea : low;
    if (q[1] <= bed) { const f = Math.max(0, Math.min(1, (p[1] - bed) / Math.max(1e-6, p[1] - q[1]))); p = add(p, sub(q, p), f); pts.push(p); vs.push(len(v)); end = p; break; }
    v = add(v, [0, -g * DT * t, 0]); p = q; pts.push(p); vs.push(len(v)); since += 1;
    if (hit) { hits.push({ b: hit.b, i: hit.i, x: p, v }); if (hits.length > 3) { end = p; break; } const u = speedAt(hit.b, p), r = sub(v, u), into = dot(r, hit.n); v = add(u, sub(r, mul(hit.n, into)), 0.45); p = add(p, hit.n, 0.004); skip = hit.b.parts[hit.i]; since = 0; }
  }
  return { pts, v: vs, hits, end };
}

// ---- a pump: worked by whatever turns nearest it, a mill, a water wheel, a person walking a bar round. Each turn lifts so many
// litres to its mouth, and is as hard to make as that lift is work: nothing is had for nothing. Whoever set it up fits its stroke to
// what drives it, so that a light wind works it slowly and does not stand before it.
const LOSS = 0.7, SLOW = 0.25, EASY = 0.8, LEAST = 0.02;          // how much of the work is water's; 1/s at which the stroke is made shorter, and longer again; L/s that can be seen
/** where water stands under a place: the sea's own height, or in the ground, lower than the ground is and higher than the sea */
export const table = (floor, sea, x, z) => { const y = floor(x, z); return sea === null ? y - 3 : sea > y ? sea : y - Math.min(12, 1 + (y - sea) * 0.5); };
function pumps(P, S, h, things) {
  for (const [t, bodies] of things) t.design.streams.forEach((s, k) => {
    if (!s.pump) return; const id = t.id + ':' + k, w = S.pumps.get(id) || { k: 0.25, q: 0, lift: 0 }; S.pumps.set(id, w); let D = null, d = Infinity; for (const g of P.hinges) if (g.B?.thing === t.id && bodies.includes(g.B)) { const e = len(sub(g.at, s.a)); if (e < d) { d = e; D = g; } }
    if (!D) { w.q = 0; w.spin = 0; return; } const spin = Math.abs(spinOf(D)); if (S.tick % 20 === 0 || !w.lift) { const o = originOf(D.A), m = add(o, mv(D.A.R, s.a)); w.lift = Math.max(0.5, m[1] - table(P.floor, P.sea, m[0], m[2])); }
    if (!S.byHand) w.mean = (w.mean || 0) + (w.q - (w.mean || 0)) * Math.min(1, h / 60); w.k = Math.max(0.02, Math.min(1, w.k * (1 + h * (spin < SLOW ? -0.7 : spin > EASY ? 0.25 : 0)))); w.spin = spin; w.q += (s.q * w.k * spin / 6.2832 - w.q) * Math.min(1, h * 2); D.load = RHO / 1000 * P.here.g * w.lift * s.q * w.k / 6.2832 / LOSS;
  });
}

/** every stream of a place: looked for now and then, and pressed on what it lands on every step */
export function createStreams(P) {
  const S = { list: [], pumps: new Map(), tick: 0 }; let tick = 0;
  S.step = (h, things) => {
    S.tick = tick; if (tick % 600 === 0) for (const id of S.pumps.keys()) if (!things.some(([t]) => t.id === parseInt(id, 10))) S.pumps.delete(id);
    pumps(P, S, h, things);
    if (tick++ % TICKS === 0) { S.list = []; for (const [t, bodies] of things) t.design.streams.forEach((s, k) => { const q = s.pump ? S.pumps.get(t.id + ':' + k)?.q || 0 : s.q; if (q < LEAST) return; const w = wayOfWater(s, bodies, P.bodies, { g: P.here.g, floor: P.floor, sea: P.sea }); if (w) S.list.push({ ...w, q, id: t.id + ':' + k }); }); }
    for (const s of S.list) for (const c of s.hits) {
      if (!P.bodies.includes(c.b)) continue; const x = c.b.parts[c.i]; if (!x) continue;
      if (x.lit) { x.lit = false; P.events.push({ type: 'hiss', at: [...c.x], of: [x.of, null] }); } x.heat = 0; x.soaked = 20;
      if (c.b.asleep) continue; const F = mul(sub(c.v, speedAt(c.b, c.x)), RHO * s.q / 1000); if (dot(F, c.v) > 0) P.press(c.b, c.i, c.x, mul(F, h));
      c.b.poured = 0.5;
    }
  };
  return S;
}
