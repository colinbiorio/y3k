// world.js — THE CITY TO A BODY: world.js's answers, given from plan.js. What may be built or flown elsewhere is not built here.
import { createWorld, BODY } from '../world.js';
import { RIVER, landAt, toCity, toWorld, solveCity, lineTo, inRock, near } from './plan.js';

export function createCityWorld() {
  const w = createWorld(), plain = w.solve;
  const ground = {
    height: (x, z) => landAt(toCity(x, z)[0]), floor: (x, z) => Math.max(RIVER.level, landAt(toCity(x, z)[0])), depth: (x, z) => Math.max(0, RIVER.level - landAt(toCity(x, z)[0])),
    step: (from, to) => to, wall: () => null, flats: [],
    clear(from, to) { const [a0, c0] = toCity(from[0], from[2]), [a1, c1] = toCity(to[0], to[2]), d = [a1 - a0, to[1] - from[1], c1 - c0], len = Math.hypot(...d); if (len < 1e-4) return 1; const h = lineTo([a0, from[1], c0], d, len + 0.3, { soft: 0.12 }); return h >= len ? 1 : Math.max(0, (h - 0.1) / len); },
  };
  void plain;
  return Object.assign(w, {
    ground, city: true,
    solve(s) { const land = solveCity(s), [a] = toCity(s.p[0], s.p[2]), deep = land < RIVER.level; s.on = null; s.climb = null; s.swim = deep; s.depth = deep ? RIVER.level - landAt(a) : 0; return deep ? RIVER.level : land; },
    eye: (from, to) => ground.clear(from, to),
    inside: () => null, sunAt: () => 1, built: () => false, within: () => false,
    solid: (p) => { const [a, c] = toCity(p[0], p[2]); return inRock(a, p[1], c, 0.02); },
    // the nearest wall to run along: the temple's have plenty
    wall(p) { const [a, c] = toCity(p[0], p[2]); let best = null; for (const b of near(a, c).boxes) { if (p[1] + 1 > b.y1 || p[1] < b.y0 - 0.2 || b.y1 - b.y0 < 3) continue; const cx = Math.max(b.x0, Math.min(a, b.x1)), cz = Math.max(b.z0, Math.min(c, b.z1)), da = a - cx, dc = c - cz, d = Math.hypot(da, dc); if (d > 1e-6 && d < BODY.rad + 0.7 && (!best || d < best.d) && (Math.abs(da) < 1e-6 || Math.abs(dc) < 1e-6)) { const [nx, nz] = toWorld(da / d, dc / d); best = { n: [nx, nz], d }; } } return best; },
    wet: () => false,
    site: () => ({ did: 'blocked', b: { kind: 'temple' }, at: null }),
  });
}
