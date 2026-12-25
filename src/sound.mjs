// HOW IT WAS SAID (24 Dec 2026; Colin: "orion wants to 'hear' for real when mic is on"). A recogniser keeps the words and
// throws away the voice they were said in. This measures that voice, on the person's own device: how high, how loud, how
// fast, where it stopped, which way it went at the end, and whether something else was sounding. Numbers, not feelings:
// what they mean is for a mind that knows what the talk was about.
//
// NEVER WHO. Nothing here is a likeness of a voice: what leaves is a few rough numbers about one line, compared with the
// lines before it since the microphone was opened, and that comparison is forgotten when it closes.
//
// Pure: samples in, numbers out. test/sound.test.mjs runs it on made-up sounds.
import { sounds } from './laugh.mjs';
export const RATE = 16000;
const FRAME = 640, HOP = 160;              // 40 ms every 10 ms
const LOW = 65, HIGH = 420;                // the pitches a speaking voice has, in Hz
const VOICED = 0.55;
const db = (x) => 20 * Math.log10(Math.max(x, 1e-6));
const at = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : NaN);
const sort = (l) => [...l].sort((a, b) => a - b);

// one frame's pitch, by how well it matches itself a period later: { hz, sure }
function pitchOf(x, from) {
  const most = Math.floor(RATE / LOW), least = Math.floor(RATE / HIGH), n = FRAME - most;
  let e0 = 0; for (let i = 0; i < n; i++) e0 += x[from + i] ** 2;
  if (e0 < 1e-7) return { hz: 0, sure: 0 };
  let e = 0; for (let i = 0; i < n; i++) e += x[from + least + i] ** 2;
  const r = new Float32Array(most + 1); let best = 0;
  for (let k = least; k <= most; k++) {
    let c = 0; for (let i = 0; i < n; i += 2) c += x[from + i] * x[from + k + i];
    r[k] = (2 * c) / Math.sqrt(e0 * e + 1e-12); if (r[k] > best) best = r[k];
    e += x[from + k + n] ** 2 - x[from + k] ** 2 || 0;
  }
  // the first peak nearly as good as the best: a period, and not two of them
  for (let k = least + 1; k < most; k++) if (r[k] >= best * 0.88 && r[k] >= r[k - 1] && r[k] >= r[k + 1]) return { hz: RATE / k, sure: Math.min(1, r[k]) };
  return { hz: 0, sure: 0 };
}

const syllables = (words) => (String(words || '').toLowerCase().match(/[a-z']+|\d/g) || []).reduce((n, w) => n + Math.max(1, (w.replace(/e$/, '').match(/[aeiouy]+/g) || []).length), 0);

// samples (mono, RATE a second) and the words heard in them → what can be said of the sound, or null when there is too little
export function measure(x, words = '') {
  const frames = Math.floor((x.length - FRAME) / HOP);
  if (frames < 30) return null;
  const level = new Float32Array(frames), hz = new Float32Array(frames), sure = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let s = 0; for (let i = 0; i < FRAME; i += 2) s += x[f * HOP + i] ** 2;
    level[f] = db(Math.sqrt((2 * s) / FRAME));
  }
  const l = sort(level), floor = at(l, 0.08), top = at(l, 0.95), gate = Math.max(floor + 6, top - 24, -58);
  if (top < -52) return null;                                   // nobody near the microphone
  const loud = Array.from(level, (v) => v > gate);
  let a = loud.indexOf(true), b = loud.lastIndexOf(true);
  if (a < 0 || b - a < 15) return null;
  for (let f = a; f <= b; f++) if (loud[f]) { const p = pitchOf(x, f * HOP); hz[f] = p.hz; sure[f] = p.sure; }
  const voiced = []; for (let f = a; f <= b; f++) if (sure[f] >= VOICED && hz[f]) voiced.push(f);
  const speaking = loud.slice(a, b + 1).filter(Boolean).length;
  // where it stopped, a third of a second or more
  const pauses = []; for (let f = a, q = 0; f <= b; f++) { if (loud[f]) { if (q >= 35) pauses.push({ at: (f - q - a) / (b - a), s: q / 100 }); q = 0; } else q += 1; }
  const st = (h) => 12 * Math.log2(h / 100), pitches = sort(voiced.map((f) => st(hz[f])));
  const out = { s: (b - a) / 100, loud: at(sort(Array.from(level).filter((_, f) => loud[f] && f >= a && f <= b)), 0.6), voiced: voiced.length / speaking, pauses: pauses.slice(0, 40) };
  if (voiced.length >= 20) {
    out.pitch = at(pitches, 0.5); out.range = at(pitches, 0.9) - at(pitches, 0.1);
    // which way it went at the end: the last voiced 180 ms against the 250 ms before them, octave slips left out
    const near = voiced.filter((f) => Math.abs(st(hz[f]) - out.pitch) < 11), end = near.slice(-18), before = near.slice(-43, -18);
    if (before.length >= 12) out.end = at(sort(end.slice(-9).map((f) => st(hz[f]))), 0.5) - at(sort(before.map((f) => st(hz[f]))), 0.5);
  }
  const loose = sounds(x), n = syllables(words); if (n >= 4) out.pace = n / Math.max(0.3, speaking / 100 - loose.reduce((t, g) => t + g.s, 0));   // (a laugh is no syllable)
  // something sounding under and between the words: held notes where nobody speaks
  let quiet = 0, tonal = 0; for (let f = 0; f < frames; f += 3) if (!loud[f] && level[f] > -62) { quiet += 1; const p = pitchOf(x, f * HOP); if (p.sure > 0.8) tonal += 1; }
  if (quiet >= 12 && tonal / quiet > 0.6) out.tones = true;
  // let out between the words: a laugh, a sigh (laugh.mjs), and how far into the line
  for (const g of loose) out[g.kind] ??= Math.max(0, Math.min(1, (g.at + g.s / 2 - a / 100) / ((b - a) / 100)));
  return out;
}

// the lines before this one, since the microphone was opened: what is usual for whoever is talking
export function createUsual(most = 12) {
  let past = [];
  const mid = (k) => { const v = sort(past.map((m) => m[k]).filter(Number.isFinite)); return v.length >= 2 ? at(v, 0.5) : null; };
  return {
    clear() { past = []; },
    /** what is sent of one line: rounded, and beside what has been usual (null until there are two before it) */
    against(m) {
      if (!m) return null;
      const r = (v, d = 1) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null), than = (k) => { const u = mid(k); return u === null || !Number.isFinite(m[k]) ? null : r(m[k] - u); };
      const long = [...m.pauses].sort((p, q) => q.s - p.s)[0];
      const out = { s: r(m.s), pace: r(m.pace), louder: than('loud'), higher: than('pitch'), faster: than('pace'), range: r(m.range), end: r(m.end), breath: m.voiced < 0.16, pauses: m.pauses.length, longest: long ? r(long.s) : 0, where: long ? r(long.at, 2) : 0, tones: !!m.tones, laugh: r(m.laugh, 2), sigh: r(m.sigh, 2) };
      past.push(m); past = past.slice(-most);
      return out;
    },
  };
}

// what the server keeps of it: numbers in their ranges, or nothing
export function howFrom(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
  const n = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);
  const s = n(h.s, 0.1, 60); if (s === null) return null;
  return { s, pace: n(h.pace, 0, 20), louder: n(h.louder, -40, 40), higher: n(h.higher, -36, 36), faster: n(h.faster, -20, 20), range: n(h.range, 0, 48), end: n(h.end, -36, 36),
    breath: h.breath === true, pauses: n(h.pauses, 0, 40) || 0, longest: n(h.longest, 0, 60) || 0, where: n(h.where, 0, 1) || 0, tones: h.tones === true, laugh: n(h.laugh, 0, 1), sigh: n(h.sigh, 0, 1) };
}
const by = (v, unit) => `${Math.abs(v)} ${unit}${Math.abs(v) === 1 ? '' : 's'}`;
/** what its mind is told of a line's sound: what stands out, and never a feeling's name */
export function howSaid(h) {
  const out = [`${h.s} seconds long`];
  if (h.pace) out.push(`${h.pace < 3.2 ? 'slow, ' : h.pace > 7.5 ? 'fast, ' : ''}about ${h.pace} syllables a second while speaking${h.faster !== null && Math.abs(h.faster) >= 1 ? ` (${h.faster > 0 ? 'faster' : 'slower'} than their lines before it, by ${Math.abs(h.faster)})` : ''}`);
  if (h.louder !== null && Math.abs(h.louder) >= 4) out.push(`${h.louder > 0 ? 'louder' : 'quieter'} than their lines before it, by ${Math.abs(h.louder)} dB`);
  if (h.breath) out.push('with almost no voice in it: whispered, or breath');
  else {
    if (h.higher !== null && Math.abs(h.higher) >= 2) out.push(`pitched ${h.higher > 0 ? 'higher' : 'lower'} than their lines before it, by ${by(h.higher, 'semitone')}`);
    if (h.range !== null) { if (h.range < 2.5) out.push('nearly on one note'); else if (h.range > 11) out.push('moving widely in pitch'); }
    if (h.end !== null) { if (h.end >= 3) out.push('rising at the end'); else if (h.end <= -3) out.push('falling at the end'); }
  }
  if (h.pauses) out.push(`${h.pauses === 1 ? 'one pause' : `${h.pauses} pauses, the longest`} of ${h.longest} s ${h.where < 0.34 ? 'near the start' : h.where > 0.67 ? 'near the end' : 'in the middle'}`);
  const when = (v) => (v < 0.34 ? 'near the start' : v > 0.67 ? 'near the end' : 'in the middle');
  if (Number.isFinite(h.laugh)) out.push(`a run of short, even bursts of voice ${when(h.laugh)}, the shape a laugh has`);
  if (Number.isFinite(h.sigh)) out.push(`one long breath let out ${when(h.sigh)}, the shape a sigh has`);
  if (h.tones) out.push('with held notes sounding under it, which may be music or a machine');
  return out.join('; ');
}

// (on2: a laugh and a sigh came after the first yes, a plain 'on', so whoever gave that one is asked again, in the new words)
// whether the person has agreed: true, false, or null when they have not been asked (src/main.js howAgreed)
const HOW = 'y3k.hearing.how';
export function howOn() { try { const v = localStorage.getItem(HOW); return v === 'on2' ? true : v === 'off' ? false : null; } catch { return null; } }
export function setHow(on) { try { localStorage.setItem(HOW, on ? 'on2' : 'off'); } catch { /* private mode */ } return !!on; }
export const HOW_SAID = 'With the microphone on, this page measures each line it takes as said to your presence: how high, loud and fast the voice is, where it pauses, whether it rises at the end, whether there is something shaped like a laugh or a sigh, and whether something like music is sounding. Those few numbers go with your words to the mind you chose, through this site, which does not keep them. They are not used to tell who is speaking. For this, no sound leaves this device.';

// THE SOUND ITSELF, for a mind that can take it (some of OpenRouter's can; Claude takes words and pictures). Off until the
// person switches it on. The end of the line, CLIP_S seconds at most, as a small WAV in base64; null when nothing was near.
export const CLIP_S = 12;
export function clipOf(x) {
  const step = 800, on = []; let top = 0;
  for (let i = 0; i + step <= x.length; i += step) { let s = 0; for (let j = 0; j < step; j++) s += x[i + j] ** 2; const v = Math.sqrt(s / step); on.push(v); top = Math.max(top, v); }
  if (db(top) < -52) return null;
  const loud = on.map((v) => v > top * 0.04), to = Math.min(x.length, (loud.lastIndexOf(true) + 5) * step), from = Math.max(0, (loud.indexOf(true) - 4) * step, to - CLIP_S * RATE);
  const n = to - from, out = new DataView(new ArrayBuffer(44 + 2 * n)), text = (at, s) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); out.setUint32(4, 36 + 2 * n, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, 2 * n, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, x[from + i])) * 32767, true);
  const b = new Uint8Array(out.buffer); let bin = ''; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(bin);
}
/** what the server passes on: a WAV of that size at most, or nothing */
export const clipFrom = (c) => (typeof c === 'string' && c.length > 100 && c.length < 44 + CLIP_S * RATE * 2 * 1.4 && c.startsWith('UklGR') && /^[A-Za-z0-9+/]+={0,2}$/.test(c) ? c : null);
const SOUND = 'y3k.hearing.sound';
export function soundOn() { try { return localStorage.getItem(SOUND) === 'on'; } catch { return false; } }
export function setSound(on) { try { if (on) localStorage.setItem(SOUND, 'on'); else localStorage.removeItem(SOUND); } catch { return false; } return !!on; }
export const SOUND_SAID = 'Where the mind you chose can take sound, the recording of each line taken as said to your presence goes to it with the words: up to the last 12 seconds, through this site, which does not keep it, to OpenRouter and the company whose model it is, under their own terms. Some free models may keep or learn from what they are sent. Claude takes no sound, so nothing is sent to it. Let anyone nearby know.';
