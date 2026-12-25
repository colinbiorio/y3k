// gods.js — THE GODS OF TYRE, together: who has come, who is near, what is thrown at them and what they make of it, and what their
// minds choose for them to do (../../gods.mjs has the minds). They answer to the same names as Karnak's (../city/gods.js), so that
// they are spoken to (../city/speak.js) and struck (../city/blows.js) in the same way. Places are in the city's own metres.
import * as THREE from 'three';
import { createBlows } from '../city/blows.js';
import { createArgaman } from './argaman.js';
import { createOni } from './oni.js';
import { createSefer } from './sefer.js';
import { inRock } from './plan.js';

export const NAMES = { argaman: 'Argaman', oni: 'Oni', sefer: 'Sefer' };
export function createGods({ root, S, lite, at, seed = 0 }) {
  let roll = (seed || Date.now()) >>> 0; const rand = (a = 1, b = null) => { roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0; const u = roll / 4294967296; return b === null ? u * a : a + (b - a) * u; };
  const who = { here: false, p: new THREE.Vector3(0, -99, 0), head: new THREE.Vector3(), v: new THREE.Vector3(), speed: 0, still: 0, yaw: 0, indoor: 0 }, out = [], tell = (e) => { out.push(e); }, o = { root, S, lite, who, tell, rand };
  const A = createArgaman(o), O = createOni(o), L = createSefer(o), all = { argaman: A, oni: O, sefer: L }, blows = createBlows({ to: (x, z) => [x - at[0], z - at[1]], turn: (x, z) => [x, z] }); let world = null, step = 1 / 60, cast = null;
  // whether nothing stands between two places
  const open = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.min(60, Math.ceil(d / 0.7)); for (let i = 1; i < n; i++) { const k = i / n; if (inRock(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k)) return false; } return true; };
  const marks = () => { const l = []; A.marks(l); O.marks(l); L.marks(l); return l; };
  const G = {
    A, O, L, who, marks,
    update(dt, t, body, night) {
      step = dt; dt = Math.min(dt, 0.05); who.here = true; who.p.set(body.p[0] - at[0], body.p[1], body.p[2] - at[1]); who.head.set(who.p.x, who.p.y + 1.58, who.p.z); who.v.set(...body.v); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = body.yaw; if (body.world && body.world !== world) { world = body.world; world.raft = O.raft; }
      O.update(dt, t, body, night); A.update(dt, t, night); L.update(dt, t, night); return out.splice(0);
    },
    fought(c, evs, body, cam) {
      if (Math.hypot(who.p.x, who.p.z) > 1300) return []; const list = marks(), R = c.ring, hits = blows.read(c, body, list, evs, step, open);
      if (cam && R.mode === 'out' && !R.target && R.went < 3 && cast !== R.struck) { cast = R.struck; const m = blows.aim(list, cam, R.reach); if (m?.a) R.target = { mode: 'god', get p() { return [(m.a[0] + m.b[0]) / 2 + at[0], (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2 + at[1]]; } }; }
      for (const b of hits) { all[b.id].struck(b, body, c, evs); tell({ type: 'struck', id: b.id, kind: b.kind }); } return hits;
    },
    near() { if (O.g.on) return { id: 'oni', name: NAMES.oni, d: 0 }; const a = A.nearest(3.4), dl = Math.hypot(who.p.x - L.centre.x, who.p.z - L.centre.z), d = O.far; if (a && a.d < d && (dl > 13 || a.d < 1.9)) return { id: 'argaman', name: NAMES.argaman, d: a.d }; if (dl < 14 && Math.abs(who.p.y - L.centre.y) < 4) return { id: 'sefer', name: NAMES.sefer, d: dl }; if (d < 7 && who.p.y < 12) return { id: 'oni', name: NAMES.oni, d }; return null; },
    seen() { const w = []; if (O.g.on) w.push(O.g.mode === 'lie' ? 'deck' : 'sailing'); if (O.g.at === 'shore' && O.g.mode === 'lie') w.push('far shore'); const j = A.doing(); if (j) w.push(`cloth ${j}`); if (A.list.some((q) => q.down > 0)) w.push('empty'); if (A.g.ring > 0) w.push('cloth round'); if (L.g.mode === 'row') w.push('order'); return w; },
    heed(id, secs = 20) { if (id === 'oni') O.g.heed = O.g.mode === 'lie' ? secs : 0; else all[id]?.heed(secs); },
    think(id, on) { if (!on) return; if (id === 'argaman') A.g.heed = Math.max(A.g.heed, 8); if (id === 'oni') O.g.heed = Math.max(O.g.heed, 8); if (id === 'sefer') L.g.heed = Math.max(L.g.heed, 8); },
    answer(id, { acts = [], shapes = [], secs = 6 } = {}) { if (id === 'argaman') A.speak(secs); if (id === 'sefer') L.answer(shapes); if (id === 'oni') O.g.heed = Math.min(O.g.heed, secs); for (const a of acts) all[id]?.does[a]?.(secs); return G; },
    /** where the eye turns to see who is spoken to: { p, wide, up, near } (../city/speak.js) */
    where(id) { if (id === 'argaman') { const q = A.g.with; return q ? { p: [q.x, q.y + 1.45, q.z], wide: 0.6, up: 0.05, near: 2.4 } : null; } if (id === 'oni') { const [x, z] = O.world(0, 11.3); return { p: [x, 5.8, z], wide: 1.8 }; } return { p: [L.centre.x, L.centre.y + 1, L.centre.z], wide: 3 }; },
    places() { const a = A.nearest(70)?.o, l = [['oni', O.p.x, O.p.z], ['sefer', L.centre.x, L.centre.z]]; if (a) l.push(['argaman', a.x, a.z]); return l.filter(([, x, z]) => Math.hypot(x - who.p.x, z - who.p.z) < 90).map(([id, x, z]) => ({ id, at: [x + at[0], z + at[1]] })); },
    does: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Object.keys(v.does)])),
    dispose() { if (world?.raft === O.raft) world.raft = null; A.dispose(); O.dispose(); L.dispose(); },
  };
  return G;
}
