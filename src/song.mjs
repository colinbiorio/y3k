// WHAT THE FLOW MOVES TO (25 December 2026): music, a hum, a voice, a hand on a table, as numbers a field of light can follow.
//
// It is given the spectrum of what is heard, from a microphone the person has open for talking (voice.js spectrum) or from
// music they are playing or sharing here (listen.js spectrum), and makes of it how loud, how low, how high, each beat, and the
// last three seconds of sixteen bands. All of it is worked out on this page, from one picture to the next, and is only drawn:
// nothing is kept, nothing is sent, and the mind that writes the flow is never told any of it. The microphone's own notice
// (legal.html, terms-hearing) promises that, so a number from here must never go into a request.
//
// AND IT CANNOT FLASH. What follows sound follows drums, and light that goes up and down more than three times a second can
// harm (WCAG 2.3.1). So every number here rises at most once in GAP seconds, whatever is played: a roll of drums is one swell.
export const BANDS = 16, ROWS = 96, RATE = 30;       // the bands, and how many moments of them are kept, thirty a second
export const GAP = 0.36;
const LOW = 55, HIGH = 9000, GONE = 0.15;            // hertz; and how little is nothing
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** A number that follows another quickly up and slowly down, and never rises again within GAP of its last rise. */
export function createSwell(up = 0.04, down = 0.2) {
  let v = 0, rose = -9, rising = false, t = 0;
  return (to, dt) => {
    t += dt;
    if (to > v) {
      if (!rising && t - rose < GAP) { v *= Math.exp(-dt / (down * 3)); return v; }
      if (!rising) { rising = true; rose = t; }
      v += (to - v) * (1 - Math.exp(-dt / up));
    } else { rising = false; v += (to - v) * (1 - Math.exp(-dt / down)); }
    return v;
  };
}

export function createSong() {
  // squared, below: what is heard is measured as an ear has it, in which a drum and its echo are nearly as loud as each other, and a dance is the difference
  const bands = new Float32Array(BANDS), raw = new Float32Array(BANDS), was = new Float32Array(BANDS), quiet = new Float32Array(BANDS).fill(1), past = new Uint8Array(BANDS * ROWS);
  const swells = Array.from({ length: BANDS }, () => createSwell()), sLoud = createSwell(0.06, 0.26), sLow = createSwell(), sHigh = createSwell();
  let peak = 0, flux = 0, since = 9, clock = 0, head = 0, on = 0, here = 9;
  const me = {
    bands, past, loud: 0, low: 0, high: 0, hit: 0,
    /** How much there is something to move to, 0 to 1. */
    get on() { return on; },
    /** Where now is in `past`, in rows. */
    get at() { return head + clock * RATE; },
    /** spec: bytes, a bin each · hz: how wide a bin is · or null, when nothing is listening. */
    /** levels: instead, how much there is in each band, 0 to 1, of music that is written and not heard (holo-sound.mjs levelsIn). */
    feed(spec, hz, dt, levels = null) {
      dt = clamp(dt, 0, 0.1); since += dt;
      let most = 0, new_ = 0;
      for (let b = 0; b < BANDS; b++) {
        let v = 0;
        if (levels) v = levels[b];
        else if (spec) {
          const from = Math.floor(LOW * (HIGH / LOW) ** (b / BANDS) / hz), to = Math.max(from + 1, Math.ceil(LOW * (HIGH / LOW) ** ((b + 1) / BANDS) / hz));
          for (let i = from; i < to && i < spec.length; i++) v = Math.max(v, spec[i] / 255);
          // what is always there (a fan, a street) is no part of it: the floor sinks at once and rises over many seconds
          quiet[b] = v < quiet[b] ? v : quiet[b] + (v - quiet[b]) * (1 - Math.exp(-dt / 25)); v = Math.max(0, v - quiet[b] - 0.04);
        }
        raw[b] = v; most = Math.max(most, v); new_ += Math.max(0, v - was[b]) * (b < 5 ? 2 : 1); was[b] = v;
      }
      // a quiet song fills the picture as a loud one does, but the hush of a room is not made into one
      peak = Math.max(most, peak * Math.exp(-dt / 12)); const gain = levels ? 1 : 1 / Math.max(0.22, peak);
      let sum = 0, lo = 0, hi = 0;
      for (let b = 0; b < BANDS; b++) { const v = clamp(raw[b] * gain) ** 2; bands[b] = swells[b](v, dt); sum += v; if (b < 5) lo = Math.max(lo, v); if (b > 9) hi = Math.max(hi, v); }
      me.loud = sLoud(spec || levels ? clamp(0.6 * clamp(most * gain) ** 2 + 1.1 * sum / BANDS) : 0, dt); me.low = sLow(lo, dt); me.high = sHigh(hi, dt);
      me.hit *= Math.exp(-dt / 0.2); if (me.hit < 0.004) me.hit = 0;
      if ((spec || levels) && since >= GAP && new_ * gain > 0.9 && new_ > 2.2 * flux) { me.hit = 1; since = 0; }
      flux += (new_ - flux) * (1 - Math.exp(-dt / 0.35));
      here = most * gain > GONE ? 0 : here + dt; on += ((here < 1.2 ? 1 : 0) - on) * (1 - Math.exp(-dt / 0.5)); if (on < 0.004) on = 0;
      for (clock += dt; clock >= 1 / RATE; clock -= 1 / RATE) { head = (head + 1) % ROWS; for (let b = 0; b < BANDS; b++) past[head * BANDS + b] = Math.round(255 * bands[b]); }
    },
  };
  return me;
}

/** Music that is not there, for a rehearsal (holo.mjs): as fast as anything here can be. */
export function pretend(t) {
  const u = (t % GAP) / GAP, k = Math.exp(-u * GAP / 0.2), song = (f, ago) => 0.25 + 0.6 * Math.exp(-(((t - ago) % GAP + GAP) % GAP) / 0.3) * (0.6 + 0.4 * Math.cos(f * 5 + t));
  return { loud: 0.45 + 0.35 * k, low: 0.2 + 0.7 * k, high: 0.4 + 0.3 * Math.sin(t * 5), hit: k, song };
}
