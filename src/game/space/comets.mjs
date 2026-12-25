// comets.mjs: TWO COMETS, as numbers. Their paths are today's own (JPL's small-body figures: how far in they come, how long and how
// tilted their rings are). Where on them they stand in the year of this world is worked out, not recorded: nobody wrote down
// Halley's Comet before 240 BC, and its turns before that are reckoned back (it came round about the end of 986 BC); of Encke's
// nobody can say, so it stands where it stands today, on its way in to the Sun in February 2027. Kilometres and ms, on the axes of the ecliptic.
import { ERA } from '../solar/clock.js';
const AU = 149597870.7, D = Math.PI / 180, DAY = 86400000;
export const COMETS = {
  halley: { name: 'Halley’s Comet', q: 0.5875, e: 0.96714, i: 162.26, node: 58.42, peri: 111.33, T: 0, back: -985, years: 76.2, r: 5.5, albedo: 0.04, bright: 1 },
  encke: { name: 'Encke’s Comet', q: 0.3360, e: 0.84833, i: 11.78, node: 334.57, peri: 186.55, T: Date.UTC(2027, 1, 10) - ERA, years: 3.3, r: 2.4, albedo: 0.046, bright: 0.5 },
};
{ const d = new Date(0); d.setUTCFullYear(COMETS.halley.back, 11, 2); COMETS.halley.T = d.getTime(); }          // (Date.UTC reads small years as 19xx)
/** where one is at an instant: km from the Sun */
export function cometAt(id, ms, out = [0, 0, 0]) {
  const c = COMETS[id], a = c.q / (1 - c.e), M0 = ((ms - c.T) / (c.years * 365.25 * DAY)) % 1, M = (M0 - Math.round(M0)) * 2 * Math.PI;
  let E = Math.abs(M) < 0.3 ? Math.cbrt(6 * Math.abs(M)) * Math.sign(M) : M + Math.sign(M) * 0.6; for (let k = 0; k < 40; k++) { const f = E - c.e * Math.sin(E) - M, g = 1 - c.e * Math.cos(E), d = Math.max(-0.5, Math.min(0.5, f / g)); E -= d; if (Math.abs(d) < 1e-13) break; }
  const x = a * (Math.cos(E) - c.e) * AU, y = a * Math.sqrt(1 - c.e * c.e) * Math.sin(E) * AU, w = c.peri * D, n = c.node * D, i = c.i * D, cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(n), sn = Math.sin(n), ci = Math.cos(i), si = Math.sin(i);
  out[0] = (cn * cw - sn * sw * ci) * x + (-cn * sw - sn * cw * ci) * y; out[1] = (sn * cw + cn * sw * ci) * x + (-sn * sw + cn * cw * ci) * y; out[2] = sw * si * x + cw * si * y; return out;
}
/** which way its path's own north points (on the ecliptic's axes) */
export const poleOf = (id) => { const c = COMETS[id], i = c.i * D, n = c.node * D; return [Math.sin(i) * Math.sin(n), -Math.sin(i) * Math.cos(n), Math.cos(i)]; };
/** how awake it is, by how far from the Sun (km): 1 at the Earth's distance, asleep past Jupiter's */
export const awake = (km) => { const r = km / AU; return r > 5.5 ? 0 : Math.min(12, Math.pow(r, -2.6)) * Math.min(1, 5.5 - r); };
/** its tails' lengths and its head's width, km */
export const tailOf = (b, km) => { const k = awake(km) * COMETS[b.id].bright; return { k, head: 45000 * Math.sqrt(k), gas: 1.6e7 * Math.sqrt(k), dust: 0.9e7 * Math.sqrt(k) }; };
