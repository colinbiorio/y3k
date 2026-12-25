// ============================================================================
// holo-sound.mjs — A HOLOGRAM'S SOUND.
//
// A film was silent but for its words. Its presence can now write what is heard
// as it writes what is seen: a line in a scene, or above the first scene for the
// whole film.
//
//   sound pad C3 E3 G3 B3 | A2 C3 E3 G3        chords, one after another
//   sound bell E5 - G5 C6 every .5 soft        one note, or a rest, at a time
//   sound sea quiet                            weather
//   sound flute D4*1.5 F4*.5 ~A4*3 - G4? every .6    a tune: notes of any length, soft and struck, one slid into
//   sound silence from 6 to 8                  nothing new, and what was struck rings away
//
// Every sound is made in the browser out of a few waves: nothing is downloaded,
// no service is asked, and it costs nothing. The first half of this file is
// arithmetic: a line and a moment go in, notes come out, so a film can be stopped
// and scrubbed and is the same for everyone. The motes can feel it: `beat` in a
// scene's lines is 1 as a note is struck and dies away with it. The second half
// plays it, softer while words are said. test/holo-sound.test.mjs.
// ============================================================================
import { speakers } from './sound-ready.js';
export const STRUCK = ['bell', 'glass', 'pluck', 'keys', 'drum', 'tick', 'heart'];
export const HELD = ['pad', 'strings', 'choir', 'flute', 'bass', 'hum'];
export const WEATHER = ['wind', 'sea', 'rain', 'fire', 'stream', 'birds', 'crickets'];
export const SOUNDS_MAX = 6;             // to a scene, and to the film
const STEPS_MAX = 64;
const SAME = { drip: 'glass', drop: 'glass', drops: 'glass', celesta: 'glass', gong: 'bell', marimba: 'pluck', kalimba: 'pluck', lute: 'pluck', koto: 'pluck', horn: 'strings', horns: 'strings', oboe: 'flute', whistle: 'flute', snare: 'tick', clap: 'tick', surf: 'sea', river: 'sea', rainfall: 'rain', flames: 'fire', chime: 'bell', chimes: 'bell', bells: 'bell', harp: 'pluck', guitar: 'pluck', piano: 'keys', kick: 'drum', drums: 'drum', thump: 'drum', heartbeat: 'heart', click: 'tick', hat: 'tick', violin: 'strings', cello: 'strings', string: 'strings', voices: 'choir', voice: 'choir', organ: 'pad', synth: 'pad', drone: 'hum', ocean: 'sea', waves: 'sea', water: 'sea', storm: 'wind', breeze: 'wind' };
const FORCE = { '!': 1.35, '?': 0.55 };
const LOUD = { quiet: 0.28, soft: 0.5, loud: 1 }, PLAIN = 0.75;
const NOTE = /^([a-g])(#|♯|b|♭)?(-?\d)?$/i, SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const r3 = (n) => Math.round(n * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12);
function midiOf(w, inst) {
  const m = NOTE.exec(w); if (!m) return null;
  const n = 12 * ((m[3] === undefined ? (inst === 'bass' || inst === 'hum' ? 2 : 4) : +m[3]) + 1) + SEMI[m[1].toLowerCase()] + (m[2] ? (/[#♯]/.test(m[2]) ? 1 : -1) : 0);
  return clamp(n, 24, 108);
}

/** What comes after the word "sound". → { inst, steps, every, from, to, vol, shape, once } or { odd: why } */
export function readSound(line) {
  const T = String(line).replace(/[,;:]/g, ' ').replace(/\|/g, ' | ').trim().split(/\s+/), word = (T.shift() || '').toLowerCase(), inst = SAME[word] || word;
  const kind = STRUCK.includes(inst) ? 'struck' : HELD.includes(inst) ? 'held' : WEATHER.includes(inst) ? 'weather' : inst === 'silence' ? 'silence' : null;
  if (!kind) return { odd: `there is no sound called ${word.slice(0, 24)}` };
  const o = { inst, steps: [], every: null, from: 0, to: null, vol: PLAIN, shape: null, once: false }; let bar = null, long = null;
  // With a length, a slide or a mark on any of its notes it is a tune: one note at a time, whoever plays it, and + for together
  const tune = kind !== 'weather' && T.some((w) => /^(?:~.|.+[*!?])/.test(w)), lens = [], force = [], slide = [];
  const toks = inst === 'drum' || inst === 'tick' || inst === 'heart';
  for (let i = 0; i < T.length; i++) {
    const w = T[i], l = w.toLowerCase(), secs = () => { const v = parseFloat(T[i + 1]); if (Number.isFinite(v)) i += 1; return Number.isFinite(v) ? v : null; };
    if (l in LOUD) o.vol = LOUD[l];
    else if (/^(swells?|fades?)$/.test(l)) o.shape = l.startsWith('sw') ? 'swell' : 'fade';
    else if (l === 'once') o.once = true;
    else if (/^slow(?:ing|er|s|ly)?$/.test(l)) o.slowing = true;
    else if (l === 'every') { const v = secs(); if (v === null) return { odd: 'every how long?' }; o.every = clamp(v, 0.1, 30); }
    else if (l === 'from' || l === 'at') o.from = clamp(secs() ?? 0, 0, 60);
    else if (l === 'to' || l === 'until') o.to = clamp(secs() ?? 60, 0, 60);
    else if (l === 'for') long = secs();
    else if (/^(s|sec|seconds)$/.test(l)) continue;
    else if (kind === 'weather' || kind === 'silence') return { odd: `${inst} has no notes` };
    else if (l === '|') bar = null;
    else if (tune) {
      const m = /^(~)?(.+?)([!?])?(?:\*(\d*\.?\d+))?([!?])?$/.exec(w), n = m?.[2] || '', rest = /^[-–—._]$/.test(n), notes = rest ? [] : toks && /^[xo*]$/i.test(n) ? [36] : n.split('+').map((v) => midiOf(v, inst));
      if (!m || notes.includes(null)) return { odd: `${w.slice(0, 16)} is not a note` };
      o.steps.push(notes.slice(0, 6)); lens.push(m[4] ? clamp(+m[4], 0.125, 32) : 1); force.push(FORCE[m[3] || m[5]] || 1); slide.push(!!m[1] && kind === 'held');
    }
    else {
      const rest = /^[-–—._]$/.test(l), hit = toks && /^[xo*]$/.test(l) ? [36] : null, notes = rest ? [] : hit || w.split('+').map((n) => midiOf(n, inst));
      if (notes.includes(null)) return { odd: `${w.slice(0, 16)} is not a note` };
      if (kind === 'held' && !rest) { if (!bar) { bar = []; o.steps.push(bar); } bar.push(...notes); if (bar.length > 6) bar.length = 6; }
      else { bar = null; o.steps.push(notes.slice(0, 6)); }
    }
  }
  if (long !== null) o.to = o.from + long;
  if (o.steps.length > STEPS_MAX) o.steps.length = STEPS_MAX;
  if (tune && o.steps.length) { o.lens = lens.slice(0, STEPS_MAX); if (force.some((v) => v !== 1)) o.force = force.slice(0, STEPS_MAX); if (slide.some(Boolean)) o.slide = slide.slice(0, STEPS_MAX); }
  if (kind === 'silence') { o.steps = [[]]; o.every = 0; }
  if (!o.steps.length) { if (kind === 'weather' || toks) o.steps = [[36]]; else if (inst === 'hum') o.steps = [[36, 43]]; else return { odd: `which notes does the ${inst} play?` }; }
  if (kind === 'weather') o.every = 0;
  if (kind === 'struck') o.every ??= inst === 'heart' ? 1.1 : 0.5;
  if (o.to !== null && o.to <= o.from) o.to = null;
  return o;
}
/** Its steps given their length: a scene's chords share the scene, a film's change every six seconds. 0: it goes on. */
export const settled = (s, seconds = null) => ({ ...s, every: s.every ?? (s.steps.length < 2 ? 0 : s.lens ? r3(clamp(((s.to ?? seconds ?? 12) - s.from) / lapOf(s).at.at(-1), 0.1, 2)) : seconds ? r3(Math.max(0.5, (seconds - s.from) / s.steps.length)) : 6) });
// When each of its steps begins, in steps, and last of all how long once round is. Slowing: the last of them take nearly twice as long.
const laps = new WeakMap();
function lapOf(s) {
  let l = laps.get(s.steps); if (l && l.lens === s.lens && l.slowing === !!s.slowing) return l;
  const n = s.steps.length, at = [0]; for (let i = 0; i < n; i++) at.push(at[i] + (s.lens?.[i] ?? 1) * (s.slowing && n > 1 ? 1 + 0.9 * (i / (n - 1)) ** 2 : 1));
  l = { at, lens: s.lens, slowing: !!s.slowing }; laps.set(s.steps, l); return l;
}
/** When its nth step begins, going round and round. */
const beginsAt = (s, n) => { const { at } = lapOf(s), N = s.steps.length; return s.from + s.every * (Math.floor(n / N) * at[N] + at[n % N]); };
/** Which step is on at u; below 0 before the first. */
function stepOn(s, u) {
  const { at } = lapOf(s), N = s.steps.length, v = (u - s.from) / s.every + 1e-9; if (v < 0) return -1;
  const lap = Math.floor(v / at[N]), rest = v - lap * at[N]; let i = 0; while (i < N - 1 && at[i + 1] <= rest) i += 1; return lap * N + i;
}
/** Written again from what was read of it. */
export function soundText(s) {
  const name = (n) => (['drum', 'tick', 'heart'].includes(s.inst) ? 'x' : NAMES[n % 12] + (Math.floor(n / 12) - 1)), held = HELD.includes(s.inst);
  const notes = WEATHER.includes(s.inst) || s.inst === 'silence' ? '' : s.lens ? ' ' + s.steps.map((c, i) => (s.slide?.[i] ? '~' : '') + (c.length ? c.map(name).join('+') : '-') + `*${s.lens[i]}` + (s.force?.[i] > 1 ? '!' : s.force?.[i] < 1 ? '?' : '')).join(' ') : ' ' + s.steps.map((c) => (c.length ? c.map(name).join(held ? ' ' : '+') : '-')).join(held ? ' | ' : ' ');
  const vol = Object.keys(LOUD).find((k) => LOUD[k] === s.vol);
  return `sound ${s.inst}${notes}${s.every ? ` every ${s.every}` : ''}${s.from ? ` from ${s.from}` : ''}${s.to !== null ? ` to ${s.to}` : ''}${vol ? ' ' + vol : ''}${s.shape ? ' ' + s.shape : ''}${s.once ? ' once' : ''}${s.slowing ? ' slowing' : ''}`;
}

// ---- when ------------------------------------------------------------------
const stepAt = (s, n) => (n < 0 || (s.once && n >= s.steps.length) ? null : s.steps[n % s.steps.length]);
/** The notes that begin in [a, b), u seconds into what it belongs to. → [{ u, notes, dur }] */
export function notesIn(s, a, b) {
  const out = [], end = Math.min(b, s.to ?? Infinity); if (s.inst === 'silence') return out;
  if (!s.every) { if (s.from >= a && s.from < end) out.push({ u: s.from, notes: s.steps[0], dur: (s.to ?? Infinity) - s.from }); return out; }
  for (let n = Math.max(0, stepOn(s, a)), most = n + 4000; out.length < 200 && n < most; n++) {
    const u = beginsAt(s, n), c = stepAt(s, n), i = n % s.steps.length;
    if (u >= end - 1e-9 || !c) break;
    if (u < a - 1e-6 * s.every || !c.length) continue;
    const e = { u, notes: c, dur: Math.min(beginsAt(s, n + 1) - u, (s.to ?? Infinity) - u) };
    if (s.force && s.force[i] !== 1) e.force = s.force[i];
    if (s.slide?.[i] && n) { const was = stepAt(s, n - 1); if (was?.length) e.slide = was.at(-1); }
    out.push(e);
  }
  return out;
}
/** A held note that was already sounding at u, as what is left of it: a film is let go of and taken up in the middle. */
export function heldAt(s, u) {
  if (STRUCK.includes(s.inst) || s.inst === 'silence' || u < s.from || u >= (s.to ?? Infinity)) return null;
  if (!s.every) return { u, notes: s.steps[0], dur: (s.to ?? Infinity) - u };
  const n = stepOn(s, u), c = stepAt(s, n);
  return c?.length ? { u, notes: c, dur: Math.min(beginsAt(s, n + 1), s.to ?? Infinity) - u } : null;
}
/** How loud it is at u, by its swell or its fade over its length. */
export function levelAt(s, u, seconds) {
  if (!s.shape) return s.vol;
  const k = clamp((u - s.from) / Math.max(0.1, (s.to ?? Math.max(seconds, s.from + 0.1)) - s.from), 0, 1);
  return s.vol * (s.shape === 'swell' ? k : 1 - k);
}
/** What the motes feel of it: 1 as a loud note is struck, dying away. */
export function beatAt(s, u) {
  if (!(STRUCK.includes(s.inst) || (s.lens && s.every)) || u < s.from) return 0;
  const last = stepOn(s, u);
  for (let n = last; n >= 0 && n > last - 12; n--) {
    const at = beginsAt(s, n), c = at < (s.to ?? Infinity) ? stepAt(s, n) : null;
    if (c?.length) return Math.min(1, s.vol * (s.force?.[n % s.steps.length] ?? 1)) * Math.exp(-5 * (u - at));
  }
  return 0;
}
/** All of it at once: a scene's own sounds t seconds in, and the film's, T seconds in. */
export const beatIn = (holo, k, t, T) => (silentIn(holo, k, t, T) ? 0 : Math.max(0, ...(holo.scenes[k]?.sounds || []).map((s) => beatAt(s, t)), ...(holo.sounds || []).map((s) => beatAt(s, T))));
const inSilence = (s, u) => s.inst === 'silence' && u >= s.from && u < (s.to ?? Infinity);
/** Has it asked for silence now? A scene's own is for everything, the film's sounds too. */
export const silentIn = (holo, k, t, T) => (holo.scenes[k]?.sounds || []).some((s) => inSilence(s, t)) || (holo.sounds || []).some((s) => inSilence(s, T));
const WHERE_ = { wind: [2, 8], sea: [0, 6], rain: [8, 15], fire: [1, 7], stream: [6, 13], birds: [11, 15], crickets: [12, 15], drum: [0, 3], heart: [0, 2], tick: [11, 14] };
/** All that is sounding, as sixteen numbers from low to high, for a picture of it (song.mjs levels): C2 is the lowest and C7 the highest. */
export function levelsIn(holo, k, t, T, out = new Float32Array(16)) {
  out.fill(0); if (silentIn(holo, k, t, T)) return out;
  const put = (s, m, v) => { const w = WHERE_[s.inst], a = w ? w[0] : clamp(Math.round((m - 36) / 4), 0, 15), b = w ? w[1] : a; for (let i = a; i <= b; i++) out[i] = Math.max(out[i], v); };
  const one = (s, u, seconds) => {
    if (s.inst === 'silence' || u < s.from) return; const loud = Math.sqrt(clamp(levelAt(s, u, seconds), 0, 1));
    if (STRUCK.includes(s.inst)) { for (const e of notesIn(s, Math.max(0, u - 1.2), u + 1e-3)) for (const m of e.notes) put(s, m, Math.min(1, loud * Math.sqrt(e.force || 1)) * Math.exp(-2.4 * (u - e.u))); return; }
    const h = heldAt(s, u); if (!h) return;
    if (WEATHER.includes(s.inst)) { put(s, 0, 0.42 * loud * (0.7 + 0.3 * Math.sin(u * 0.9))); return; }
    const n = s.every ? beginsAt(s, stepOn(s, u)) : s.from, age = u - n; for (const m of h.notes) put(s, m, 0.95 * loud * Math.min(1, 0.25 + age * 3) * (0.62 + 0.38 * Math.exp(-age * 1.2)));
  };
  for (const s of holo.scenes[k]?.sounds || []) one(s, t, holo.scenes[k].seconds); for (const s of holo.sounds || []) one(s, T, holo.seconds || 60);
  return out;
}
// The tune is the line whose notes have lengths, or else the first that is struck one note at a time.
const melodic = (s) => s.every > 0 && s.steps.some((c) => c.length) && !['drum', 'tick', 'heart'].includes(s.inst);
export const tuneOf = (sounds) => (sounds || []).find((s) => s.lens && melodic(s)) || (sounds || []).find((s) => STRUCK.includes(s.inst) && melodic(s)) || null;
/** How high its tune is at u, 0 (C3) to 1 (C6): the note that is on, or the last there was, come to quickly and never jumped to. */
export function tuneAt(s, u) {
  const high = (c) => clamp((c.at(-1) - 48) / 36, 0, 1), first = s.steps.find((c) => c.length); let n = stepOn(s, Math.min(u, (s.to ?? Infinity) - 1e-6)); if (n < 0) return high(first);
  if (s.once) n = Math.min(n, s.steps.length - 1);
  const back = (m) => { for (let k = m; k >= 0 && k > m - s.steps.length - 1; k--) if (stepAt(s, k)?.length) return k; return -1; }, a = back(n); if (a < 0) return high(first);
  const b = back(a - 1), to = high(stepAt(s, a)); return b < 0 ? to : to + (high(stepAt(s, b)) - to) * Math.exp(-Math.max(0, u - beginsAt(s, a)) / 0.07);
}
/** …of a scene, t seconds in, or of the whole film. 0: there is none. */
export function tuneIn(holo, k, t, T) { const own = tuneOf(holo.scenes[k]?.sounds); if (own) return tuneAt(own, t); const all = tuneOf(holo.sounds); return all ? tuneAt(all, T) : 0; }
/** An ending for one that wrote none: its own theme begun once more, slower, and come home to its last note. text: the theme's line. */
export function homeward(text) {
  const s = readSound(String(text || '').replace(/^\s*sound\s+/i, '')), notes = s.odd ? [] : s.steps.filter((c) => c.length); if (notes.length < 4) return null;
  return [{ ...settled(s), steps: [...notes.slice(0, 3), notes.at(-1)], lens: [1.5, 1, 1.5, 4], force: undefined, slide: undefined, every: 0.7, from: 0, to: null, vol: LOUD.soft, shape: null, once: true, slowing: true }];
}
/** How long an ending takes, in seconds: no more than eight. */
export const ENDING_MOST = 8;
export const lastsFor = (list) => Math.min(ENDING_MOST, Math.max(0, ...list.map((s) => (s.to ?? (s.every ? beginsAt(s, s.steps.length) : s.from + 3.5)) + 1.8)));      // and the last of it dies away in that

// ---- the playing -----------------------------------------------------------
const AHEAD = 0.18;                  // seconds put to the card before they are due
const MOST = 48;                     // notes at once
const TRIM = { bell: 0.2, glass: 0.2, pluck: 0.34, keys: 0.28, drum: 0.7, tick: 0.16, heart: 0.75, pad: 0.075, strings: 0.07, choir: 0.22, flute: 0.1, bass: 0.16, hum: 0.095, wind: 0.34, sea: 0.4, rain: 0.13, fire: 0.3, stream: 0.3, birds: 0.16, crickets: 0.035 };
const RELEASE = { pad: 1.6, strings: 0.7, choir: 1.1, flute: 0.25, bass: 0.3, hum: 1.5 }, ATTACK = { pad: 0.9, strings: 0.35, choir: 0.6, flute: 0.07, bass: 0.04, hum: 1.2 };

/** make(): the audio context, asked for at the press. level: how loud all of it is (a place is quieter than a film). */
export function createHoloSound({ make = () => new (window.AudioContext || window.webkitAudioContext)(), level = 1, over = null } = {}) {      // over: another of these, whose limiter, switch and video this one plays through (a duet, duet.js)
  let ctx = null, out = null, ear = null, taking = null, wet = null, noise = null, layers = new Map(), alive = 0, sleep = 0, quiet = false, last = null, wanted = false, closing = 0;
  function open() {
    if (ctx) return ctx;
    ctx = over ? over.context : make(); if (!ctx) return null;
    const hold = ctx.createDynamicsCompressor(); hold.threshold.value = -16; hold.knee.value = 12; hold.ratio.value = 12; hold.attack.value = 0.004; hold.release.value = 0.25;
    out = ctx.createGain(); out.gain.value = 0;
    const top = ctx.createGain(); top.gain.value = 0.75 * level;       // the limiter's own make-up is taken back: it stays under a voice
    out.connect(hold); hold.connect(top); ear = ctx.createGain(); ear.gain.value = quiet ? 0 : 1; top.connect(ear); ear.connect(over ? over.out.into : ctx.destination); out.top = top; out.into = hold;
    // a room for it: two and a half seconds of noise dying away, darker as it goes
    const n = Math.floor(ctx.sampleRate * 2.6), imp = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const p = i / n; low += ((Math.random() * 2 - 1) - low) * (0.75 - 0.62 * p); d[i] = low * (1 - p) ** 3.2; } }
    const room = ctx.createConvolver(); room.buffer = imp; wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(room); room.connect(out);
    const m = Math.floor(ctx.sampleRate * 3); noise = ctx.createBuffer(1, m, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const wave = (type, f, at, end, to, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(at); if (Number.isFinite(end)) o.stop(end); return o; };
  const pass = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (at, end, to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(at, Math.random() * 2.5); if (Number.isFinite(end)) s.stop(end); return s; };
  const slow = (f, depth, param, at, end) => { const g = ctx.createGain(); g.gain.value = depth; g.connect(param); return wave('sine', f, at, end, g); };
  const track = (g, src) => { alive += 1; src.onended = () => { alive -= 1; try { g.disconnect(); } catch { /* gone */ } }; };

  // one that is struck: a few partials, each dying in its own time
  function strike(l, notes, at, force = 1) {
    for (const n of notes) {
      if (alive >= MOST) return;
      const f = pitch(n), g = gain(TRIM[l.s.inst] * force / Math.sqrt(notes.length), l.g); let end = at;
      const part = (type, hz, v, dies, soft = 0.004) => { if (hz > ctx.sampleRate * 0.45) return null; const e = gain(0, g); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(v, at + soft); e.gain.exponentialRampToValueAtTime(0.0001, at + dies); const o = wave(type, hz, at, at + dies + 0.02, e); if (at + dies > end) { end = at + dies; part.longest = o; } return o; };
      switch (l.s.inst) {
        case 'bell': part('sine', f, 1, 3.4); part('sine', f * 2.756, 0.45, 1.7); part('sine', f * 5.404, 0.2, 0.7); part('sine', f * 0.5, 0.25, 2.6, 0.02); break;
        case 'glass': part('sine', f, 1, 2.4, 0.03); part('sine', f * 2.002, 0.35, 1.8, 0.05); part('sine', f * 3.011, 0.12, 1.1, 0.02); break;
        case 'pluck': { part('triangle', f, 1, 1.5); part('sine', f * 2, 0.4, 0.7); part('sine', f * 3, 0.18, 0.35); break; }
        case 'keys': [1, 0.5, 0.26, 0.13, 0.08].forEach((v, k) => part('sine', f * (k + 1) * (1 + 0.0004 * k * k), v, 2.6 / (1 + 0.55 * k) * clamp(330 / f, 0.35, 1.4))); break;
        case 'tick': { const e = gain(0, pass('highpass', 5200, 0.7, g)); e.gain.setValueAtTime(1, at); e.gain.exponentialRampToValueAtTime(0.0001, at + 0.06); part.longest = hiss(at, at + 0.08, e); break; }
        default: {
          const thump = (t, v) => { const e = gain(0, g); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); const o = wave('sine', 120, t, t + 0.45, e); o.frequency.setValueAtTime(l.s.inst === 'heart' ? 88 : 132, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12); part.longest = o; };
          thump(at, 1); if (l.s.inst === 'heart') thump(at + 0.24, 0.7);
        }
      }
      if (part.longest) track(g, part.longest);
    }
  }
  // one that is held: it comes in, stays, and is let go
  function holds(l, e, at) {
    const i = l.s.inst, off = Number.isFinite(e.dur) ? at + e.dur : Infinity, rel = RELEASE[i], end = off + rel + 0.05, g = gain(0, l.g), v = TRIM[i] * (e.force || 1) / Math.sqrt(e.notes.length);
    if (alive >= MOST) return;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + Math.min(ATTACK[i], Number.isFinite(e.dur) ? e.dur * 0.6 : 9));
    const src = [];
    let to = i === 'pad' ? pass('lowpass', 950, 0.4, g) : i === 'strings' ? pass('lowpass', 2300, 0.3, g) : i === 'bass' ? pass('lowpass', 520, 0.4, g) : g;
    if (i === 'pad') src.push(slow(0.11, 320, to.frequency, at, end));
    if (i === 'choir') { const mix = gain(1, g); to = ctx.createGain(); for (const [f, q, a] of [[520, 7, 1], [980, 9, 0.6], [2500, 10, 0.22]]) { const b = pass('bandpass', f, q, gain(a, mix)); to.connect(b); } }
    for (const n of e.notes) {
      const f = pitch(n);
      if (i === 'pad') src.push(wave('sawtooth', f, at, end, to, -7), wave('sawtooth', f, at, end, to, 6));
      else if (i === 'strings') { const o = wave('sawtooth', f, at, end, to, -4); src.push(o, wave('sawtooth', f, at, end, to, 5), slow(5.1, 7, o.detune, at, end)); }
      else if (i === 'choir') { const o = wave('sawtooth', f, at, end, to, -5); src.push(o, wave('sawtooth', f, at, end, to, 6), slow(4.6, 11, o.detune, at, end)); }
      else if (i === 'flute') { const o = wave('sine', f, at, end, to); src.push(o, wave('triangle', f * 2, at, end, gain(0.12, to)), slow(5, 9, o.detune, at, end)); }
      else if (i === 'bass') src.push(wave('triangle', f, at, end, to), wave('sine', f, at, end, to));
      else src.push(wave('sine', f, at, end, to, -3), wave('sine', f, at, end, to, 4), wave('sine', f * 2, at, end, gain(0.2, to)));
    }
    // slid into: every wave of it begins where the last note was
    if (e.slide) { const over = Math.min(0.22, e.dur * 0.5), by = 2 ** ((e.slide - e.notes.at(-1)) / 12); for (const o of src) if (o.frequency && o.frequency.value > 30) { const f = o.frequency.value; o.frequency.setValueAtTime(f * by, at); o.frequency.exponentialRampToValueAtTime(f, at + over); } }
    if (Number.isFinite(off)) { g.gain.setValueAtTime(v, Math.max(off, at + ATTACK[i])); g.gain.setTargetAtTime(0, off, rel / 4); }
    track(g, src[src.length - 1]); if (off === Infinity) l.on.push(...src); else l.due.push({ src, end });
  }
  function weather(l, e, at) {
    const i = l.s.inst, g = gain(0, l.g); g.gain.setTargetAtTime(TRIM[i], at, 0.6);
    const src = [], end = Number.isFinite(e.dur) ? at + e.dur + 1.5 : Infinity; if (end < Infinity) g.gain.setTargetAtTime(0, at + e.dur, 0.4);
    if (i === 'wind') { const f = pass('bandpass', 420, 1.6, g); src.push(hiss(at, end, f), slow(0.13, 210, f.frequency, at, end), slow(0.31, 90, f.frequency, at, end)); }
    else if (i === 'sea') { const b = gain(0.55, g), f = pass('lowpass', 620, 0.3, b); src.push(hiss(at, end, f), slow(0.12, 0.42, b.gain, at, end), slow(0.12, 330, f.frequency, at, end)); }
    else if (i === 'rain') { const f = pass('highpass', 1900, 0.3, pass('lowpass', 8200, 0.3, g)); src.push(hiss(at, end, f)); }
    else if (i === 'stream') { l.wet = at + 0.3; l.nest = g; const a = pass('bandpass', 620, 1.1, gain(0.6, g)), b = pass('bandpass', 1700, 2.2, gain(0.25, g)), n = hiss(at, end, a); n.connect(b); src.push(n, slow(0.43, 190, a.frequency, at, end), slow(1.7, 120, a.frequency, at, end), slow(2.9, 420, b.frequency, at, end)); }
    else if (i === 'crickets') for (const [f, beat, rest, v] of [[4350, 31, 0.83, 0.7], [4720, 27, 0.57, 0.4]]) { const gate = gain(0.35, g), trill = gain(v * 0.5, gate); src.push(wave('sine', f, at, end, trill), slow(beat, v * 0.5, trill.gain, at, end), slow(rest, 0.45, gate.gain, at, end)); }
    else if (i === 'birds') { l.sing = at + 0.6 + Math.random() * 2; l.nest = g; src.push(wave('sine', 20, at, end, gain(0, g))); }
    else { const f = pass('lowpass', 420, 0.5, g); src.push(hiss(at, end, f)); const c = gain(0, pass('bandpass', 2600, 1.2, g)); l.crackle = c; src.push(hiss(at, end, c)); }
    track(g, src[0]); if (end === Infinity) l.on.push(...src); else l.due.push({ src, end });
  }
  // a bird: a few short notes that slide, from one side or the other, and then it listens
  function chirp(l, at) {
    const side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (side.pan) side.pan.value = Math.random() * 1.6 - 0.8; side.connect(l.nest);
    const low = 2100 + Math.random() * 1700, bend = 0.75 + Math.random() * 0.6, long = 0.06 + Math.random() * 0.09, many = 2 + Math.floor(Math.random() * 5), v = 0.35 + Math.random() * 0.65; let t = at, o = null;
    for (let n = 0; n < many; n++) {
      const g = gain(0, side), f = low * (1 + 0.12 * Math.sin(n * 2.1)); o = wave('sine', f, t, t + long + 0.03, g); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * bend, t + long);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + long * 0.25); g.gain.linearRampToValueAtTime(0, t + long); t += long * (1.35 + Math.random() * 0.5);
    }
    track(side, o); return t;
  }
  // a bubble in a stream: a small round note that rises as it closes
  function bubble(l, at) {
    const g = gain(0, l.nest), f = 330 + Math.random() * Math.random() * 1100, long = 0.03 + Math.random() * 0.06, o = wave('sine', f, at, at + long + 0.02, g);
    o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.5), at + long);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.3, at + 0.006); g.gain.linearRampToValueAtTime(0, at + long); track(g, o);
  }
  const begin = (l, e, at) => (STRUCK.includes(l.s.inst) ? strike(l, e.notes, at, e.force) : WEATHER.includes(l.s.inst) ? weather(l, e, at) : holds(l, e, at));
  function letGo(l, over) {
    const t = ctx.currentTime; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, over / 4);
    for (const s of [...l.on, ...l.due.filter((d) => d.end > t + over).flatMap((d) => d.src)]) { try { s.stop(t + over + 0.1); } catch { /* over */ } }
    setTimeout(() => { try { l.g.disconnect(); l.send.disconnect(); } catch { /* gone */ } }, (over + 4) * 1000);
  }
  function layer(s, u) {
    const l = { s, g: gain(0, out), send: null, on: [], due: [], upto: u, crackle: null }; l.send = gain(WEATHER.includes(s.inst) || s.inst === 'drum' || s.inst === 'heart' || s.inst === 'bass' ? 0.08 : 0.45, wet); l.g.connect(l.send);
    const h = heldAt(s, u); if (h && s.from < u) begin(l, h, ctx.currentTime);
    return l;
  }
  const hush = (over = 0.25) => { for (const l of layers.values()) letGo(l, over); layers = new Map(); last = null; };
  /** Every frame a film is on: k, t: the scene and how far in (t goes on past its end while it waits); T: the film. */
  function at({ holo, k, t, T, playing, talking, music = false }) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!playing || (quiet && !taking)) { if (layers.size) hush(0.2); return; }
    // dragged, or left behind by a stalled page: begun again from here
    if (last && (T < last.T - 0.05 || T > last.T + 0.6)) hush(0.12);
    const lap = last ? Math.min(0.2, Math.max(0, now - last.now)) : 0.016; last = { T, now };      // it crackles as often on a slow clock as a fast one
    out.gain.setTargetAtTime(music ? 0.1 : talking ? 0.42 : 1, now, music ? 0.6 : 0.12);      // music of theirs is on: it dances to that, and does not play over it
    const want = new Map();
    (holo.scenes[k]?.sounds || []).forEach((s, i) => want.set(`${k}:${i}`, [s, t, holo.scenes[k].seconds]));
    (holo.sounds || []).forEach((s, i) => want.set(`all:${i}`, [s, T, holo.seconds]));
    for (const [id, l] of layers) if (!want.has(id)) { letGo(l, 1.2); layers.delete(id); }
    // what holds a chord makes way for a tune: a low hum was louder than the flute above it
    const lead = [...want.values()].map(([s]) => s).find((s) => s.lens && melodic(s)), part = (s) => (!lead ? 1 : s === lead ? 1.3 : HELD.includes(s.inst) && !s.lens ? 0.5 : 1);
    for (const [id, [s, u, seconds]] of want) {
      let l = layers.get(id); if (!l) { l = layer(s, u); layers.set(id, l); }
      // silence: what is held is let go of, and what was struck rings away
      const still = silentIn(holo, k, t, T), rings = STRUCK.includes(s.inst); if (!(still && rings)) l.g.gain.setTargetAtTime(still ? 0 : levelAt(s, u, seconds) * part(s), now, still ? 0.12 : 0.05);
      if (u + AHEAD > l.upto) { for (const e of notesIn(s, l.upto, u + AHEAD)) if (!silentIn(holo, k, t + e.u - u, T + e.u - u)) begin(l, e, Math.max(now, now + e.u - u)); l.upto = u + AHEAD; }
      if (l.crackle && Math.random() < 1 - Math.exp(-5.6 * lap)) { const c = l.crackle.gain; c.setValueAtTime(0.25 + Math.random(), now); c.setTargetAtTime(0, now + 0.004, 0.012); }
      if (l.sing && l.sing < now + AHEAD) l.sing = chirp(l, Math.max(now, l.sing)) + 0.5 + Math.random() * Math.random() * 7;
      while (l.wet && l.wet < now + AHEAD) { if (alive < MOST) bubble(l, Math.max(now, l.wet)); l.wet = Math.max(now, l.wet) + 0.015 - Math.log(1 - Math.random()) * 0.07; }
      l.due = l.due.filter((d) => d.end > now);
    }
  }
  return {
    /** In the press that begins it: a browser lets a page be heard only from one. */
    start() {
      clearTimeout(sleep); clearTimeout(closing); wanted = true; if (over) { open(); return; }
      const w = !ctx && speakers(); if (w) { w.then(() => { if (wanted && !ctx) this.start(); }); return; }      // it goes on without a sound for a moment, and does not stop for one
      try { open(); const r = ctx.resume?.(); r?.catch?.(() => {}); } catch (e) { console.warn('[sound]', e); ctx = null; }
    },
    at,
    /** It is over, and it ends as it was written to (a scene's `ending` lines): what was on makes way, and these are played once. → how many seconds they take */
    finish(list) {
      if (!ctx || (quiet && !taking) || !list?.length || (!over && ctx.state !== 'running')) { this.stop(); return 0; }
      hush(1.2); wanted = false; clearTimeout(sleep); const now = ctx.currentTime, long = lastsFor(list);
      out.gain.setTargetAtTime(0.8, now, 0.1);
      list.forEach((s, i) => { const l = layer(s, 0); l.g.gain.setValueAtTime(s.vol, now); for (const e of notesIn({ ...s, once: true }, 0, long - 1.5)) begin(l, { ...e, dur: Math.max(0.2, Math.min(e.dur, long - 1.8 - e.u)) }, now + 0.25 + e.u); layers.set(`end:${i}`, l); });
      clearTimeout(closing); closing = setTimeout(() => hush(1), long * 1000); if (!over) sleep = setTimeout(() => { ctx?.suspend?.(); }, (long + 5) * 1000);
      return long;
    },
    stop() { wanted = false; clearTimeout(closing); if (!ctx) return; hush(1.2); clearTimeout(sleep); if (!over) sleep = setTimeout(() => { ctx?.suspend?.(); }, 5000); },
    /** The page is not being looked at: no film goes on, so no chord does either. */
    away(on) { if (!ctx) return; if (over) { if (on) hush(0.1); return; } if (on) { hush(0.1); setTimeout(() => { if (document.hidden) ctx.suspend(); }, 300); } else { clearTimeout(sleep); ctx.resume(); } },
    set quiet(on) { quiet = !!on; if (!ctx) return; ear.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.04); if (quiet && !taking) hush(0.15); },
    /** What is played, for a video of it (holo-video.mjs): heard there even with the sound off here. null: no more. */
    take(on) {
      if (taking) { try { out.top.disconnect(taking); } catch { /* gone */ } taking = null; }
      if (on && ctx?.createMediaStreamDestination) { taking = ctx.createMediaStreamDestination(); out.top.connect(taking); }
      return taking?.stream || null;
    }, get quiet() { return quiet; },
    get playing() { return layers.size; }, get context() { return ctx; }, get out() { return out; },
  };
}
