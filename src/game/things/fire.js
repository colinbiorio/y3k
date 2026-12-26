// fire.js — WHAT BURNS (physics.js). A piece catches when enough heat has come to it for what it is and how thin (../../build.mjs
// MATTER `burn`), and fire then eats into it by its stuff's own rate: weight, room and strength go with it, and at last the piece.
// A log by itself goes out; three close together keep one another alight, and what is over a flame catches long before what
// is beside it. A flame a thing was built with (a lantern's, a hearth's) is kept: it does not light what is joined in that same
// thing, until fire is carried to it. Water puts it out. Ice and snow go to water by the same heat. Four times a second; kW/m², kJ/m², metres. Pure numbers.
import { MATTER } from '../../build.mjs';
import { add, mv, nearest } from './hull.js';

export const TICK = 0.25, GONE = 0.86; const CANDLE = 0.04;   // wax burns by its wick: slowly, and by itself
const HEAT = 13000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), frail = (x) => MATTER[x.of].burn[1] <= 150;
/** how much heat a burning piece gives (kW), and how high its flames stand (m; Heskestad's) */
export const poured = (x) => 3.5 * x.v / Math.max(0.004, x.thin * (1 - x.burnt)) * MATTER[x.of].burn[0] / 60000 * MATTER[x.of].rho * HEAT * (x.draw || (x.of === 'wax' ? CANDLE : 1));
export const flameOf = (kw) => clamp(0.23 * kw ** 0.4, 0.06, 6);
/** the lowest and lightest of what can burn in some bodies: where a fire is lit */
export function tinder(bodies) { let best = null, m = Infinity; for (const b of bodies) b.parts.forEach((x, i) => { const B = MATTER[x.of].burn; if (!B) return; const c = B[1] * clamp(x.thin / 0.02, 0.15, 1) * (1 + Math.max(0, b.at[i].p[1] - b.lo)); if (c < m) { m = c; best = { b, i, x }; } }); return best; }
export function light(x) { if (!MATTER[x.of].burn || x.soaked > 0) return false; x.lit = true; x.heat = Math.max(x.heat, 1); return true; }

/** the places of a piece its flames stand on: along a long one, over the breadth of a wide one; in its own frame */
export function hearths(x) {
  if (x.spots) return x.spots; if (x.hull.ball) return (x.spots = [[0, 0, 0]]);
  const w = [0, 1, 2].map((k) => { const l = x.hull.verts.map((v) => v[k]); return [Math.min(...l), Math.max(...l)]; }), n = w.map(([a, b]) => clamp(Math.round((b - a) / 0.8), 1, 4)), at = ([a, b], i, m) => a + (b - a) * (i + 0.5) / m, out = [];
  while (n[0] * n[1] * n[2] > 16) n[n.indexOf(Math.max(...n))] -= 1; for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) out.push([at(w[0], i, n[0]), at(w[1], j, n[1]), at(w[2], k, n[2])]); return (x.spots = out);
}
/** a tick of it. `near`: heat from elsewhere, [{ p, r, kw }]. Says which bodies are lighter now, and which pieces are gone */
export function burnt(bodies, near, dt, events, breath = true) {
  // no flame where there is no air to feed it
  if (!breath) for (const b of bodies) b.parts.forEach((x, i) => { if (x.lit) { x.lit = false; x.heat = 0; events.push({ type: 'out', at: [...b.at[i].p], of: [x.of, null] }); } });
  const hot = [], out = { less: new Set(), gone: [], kw: 0, lit: 0 };
  for (const b of bodies) b.parts.forEach((x, i) => { if (x.soaked > 0) x.soaked -= dt; if (!x.lit) return; const o = b.at[i], kw = poured(x), at = hearths(x).map((q) => add(o.p, mv(o.m, q))); out.kw += kw; out.lit += 1; hot.push({ x, of: b.thing, kw: kw / at.length, fl: flameOf(kw / Math.sqrt(at.length)), t: x.thin / 2 * (1 - x.burnt), at }); });
  if (!hot.length && !near.length) return out;
  // (each body is asked only of the flames that could reach it: a village has a hundred hearths, and none warms the next house)
  const spread = hot.map((h) => { const at = h.at[0]; return { h, at, r: h.fl + 1.2 + Math.max(0, ...h.at.map((p) => Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]))) }; });
  for (const b of bodies) {
    const by = []; for (const s of spread) { const x = s.at[0] - b.p[0], y = s.at[1] - b.p[1], z = s.at[2] - b.p[2], r = b.r + s.r; if (x * x + y * y + z * z < r * r) by.push(s.h); }
    if (!by.length && !b.parts.some((x) => x.heat > 0 || x.lit) && !near.some((n) => Math.hypot(n.p[0] - b.p[0], n.p[1] - b.p[1], n.p[2] - b.p[2]) < b.r + n.r + 1)) continue;
    b.parts.forEach((x, i) => {
      const M = MATTER[x.of], B = M.burn; if (!B && !M.melts) return; const o = b.at[i]; let flux = 0;
      for (const h of by) {
        if (h.x === x || (h.x.tame && h.of === b.thing && !x.lit && !x.loose)) continue; let most = 0;
        for (const p of h.at) {
          if (Math.hypot(p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]) > o.r + h.fl + 1.2) continue; const c = nearest(o, p), d = Math.max(0, c.d - h.t), dy = c.p[1] - p[1], dh = Math.hypot(c.p[0] - p[0], c.p[2] - p[2]);
          let f = 45 * Math.exp(-d / 0.3) * Math.min(1, 0.25 + h.kw / 25); if (dy > 0 && dy < h.fl + 0.3 && dh < 0.15 + h.t + dy * 0.25) f += 55 * (1 - dy / (h.fl + 0.3)); most = Math.max(most, f);
        }
        flux += most; if (flux > 110) break;
      }
      for (const n of near) { const c = nearest(o, n.p); if (c.d < n.r) flux += n.kw * (1 - Math.max(0, c.d) / n.r * 0.5); } flux = Math.min(flux, 110);
      let k = Math.max(x.burnt, x.eaten || 0);
      if (M.melts) k += flux / (334 * M.rho) / (x.thin / 2) * dt;
      else {
        const own = x.lit ? (frail(x) || x.of === 'wax' ? 24 : x.thin * (1 - x.burnt) < 0.03 ? 17 : 9) : 0, loss = x.lit ? 15 : 10 * Math.min(1, x.heat + 0.3); if (!x.lit && !flux && !x.heat) return;
        x.heat = clamp(x.heat + (flux + own - loss) / (B[1] * clamp(x.thin / 0.02, 0.15, 1)) * dt, 0, 1.3);
        if (breath && !x.lit && x.heat >= 1 && !(x.soaked > 0)) { x.lit = true; events.push({ type: 'caught', at: [...o.p], of: [x.of, null] }); } else if (x.lit && x.heat < 0.4) { x.lit = false; events.push({ type: 'out', at: [...o.p], of: [x.of, null] }); }
        if (!x.lit) return; x.draw = (x.of === 'wax' ? CANDLE : 0.5) + Math.min(2, flux / 40); k += B[0] / 60000 * x.draw / (x.thin / 2) * dt;
      }
      x.eaten = k; if (x.eaten >= GONE) { out.gone.push({ b, i, x }); return; } if (x.eaten - x.burnt > 0.02) out.less.add(b);
    });
  }
  return out;
}
