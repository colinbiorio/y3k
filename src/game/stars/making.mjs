// making.mjs: A SYSTEM FORMING. Pure, and all of it from one number (`seed`), so whoever runs it sees the same thing happen.
//
// The disc round a young star, as a few hundred rings of dust: rock near in, ice as well past the line where water freezes. The
// rings gather, what comes too near something larger is taken by it or thrown wide, a core that grows large while there is still gas
// takes gas, and what is left goes on colliding until everything stands clear of its neighbours. It is the usual story of how worlds
// form (oligarchic growth, core accretion, giant impacts), with its sums made short: no orbit is followed, only its size and shape.
//
// Lengths are in the star's own measure: 1 is where a world is as warm as the Earth. So a system half made for one star can be
// finished for another (Colin, 25 December 2026: a course changed "saves the work for the next star").
export const SNOW = 2.7, STEPS = 900, GAS_GONE = 420;
export function dice(seed) { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.at = () => s; return f; }
const hill = (a, m) => a * Math.cbrt(Math.max(0, m) / 3 / 332946);

/** a disc, before anything has gathered. Each ring: { a, e, m (the Earth's masses), w (how much of it is ice), g (gas), n (what it has taken) } */
export function disc(seed) {
  const d = dice(seed), heavy = Math.exp((d() + d() + d() - 1.5) * 1.1), N = 280, IN = 0.05 + 0.12 * d() * d(), OUT = 22 + 22 * d(), list = [], k = Math.log(OUT / IN) / N;
  for (let i = 0; i < N; i++) { const a = IN * Math.exp(k * (i + 0.2 + 0.6 * d())), ice = a > SNOW * (0.92 + 0.16 * d()), m = heavy * 5.2 * Math.sqrt(a) * k * (ice ? 3.6 : 1) * Math.exp(-a / 34) * (0.5 + d()); list.push({ a, e: 0.01 * d(), m, w: ice ? 0.5 + 0.2 * d() : a > 1.6 ? 0.002 * d() : 0.0003 * d(), g: 0, n: 1 }); }
  return { v: 1, seed: seed >>> 0, s: d.at(), t: 0, gas: 1, greed: 0.3 + 0.9 * d(), list };
}
/** one step further. Answers false once it is done */
export function step(D) {
  if (D.t >= STEPS) return false; const d = dice(1); D.t++; let s = D.s; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; void d;
  D.gas = Math.max(0, 1 - D.t / GAS_GONE); const L = D.list, late = D.t > GAS_GONE;
  for (const b of L) {
    b.e *= late ? 0.9996 : 0.985;                                               // the gas rounds an orbit; without it, little does
    if (D.gas > 0) {
      const core = b.m - b.g;
      if (core > 7 && b.a > 0.8) b.g += Math.min(b.m * 0.045 * D.greed, 5) * D.gas * (b.m > 260 ? 0.25 : 1);        // it takes gas, and the more it has the more it takes
      else if (core > 1.8 && b.g < core * 0.04) b.g += core * 0.0006;
      b.m = core + b.g; if (b.m > 0.8 && b.m < 25) b.a *= 1 - 0.00042 * Math.min(6, b.m) * D.gas; // and draws it inward while it is small
      if (b.a < 0.03) b.a = 0.03;
    }
  }
  L.sort((p, q) => p.a - q.a);
  for (let i = 0; i < L.length - 1; i++) {
    const p = L[i], q = L[i + 1], near = (late ? 5.2 + 4.2 * (D.t - GAS_GONE) / (STEPS - GAS_GONE) : 3.4) * hill((p.a + q.a) / 2, p.m + q.m) + (p.a * p.e + q.a * q.e) * 0.9; if (q.a - p.a > near) continue;
    const big = p.m > q.m ? p : q, small = big === p ? q : p;
    if (r() < (late ? 0.16 : 0.34)) {
      const thrown = big.m > 60 && r() < 0.35 && small.m < big.m * 0.3;               // a giant throws away much of what it does not take
      if (!thrown) { const m = p.m + q.m; big.a = (p.a * p.m + q.a * q.m) / m; big.e = Math.abs(p.e * p.m - q.e * q.m) / m; big.w = (p.w * (p.m - p.g) + q.w * (q.m - q.g)) / Math.max(1e-9, m - p.g - q.g); big.g = p.g + q.g; big.n += small.n > 4 ? small.n : 1; big.m = m; if (late && small.m > big.m * 0.05) big.hit = (big.hit || 0) + 1; }
      L.splice(L.indexOf(small), 1); i--;
    } else { small.e = Math.min(0.7, small.e + 0.02 + 0.05 * r()); big.e = Math.min(0.5, big.e + 0.02 * small.m / big.m); }
  }
  D.s = s; if (D.t === STEPS) D.list = L.filter((b) => b.m > 0.02).slice(0, 40); return D.t < STEPS;
}
export function finish(D) { while (step(D)); return D; }
