// sounds.js — WHAT THE CITY'S GODS SOUND LIKE: a purr by your side, a thousand small wings and voices overhead, papyrus over
// stone. Made of a few waves and noise, as every sound of the game is (../sound.js), and heard from where each of them is.
// `play` is the game's own; with none (a probe, a page with the sound off) they are silent.
import { SOUNDS, heardFrom } from '../sound.js';
import { toWorld } from './plan.js';

// a purr: a low beat, about 25 a second, in and then out
const purr = (hz, after) => Array.from({ length: 9 }, (_, i) => ['hiss', 210, 120, 0.034, 0.2, after + i / hz, 0.8]);
Object.assign(SOUNDS, {
  'city-purr': [...purr(26, 0), ['triangle', 52, 50, 0.36, 0.1]], 'city-purr-out': [...purr(23, 0), ['triangle', 46, 43, 0.4, 0.08]],
  'city-chirp': [['sine', 4300, 5600, 0.05, 0.05], ['sine', 5200, 3900, 0.07, 0.045, 0.06]], 'city-chirps': [['sine', 3900, 5100, 0.04, 0.05], ['sine', 4800, 4100, 0.05, 0.05, 0.07], ['sine', 4500, 6100, 0.05, 0.04, 0.15], ['sine', 5600, 3700, 0.09, 0.04, 0.22]],
  'city-wings': [['hiss', 900, 2300, 0.42, 0.3, 0, 0.5], ['hiss', 1500, 700, 0.5, 0.2, 0.2, 0.6]],
  'city-page': [['hiss', 2600, 4200, 0.09, 0.12, 0, 0.9], ['hiss', 3600, 2100, 0.12, 0.09, 0.08, 0.8], ['hiss', 1900, 2800, 0.07, 0.07, 0.2, 1]],
  'city-large': [['sine', 62, 38, 0.7, 0.42], ['hiss', 240, 520, 0.5, 0.2, 0, 0.6]], 'city-paw': [['hiss', 420, 1500, 0.2, 0.3, 0, 0.8], ['sine', 96, 50, 0.24, 0.36, 0.1]], 'city-spat': [['hiss', 3400, 2100, 0.5, 0.26, 0, 0.7]],
  // Geru: a breath let out over the water; a plunge; fire put out; the drops his low note lifts (and as much of the note as a loudspeaker has); a ring given back
  'city-breath': [['hiss', 520, 260, 0.7, 0.16, 0, 0.6], ['hiss', 190, 120, 0.5, 0.12, 0.05, 0.9]], 'city-plunge': [['hiss', 900, 260, 0.6, 0.42, 0, 0.5], ['hiss', 2400, 1300, 0.9, 0.14, 0.14, 0.6], ['sine', 90, 44, 0.3, 0.3]], 'city-hiss': [['hiss', 5200, 2600, 1.1, 0.2, 0, 0.5]],
  'city-dance': [['sine', 36, 33, 2.9, 0.5], ...Array.from({ length: 11 }, (_, i) => ['hiss', 3200 + 260 * (i % 4), 2600, 0.24, 0.05, 0.2 + i * 0.24, 0.8])], 'city-gives': [['hiss', 700, 2100, 0.3, 0.26, 0, 0.6], ['sine', 420, 820, 0.12, 0.09, 0.05]], 'city-into': [['sine', 210, 74, 0.34, 0.3], ['hiss', 500, 240, 0.3, 0.12, 0, 0.7]],
  // Seshem: one small bark, wanting to be off; a howl that goes up, holds and falls; the scrape of a leap
  'city-yap': [['sawtooth', 520, 330, 0.07, 0.07], ['hiss', 1100, 700, 0.08, 0.16, 0, 1.4], ['sawtooth', 560, 340, 0.08, 0.06, 0.19], ['hiss', 1200, 700, 0.08, 0.13, 0.19, 1.4]], 'city-howl': [['triangle', 330, 520, 0.5, 0.2], ['triangle', 520, 505, 1.5, 0.22, 0.45], ['triangle', 505, 300, 0.9, 0.17, 1.9], ['sine', 1040, 1010, 1.4, 0.05, 0.5]], 'city-leap': [['hiss', 800, 1700, 0.14, 0.18, 0, 0.8]],
  'city-reed': [['hiss', 3100, 3500, 0.13, 0.06, 0, 2.2], ['hiss', 2700, 3300, 0.09, 0.05, 0.16, 2.2], ['hiss', 3300, 2800, 0.15, 0.05, 0.28, 2.2]],
});

export function createVoices(play) {
  let clock = 0, purrAt = 0, out = false, chirpAt = 1, pageAt = 0; if (!play) return { step() {} };
  const at = (v) => { const [x, z] = toWorld(v.x, v.z); return [x, v.y, z]; };
  return {
    step(dt, events, G, body, yaw) {
      if (!(dt > 0)) return; clock += dt; const hear = (name, v, loud = 1) => play(name, heardFrom(at(v), body.p, yaw), loud), cat = G.N.S, many = G.A, book = G.M.S;
      for (const e of events) {
        if (e.type === 'purr' && clock > purrAt) { purrAt = clock + 0.62; out = !out; hear(out ? 'city-purr-out' : 'city-purr', cat.p, 0.9 * Math.min(2, Math.sqrt(cat.size))); }
        if (e.type === 'struck' && e.id === 'nedjem') { hear(cat.size > 3 ? 'city-large' : 'city-spat', cat.p, Math.min(2.2, 0.8 + cat.size * 0.15)); } if (e.type === 'line' && e.of === 'paw') hear('city-paw', cat.p, 1.6);
        if (e.type === 'struck' && e.id === 'ashat') hear('city-wings', many.centre, 2.4); if (e.type === 'drew') hear('city-wings', many.centre, 1.6);
        if (e.type === 'struck' && e.id === 'medjat') hear('city-page', book.p, 1.4);
        if (e.type === 'geru') hear({ breath: 'city-breath', plunge: 'city-plunge', hiss: 'city-hiss', hum: 'city-dance', gives: 'city-gives' }[e.of], e.at, e.of === 'hum' ? 1.6 : 1.2); if (e.type === 'struck' && e.id === 'geru' && e.kind !== 'tone') hear('city-into', G.C.S.p, 1.4);
      }
      for (const e of events) if (e.type === 'hound') hear({ yap: 'city-yap', howl: 'city-howl', leap: 'city-leap' }[e.of], e.at, e.of === 'howl' ? 1.8 : 1.1);
      // the swallows talk among themselves, the more of them the nearer; a page turns, a reed writes, when she reads
      if (clock > chirpAt && !G.who.indoor) { const d = many.centre.distanceTo(G.who.head); chirpAt = clock + 0.12 + Math.random() * (d < 14 ? 0.35 : 1.5); if (d < 60) hear(Math.random() < 0.5 ? 'city-chirp' : 'city-chirps', many.centre, 1.7); }
      if (clock > pageAt && G.who.inHall) { pageAt = clock + 1.2 + Math.random() * 4; if (book.v > 0.3) hear('city-page', book.p, 0.55); else if (book.pose === 'write') hear('city-reed', book.p, 0.9); }
    },
  };
}
