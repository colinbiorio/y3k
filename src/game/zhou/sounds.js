// sounds.js — WHAT THE CITY ON THE PLAIN OF ZHOU SOUNDS LIKE: three bells of two notes each, millet in no wind, steps with nobody in them, hammers.
import { SOUNDS, heardFrom } from '../sound.js';
// la do mi sol la do, as the bells of this time go; a bell that is flat in section dies away quickly, so that notes can follow one another
const HZ = [220, 261.63, 329.63, 392, 440, 523.25], ring = (f, i) => { const s = 3.6 - i * 0.3; return [['sine', f, f, s, 0.2], ['sine', f * 1.504, f * 1.5, s * 0.55, 0.06, 0.004], ['sine', f * 2.02, f * 2.015, s * 0.5, 0.075], ['sine', f * 3.27, f * 3.26, s * 0.22, 0.04], ['triangle', f * 4.6, f * 4.5, 0.18, 0.035], ['hiss', 2600, 1500, 0.035, 0.09, 0, 0.9]]; };
Object.assign(SOUNDS, Object.fromEntries(HZ.map((f, i) => [`zhou-bell-${i}`, ring(f, i)])), {
  'zhou-rustle': [['hiss', 3400, 2400, 1.1, 0.05, 0, 0.5], ['hiss', 4200, 3000, 0.9, 0.035, 0.5, 0.5], ['hiss', 3000, 2200, 1.2, 0.04, 1.1, 0.5]], 'zhou-lie': [['hiss', 2400, 900, 0.5, 0.12, 0, 0.6]], 'zhou-step': [['hiss', 700, 320, 0.09, 0.05, 0, 0.7]], 'zhou-great': [['sine', 62, 34, 0.9, 0.5], ['hiss', 420, 120, 0.7, 0.3, 0, 0.6]], 'zhou-drop': [['triangle', 190, 110, 0.09, 0.12], ['triangle', 160, 100, 0.08, 0.07, 0.13]],
  'zhou-hammer': [['triangle', 880, 700, 0.07, 0.05], ['sine', 1720, 1690, 0.3, 0.03]], 'zhou-pestle': [['sine', 130, 85, 0.12, 0.14], ['hiss', 500, 260, 0.06, 0.06, 0, 0.8]], 'zhou-gulp': [['sine', 210, 70, 0.34, 0.16], ['sine', 120, 60, 0.3, 0.1, 0.12]], 'zhou-large': [['sawtooth', 55, 82, 1.6, 0.1], ['sine', 110, 164, 1.6, 0.12]],
  'zhou-pig': [0, 1, 2].map((i) => ['sawtooth', 150 - i * 12, 92, 0.12, 0.05, i * 0.2]), 'zhou-dog': [0, 1].map((i) => ['sawtooth', 420, 260, 0.11, 0.07, i * 0.28]), 'zhou-ox': [['sawtooth', 128, 98, 1.0, 0.07]], 'zhou-horse': [['sawtooth', 900, 480, 0.6, 0.035], ['sawtooth', 860, 420, 0.5, 0.025, 0.05]], 'zhou-sheep': [['sawtooth', 330, 290, 0.5, 0.03]], 'zhou-cricket': [0, 1, 2].map((i) => ['triangle', 4300, 4200, 0.03, 0.012, i * 0.055]), 'zhou-frog': [0, 1, 2, 3].map((i) => ['sawtooth', 190, 150, 0.06, 0.03, i * 0.1]),
});
export function createVoices(play, at, homes, stage) {
  if (!play) return { step() {} }; let clock = 0, beast = 2, small = 2, wind = 4, stepT = 0; const w3 = (v) => [v.x + at[0], v.y ?? 1, v.z + at[1]]; void homes;
  return { step(dt, events, G, body, yaw, night) {
    if (!(dt > 0)) return; clock += dt; const hear = (n, v, loud = 1) => play(n, heardFrom(w3(v), body.p, yaw), loud), w = G.who.p;
    for (const e of events) { if (e.type === 'bell') hear(`zhou-bell-${e.of}`, e.at, 1.2 + 1.2 * (e.power || 0.6)); if (e.type === 'field') hear(e.of === 'lie' ? 'zhou-lie' : 'zhou-rustle', e.at, 1.6); if (e.type === 'eye') hear(e.of === 'gulp' ? 'zhou-gulp' : 'zhou-large', e.at, 1.5); if (e.type === 'trace') { if (e.of !== 'step') hear(`zhou-${e.of}`, e.at, e.of === 'great' ? 2 : 1); else if (clock > stepT) { stepT = clock + 0.12; hear('zhou-step', e.at, 1); } } }
    if (clock > beast) { beast = clock + 4 + Math.random() * 8; const l = (stage?.herds?.list || []).filter((o) => Math.hypot(o.x - w.x, o.z - w.z) < 70), o = l[Math.floor(Math.random() * l.length)]; if (o && (night < 0.6 || (o.kind === 'dog' && Math.random() < 0.4))) hear(`zhou-${o.kind}`, o, 1.1); }
    if (clock > wind) { wind = clock + 5 + Math.random() * 7; if (G.H.dist() < 40) hear('zhou-rustle', G.H.p, 1.1); }
    if (night > 0.4 && clock > small) { small = clock + 0.5 + Math.random() * 1.6; const a = Math.random() * 6.28, r = 6 + Math.random() * 20; hear(body.p[1] < 3.4 && Math.random() < 0.5 ? 'zhou-frog' : 'zhou-cricket', { x: w.x + Math.cos(a) * r, y: 0.5, z: w.z + Math.sin(a) * r }, 1); }
  } };
}
