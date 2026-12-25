// sounds.js — WHAT BABYLON SOUNDS LIKE: sheep and doves by day, frogs by the water at night, bricks set on bricks, a beast's voice.
import { SOUNDS, heardFrom } from '../sound.js';
Object.assign(SOUNDS, {
  'bab-sheep': [['sawtooth', 330, 290, 0.5, 0.03], ['sawtooth', 338, 300, 0.42, 0.02, 0.06]], 'bab-dove': [['sine', 430, 520, 0.26, 0.05], ['sine', 500, 410, 0.4, 0.06, 0.3], ['sine', 400, 380, 0.3, 0.04, 0.8]], 'bab-frog': [0, 1, 2, 3].map((i) => ['sawtooth', 190, 150, 0.06, 0.03, i * 0.1]), 'bab-cricket': [0, 1, 2].map((i) => ['triangle', 4300, 4200, 0.03, 0.012, i * 0.055]), 'bab-donkey': [['sawtooth', 520, 640, 0.35, 0.04], ['sawtooth', 300, 220, 0.4, 0.05, 0.38], ['sawtooth', 500, 620, 0.35, 0.035, 0.85], ['sawtooth', 290, 200, 0.45, 0.045, 1.22]],
  'bab-brick': [['triangle', 210, 120, 0.09, 0.14], ['hiss', 900, 400, 0.08, 0.1, 0, 0.7]], 'bab-fall': [0, 1, 2, 3, 4, 5].map((i) => ['triangle', 230 - i * 14, 110, 0.1, 0.1, i * 0.055 + (i % 2) * 0.02]), 'bab-star': [['sine', 2400, 700, 0.9, 0.05], ['sine', 1800, 520, 1.1, 0.03, 0.06]], 'bab-draw': [0, 1, 2, 3, 4].map((i) => ['sine', [660, 880, 990, 1320, 1485][i], [660, 880, 990, 1320, 1485][i], 1.4, 0.035, i * 0.5]),
  'bab-lion': [['sawtooth', 96, 60, 1.1, 0.16], ['hiss', 300, 140, 1.2, 0.16, 0, 0.8]], 'bab-panther': [0, 1, 2, 3].map((i) => ['hiss', 260, 170, 0.22, 0.12, i * 0.3, 0.8]), 'bab-wolf': [['sine', 330, 520, 0.6, 0.08], ['sine', 520, 500, 0.9, 0.08, 0.6], ['sine', 500, 300, 0.8, 0.06, 1.5]], 'bab-deer': [['hiss', 1100, 500, 0.28, 0.2, 0, 0.7]], 'bab-badger': [0, 1, 2].map((i) => ['hiss', 420, 260, 0.1, 0.12, i * 0.16, 0.8]),
});
export function createVoices(play, at, homes, stage) {
  if (!play) return { step() {} }; let clock = 0, beast = 2, dove = 3, small = 2, work = 1, sets = 0; const w3 = (v) => [v.x + at[0], v.y ?? 1, v.z + at[1]]; void homes;
  return { step(dt, events, G, body, yaw, night) {
    if (!(dt > 0)) return; clock += dt; const hear = (n, v, loud = 1) => play(n, heardFrom(w3(v), body.p, yaw), loud), w = G.who.p;
    for (const e of events) { if (e.type === 'brick') { if (e.of === 'fall') hear('bab-fall', e.at, 1.5); else if (clock > sets) { sets = clock + 0.09; hear('bab-brick', e.at, 1.2); } } if (e.type === 'star') hear(e.of === 'draw' ? 'bab-draw' : 'bab-star', e.at, 1.4); if (e.type === 'beast' && e.of === 'call') hear(`bab-${e.kind}`, e.at, 1.6); }
    if (clock > beast) { beast = clock + 4 + Math.random() * 9; const l = stage?.herds?.list; if (l?.length) { const q = l[Math.floor(Math.random() * l.length)], near = l.filter((o) => Math.hypot(o.x - w.x, o.z - w.z) < 90), o = near[Math.floor(Math.random() * near.length)]; void q; if (o && (night < 0.6 || Math.random() < 0.15)) hear(o.kind === 'sheep' ? 'bab-sheep' : 'bab-donkey', o, 1.2); } }
    if (clock > dove && night < 0.5) { dove = clock + 5 + Math.random() * 10; const d = stage?.herds?.at; if (d && Math.hypot(d[0] - w.x, d[2] - w.z) < 130) hear('bab-dove', { x: d[0], y: d[1], z: d[2] }, 2); }
    if (night > 0.4 && clock > small) { small = clock + 0.5 + Math.random() * 1.6; const a = Math.random() * 6.28, r = 6 + Math.random() * 20; hear(body.p[1] < 2.7 && Math.random() < 0.7 ? 'bab-frog' : 'bab-cricket', { x: w.x + Math.cos(a) * r, y: 0.5, z: w.z + Math.sin(a) * r }, 1); }
    if (clock > work) { work = clock + 1.4 + Math.random() * 1.8; const q = G.B.nearest(16)?.o; if (q && !q.path && (q.job === 'mould' || q.job === 'mix') && night < 0.8) hear('bab-brick', q, 0.6); }
  } };
}
