// gods.js — THE GODS OF BABYLON, together, as ../tyre/gods.js is for Tyre and ../city/gods.js for Karnak: they answer to the same names, and
// are spoken to and struck in the same way. Nothing here takes any life from them: they have none to take. Their minds: ../../gods.mjs.
import * as THREE from 'three';
import { createBlows } from '../city/blows.js';
import { createMassartu } from './massartu.js';
import { createLibittu } from './libittu.js';
import { createUmamu } from './umamu.js';
import { inRock } from './town.js';

export const NAMES = { massartu: 'Massartu', libittu: 'Libittu', umamu: 'Umamu' };
export function createGods({ root, S, lite, at, seed = 0 }) {
  let roll = (seed || Date.now()) >>> 0; const rand = (a = 1, b = null) => { roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0; const u = roll / 4294967296; return b === null ? u * a : a + (b - a) * u; };
  const who = { here: false, p: new THREE.Vector3(0, -99, 0), head: new THREE.Vector3(), v: new THREE.Vector3(), speed: 0, still: 0, yaw: 0, indoor: 0 }, out = [], tell = (e) => { out.push(e); }, o = { root, S, lite, who, tell, rand };
  const W = createMassartu(o), B = createLibittu(o), U = createUmamu(o), all = { massartu: W, libittu: B, umamu: U }, blows = createBlows({ to: (x, z) => [x - at[0], z - at[1]], turn: (x, z) => [x, z] }); let world = null, step = 1 / 60, cast = null;
  const open = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.min(60, Math.ceil(d / 0.7)); for (let i = 1; i < n; i++) { const k = i / n; if (inRock(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k)) return false; } return true; };
  const marks = () => { const l = []; W.marks(l); B.marks(l); U.marks(l); return l; };
  const G = {
    W, B, U, who, marks, see: (camera) => U.see(camera, at), sky: () => W.sky(),
    update(dt, t, body, night) {
      step = dt; dt = Math.min(dt, 0.05); who.here = true; who.p.set(body.p[0] - at[0], body.p[1], body.p[2] - at[1]); who.head.set(who.p.x, who.p.y + 1.58, who.p.z); who.v.set(...body.v); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = body.yaw; if (body.world && body.world !== world) { world = body.world; world.raft = B.raft; }
      W.update(dt, t, night); B.update(dt, t, night); U.update(dt, t, night); return out.splice(0);
    },
    fought(c, evs, body, cam) {
      if (Math.hypot(who.p.x, who.p.z) > 2000) return []; const list = marks(), R = c.ring, hits = blows.read(c, body, list, evs, step, open);
      if (cam && R.mode === 'out' && !R.target && R.went < 3 && cast !== R.struck) { cast = R.struck; const m = blows.aim(list, cam, R.reach); if (m?.a) R.target = { mode: 'god', get p() { return [(m.a[0] + m.b[0]) / 2 + at[0], (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2 + at[1]]; } }; }
      for (const b of hits) { all[b.id].struck(b, body, c, evs); tell({ type: 'struck', id: b.id, kind: b.kind }); } return hits;
    },
    near() { const dw = W.dist(), du = U.dist(), b = B.nearest(3.4), s = B.g.shape && (B.g.shape === 'over' ? (B.g.onAt > 0 && B.raft(who.p.x, who.p.y + 0.2, who.p.z) ? 3 : 99) : Math.hypot(B.g.at.x - who.p.x, B.g.at.z - who.p.z) - 2); const l = [['massartu', dw, 7], ['umamu', du, 7], ['libittu', s ? s : b ? b.d : 99, s ? 6 : 3.4]].filter(([, d, r]) => d < r).sort((a, c) => a[1] / a[2] - c[1] / c[2])[0]; return l ? { id: l[0], name: NAMES[l[0]], d: l[1] } : null; },
    seen() { const w = []; if (W.g.chart > 0) w.push('figures drawn'); if (U.g.there && U.dist() < 30) w.push(`beast ${U.kind()}`); if (B.g.shape) w.push(`bricks ${B.g.shape}`); else { const j = B.doing(); if (j) w.push(`brick ${j}`); } if (B.people.some((q) => q.down > 0)) w.push('heap'); if (B.g.ring > 0) w.push('bricks round'); return w; },
    heed(id, secs = 20) { all[id]?.heed(secs); }, think(id, on) { if (on && all[id]) all[id].g.heed = Math.max(all[id].g.heed, 8); },
    answer(id, { acts = [], secs = 6 } = {}) { all[id]?.speak(secs); for (const a of acts) all[id]?.does[a]?.(secs); return G; },
    where(id) { if (id === 'massartu') return { p: [W.p.x, W.p.y + 2.1, W.p.z], wide: 0.9, up: 0.03 }; if (id === 'umamu') return U.g.there ? { p: [U.p.x, U.p.y + U.kinds[U.g.on].tall * 0.9, U.p.z], wide: 0.7, up: 0.05, near: 3 } : null; const s = B.g.shape && B.g.at, q = B.g.with; return s && B.g.shape !== 'over' ? { p: [s.x, s.y + 2.4, s.z], wide: 2.6 } : q ? { p: [q.x, q.y + 1.45, q.z], wide: 0.6, up: 0.05, near: 2.4 } : null; },
    places() { const l = [['massartu', W.p.x, W.p.z]], b = B.nearest(70)?.o; if (U.g.there) l.push(['umamu', U.p.x, U.p.z]); if (b) l.push(['libittu', b.x, b.z]); return l.filter(([, x, z]) => Math.hypot(x - who.p.x, z - who.p.z) < 90).map(([id, x, z]) => ({ id, at: [x + at[0], z + at[1]] })); },
    does: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Object.keys(v.does)])),
    dispose() { if (world?.raft === B.raft) world.raft = null; W.dispose(); B.dispose(); U.dispose(); },
  };
  return G;
}
