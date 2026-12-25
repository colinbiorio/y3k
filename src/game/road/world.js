// world.js — THE SEA ROAD TO A BODY: ../world.js's answers, given from plan.js. One can swim to a bank and walk about; nothing is built here.
import { createWorld } from '../world.js';
import { groundAt, inRock, push } from './plan.js';

export function createRoadWorld() {
  const w = createWorld(), h = (x, z) => groundAt(x, z).h;
  const ground = { height: h, floor: (x, z) => Math.max(0, h(x, z)), depth: (x, z) => Math.max(0, -h(x, z)), step: (from, to) => to, wall: () => null, flats: [], clear(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.min(24, Math.ceil(d / 0.6)); for (let i = 1; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; if (y > 0.4 && (inRock(x, y, z) || (i % 4 === 0 && y < h(x, z)))) return Math.max(0, (i - 1) / n); } return 1; } };
  return Object.assign(w, {
    ground, city: true, raft: null, water: () => 0,
    solve(s) { let land = push(s.p); const on = w.raft?.(s.p[0], s.p[1], s.p[2], s); if (on?.out) { [s.p[0], s.p[2]] = on.out; land = push(s.p); } s.on = null; s.climb = null; if (on && on.floor > land && on.floor > -9) { s.swim = false; s.depth = 0; return on.floor; } const deep = land < 0; s.swim = deep; s.depth = deep ? -land : 0; return deep ? 0 : land; },
    eye: (from, to) => Math.min(ground.clear(from, to), w.sail?.(from, to) ?? 1), sail: null, inside: () => null, sunAt: () => 1, built: () => false, within: () => false, solid: (p) => inRock(p[0], p[1], p[2], 0.02), wall: () => null, wet: (x, z) => h(x, z) < -0.02, site: () => ({ did: 'blocked', b: { kind: 'temple' }, at: null }),
  });
}
