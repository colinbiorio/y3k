// hinge.js — WHAT TURNS (../../build.mjs: a wheel, or a part "turning about" a line). Two bodies share one place and one line:
// they may turn about it, and nothing else. It is solved with the touches (physics.js), the same way: pushes, one after
// another, from the last step's answer. The bearing drags a little, so what spins comes to rest;
// and what it drives (a pump, stream.js) drags as much as its work asks, `load` in N·m.
import { add, cross, dot, inv, mul, mv, sub, unit } from './hull.js';

const SOFT = 0.2, DRY = 0.05;                                   // how much of an error is mended a step; a wooden bearing's drag, greased
const nil = () => [0, 0, 0];
/** `a`, `b`: the two parts' own numbers (uid), the one that holds and the one that turns; `at`, `way`: the place and the line, in the design */
export const hingeOf = (a, b, at, way, r, n) => ({ a, b, at, way, r, n, P: nil(), T: [0, 0], F: 0 });

/** which bodies it is between now, and where on each. Null when one of them is gone. */
export function hang(h, find) {
  const A = find(h.a), B = find(h.b); if (!A || !B || A.b === B.b) return null;
  if (h.A !== A.b || h.B !== B.b) { h.A = A.b; h.B = B.b; h.la = sub(h.at, A.b.came); h.lb = sub(h.at, B.b.came); }
  h.ia = A.i; h.ib = B.i; return h;
}
export function ready(h, dt) {
  const { A, B } = h, ra = mv(A.R, h.la), rb = mv(B.R, h.lb), x = mv(A.R, h.way), y = mv(B.R, h.way); h.ra = ra; h.rb = rb; h.x = x;
  const K = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let j = 0; j < 3; j++) { const e = [0, 0, 0]; e[j] = 1; const v = add(add(mul(e, A.im + B.im), cross(mv(A.W, cross(ra, e)), ra)), cross(mv(B.W, cross(rb, e)), rb)); for (let i = 0; i < 3; i++) K[i * 3 + j] = v[i]; }
  h.K = inv(K); h.off = mul(sub(add(B.p, rb), add(A.p, ra)), SOFT / dt);
  const t1 = unit(cross(x, Math.abs(x[0]) < 0.6 ? [1, 0, 0] : [0, 0, 1])), t2 = cross(x, t1), e = cross(x, y); h.t = [t1, t2]; h.lean = [dot(e, t1) * SOFT / dt, dot(e, t2) * SOFT / dt];
  h.k = h.t.map((t) => 1 / (dot(t, mv(A.W, t)) + dot(t, mv(B.W, t)))); h.kx = 1 / (dot(x, mv(A.W, x)) + dot(x, mv(B.W, x))); h.spin = 0;
  h.dt = dt; give(h, h.P); twist(h, add(mul(t1, h.T[0]), t2, h.T[1]));
}
function give({ A, B, ra, rb }, J) { A.v = add(A.v, J, -A.im); A.w = sub(A.w, mv(A.W, cross(ra, J))); B.v = add(B.v, J, B.im); B.w = add(B.w, mv(B.W, cross(rb, J))); }
function twist({ A, B }, J) { A.w = sub(A.w, mv(A.W, J)); B.w = add(B.w, mv(B.W, J)); }
export function turn(h, mend) {
  const { A, B } = h; let w = sub(B.w, A.w);
  for (let i = 0; i < 2; i++) { const j = -(dot(w, h.t[i]) + (mend ? h.lean[i] : 0)) * h.k[i]; h.T[i] += j; twist(h, mul(h.t[i], j)); w = sub(B.w, A.w); }
  // (`go`, `grip`: a door that a hand moves, home.js: how fast it is to turn, 1/s, and with how many N·m at most)
  const most = DRY / (h.fine || 1) * h.r * Math.hypot(...h.P) + ((h.load || 0) + (h.grip || 0)) * h.dt, j = Math.max(-most, Math.min(most, h.spin - (dot(w, h.x) - (h.go || 0)) * h.kx)) - h.spin; h.rate = dot(w, h.x); h.spin += j; twist(h, mul(h.x, j));
  let v = sub(add(B.v, cross(B.w, h.rb)), add(A.v, cross(A.w, h.ra))); if (mend) v = add(v, h.off);
  const J = mul(mv(h.K, v), -1); h.P = add(h.P, J); give(h, J);
}
/** what it asked of each of the two, as forces at its place (physics.js feel) */
export function asked(h, dt, feel) { const F = mul(h.P, 1 / dt); h.F = Math.hypot(...F); const T = mul(add(add(mul(h.t[0], h.T[0]), h.t[1], h.T[1]), h.x, h.spin), 1 / dt); feel(h.A, h.ia, add(h.A.p, h.ra), mul(F, -1), mul(T, -1)); feel(h.B, h.ib, add(h.B.p, h.rb), F, T); }
/** how fast it turns, 1/s */
export const spinOf = (h) => dot(sub(h.B.w, h.A.w), mv(h.A.R, h.way));
