// sol.mjs: OUR OWN SYSTEM, as space asks for it: every body where the clockwork (../solar/ephemeris.js) says it is at an instant.
// Axes are three.js's own: x toward the equinox, y the ecliptic's north, z = -(the ecliptic's y). Kilometres, in doubles, from
// the Sun's middle. A system of another star will answer the same questions.
import { position, orientation, knowsRotation, equatorialToEcliptic, BODIES, IDS, AU, C } from '../solar/ephemeris.js';
import { airOf, deepOf } from '../giants/air.mjs';
import { COMETS, cometAt, poleOf } from './comets.mjs';

export { AU, C };
export const toAxes = (v, out = [0, 0, 0]) => { const y = v[1]; out[0] = v[0]; out[1] = v[2]; out[2] = -y; return out; };
/** a direction on the J2000 sky (degrees), in these axes */
export function skyWay(ra, dec, out = [0, 0, 0]) {
  const a = ra * Math.PI / 180, d = dec * Math.PI / 180, c = Math.cos(d);
  return toAxes(equatorialToEcliptic([c * Math.cos(a), c * Math.sin(a), Math.sin(d)]), out);
}
const GIANTS = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);

export function createSol() {
  const Q = [0, 0, 0, 1], P = [0, 0, 0];
  const list = IDS.map((id) => {
    const b = BODIES[id];
    return { id, name: b.name, kind: b.kind, parent: b.parent, r: b.radii[0], radii: b.radii, gm: b.gm, solid: b.kind !== 'star' && !GIANTS.has(id), giant: GIANTS.has(id), albedo: b.albedo ?? 1, ...(airOf(id) ? { deep: deepOf(id), spin: airOf(id).spin * Math.PI / 180 / 86400 } : {}),          // deep: how far under its clouds' level (km) a ship may go down into a giant
      at: [0, 0, 0], frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], reach: Infinity, sun: 1 };
  });
  list.find((b) => b.id === 'saturn').ring = [74500, 140220];          // km: the C ring's inner edge, the F ring's
  for (const [id, c] of Object.entries(COMETS)) list.push({ id, name: c.name, kind: 'comet', comet: true, pole: toAxes(poleOf(id)), parent: 'sun', r: c.r, radii: [c.r * 1.4, c.r * 0.8, c.r * 0.75], gm: 1.5e-5 * (c.r / 5.5) ** 3, solid: true, giant: false, albedo: c.albedo, at: [0, 0, 0], frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], reach: Infinity, sun: 1 });
  const by = Object.fromEntries(list.map((b) => [b.id, b]));
  /** everything, at `ms`; `far` (a body's id and an instant): that body and its moons as they will be then */
  function update(ms, far = null) {
    for (const b of list) {
      const then = far && (b.id === far.id || b.parent === far.id || (by[far.id].parent !== 'sun' && by[far.id].parent === b.id)) ? far.ms : ms;
      toAxes(b.comet ? cometAt(b.id, then, P) : position(b.id, then, P), b.at); b.then = then;
    }
    for (const b of list) {
      const p = by[b.parent]; if (!p) continue;
      // how far out its own pull rules (Laplace's sphere of influence)
      const a = Math.hypot(b.at[0] - p.at[0], b.at[1] - p.at[1], b.at[2] - p.at[2]);
      b.reach = Math.max(1.6 * b.r, a * Math.pow(b.gm / p.gm, 0.4));
      // how much of the Sun it sees: a moon goes dark in its planet's shadow
      b.sun = p.id === 'sun' ? 1 : sunSeen(b.at, p, b.r);
    }
  }
  /** its own axes (x its prime meridian, z its north) as three columns */
  function turn(b) {
    if (b.comet) { const a = (b.then / 3600000 / 52.8 % 1) * Math.PI; Q[0] = Q[1] = 0; Q[2] = Math.sin(a); Q[3] = Math.cos(a); } else if (knowsRotation(b.id)) orientation(b.id, b.then, Q); else { Q[0] = Q[1] = Q[2] = 0; Q[3] = 1; }
    const [x, y, z, w] = Q, F = b.frame;
    const m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
    for (let k = 0; k < 3; k += 1) { F[3 * k] = m[3 * k]; F[3 * k + 1] = m[3 * k + 2]; F[3 * k + 2] = -m[3 * k + 1]; }
    return F;
  }
  return { id: 'sol', name: 'our solar system', place: [0, 0, 0], star: by.sun, list, by, update, turn, sunSeen: (p, not = null) => { let s = 1; for (const b of list) if (b.id !== 'sun' && b !== not) s = Math.min(s, sunSeen(p, b, 0)); return s; } };
}
/** the share of the Sun (at the origin) in sight from `p`, past a body: 0 in its shadow */
export function sunSeen(p, b, soft = 0, sunR = 695700) {
  const d = Math.hypot(p[0], p[1], p[2]), k = (b.at[0] * p[0] + b.at[1] * p[1] + b.at[2] * p[2]) / (d * d);
  if (!(k > 0 && k < 1)) return 1;                                     // not between
  const x = b.at[0] - p[0] * k, y = b.at[1] - p[1] * k, z = b.at[2] - p[2] * k, off = Math.hypot(x, y, z), pen = sunR * (1 - k) + soft;
  const t = Math.max(0, Math.min(1, (off - (b.r - pen)) / (2 * pen))); return t * t * (3 - 2 * t);
}
