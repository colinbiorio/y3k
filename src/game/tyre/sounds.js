// sounds.js — WHAT TYRE SOUNDS LIKE: gulls, the works by day, cloth that falls, a ship that rows herself, small gold letters.
import { SOUNDS, heardFrom } from '../sound.js';
Object.assign(SOUNDS, {
  'tyre-gull': [['sawtooth', 1150, 820, 0.22, 0.035], ['sawtooth', 1260, 760, 0.26, 0.035, 0.26], ['sawtooth', 1200, 700, 0.3, 0.028, 0.56]], 'tyre-gull-far': [['sawtooth', 980, 1240, 0.12, 0.03], ['sawtooth', 1240, 860, 0.34, 0.034, 0.12]],
  'tyre-cloth': [['hiss', 900, 420, 0.32, 0.2, 0, 0.6], ['hiss', 520, 260, 0.3, 0.14, 0.16, 0.6]], 'tyre-rustle': [['hiss', 1500, 900, 0.2, 0.05, 0, 0.7]], 'tyre-stir': [['hiss', 420, 700, 0.5, 0.08, 0, 0.7], ['hiss', 640, 380, 0.5, 0.06, 0.5, 0.7]],
  'tyre-oars': [['sine', 150, 96, 0.22, 0.12], ['hiss', 700, 340, 0.45, 0.16, 0.12, 0.6], ['hiss', 1900, 1200, 0.3, 0.04, 0.4, 0.7]], 'tyre-creak': [['sawtooth', 92, 74, 0.34, 0.022], ['sawtooth', 128, 104, 0.2, 0.016, 0.3]], 'tyre-snort': [['hiss', 700, 260, 0.4, 0.34, 0, 0.7], ['hiss', 420, 180, 0.35, 0.22, 0.2, 0.8]],
  'tyre-letters': [0, 1, 2, 3, 4].map((i) => ['triangle', [880, 1175, 1318, 1568, 1760][i], [880, 1175, 1318, 1568, 1760][i], 0.5, 0.05, i * 0.08]), 'tyre-burst': [0, 1, 2, 3, 4, 5].map((i) => ['triangle', 2100 - i * 210, 1500 - i * 160, 0.18, 0.06, i * 0.045]), 'tyre-hop': [['triangle', 1420, 1500, 0.05, 0.018]],
});
export function createVoices(play, at, homes) {
  if (!play) return { step() {} }; let clock = 0, gull = 1, work = 1, oar = 0, creak = 3; const w3 = (v) => [v.x + at[0], v.y ?? 1, v.z + at[1]];
  return { step(dt, events, G, body, yaw, night) {
    if (!(dt > 0)) return; clock += dt; const hear = (n, v, loud = 1) => play(n, heardFrom(w3(v), body.p, yaw), loud), w = G.who.p, O = G.O, dO = Math.hypot(O.p.x - w.x, O.p.z - w.z);
    for (const e of events) { if (e.type === 'cloth') hear('tyre-cloth', e.at, 1.4); if (e.type === 'ship') hear(e.of === 'snort' ? 'tyre-snort' : 'tyre-oars', e.at, 1.5); if (e.type === 'letters') hear(e.of === 'burst' ? 'tyre-burst' : 'tyre-letters', e.at, 1.3); }
    if (homes.length && clock > gull && night < 0.6) { gull = clock + 1.6 + Math.random() * 6; const h = homes[Math.floor(Math.random() * homes.length)], v = { x: h[0], y: h[2], z: h[1] }; if (Math.hypot(h[0] - w.x, h[1] - w.z) < 260) hear(Math.random() < 0.5 ? 'tyre-gull' : 'tyre-gull-far', v, 3); }
    if (G.A && clock > work) { work = clock + 0.8 + Math.random(); const q = G.A.nearest(12)?.o; if (q) hear(q.job === 'dye' && !q.going ? 'tyre-stir' : 'tyre-rustle', q, 1); else if (Math.hypot(G.L.centre.x - w.x, G.L.centre.z - w.z) < 16) hear('tyre-hop', G.L.centre, 1); }
    if (O.p.v > 0.8 && clock > oar && dO < 90) { oar = clock + 1.25; hear('tyre-oars', { x: O.p.x, y: 1, z: O.p.z }, 1.2); } if (clock > creak && dO < 25) { creak = clock + 3 + Math.random() * 5; hear('tyre-creak', { x: O.p.x, y: 2, z: O.p.z }, 1); }
  } };
}
