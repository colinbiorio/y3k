// cross.mjs: THE WAY FROM ONE STAR TO ANOTHER, as numbers. Pure. Between worlds a way takes light's own time (../space/flight.mjs);
// between stars that would be years, so it lasts as long as the making of what lies at its end (Colin, 25 December 2026), and
// this is the one place where the ship is faster than light is. Parsecs, seconds.
//
// Three parts: it draws away (what it leaves falls behind, faster and faster), it crosses (as far as the making has come), it comes in.
export const AWAY = 8, QUICK = 5, FOLDS = 20.8;
const len = (a) => Math.hypot(a[0], a[1], a[2]), run = (x, folds = FOLDS) => Math.expm1(folds * x) / Math.expm1(folds);
/** from p0 to p1; quick: what lies there is made already; under: begin out between the stars (taken up again); slow: it comes in
 *  over so many parsecs, through what is worth seeing on the way (../sights/); glide: from one place to another inside such a one */
export function createCross(p0, p1, { quick = false, under = false, glide = false, slow = 0 } = {}) {
  const d = [0, 1, 2].map((i) => p1[i] - p0[i]), l = len(d), L = Math.max(1e-9, l), R = glide ? 1.5 : quick ? QUICK : AWAY, edge = glide ? 0.002 * L : Math.min(0.02, 0.15 * L), last = Math.min(slow, 0.3 * L);
  return { p0: [...p0], L, way: l > 0 ? d.map((x) => x / L) : [1, 0, 0], R, quick, edge, last: last > edge ? last : edge, Rin: last > edge ? 13 : R, folds: last > edge ? 4 : FOLDS, over: glide ? 16 : quick ? 5 : 12, calm: glide ? 0.1 : 1, t: under ? R : 0, m: 0, in: 0, gone: 0, rest: L, part: under ? 'over' : 'away', v: under ? 1 : 0, age: 0 };
}
/** one step. made: 0..1, how far the making is; open: it may come in. Answers its part: 'away', 'over', 'in', 'there' */
export function stepCross(c, dt, made = 0, open = false) {
  c.age += dt;
  if (c.part === 'away') { c.t = Math.min(c.R, c.t + dt); c.gone = c.edge * run(c.t / c.R); c.v = Math.min(1, c.t / 1.6); if (c.t >= c.R) c.part = 'over'; }
  else if (c.part === 'over') {
    const to = made >= 1 && open ? 1 : Math.min(0.97, made * 0.97), most = dt / c.over; c.m = Math.min(1, c.m + Math.min(most, Math.max(0, to - c.m) * (1 - Math.exp(-1.2 * dt)) + (to === 1 ? most * 0.3 : 0)));
    const e = c.m * c.m * (3 - 2 * c.m); c.gone = c.edge + (c.L - c.edge - c.last) * e; c.v = 1; if (c.m >= 1) c.part = 'in';
  } else if (c.part === 'in') { c.in = Math.min(c.Rin, c.in + dt); c.v = Math.min(1, (c.Rin - c.in) / 1.6) * (c.last > c.edge ? Math.max(0, 1 - c.in / 2.5) : 1); if (c.in >= c.Rin) c.part = 'there'; }
  c.rest = c.part === 'in' || c.part === 'there' ? c.last * run(1 - c.in / c.Rin, c.folds) : c.L - c.gone; if (c.part === 'in' || c.part === 'there') c.gone = c.L - c.rest;
  return c.part;
}
export const crossAt = (c) => c.p0.map((x, i) => x + c.way[i] * c.gone);
