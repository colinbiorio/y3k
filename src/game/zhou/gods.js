// gods.js — THE GODS OF THE CITY ON THE PLAIN OF ZHOU, together, as ../babylon/gods.js is for Babylon: they answer to the same names, and are
// spoken to and struck in the same way. Nothing here takes any life from them: they have none to take. Their minds: ../../gods.mjs.
import * as THREE from 'three';
import { createBlows } from '../city/blows.js';
import { NOTES, createZhong } from './zhong.js';
import { createMu } from './mu.js';
import { createShu } from './shu.js';
import { createJi } from './ji.js';
import { inRock } from './town.js';

export const NAMES = { zhong: 'Zhong', mu: 'Mu', shu: 'Shu', ji: 'Ji' };
export function createGods({ root, S, lite, at, seed = 0 }) {
  let roll = (seed || Date.now()) >>> 0; const rand = (a = 1, b = null) => { roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0; const u = roll / 4294967296; return b === null ? u * a : a + (b - a) * u; };
  const who = { here: false, p: new THREE.Vector3(0, -99, 0), head: new THREE.Vector3(), v: new THREE.Vector3(), speed: 0, still: 0, yaw: 0, indoor: 0 }, out = [], tell = (e) => { out.push(e); }, o = { root, S, lite, who, tell, rand };
  const Z = createZhong(o), M = createMu(o), H = createShu(o), J = createJi(o), all = { zhong: Z, mu: M, shu: H, ji: J }, blows = createBlows({ to: (x, z) => [x - at[0], z - at[1]], turn: (x, z) => [x, z] }); let step = 1 / 60, cast = null;
  const open = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.min(60, Math.ceil(d / 0.7)); for (let i = 1; i < n; i++) { const k = i / n; if (d * (1 - k) > 1.2 && inRock(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k)) return false; } return true; };
  const marks = () => { const l = []; for (const k of Object.values(all)) k.marks(l); return l; };
  const G = {
    Z, M, H, J, who, marks,
    update(dt, t, body, night) {
      step = dt; dt = Math.min(dt, 0.05); who.here = true; who.p.set(body.p[0] - at[0], body.p[1], body.p[2] - at[1]); who.head.set(who.p.x, who.p.y + 1.58, who.p.z); who.v.set(...body.v); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = body.yaw;
      for (const k of Object.values(all)) k.update(dt, t, night); return out.splice(0);
    },
    fought(c, evs, body, cam) {
      if (Math.hypot(who.p.x, who.p.z) > 1500) return []; const list = marks(), R = c.ring, hits = blows.read(c, body, list, evs, step, open);
      if (cam && R.mode === 'out' && !R.target && R.went < 3 && cast !== R.struck) { cast = R.struck; const m = blows.aim(list, cam, R.reach); if (m?.a) R.target = { mode: 'god', get p() { return [(m.a[0] + m.b[0]) / 2 + at[0], (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2 + at[1]]; } }; }
      for (const b of hits) { all[b.id].struck(b, body, c, evs); tell({ type: 'struck', id: b.id, kind: b.kind }); } return hits;
    },
    near() { const l = [['zhong', Z.dist(), 6.5], ['mu', M.dist() - 0.4, 3.6], ['shu', H.dist(), 5], ['ji', J.dist(), 2.8]].filter(([, d, r]) => d < r).sort((a, c) => a[1] / a[2] - c[1] / c[2])[0]; return l ? { id: l[0], name: NAMES[l[0]], d: l[1] } : null; },
    seen() { const w = []; if (Z.g.ring > 0) w.push('bells rung'); if (M.g.act === 'large') w.push('face large'); if (M.g.act === 'all') w.push('eyes all'); if (M.g.act === 'green') w.push('bronze green'); if (H.dist() < 30) { if (H.dist() <= 0) w.push('in millet'); if (H.g.fig) w.push(`field ${H.g.fig}`); } const j = J.nearest(4)?.o; if (j) w.push(j.job === 'work' ? 'trace work' : 'trace walk'); if (J.g.act === 'gather' || J.g.act === 'dance') w.push('traces round'); return w; },
    heed(id, secs = 20) { all[id]?.heed(secs); }, think(id, on) { if (on && all[id]) all[id].g.heed = Math.max(all[id].g.heed, 8); },
    answer(id, { acts = [], shapes = [], secs = 6 } = {}) { all[id]?.speak(secs); for (const a of acts) all[id]?.does[a]?.(secs); if (id === 'zhong') for (const w of shapes) Z.play(w.map((n) => NOTES.indexOf(n))); return G; },
    where(id) { if (id === 'zhong') return { p: [Z.p.x, Z.p.y + 1.9, Z.p.z], wide: 3.4, up: 0.04 }; if (id === 'mu') return { p: [M.p.x, M.p.y, M.p.z], wide: 0.6 + 4 * M.g.big, up: 0.04, near: M.g.big > 0.1 ? 0 : 2.6 }; if (id === 'shu') { const [x, y, z] = marks().find((m) => m.id === 'shu')?.mid() || [H.p.x, H.p.y + 1, H.p.z]; return { p: H.dist() > 0 ? [x, y + 0.5, z] : [H.p.x, H.p.y + 1, H.p.z], wide: 1 }; } const q = J.g.with; return q ? { p: [q.x, q.y + 1, q.z], wide: 0.6, up: 0.05, near: 2.8 } : null; },
    places() { const l = [['zhong', Z.p.x, Z.p.z], ['mu', M.p.x, M.p.z], ['shu', H.p.x, H.p.z]], q = J.nearest(40)?.o; if (q) l.push(['ji', q.x, q.z]); return l.filter(([, x, z]) => Math.hypot(x - who.p.x, z - who.p.z) < 90).map(([id, x, z]) => ({ id, at: [x + at[0], z + at[1]] })); },
    does: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Object.keys(v.does)])),
    dispose() { for (const k of Object.values(all)) k.dispose(); },
  };
  return G;
}
