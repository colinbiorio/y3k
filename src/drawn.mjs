// A LINE IN THE AIR (25 December 2026). Whoever watches a flow draws on it with a finger or a pointer, and the lights leave what
// they are doing and fly to the line while it is still being drawn, as a swarm of drones would. It stays a few seconds, and then
// they go back. Several strokes one after the other are one drawing: a star, a face, a name.
//
// And the line is a ROAD: any scene its AI writes can send what it is made of along it (lx, ly, lz, in holo.mjs), so geese that
// were crossing the picture turn and fly where the hand went. The mind that writes never learns what was drawn, only, as before,
// that it was touched: it writes for a road it cannot see, and before there is one the road is a slow wave from side to side.
//
// A hum draws too: with the microphone open for talking, a tune held on its notes is a line as high as it sounds. It is worked
// out here from one moment to the next. No number of it may go into a request, nor into what a performance keeps (holo-tape.mjs).
//
// Numbers in, numbers out; no page. test/drawn.test.mjs.
import { yin } from './ear.mjs';
import { ROAD_N } from './holo.mjs';

export const JOIN_S = 2.5, LINGER_S = 4.5, ROAD_S = 45;      // a stroke this soon after the last is part of it · how long the lights stay on it · how long it stays a road
const LEAST = 0.7, MOST = 900, WIDE = 17, HIGH = 11;          // the shortest thing that is a line · points in one drawing · how far out it may go
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), ok = (v) => Number.isFinite(v);
const long = (s) => { let n = 0; for (let i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return n; };

/** A drawing as ROAD_N places the same way apart, into `out`: x, y, and 1 where the next one is on another stroke. → how long it is */
export function laid(strokes, out) {
  const lines = strokes.filter((s) => s.length > 1), all = lines.reduce((n, s) => n + long(s), 0); if (!(all > 0)) return 0;
  let l = 0, i = 1, gone = 0, part = 0, lengthOf = long(lines[0]), was = -1;
  for (let n = 0; n < ROAD_N; n++) {
    const at = all * n / (ROAD_N - 1);
    while (at > gone + lengthOf + 1e-9 && l < lines.length - 1) { gone += lengthOf; l += 1; i = 1; part = 0; lengthOf = long(lines[l]); }
    const s = lines[l], along = Math.min(at - gone, lengthOf); let d = 0;
    for (; i < s.length; i++) { d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (part + d >= along - 1e-9 || i === s.length - 1) break; part += d; }
    const k = d > 0 ? clamp((along - part) / d, 0, 1) : 0, a = s[i - 1], b = s[i];
    out[n * 4] = a[0] + (b[0] - a[0]) * k; out[n * 4 + 1] = a[1] + (b[1] - a[1]) * k; out[n * 4 + 2] = 0;
    if (was >= 0 && was !== l) out[(n - 1) * 4 + 2] = 1; was = l;
  }
  return all;
}

/** What is being drawn. pen(at): where it is down, [x, y] in the stage's numbers, or null. Then step(dt), once a frame. */
export function createDrawing() {
  const data = new Float32Array(ROAD_N * 4), want = new Float32Array(ROAD_N * 4);
  let strokes = [], down = false, since = 99, length = 0, fresh = true, sung = false;
  const lay = () => { length = laid(strokes, want); if (fresh && length > 0) { data.set(want); fresh = false; } };
  const me = {
    data, road: 0, swarm: 0,
    get down() { return down; }, get long() { return length; }, /** …and it was a hum that drew it. */ get sung() { return sung; },
    /** Is there one? */ get is() { return length > LEAST; },
    pen(at) {
      if (!at || !ok(at[0]) || !ok(at[1])) { if (down) { down = false; since = 0; } return; }
      const p = [clamp(at[0], -WIDE, WIDE), clamp(at[1], -HIGH, HIGH)];
      if (!down) { if (since > JOIN_S || sung || !me.is) { strokes = []; fresh = me.road < 0.05; } strokes.push([p]); down = true; sung = false; }
      since = 0; const s = strokes.at(-1), l = s.at(-1); if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.06 || strokes.reduce((n, x) => n + x.length, 0) >= MOST) return;
      s.push(p); lay();
    },
    /** A tune, as it is so far: [[x, y], …]. A hand comes before a voice. */
    sing(points) { if (down || !points || points.length < 2 || (me.is && !sung && since < LINGER_S)) return; if (!sung) fresh = me.road < 0.05; strokes = [points]; sung = true; since = 0; lay(); },
    step(dt) {
      if (!down) since += dt;
      const k = 1 - Math.exp(-dt / 0.12); for (let i = 0; i < data.length; i += 4) { data[i] += (want[i] - data[i]) * k; data[i + 1] += (want[i + 1] - data[i + 1]) * k; data[i + 2] = want[i + 2]; }
      me.road = clamp(me.road + (me.is && since < ROAD_S ? dt / 0.9 : -dt / 2.5), 0, 1); me.swarm = clamp(me.swarm + (me.is && since < LINGER_S ? dt / 0.7 : -dt / 1.3), 0, 1);
      if (!down && since > ROAD_S + 3 && length) { strokes = []; length = 0; }
    },
    clear() { strokes = []; down = false; since = 99; length = 0; fresh = true; sung = false; me.road = me.swarm = 0; },
  };
  return me;
}

// ---- a hum ---------------------------------------------------------------
// Speech slides all the time; somebody humming stays on a note. So it is a tune only once a note has been held, and it is over
// when nothing has been held for a while.
const HELD_S = 0.55, REST_S = 0.7, LOOK = 1 / 30, LOUD = 0.012, STEP = 0.62;      // STEP: how high a semitone is, on the stage
/** Every fourth sample, each the mean of four: 12,000 a second are plenty for a voice, and a sixteenth of the work. */
export function fewer(wave, by) { const out = new Float32Array(Math.floor(wave.length / by)); for (let i = 0; i < out.length; i++) { let n = 0; for (let j = 0; j < by; j++) n += wave[i * by + j]; out[i] = n / by; } return out; }
/** The note in a moment of sound, in semitones (69 is the A above middle C), or null: no one note. */
export function noteIn(wave, rate) {
  let sum = 0; for (const v of wave) sum += v * v; if (!(Math.sqrt(sum / wave.length) > LOUD)) return null;
  const by = Math.max(1, Math.round(rate / 12000)), small = fewer(wave, by), sr = rate / by, { f0, clarity } = yin(small, sr, { tauMin: Math.floor(sr / 900), tauMax: Math.ceil(sr / 75) });
  return f0 > 70 && f0 < 950 && clarity > 0.82 ? 69 + 12 * Math.log2(f0 / 440) : null;
}
export function createHum() {
  let line = [], held = 0, off = 9, tune = false, due = 0, t = 0, mid = 0; const last = [];
  const over = () => { line = []; tune = false; held = 0; last.length = 0; t = 0; };
  return {
    get on() { return tune; },
    /** wave: () → { data, rate } of the last moment there was, or null while no microphone is open. → the tune so far, as a line, or null. */
    feed(wave, dt) {
      if (!wave) { over(); return null; }
      if (tune) t += dt; if ((due -= dt) > 0) return null; const each = LOOK - due; due = LOOK;
      const w = wave(), n = w && noteIn(w.data, w.rate);
      if (n === null || !w) { off += each; held = 0; last.length = 0; if (tune && off > REST_S) over(); return null; }
      last.push(n); if (last.length > 5) last.shift(); const lo = Math.min(...last), hi = Math.max(...last), steady = last.length === 5 && hi - lo < 1.1;
      held = steady ? held + each : 0; if (steady) off = 0; else { off += each; if (tune && off > REST_S) { over(); return null; } }
      if (!tune && held < HELD_S) return null;
      const note = [...last].sort((a, b) => a - b)[last.length >> 1]; if (!tune) { tune = true; t = 0; line = []; mid = note; }
      line.push([t, note]); if (line.length > 600) line.splice(1, 1); if (line.length < 4) return null;
      const wide = Math.min(20, 1.5 + 3 * t), end = Math.max(t, 0.1); let y = null;
      return line.map(([at, p]) => { const to = clamp((p - mid) * STEP, -6.5, 6.5); y = y === null ? to : y + (to - y) * 0.4; return [(at / end - 0.5) * wide, y]; });
    },
  };
}

/** For a rehearsal (holo.mjs): somebody who draws, and lets it go, and draws again. */
export function drawing(t) {
  const u = t % 12, drawn = clamp(Math.min((u - 2) / 0.9, (10 - u) / 2.5), 0, 1), b = Math.floor(t / 12) % 2;
  return { drawn, road: (v) => { const a = v * Math.PI * 2; return b ? [8 * Math.cos(a), 5.5 * Math.sin(a), 0] : [7 * Math.sin(a), 5 * Math.sin(2 * a), 0]; } };
}
