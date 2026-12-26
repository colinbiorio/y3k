// sound.js — WHAT IS HEARD THERE (GAME.md; 24 December 2026). The world was silent. Now the sea is louder the nearer it is, the
// wind rises with height and speed, a step sounds of what it lands on, and a shot is heard from where it is fired: to the
// left or the right, and duller from behind, so what the eye cannot see is told to the ear.
//
//  - Every sound is made in the browser, out of a few waves and one stretch of noise. Nothing is downloaded.
//  - It goes low while the person or their AI is speaking, and stops while the game waits, is closed, or is out of sight.
//  - The first half is numbers (the suite runs it); the second plays them, on any audio context (a test can give its own).
import { WARD } from './combat.js';
import { through } from './ear.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] || 0) - (b[1] || 0), a[2] - b[2]);

/** how far the nearest water is, looked for in eight directions; `wet(x, z)`. 0: on it; 140: none near */
export function shoreAt(wet, x, z) {
  if (wet(x, z)) return 0;
  for (const r of [8, 20, 45, 90]) for (let k = 0; k < 8; k++) if (wet(x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4))) return r;
  return 140;
}
/** the weather of a moment, each 0..1. `h`: { place, shore (m), high (m over the ground), speed (m/s), night, talking } */
export function weatherOf({ place = 'void', shore = 0, high = 0, speed = 0, night = false, talking = false, blows = null, rain = 0, roofed = false } = {}) {
  const up = clamp(high / 60, 0, 1), rush = clamp((speed - 5) / 40, 0, 1), far = Math.exp(-(shore + Math.max(0, high) * 0.7) / 55);
  return {
    sea: place === 'island' || place === 'road' ? 0.1 + 0.9 * far : place === 'city' ? 0.3 * far : 0.22 * Math.exp(-Math.max(0, high) / 30),      // the void's water is an inch deep, and still; a river goes by quietly
    wind: clamp((blows === null ? place === 'island' ? 0.16 : place === 'city' ? 0.1 : 0.05 : clamp(blows / 26, 0.03, 0.85) * (roofed ? 0.45 : 1)) + 0.4 * up + 0.75 * rush, 0, 1),
    rain: clamp((rain / 75) ** 0.45, 0, 1.1) * (rain > 0.1 ? 1 : 0) * Math.exp(-Math.max(0, high) / 400),
    night: rain > 0.5 ? 0 : (place === 'island' || place === 'city' || place === 'road') && night ? clamp(shore / 30, 0.15, 1) * (1 - up) : 0,             // crickets, among the palms
    roofed, all: (talking ? 0.3 : 1) * Math.exp(-Math.max(0, high) / 9000),                            // the air thins, and past it there is none to carry a sound
  };
}
/** where a sound stands to the one who hears: `yaw` the way they look. pan -1 left .. 1 right; dull 0..1, all behind; near 0..1 */
export function heardFrom(at, p, yaw) {
  const dx = at[0] - p[0], dz = at[2] - p[2], d = Math.hypot(dx, dz), near = 1 / (1 + dist(at, p) / 9);
  if (d < 0.6) return { pan: 0, dull: 0, near };
  return { pan: clamp((-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / d, -1, 1) * 0.85, dull: clamp(-(dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d, 0, 1), near };
}

// ---- the sounds: each a few parts, [wave, from Hz, to Hz, seconds, how loud, begins after s, sharpness of the noise's band]
export const NOTES = [146.83, 220, 293.66, 369.99];      // D, A, D, F sharp
const S = {
  sand: [['hiss', 1100, 480, 0.12, 0.45, 0, 0.7]], hard: [['hiss', 1500, 600, 0.05, 0.3, 0, 1], ['sine', 130, 80, 0.06, 0.16]],
  water: [['hiss', 1400, 500, 0.2, 0.3, 0, 0.9], ['sine', 420, 760, 0.07, 0.03, 0.03]], splash: [['hiss', 1800, 400, 0.45, 0.3, 0, 0.6], ['sine', 300, 620, 0.1, 0.05, 0.05]],
  jump: [['hiss', 500, 1100, 0.14, 0.24, 0, 0.8]], land: [['sine', 110, 55, 0.14, 0.3], ['hiss', 700, 250, 0.14, 0.16, 0, 0.6]],
  rush: [['hiss', 500, 2200, 0.28, 0.22, 0, 0.9]], lift: [['hiss', 300, 900, 0.5, 0.24, 0, 0.7]],
  cast: [['hiss', 700, 2600, 0.2, 0.16, 0, 1.4], ['triangle', 420, 760, 0.16, 0.09]], swing: [['hiss', 500, 1900, 0.34, 0.2, 0, 1.2]],
  home: [['triangle', 700, 440, 0.1, 0.07]], shield: [['sine', 220, 330, 0.22, 0.12], ['sine', 440, 660, 0.22, 0.05]],
  string: [['triangle', 300, 150, 0.16, 0.16], ['hiss', 2400, 1200, 0.09, 0.1, 0, 1.2]],
  toll: [['sine', 196, 196, 1.6, 0.2], ['sine', 540, 540, 0.8, 0.08], ['sine', 1059, 1059, 0.4, 0.04]],
  flame: [['hiss', 260, 900, 0.5, 0.26, 0, 0.5]], burst: [['hiss', 900, 120, 0.7, 0.42, 0, 0.4], ['sine', 90, 38, 0.5, 0.4]],
  hit: [['triangle', 520, 210, 0.12, 0.2], ['hiss', 2600, 900, 0.07, 0.14, 0, 1]], tick: [['hiss', 3200, 1600, 0.06, 0.28, 0, 1.2]],
  shot: [['sine', 1250, 380, 0.2, 0.26], ['hiss', 2200, 900, 0.08, 0.1, 0, 1.2]],
  turned: [['triangle', 880, 1320, 0.16, 0.18], ['hiss', 3000, 1800, 0.1, 0.1, 0, 1.2]], parry: [['triangle', 880, 1760, 0.3, 0.24], ['sine', 1318, 2637, 0.3, 0.1]],
  ward: [['sine', 659, 659, 1.1, 0.16], ['sine', 988, 988, 1.3, 0.12, 0.06], ['sine', 1319, 1319, 1.5, 0.08, 0.12]],
  hurt: [['sine', 150, 62, 0.26, 0.42], ['hiss', 500, 180, 0.18, 0.2, 0, 0.7]], down: [['sine', 220, 55, 0.9, 0.34]], rise: [['sine', 220, 440, 0.6, 0.14], ['sine', 330, 660, 0.7, 0.08, 0.1]],
  come: [['sine', 90, 260, 0.6, 0.18], ['hiss', 300, 1200, 0.5, 0.1, 0, 0.7]], broken: [['sine', 240, 45, 0.6, 0.36], ['hiss', 2400, 300, 0.6, 0.3, 0, 0.5], ['triangle', 1400, 500, 0.3, 0.08, 0.05]],
  // what is built, meeting something (things/): wood, stone, metal; and a joint letting go
  wood: [['triangle', 210, 120, 0.12, 0.3], ['hiss', 900, 300, 0.08, 0.2, 0, 0.9]], stone: [['sine', 120, 60, 0.16, 0.36], ['hiss', 1500, 400, 0.12, 0.26, 0, 0.8]], metal: [['triangle', 740, 700, 0.7, 0.16], ['sine', 1870, 1840, 0.5, 0.07], ['hiss', 2600, 1200, 0.05, 0.16, 0, 1]],
  tick: [['hiss', 3800, 2400, 0.018, 0.16, 0, 1.4], ['triangle', 1650, 1300, 0.03, 0.09]], tock: [['hiss', 2900, 1900, 0.02, 0.16, 0, 1.4], ['triangle', 1240, 980, 0.035, 0.1]],
  thunder: [['hiss', 170, 60, 3.4, 0.45, 0, 0.5], ['hiss', 90, 45, 4.6, 0.45, 0.35, 0.5], ['hiss', 240, 80, 1.1, 0.4, 0.15, 0.5]],
  crackle: [['hiss', 3400, 1500, 0.03, 0.3, 0, 0.8], ['hiss', 700, 300, 0.05, 0.12, 0.01, 0.8]], roar: [['hiss', 260, 200, 0.9, 0.16, 0, 0.5]], quench: [['hiss', 5200, 1800, 1.1, 0.3, 0, 0.4]], pour: [['hiss', 1900, 1500, 0.95, 0.12, 0, 0.35], ['hiss', 520, 430, 0.95, 0.14, 0, 0.5]],
  crack: [['hiss', 2600, 500, 0.14, 0.42, 0, 0.7], ['triangle', 260, 70, 0.16, 0.36], ['hiss', 1500, 400, 0.1, 0.24, 0.07, 0.8]],
  gold: [['sine', 330, 495, 0.4, 0.14], ['sine', 495, 742, 0.4, 0.07, 0.05]],
  // the journey's lights (journey.js): each its own note, heard from where it stands; the note as it wakes; all four at the end
  ...Object.fromEntries(NOTES.flatMap((f, i) => [[`lamp${i}`, [['sine', f, f, 2.6, 0.3], ['sine', f * 2, f * 2, 1.6, 0.07], ['sine', f * 3.01, f * 3.01, 0.9, 0.03]]],
    [`wake${i}`, [['sine', f, f, 3.4, 0.3], ['sine', f * 1.5, f * 1.5, 3, 0.12, 0.12], ['sine', f * 2, f * 2, 3.2, 0.12, 0.24], ['triangle', f * 4, f * 4, 1.4, 0.03, 0.36]]]])),
  chord: NOTES.flatMap((f, i) => [['sine', f, f, 7, 0.17, i * 0.42], ['sine', f * 2, f * 2, 5, 0.04, i * 0.42 + 0.1]]),
};
export const SOUNDS = S;
/** a world the light has just found, on a star nobody had come to (stars/dawn.mjs): a low bell that swells and is long in going */
export const FIRST_NOTE = (f) => [['sine', f, f, 6.5, 0.24], ['sine', f * 2, f * 2, 4.8, 0.1, 0.05], ['sine', f * 3, f * 3, 3.2, 0.035, 0.1], ['sine', f * 4.02, f * 4.02, 1.8, 0.02, 0.02]];
// what each thing that happens in a fight sounds like (combat.js events). null: it is seen, and makes no sound of its own
export const FIGHT = {
  cast: 'cast', catch: 'home', recall: 'home', whirl: 'swing', dive: 'swing', slam: 'burst', guard: 'shield', parry: 'parry', deflect: 'turned', ward: 'ward',
  nock: null, loose: 'string', volley: 'string', toll: 'toll', circle: 'toll', stun: 'gold', snare: 'gold', unsnare: null, line: 'tick', 'line-miss': null, 'line-off': null, lash: 'swing',
  throw: 'cast', ember: 'burst', flare: 'burst', wall: 'flame', flame: 'flame', 'flame-off': null, jet: 'flame', 'jet-off': null, fire: 'flame',
  bind: 'gold', 'bind-miss': null, join: 'parry', fling: 'swing', hit: 'hit', spark: 'tick', bolt: 'shot', dodge: 'jump', splash: 'water',
  hurt: 'hurt', down: 'down', rise: 'rise', spawn: 'come', broken: 'broken', gone: null, weapon: null,
};
export const MOVES = { jump: 'jump', land: 'land', dash: 'rush', fly: 'lift', walljump: 'jump' };
export const GATHERED = WARD.every;

const TOP = 0.6, MOST = 24;                    // how loud all of it may be; parts sounding at once
/** make(): the audio context, asked for at the press that opens the world. */
export function createGameSound({ make = () => new (window.AudioContext || window.webkitAudioContext)() } = {}) {
  let ctx = null, out = null, noise = null, air = null, ear = null, far = null, asked = false, alive = 0, on = true, asleep = null; const last = {};
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const band = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2.5); return s; };
  const slow = (hz, depth, param) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = hz; o.connect(g); g.connect(param); o.start(); return g.gain; };
  function open() {
    if (ctx) return;
    ctx = make();
    const hold = ctx.createDynamicsCompressor(); hold.threshold.value = -14; hold.ratio.value = 10; hold.attack.value = 0.004; hold.release.value = 0.2;
    out = gain(0, hold); hold.connect(gain(TOP, ctx.destination));
    const m = Math.floor(ctx.sampleRate * 3); noise = ctx.createBuffer(1, m, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
    // the weather, always going, each let up or down (step): the sea in two slow swells that never quite meet, the wind, the crickets
    const all = Math.min(20000, ctx.sampleRate * 0.45), tone = band('lowpass', all, 0.1, out);          // how high a sound still comes through the air there (ear.mjs)
    const shore = band('lowpass', all, 0.2, tone); air = { all, tone: tone.frequency, surf: shore.frequency, sea: gain(0, shore), wind: gain(0, tone), night: gain(0, out), rain: gain(0, out) };
    // rain: a wide hiss, and under it the drumming on whatever is near; under a roof the hiss is shut out and the drumming is left
    { const h = gain(0.16, air.rain), b = band('bandpass', 3400, 0.35, h); hiss(b); const d = gain(0.3, air.rain), l = band('lowpass', 620, 0.4, d); slow(0.7, 0.05, d.gain); hiss(l); air.hiss = h.gain; }
    for (const [hz, f, v, side] of [[0.11, 520, 0.24, -0.55], [0.073, 900, 0.12, 0.6]]) { const wide = ctx.createStereoPanner(); wide.pan.value = side; wide.connect(air.sea); const g = gain(v, wide), b = band('lowpass', f, 0.3, g); slow(hz, v * 0.7, g.gain); slow(hz, f * 0.45, b.frequency); hiss(b); }
    const lid = band('lowpass', all, 0.2, air.wind), w = band('bandpass', 380, 1.1, gain(0.42, lid)); air.sway = [slow(0.13, 150, w.frequency), slow(0.31, 60, w.frequency)]; hiss(w); air.pitch = w.frequency; air.lid = lid.frequency;
    for (const [hz, beat] of [[4150, 17], [4620, 21.5]]) { const g = gain(0.006, air.night), o = ctx.createOscillator(); o.frequency.value = hz; o.connect(g); slow(beat, 0.006, g.gain); slow(0.21, 0.003, g.gain); o.start(); }
  }
  /** one sound, now: `where` as heardFrom gives it, or nothing for the person's own */
  function play(name, where = null, loud = 1, parts = S[name]) {
    if (!ctx || !on || !parts || ctx.state === 'suspended' || alive + parts.length > MOST) return false;
    const t = ctx.currentTime; if (t - (last[name] ?? -9) < 0.045) return false;      // a dozen at once are one
    const E = ear && parts === S[name] ? through(ear, where ? (1 / Math.max(0.02, where.near) - 1) * 9 : 0) : null; if (E && !E.v) return false;          // no air, no sound; what the body does itself is felt
    last[name] = t; if (E) loud *= E.v;
    const pan = ctx.createStereoPanner(); pan.pan.value = where?.pan || 0; pan.connect(E?.top ? band('lowpass', E.top, 0.3, out) : out);
    const to = where?.dull > 0.05 ? band('lowpass', 5200 - 4300 * where.dull, 0.4, pan) : pan; let left = parts.length;
    for (const [wave, from, end, secs, v, after = 0, q = 1, sung = false] of parts) {
      const at = t + after, g = gain(0, to), stop = at + secs + 0.03; let src;
      // what is struck starts at once and dies away; what is sung swells, holds and falls, and its pitch rises a little before it does
      const top = Math.max(0.0002, v * loud * (where ? where.near : 1)); if (sung) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(top, at + secs * 0.18); g.gain.linearRampToValueAtTime(top * 0.75, at + secs * 0.6); g.gain.linearRampToValueAtTime(0, at + secs); }
      else { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(top, at + Math.min(0.008, secs / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + secs); }
      if (wave === 'hiss') { const b = band('bandpass', from, q, g); b.frequency.setValueAtTime(from, at); b.frequency.exponentialRampToValueAtTime(end, at + secs); src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.connect(b); src.start(at, Math.random() * 2.5); }
      else { src = ctx.createOscillator(); src.type = wave; src.frequency.setValueAtTime(from, at); if (sung) src.frequency.exponentialRampToValueAtTime(Math.max(from, end) * 1.07, at + secs * 0.3); src.frequency.exponentialRampToValueAtTime(end, at + secs); src.connect(g); src.start(at); }
      src.stop(stop); alive += 1; src.onended = () => { alive -= 1; if (!--left) try { pan.disconnect(); } catch { /* gone */ } };
    }
    return true;
  }
  return {
    /** In the press that opens the world: a browser lets a page be heard only from one. */
    start() { clearTimeout(asleep); if (!on) return; try { open(); ctx.resume?.()?.catch?.(() => {}); } catch (e) { console.warn('[void] no sound', e); ctx = null; } },
    /** every frame. `w`: weatherOf; `waits`: the game is paused, or out of sight */
    step(w, waits = false) {
      if (!ctx) return; const t = ctx.currentTime;
      out.gain.setTargetAtTime(on && !waits ? w.all : 0, t, waits ? 0.08 : 0.2);
      for (const k of ['sea', 'wind', 'night', 'rain']) air[k].gain.setTargetAtTime(w[k] || 0, t, 0.5);
      air.hiss.setTargetAtTime(w.roofed ? 0.045 : 0.16, t, 0.3);
      air.pitch.setTargetAtTime(w.hz || 300 + 700 * w.wind, t, 0.4); air.surf.setTargetAtTime(w.surf || air.all, t, 0.4); air.lid.setTargetAtTime(w.hz ? w.hz * 2.4 : air.all, t, 0.4); air.sway[0].setTargetAtTime(w.hz ? w.hz * 0.3 : 150, t, 0.4); air.sway[1].setTargetAtTime(w.hz ? w.hz * 0.13 : 60, t, 0.4); air.tone.setTargetAtTime(ear?.top || air.all, t, 0.3);
    },
    /** how it is heard there (ear.mjs earAt; null: at home), and what only the universe has (heard.js): fetched once it is wanted. Gives back how the wind blows just now */
    there(E, dt = 0, o = null) {
      ear = E; if (!ctx) return 1; if (!o) { if (far) { far.quiet(); } return 1; }
      if (!far) { if (!asked) { asked = true; import('./heard.js').then((m) => { far = m.createHeard({ ctx, out, noise, play }); }).catch(() => { asked = false; }); } return 1; }
      return far.step(dt, o);
    },
    play,
    /** what happened in the fight this frame, heard from the body at `p`, looking `yaw` */
    fight(evs, p, yaw) { for (const e of evs) { const n = FIGHT[e.type]; if (n) play(n, e.at ? heardFrom(e.at, p, yaw) : null, e.type === 'bolt' ? 1.6 : 1); } },
    /** the world is closed: it dies away, and then costs nothing */
    stop() { if (!ctx) return; out.gain.setTargetAtTime(0, ctx.currentTime, 0.1); clearTimeout(asleep); asleep = setTimeout(() => ctx?.suspend?.(), 900); },
    set on(v) { on = !!v; if (on) this.start(); else this.stop(); }, get on() { return on; },
    read: () => ({ on, open: !!ctx, state: ctx?.state || null, alive, level: out ? out.gain.value : 0, sea: air ? air.sea.gain.value : 0, wind: air ? air.wind.gain.value : 0, far: !!far }),
  };
}
