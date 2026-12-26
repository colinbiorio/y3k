// heard.js: THE SOUND OF THE UNIVERSE, played (ear.mjs has the numbers). Fetched the first time somebody leaves the Earth, and made
// out of sound.js's own noise and a few waves: no recording, nothing else to download.
//
//   the suit      breath, slow at rest and quicker after a run, and a fan so low it is only missed when it stops
//   the ship      a hum through the hull, that grows as the throttle opens. Out in space it is all there is
//   the wind      its gusts, and on dry windy ground the grains it throws at a helmet
//   the ground    Io's rumble and the ice's groans, felt through the boots
//   the pulsar    its turns through the ship's receiver: two quick knocks, as its pulse has two peaks. In space nothing is heard
import { breathAt, breathing, windIn, UNDER, beatIn } from './ear.mjs';

export const PARTS = {
  grain: [['hiss', 5200, 3800, 0.03, 0.05, 0, 1.6]],
  rumble: [['hiss', 62, 44, 5.5, 0.55, 0, 0.6, true], ['sine', 41, 34, 5, 0.16, 0.2, 1, true], ['hiss', 135, 95, 4.6, 0.12, 0.3, 0.8, true]],
  groan: [['sine', 74, 58, 2.6, 0.13, 0, 1, true], ['sine', 131, 96, 1.9, 0.05, 0.2, 1, true], ['hiss', 420, 160, 0.09, 0.2, 2.1, 1.2], ['hiss', 300, 120, 0.12, 0.13, 2.32, 1.2]],
  beat: [['sine', 150, 92, 0.05, 0.3], ['hiss', 1500, 900, 0.022, 0.2, 0, 0.9], ['sine', 150, 88, 0.06, 0.24, 0.028]],
};

export function createHeard({ ctx, out, noise, play, chance = Math.random }) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(1, out);
  const band = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, chance() * 2.5); return s; };
  const wave = (hz, v, to) => { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain(v, to)); o.start(); return o; };
  const breath = gain(0, all), throat = band('bandpass', 900, 0.9, breath); const going = [hiss(throat)];
  const fan = gain(0, all); going.push(wave(196, 0.5, fan), wave(293, 0.16, fan), hiss(band('lowpass', 700, 0.3, gain(0.5, fan))));
  const hull = gain(0, all), deep = band('lowpass', 240, 0.4, hull), low = gain(0.7, deep); going.push(hiss(low)); const hums = [wave(58, 0.3, hull), wave(87.4, 0.22, hull), wave(174.4, 0.07, hull)]; going.push(...hums);
  let turn = 0, work = 0, calm = 0, gust = 0, next = 25 + chance() * 30, under = 6, was = 0;
  const to = (p, v, s = 0.3) => p.setTargetAtTime(v, ctx.currentTime, s);
  return {
    /** E: earAt; speed: of the air going by; work: 0..1; suit, ship: is there one; thr: 0..1; id: the world's; P, ms: a pulsar's turn, and the time there.
     *  Gives back how much stronger the wind blows just now (1: as ever) */
    step(dt, { E = null, speed = 0, work: w = 0, suit = false, ship = false, thr = 0, id = '', dusty = false, P = 0, ms = 0, near = 1 } = {}) {
      if (!(dt > 0)) return 1;
      work += (w - work) * Math.min(1, dt / (w > work ? 5 : 14)); turn += dt * breathing(work); const b = breathAt(turn);
      calm = work > 0.15 ? 0 : calm + dt;          // breathing that is only breathing is soon not noticed: it draws back after half a minute
      to(breath.gain, suit ? b.v * (0.05 + 0.12 * work) * (1 - 0.55 * Math.min(1, Math.max(0, calm - 25) / 30)) : 0, 0.06); to(throat.frequency, b.hz, 0.12);
      to(fan.gain, suit ? 0.006 : 0); to(hull.gain, ship ? 0.045 + 0.11 * thr : 0, 0.5); to(deep.frequency, 170 + 330 * thr, 0.6); hums.forEach((o, i) => to(o.frequency, [58, 87.4, 174.4][i] * (1 + 0.32 * thr), 0.8));
      // a gust: it comes, passes and goes, in some nine seconds
      if (gust > 0) gust = Math.max(0, gust - dt / 9); else if ((next -= dt) <= 0) { next = 35 + chance() * 50; gust = 1; }
      const swell = Math.sin(Math.PI * gust) ** 2, blows = windIn(E, speed).v;
      if (dusty && blows > 0.05 && chance() < dt * (0.6 + 14 * swell)) play('grain', { pan: chance() * 1.6 - 0.8, dull: 0, near: 0.4 + 0.6 * chance() }, 1, PARTS.grain);
      const u = !ship && UNDER[id]; if (u && (under -= dt) <= 0) { under = u.every * (0.6 + 0.8 * chance()); play(u.name, null, 0.6 + 0.4 * chance(), PARTS[u.name]); }
      if (P) { if (was && beatIn(was, ms, P)) play('beat', null, near, PARTS.beat); was = ms; } else was = 0;
      return 1 + 1.2 * swell;
    },
    quiet() { for (const g of [breath, fan, hull]) to(g.gain, 0, 0.3); was = 0; },
    dispose() { for (const n of going) try { n.stop(); } catch { /* it had not begun */ } all.disconnect(); },
  };
}
