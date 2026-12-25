// blows.js — WHAT COMES AT A GOD. The gods of the city cannot be killed: they have no hit points to take, and nothing here
// takes any. What they have is an answer (gods.js), and to answer they must know what came: this reads it from the fight's own
// numbers (../combat.js) after they have moved, and changes none of them. No page, no three: the suite runs it.
//
// A god is met as `marks`: { id, a, b, r }, an upright or a lying capsule in the city's frame (plan.js: along the axis, up,
// across it); or { id, met(o, d, far, r) } for one that is many. Each blow is told once for each god it meets:
//   { id, kind, at, dir, power, thing }
// kind: 'ring' | 'arrow' | 'ember' | 'tone' | 'thread' | 'whirl' | 'slam' | 'fire' | 'bind'; `at` where it met her, `dir` the way
// it came (unit), `power` 0 to 1, `thing` the fight's own object, for an answer that takes hold of it (a ring that is caught).
import { RING, BELL, THREAD, TORCH, BINDING, handOf, segSeg, segPoint, leftHandOf } from '../combat.js';
import { toCity } from './plan.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (v) => Math.hypot(v[0], v[1], v[2]), unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const middle = (m) => (m.mid ? m.mid() : [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2]);
const EVERY = 0.45;                                        // s: what goes on burning is told again this often

/** `frame`: how the city lies in the world: to(x, z) a place, turn(x, z) a way. Karnak's, unless another says so (../tyre/gods.js) */
export function createBlows({ to: placed, turn } = { to: toCity, turn: toCity }) {
  const C3 = (p) => { const [a, c] = placed(p[0], p[2]); return [a, p[1], c]; }, dirOf = (v) => { const [a, c] = turn(v[0], v[2]); return [a, v[1], c]; };          // (a place; and a way, turned into the city's frame)
  const told = new WeakMap(), burns = new Map(); let ringWas = null, bolts = new Map(), tones = new Map(), clock = 0;
  const once = (thing, id) => { let s = told.get(thing); if (!s) told.set(thing, (s = new Set())); if (s.has(id)) return false; s.add(id); return true; };
  // does a way from p to q, r wide, meet this god? → where, or null
  const meets = (m, p, q, r) => {
    const d = sub(q, p), far = len(d);
    if (m.met) { if (far < 1e-4) return null; const t = m.met(p, unit(d), far, r + 0.35); return t === null ? null : [p[0] + (d[0] / far) * t, p[1] + (d[1] / far) * t, p[2] + (d[2] / far) * t]; }
    if (segSeg(p, q, m.a, m.b) > m.r + r) return null;
    const M = middle(m), k = far > 1e-6 ? Math.max(0, Math.min(1, ((M[0] - p[0]) * d[0] + (M[1] - p[1]) * d[1] + (M[2] - p[2]) * d[2]) / (far * far))) : 0; return [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  };
  // how near a god a place is, over the ground and in height: [across, up]
  const off = (m, p) => { if (!m.a) { const q = middle(m); return [Math.max(0, Math.hypot(q[0] - p[0], q[2] - p[2]) - (m.wide || 0)), q[1] - p[1]]; } const flat = segPoint([m.a[0], 0, m.a[2]], [m.b[0], 0, m.b[2]], [p[0], 0, p[2]]) - m.r, lo = Math.min(m.a[1], m.b[1]) - m.r, hi = Math.max(m.a[1], m.b[1]) + m.r; return [Math.max(0, flat), p[1] < lo ? lo - p[1] : p[1] > hi ? hi - p[1] : 0]; };

  return {
    /** One frame, after stepCombat. `c` the fight, `body` whose it is, `events` what it said, `clear(p, q)` false where a wall
     *  stands between (both in the city's frame). → the blows, oldest kind first. */
    read(c, body, marks, events, dt, clear = () => true) {
      const out = [], R = c.ring; clock += dt; if (!marks.length) return out;
      const say = (m, kind, at, dir, power, thing) => out.push({ id: m.id, kind, at, dir: unit(dir), power: Math.max(0, Math.min(1, power || 0)), thing });
      const chest = C3([body.p[0], body.p[1] + 1.1, body.p[2]]);

      // ---- the ring as it flies, there or back; and turned about the body
      const ring = C3(R.p);
      if (R.mode === 'out' || R.mode === 'back') { const was = ringWas || C3(handOf(body)); for (const m of marks) { if (told.get(R.struck)?.has(m.id)) continue; const at = meets(m, was, ring, RING.r); if (at && once(R.struck, m.id)) say(m, 'ring', at, R.mode === 'out' ? dirOf(R.dir) : sub(ring, was), R.power, R); } ringWas = ring; } else ringWas = null;
      if (R.mode === 'whirl') for (const m of marks) { const [d, h] = off(m, chest); if (d < RING.whirl.radius && Math.abs(h) < 2.2 && !told.get(R.struck)?.has(m.id) && once(R.struck, m.id)) say(m, 'whirl', near(m, chest), sub(middle(m), chest), 0.5, R); }

      // ---- arrows and embers: from where each was to where it is; one that is gone since the last frame is followed to where it ended
      const now = new Map();
      for (const x of c.bolts) if (x.owner === 'player') now.set(x, C3(x.p));
      for (const [x, was] of bolts) if (!now.has(x)) { const v = dirOf(x.v); fly(x, was, [was[0] + v[0] * dt, was[1] + v[1] * dt, was[2] + v[2] * dt]); }
      for (const [x, p] of now) { const v = dirOf(x.v); fly(x, bolts.get(x) || [p[0] - v[0] * dt, p[1] - v[1] * dt, p[2] - v[2] * dt], p); }
      bolts = now;
      function fly(x, was, p) { for (const m of marks) { if (told.get(x)?.has(m.id)) continue; const at = meets(m, was, p, 0.1); if (at && clear(was, at) && once(x, m.id)) say(m, x.kind === 'ember' ? 'ember' : 'arrow', at, dirOf(x.v), x.power || 0, x); } }

      // ---- the bell's tone, as it passes
      const rings = new Map();
      for (const T of c.tones) { const at = C3(T.at), was = tones.get(T) ?? 0; rings.set(T, T.r); for (const m of marks) { const [d, h] = off(m, at); if (d < was - BELL.band || d > T.r + BELL.band || Math.abs(h) > BELL.height * (m.met ? 5 : 1) || told.get(T)?.has(m.id)) continue; const M = middle(m); if (clear(at, M) && once(T, m.id)) say(m, 'tone', near(m, at), sub(M, at), T.power, T); } }
      tones = rings;

      // ---- the thread: the lash all along it, and the circle overhead
      const Th = c.thread;
      if (Th.mode === 'out' && Th.tip && Th.damage > 0) { const h = C3(handOf(body)), tip = C3(Th.tip); for (const m of marks) { if (told.get(Th.struck)?.has(m.id)) continue; const at = meets(m, h, tip, THREAD.width); if (at && once(Th.struck, m.id)) say(m, 'thread', at, sub(tip, h), Th.power, Th); } }
      if (Th.mode === 'circle' && Th.tip) { const r = Math.hypot(Th.tip[0] - body.p[0], Th.tip[2] - body.p[2]); for (const m of marks) { const [d, h] = off(m, chest); if (d < r && Math.abs(h) < THREAD.circle.height && !told.get(Th.turns)?.has(m.id) && once(Th.turns, m.id)) say(m, 'thread', near(m, chest), sub(middle(m), chest), 0.4, Th); } }

      // ---- fire: the torch's flame, its jet, what burns on the ground
      const To = c.torch, burn = (m, at, dir, thing) => { const k = burns.get(m.id) ?? -9; if (clock - k < EVERY) return; burns.set(m.id, clock); say(m, 'fire', at, dir, 0.4, thing); };
      if (To.mode === 'flame' && To.from) { const f = C3(To.from), d = dirOf(To.dir); for (const m of marks) { const at = meets(m, f, [f[0] + d[0] * To.reach, f[1] + d[1] * To.reach, f[2] + d[2] * To.reach], 0.3 + To.reach * TORCH.flame.spread * 0.5); if (at) burn(m, at, d, To); } }
      if (To.mode === 'jet') for (const m of marks) { const p = C3(body.p), [d, h] = off(m, p); if (d < 0.8 && h < 0.4 && h > -TORCH.jet.reach) burn(m, near(m, p), [0, -1, 0], To); }
      for (const F of c.fires) for (const m of marks) { if (m.met) continue; const p = F.kind === 'wall' ? [C3(F.a), C3(F.b)] : null, [d, h] = off(m, C3(F.at)), at = p ? Math.max(0, segSeg(p[0], p[1], m.a, m.b) - m.r) : d; if (at < (p ? TORCH.wall.band : TORCH.fire.r) && h > -0.5 && h < TORCH.fire.height) burn(m, near(m, C3(F.at)), [0, 1, 0], F); }

      // ---- what the fight only says: a slam's wave, an ember's burst, the binding that reached and took nothing
      for (const e of events || []) {
        if (e.type === 'slam' || e.type === 'ember') { const p = C3(e.at); for (const m of marks) { const [d, h] = off(m, p); if (d < e.radius && Math.abs(h) < (e.type === 'slam' ? 4 : e.radius) && clear([p[0], p[1] + 0.5, p[2]], middle(m)) && once(e, m.id)) say(m, e.type, near(m, p), sub(middle(m), p), 1 - 0.6 * (d / e.radius), e); } }
        if (e.type === 'bind-miss') { const h = C3(e.at || leftHandOf(body)), d = dirOf(e.dir); let best = null, ba = BINDING.assist; for (const m of marks) { const to = sub(middle(m), h), D = len(to); if (D > BINDING.reach + (m.wide || 0)) continue; const a = Math.acos(Math.max(-1, Math.min(1, (to[0] * d[0] + to[1] * d[1] + to[2] * d[2]) / (D || 1)))) - Math.atan2(m.wide || 0, D || 1); if (a < ba && clear(h, middle(m))) { ba = a; best = m; } } if (best) say(best, 'bind', middle(best), d, 1, e); }
      }
      return out;
    },
    /** The god a cast goes for, as it goes for a machine: the one nearest the eye's line. `eye` { from, dir } in the world. */
    aim(marks, eye, reach = RING.cast.reach) { const o = C3(eye.from), d = unit(dirOf(eye.dir)); let best = null, ba = RING.assist * 0.6; for (const m of marks) { if (m.met) continue; const M = middle(m), to = sub(M, o), D = len(to); if (D < 0.5 || D > reach + 8) continue; const a = Math.acos(Math.max(-1, Math.min(1, (to[0] * d[0] + to[1] * d[1] + to[2] * d[2]) / D))) - Math.atan2(m.r, D); if (a < ba) { ba = a; best = m; } } return best; },
    forget() { ringWas = null; bolts = new Map(); tones = new Map(); burns.clear(); },
  };
}
// the point of a god nearest a place, on her outside
function near(m, p) { if (!m.a) return middle(m); const d = sub(m.b, m.a), l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], k = l > 1e-9 ? Math.max(0, Math.min(1, ((p[0] - m.a[0]) * d[0] + (p[1] - m.a[1]) * d[1] + (p[2] - m.a[2]) * d[2]) / l)) : 0, q = [m.a[0] + d[0] * k, m.a[1] + d[1] * k, m.a[2] + d[2] * k], to = sub(p, q), D = len(to) || 1, r = Math.min(D, m.r); return [q[0] + (to[0] / D) * r, q[1] + (to[1] / D) * r, q[2] + (to[2] / D) * r]; }
