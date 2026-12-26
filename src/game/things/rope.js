// rope.js — A CORD (../../build.mjs "cord"): it holds two places no further apart than it is long, and does nothing else. It pulls
// and never pushes. From one part to another it is a swing's; to a stake in the ground or the sea's floor, a mooring; to a hand,
// a kite's line. Solved with the touches (physics.js), a push at a time. And the kite: a light flat thing that the wind meets at
// the slant its bridle and its tail hold it to, so that it is pressed up as well as away. Pure numbers.
import { add, cross, dot, len, mul, mv, placed, sub, tmv, unit } from './hull.js';
import { eased, urge } from './gear.js';

const SOFT = 0.15, GRIP = 320, HAUL = 420, DRAWS = 130;                                  // how much of what it is over its length is mended a step; N a hand holds, and a person hauls over a pulley, or draws a gate with
export const PAY = 2.2, REEL = 1.4;                             // m/s a kite's line runs out, and is drawn in

/** the two pieces a cord is made fast to: the nearest to each end, and not two that are joined already */
export function madeFast(c, at, of) {
  const near = (x, not) => { let best = -1, d = Infinity; at.forEach((o, i) => { if (not !== undefined && of(i) === not) return; const k = gap(o, x); if (k < d) { d = k; best = i; } }); return [best, d]; };
  const [i, di] = near(c.a); if (!c.b) return [i, -1]; const [j, dj] = near(c.b); if (of(i) !== of(j)) return [i, j];
  // both nearest to one thing: the end that is further from it belongs to another, if there is one by it
  const [i2, e] = near(c.a, of(j)), [j2, f] = near(c.b, of(i)); if (e - di <= f - dj && e < 0.5) return [i2, j]; return f < 0.5 ? [i, j2] : [i, j];
}
const gap = (o, x) => { const l = tmv(o.m, sub(x, o.p)); if (o.ball) return Math.max(0, len(l) - o.r); let d = 0; const n = o.verts?.length ? 3 : 0; for (let k = 0; k < n; k++) { let lo = Infinity, hi = -Infinity; for (const v of o.verts) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } d += Math.max(lo - l[k], 0, l[k] - hi) ** 2; } return Math.sqrt(d); };
/** what `madeFast` asks of a piece: where it is, how it is turned, its corners */
export const lies = (x) => ({ ...placed(x.hull, x.p, x.q), verts: x.hull.verts, ball: x.hull.ball, r: x.hull.r });

/** where a cord goes from and to now, or null when an end of it is gone. `hand`: where the hand is, if it holds it */
export function ends(k, find, hand) {
  const A = find(k.ua); if (!A) return null; k.A = A.b; k.ia = A.i; k.xa = add(A.b.p, mv(A.b.R, sub(k.a, A.b.came)));
  if (k.to === 'hand') { if (!hand) return null; k.B = null; k.xb = hand; } else if (k.to === 'ground') { k.B = null; k.xb = k.g; } else { const B = find(k.ub); if (!B) return null; k.B = B.b; k.ib = B.i; k.xb = add(B.b.p, mv(B.b.R, sub(k.b, B.b.came))); }
  return k;
}
// ---- a cord that runs: over pulleys, and onto a drum that turns. It pulls as hard all along it, so that a pulley is borne down on from both
// sides, and one that rides on the load halves what is to be pulled. What a drum winds in is as much shorter as its rim has gone round.
export function runs(k, find, hand) {
  if (!ends(k, find, hand)) return null; const at = (v) => { const B = find(v.u); if (!B) return null; v.b = B.b; v.i = B.i; return add(B.b.p, mv(B.b.R, sub(v.x, B.b.came))); };
  k.pts = [{ b: k.A, i: k.ia, x: k.xa }]; for (const v of k.via || []) { const x = at(v); if (x) k.pts.push({ b: v.b, i: v.i, x, v }); } k.pts.push({ b: k.B, i: k.ib, x: k.xb });
  k.legs = k.pts.slice(1).map((p, i) => { const d = sub(p.x, k.pts[i].x), l = len(d) || 1e-6; return { u: mul(d, 1 / l), l }; }); k.d = k.legs.reduce((n, l) => n + l.l, 0); if (k.drum) k.drum.w = mv(k.B.R, k.drum.way); return k;
}
// whoever hauls on it walks on while it comes, as fast as it comes: 1/s for what they are ahead of it, m/s at most
const hauls = (k) => (k.to === 'hand' && !k.kite ? Math.max(0, Math.min(1.6, (k.d - k.l) * 4)) : 0);
function tight(k, h) {
  const by = new Map(), n = k.pts.length; k.pts.forEach((p, i) => { p.g = sub(i ? k.legs[i - 1].u : [0, 0, 0], i < n - 1 ? k.legs[i].u : [0, 0, 0]); if (!p.b) return; const o = by.get(p.b) || { b: p.b, lin: [0, 0, 0], ang: [0, 0, 0] }; o.lin = add(o.lin, p.g); o.ang = add(o.ang, cross(sub(p.x, p.b.p), p.g)); by.set(p.b, o); });
  k.on = [...by.values()]; k.haul = hauls(k); const R = k.drum ? k.drum.s * k.drum.r : 0; let v = k.haul + (R ? R * dot(k.B.w, k.drum.w) : 0), m = R ? R * R * eased(k.B, k.drum.w) : 0; for (const o of k.on) { v += dot(o.lin, o.b.v) + dot(o.ang, o.b.w); m += o.b.im * dot(o.lin, o.lin) + dot(o.ang, mv(o.b.W, o.ang)); }
  if (m < 1e-9 || k.d + v * h < k.l || k.on.every((o) => o.b.asleep)) { k.J = 0; return false; }
  k.m = 1 / m; k.over = k.d > k.l ? Math.min(3, (k.d - k.l) * SOFT / h) : (k.d - k.l) / h; k.most = k.to === 'hand' ? HAUL * h : Infinity; k.J = Math.min((k.J || 0) * 0.9, k.most); tug(k, k.J); return true;
}
function tug(k, J) { for (const o of k.on) { o.b.v = add(o.b.v, o.lin, -J * o.b.im); o.b.w = add(o.b.w, mv(o.b.W, o.ang), -J); } if (k.drum) urge(k.B, k.drum.w, -J * k.drum.s * k.drum.r); }
/** after a step: what a drum has wound in or let out, and the wheels it runs over, taken round with it */
export function wound(k, h) {
  if (k.drum && !k.B.asleep) { const in0 = dot(k.B.w, k.drum.w) * k.drum.s * k.drum.r * h; const low = k.d - k.legs[0].l + (k.pts[1]?.v?.r || k.drum.r) + 0.12; k.l = Math.max(Math.min(k.l, low), in0 < 0 ? Math.max(k.l, Math.min(k.l - in0, k.d + 0.3)) : k.l - in0); }
  if (k.J > 0) k.pts.forEach((p, i) => { const v = p.v; if (!v?.axle || !v.r || p.b.asleep) return; const x = mv(p.b.R, v.axle), a = k.legs[i - 1].u, b = k.legs[i].u, e = unit(sub(a, b)), t = unit(add(a, b)); let go = 0; for (let q = 0; q < i; q++) { const o = k.pts[q], w = o.b ? speed(o.b, o.x) : [0, 0, 0]; go += dot(w, q ? sub(k.legs[q].u, k.legs[q - 1].u) : k.legs[0].u); } go -= dot(speed(p.b, p.x), a); const f = dot(cross(e, t), x), w = go * f / v.r - dot(p.b.w, x); p.b.w = add(p.b.w, x, w * Math.min(1, h * 25)); });
}
/** the way it lies, to be drawn: round the rim of each wheel, and onto its drum */
export function lie(k) {
  const out = [k.pts[0].x], ring = (c, r, a, b) => { const f = unit(add(a, b)); for (const n of [a, f, b]) out.push(add(c, n, r)); }, last = k.pts.length - 1;
  k.pts.forEach((p, i) => { if (!i) return; const u = k.legs[i - 1].u; if (i === last) { if (k.drum) { const w = k.drum.w, n = mul(cross(w, mul(u, -1)), k.drum.s), m = mul(u, 1); out.push(add(p.x, n, k.drum.r + 0.012), add(p.x, unit(add(n, m)), k.drum.r + 0.012), add(p.x, m, k.drum.r + 0.012), add(p.x, n, -k.drum.r - 0.012)); } else out.push(p.x); return; }
    const v = k.legs[i].u, e = sub(u, v), side = len(e) < 1e-3 ? [0, 1, 0] : unit(e), square = (q) => unit(sub(side, mul(q, dot(side, q)))); ring(p.x, (p.v.r || 0) + 0.012, square(u), square(v)); }); return out;
}

/** is it taut, or about to be; and if it is, how hard it is to move along */
export function taut(k, h) {
  if (k.pts) return tight(k, h);
  const d = sub(k.xb, k.xa), l = len(d); k.d = l; k.haul = hauls(k); const v = k.haul + dot(sub(k.B ? speed(k.B, k.xb) : [0, 0, 0], speed(k.A, k.xa)), d) / (l || 1); if (l < 1e-6 || l + v * h < k.l || (k.A.asleep && (!k.B || k.B.asleep))) { k.J = 0; return false; }
  k.n = mul(d, 1 / l); k.ra = sub(k.xa, k.A.p); k.rb = k.B ? sub(k.xb, k.B.p) : null; const give = (b, r) => { const c = cross(r, k.n); return b.im + dot(c, mv(b.W, c)); };
  k.m = 1 / (give(k.A, k.ra) + (k.B ? give(k.B, k.rb) : 0)); k.over = l > k.l ? Math.min(3, (l - k.l) * SOFT / h) : (l - k.l) / h; k.J = (k.J || 0) * 0.9; k.most = k.to === 'hand' ? (k.kite ? GRIP : DRAWS) * h : Infinity; k.J = Math.min(k.J, k.most); pull(k, k.J); return true;
}
const speed = (b, x) => add(b.v, cross(b.w, sub(x, b.p)));
function pull(k, J) { const p = mul(k.n, J); k.A.v = add(k.A.v, p, k.A.im); k.A.w = add(k.A.w, mv(k.A.W, cross(k.ra, p))); if (k.B) { k.B.v = add(k.B.v, p, -k.B.im); k.B.w = sub(k.B.w, mv(k.B.W, cross(k.rb, p))); } }
export function hold(k, mend) { if (k.pts) { let v = (mend || k.over < 0 ? k.over : 0) + k.haul + (k.drum ? k.drum.s * k.drum.r * dot(k.B.w, k.drum.w) : 0); for (const o of k.on) v += dot(o.lin, o.b.v) + dot(o.ang, o.b.w); const J = Math.max(0, Math.min(k.most, k.J + v * k.m)), d = J - k.J; k.J = J; if (d) tug(k, d); return; } const v = sub(k.B ? add(k.B.v, cross(k.B.w, k.rb)) : [0, 0, 0], add(k.A.v, cross(k.A.w, k.ra))), J = Math.max(0, Math.min(k.most, k.J + (dot(v, k.n) + k.haul + (mend || k.over < 0 ? k.over : 0)) * k.m)), d = J - k.J; k.J = J; if (d) pull(k, d); }
export function bears(k, h, feel) { if (k.pts) { k.F = k.J / h; for (const p of k.pts) if (p.b) feel(p.b, p.i, p.x, mul(p.g, -k.F), null); return; } const F = mul(k.n, k.J / h); k.F = k.J / h; feel(k.A, k.ia, k.xa, F, null); if (k.B) feel(k.B, k.ib, k.xb, mul(F, -1), null); }

// ---- the kite
const LIFT = 3.2, MOST = 1.25, SLANT = 24 * Math.PI / 180;       // how a slanted face is pressed, at most; how it is slung
/** wind over open ground is stronger higher up */
export const aloft = (wind, high) => mul(wind, Math.max(1, Math.min(1.6, (Math.max(3, high) / 3) ** (1 / 7))));
/** a kite in the wind: `face` { k: the way its cloth is thin, A }, `time` for the wandering of it */
export function fly(b, wind, air, h, high, time) {
  const w = aloft(wind, high), v = sub(w, b.v), s = len(v); if (s < 0.3) return; const u = mul(v, 1 / s), up0 = mv(b.R, [0, 1, 0]); let cloth = 0, n0 = [0, 0, 0];
  b.parts.forEach((x, i) => { if (!x.broad) return; const o = b.at[i], c = [o.m[x.broad.k], o.m[3 + x.broad.k], o.m[6 + x.broad.k]], n = dot(c, v) < 0 ? mul(c, -1) : c, away = (x.away ??= dot(c, v) < 0 ? -1 : 1), a = dot(n, u), F = mul(n, 0.5 * air * x.broad.A * s * s * Math.min(MOST, LIFT * a)); b.v = add(b.v, F, b.im * h); cloth += x.broad.A; n0 = add(n0, c, x.broad.A * away); });
  if (!cloth) return; b.v = add(b.v, mul(u, 0.5 * air * 0.05 * cloth * s * s), b.im * h);
  // slung: its face a little toward the wind, its head up; the tail and the bridle bring it back to that, and it wanders a little
  const lean = 0.13 * Math.sin(time * 0.61 + b.id) * Math.sin(time * 0.23), side = unit(cross(u, [0, 1, 0])), rise = unit(cross(side, u)), top = add(mul(rise, Math.cos(lean)), side, Math.sin(lean)), want = unit(add(mul(u, Math.sin(SLANT)), top, Math.cos(SLANT))), head = unit(sub(top, mul(want, dot(top, want))));
  const e = add(cross(unit(n0), want), cross(up0, head)), k = Math.min(6, s) * 1.1, to = mul(e, k); b.w = add(b.w, sub(to, b.w), Math.min(1, h * k * 2.5));
}
