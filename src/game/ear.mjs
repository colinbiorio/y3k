// ear.mjs: WHAT A PLACE IS LIKE TO LISTEN TO, as numbers. No page, no sound: heard.js plays it, sound.js hears through it.
//
//  - Sound is carried by air, and by as much of it as there is. The same knock is some 20 dB weaker on Mars than at home
//    (Maurice and others, Nature 2022, from Perseverance's microphones), and that is what the root of (weight x speed of sound)
//    gives here: `carry`. In Titan's cold thick air it is louder than at home. Where there is no air it is nothing at all.
//  - Carbon dioxide swallows the high notes first (the same paper): `top`, Hz, is how high a sound still comes through. How fast
//    it falls with the metres is our own round number, not a measured one.
//  - Whoever is out there wears a suit. It is what is left on the Moon: breath, a small fan, and a step felt up through the boots.
//  - The suit's ear is turned up where the air is thin, or Mars could hardly be heard (`UP`). That is a kindness, and it is said.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const HOME = 1.225 * 340;                       // kg/m3 x m/s
export const UP = 0.45;                                 // carry ** this: 20 dB less on Mars is heard as 9 dB less

/** the ear at a place. `S`: what siteOf says of it ({ g, air, sound, co2 }); high: m over the ground; none: at home, bare-headed */
export function earAt(S, high = 0) {
  if (!S) return null;
  const c = S.sound || 0, fall = c ? c * c / (1.35 * S.g) : 1, rho = c ? S.air * Math.exp(-Math.max(0, high) / fall) : 0;          // the air halves, and halves again, over each such height
  if (rho < 2e-4) return { rho: 0, carry: 0, loud: 0, top: 380, felt: 0.5 };                            // Pluto's and Triton's air too: a hundred-thousandth of ours carries nothing an ear could catch
  const carry = Math.sqrt(rho * c / HOME), co2 = S.co2 || 0;
  return { rho, carry, loud: clamp(carry ** UP, 0, 1.25), top: clamp(9000 * Math.min(1, rho / 1.2) ** 0.12 * (1 - 0.66 * co2), 900, 9000), felt: 0.35 };
}
/** how loud, and how high, a thing that is `d` metres off is heard: 0 where nothing carries it. d 0: one's own, felt as well as heard */
export function through(E, d = 0) {
  if (!E) return { v: 1, top: 0 };
  if (d > 0.6 && !E.loud) return { v: 0, top: 0 };
  return { v: d > 0.6 ? E.loud : Math.max(E.felt, E.loud), top: E.loud ? E.top / (1 + d / 60) : E.top };
}
/** the wind in that air: v 0..1, hz: about where it sings. `speed`: how fast the air goes by (m/s) */
export function windIn(E, speed) {
  if (!E?.loud || speed <= 0.05) return { v: 0, hz: 120 };
  const push = E.rho * speed * speed / (1.225 * 25);          // what it leans with, a fresh breeze at home being 1
  return { v: clamp(0.5 * push ** 0.3, 0, 0.9), hz: clamp(95 + 52 * speed, 100, 900) };
}

// what the ground itself does, felt through the boots, about once in `every` seconds. Reasoned from what is known of them, not recorded:
// Io is the liveliest rock there is, and the ice of these moons is bent by their planet at every turn
export const UNDER = { io: { name: 'rumble', every: 14 }, europa: { name: 'groan', every: 38 }, enceladus: { name: 'groan', every: 46 } };

/** breath: 0..1 how loud, and hz, at `t` turns of it (one in, one out, a rest) */
export function breathAt(t) {
  const u = ((t % 1) + 1) % 1, bell = (a, b) => (u > a && u < b ? Math.sin(Math.PI * (u - a) / (b - a)) ** 1.4 : 0), i = bell(0.02, 0.36), o = bell(0.44, 0.86);
  return { v: Math.max(0.72 * i, o), hz: i > o ? 1250 : 720 };
}
/** breaths in a second: `work` 0 at rest .. 1 running */
export const breathing = (work) => 0.21 + 0.3 * clamp(work, 0, 1);
/** is there a new turn of the pulsar between two moments (ms)? P: s a turn */
export const beatIn = (was, now, P) => now > was && Math.floor(now / 1000 / P) !== Math.floor(was / 1000 / P);
