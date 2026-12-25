// world.js — THE CITY TO A BODY: world.js's answers, given from plan.js. What may be built or flown elsewhere is not built here.
import { createWorld, BODY } from '../world.js';
import { landAt, waterAt, toCity, toWorld, solveCity, lineTo, inRock, near } from './plan.js';
import './town.js';          // (its houses stand in the way too)

export function createCityWorld() {
  const w = createWorld(), plain = w.solve;
  const ground = {
    height: (x, z) => landAt(...toCity(x, z)), floor: (x, z) => { const q = toCity(x, z); return Math.max(waterAt(...q), landAt(...q)); }, depth: (x, z) => { const q = toCity(x, z); return Math.max(0, waterAt(...q) - landAt(...q)); },
    step: (from, to) => to, wall: () => null, flats: [],
    clear(from, to) { const [a0, c0] = toCity(from[0], from[2]), [a1, c1] = toCity(to[0], to[2]), d = [a1 - a0, to[1] - from[1], c1 - c0], len = Math.hypot(...d); if (len < 1e-4) return 1; const h = lineTo([a0, from[1], c0], d, len + 0.3, { soft: 0.12 }); return h >= len ? 1 : Math.max(0, (h - 0.1) / len); },
  };
  void plain;
  return Object.assign(w, {
    ground, city: true,
    // `raft(a, y, c)`: what floats or lies there that can be stood on, or stands in the way (geru-life.js; gods.js puts it here)
    raft: null, water: (x, z) => Math.min(0, ground.floor(x, z)),
    solve(s) { let land = solveCity(s), q = toCity(s.p[0], s.p[2]); const on = w.raft?.(q[0], s.p[1], q[1]); if (on?.out) { [s.p[0], s.p[2]] = toWorld(...on.out); land = solveCity(s); q = toCity(s.p[0], s.p[2]); } else if (on && on.floor > land) land = on.floor; const water = waterAt(...q), deep = land < water; s.on = null; s.climb = null; s.swim = deep; s.depth = deep ? water - landAt(...q) : 0; return deep ? water : land; },
    eye: (from, to) => ground.clear(from, to),
    inside: () => null, sunAt: () => 1, built: () => false, within: () => false,
    solid: (p) => { const [a, c] = toCity(p[0], p[2]); return inRock(a, p[1], c, 0.02); },
    // the nearest wall to run along: the temple's have plenty
    wall(p) { const [a, c] = toCity(p[0], p[2]); let best = null; for (const b of near(a, c).boxes) { if (p[1] + 1 > b.y1 || p[1] < b.y0 - 0.2 || b.y1 - b.y0 < 3) continue; const cx = Math.max(b.x0, Math.min(a, b.x1)), cz = Math.max(b.z0, Math.min(c, b.z1)), da = a - cx, dc = c - cz, d = Math.hypot(da, dc); if (d > 1e-6 && d < BODY.rad + 0.7 && (!best || d < best.d) && (Math.abs(da) < 1e-6 || Math.abs(dc) < 1e-6)) { const [nx, nz] = toWorld(da / d, dc / d); best = { n: [nx, nz], d }; } } return best; },
    wet: (x, z) => ground.depth(x, z) > 0.02,
    site: () => ({ did: 'blocked', b: { kind: 'temple' }, at: null }),
  });
}
