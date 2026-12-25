// cross.mjs: THE WAY FROM ONE STAR TO ANOTHER, as numbers. Pure. Between worlds a way takes light's own time (../space/flight.mjs);
// between stars that would be years, so it lasts as long as the making of what lies at its end (Colin, 25 December 2026), and
// this is the one place where the ship is faster than light is. Parsecs, seconds.
//
// Three parts: it draws away (what it leaves falls behind, faster and faster), it crosses (as far as the making has come), it comes in.
export const AWAY = 8, QUICK = 5, FOLDS = 20.8;
const len = (a) => Math.hypot(a[0], a[1], a[2]), run = (x) => Math.expm1(FOLDS * x) / Math.expm1(FOLDS);
/** from p0 to p1; quick: what lies there is made already; under: begin out between the stars (taken up again) */
export function createCross(p0, p1, { quick = false, under = false } = {}) {
  const d = [0, 1, 2].map((i) => p1[i] - p0[i]), l = len(d), L = Math.max(1e-9, l), R = quick ? QUICK : AWAY;
  return { p0: [...p0], L, way: l > 0 ? d.map((x) => x / L) : [1, 0, 0], R, quick, edge: Math.min(0.02, 0.15 * L), t: under ? R : 0, m: 0, in: 0, gone: 0, rest: L, part: under ? 'over' : 'away', v: under ? 1 : 0, age: 0 };
}
/** one step. made: 0..1, how far the making is; open: it may come in. Answers its part: 'away', 'over', 'in', 'there' */
export function stepCross(c, dt, made = 0, open = false) {
  c.age += dt;
  if (c.part === 'away') { c.t = Math.min(c.R, c.t + dt); c.gone = c.edge * run(c.t / c.R); c.v = Math.min(1, c.t / 1.6); if (c.t >= c.R) c.part = 'over'; }
  else if (c.part === 'over') {
    const to = made >= 1 && open ? 1 : Math.min(0.97, made * 0.97), most = dt / (c.quick ? 5 : 12); c.m = Math.min(1, c.m + Math.min(most, Math.max(0, to - c.m) * (1 - Math.exp(-1.2 * dt)) + (to === 1 ? most * 0.3 : 0)));
    const e = c.m * c.m * (3 - 2 * c.m); c.gone = c.edge + (c.L - 2 * c.edge) * e; c.v = 1; if (c.m >= 1) c.part = 'in';
  } else if (c.part === 'in') { c.in = Math.min(c.R, c.in + dt); c.v = Math.min(1, (c.R - c.in) / 1.6); if (c.in >= c.R) c.part = 'there'; }
  c.rest = c.part === 'in' || c.part === 'there' ? c.edge * run(1 - c.in / c.R) : c.L - c.gone; if (c.part === 'in' || c.part === 'there') c.gone = c.L - c.rest;
  return c.part;
}
export const crossAt = (c) => c.p0.map((x, i) => x + c.way[i] * c.gone);
