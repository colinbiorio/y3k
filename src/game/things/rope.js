// rope.js — A CORD (../../build.mjs "cord"): it holds two places no further apart than it is long, and does nothing else. It pulls
// and never pushes. From one part to another it is a swing's; to a stake in the ground or the sea's floor, a mooring; to a hand,
// a kite's line. Solved with the touches (physics.js), a push at a time. And the kite: a light flat thing that the wind meets at
// the slant its bridle and its tail hold it to, so that it is pressed up as well as away. Pure numbers.
import { add, cross, dot, len, mul, mv, placed, sub, tmv, unit } from './hull.js';

const SOFT = 0.15, GRIP = 320;                                  // how much of what it is over its length is mended a step; N a hand holds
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
/** is it taut, or about to be; and if it is, how hard it is to move along */
export function taut(k, h) {
  const d = sub(k.xb, k.xa), l = len(d); k.d = l; const v = dot(sub(k.B ? speed(k.B, k.xb) : [0, 0, 0], speed(k.A, k.xa)), d) / (l || 1); if (l < 1e-6 || l + v * h < k.l || (k.A.asleep && (!k.B || k.B.asleep))) { k.J = 0; return false; }
  k.n = mul(d, 1 / l); k.ra = sub(k.xa, k.A.p); k.rb = k.B ? sub(k.xb, k.B.p) : null; const give = (b, r) => { const c = cross(r, k.n); return b.im + dot(c, mv(b.W, c)); };
  k.m = 1 / (give(k.A, k.ra) + (k.B ? give(k.B, k.rb) : 0)); k.over = l > k.l ? Math.min(3, (l - k.l) * SOFT / h) : (l - k.l) / h; k.J = (k.J || 0) * 0.9; k.most = k.to === 'hand' ? GRIP * h : Infinity; k.J = Math.min(k.J, k.most); pull(k, k.J); return true;
}
const speed = (b, x) => add(b.v, cross(b.w, sub(x, b.p)));
function pull(k, J) { const p = mul(k.n, J); k.A.v = add(k.A.v, p, k.A.im); k.A.w = add(k.A.w, mv(k.A.W, cross(k.ra, p))); if (k.B) { k.B.v = add(k.B.v, p, -k.B.im); k.B.w = sub(k.B.w, mv(k.B.W, cross(k.rb, p))); } }
export function hold(k, mend) { const v = sub(k.B ? add(k.B.v, cross(k.B.w, k.rb)) : [0, 0, 0], add(k.A.v, cross(k.A.w, k.ra))), J = Math.max(0, Math.min(k.most, k.J + (dot(v, k.n) + (mend || k.over < 0 ? k.over : 0)) * k.m)), d = J - k.J; k.J = J; if (d) pull(k, d); }
export function bears(k, h, feel) { const F = mul(k.n, k.J / h); k.F = k.J / h; feel(k.A, k.ia, k.xa, F, null); if (k.B) feel(k.B, k.ib, k.xb, mul(F, -1), null); }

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
