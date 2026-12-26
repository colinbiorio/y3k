// site.mjs: WHERE A PLACE IS, in one string, and what the world is like there. Pure: the server, the page and the suite read it.
//
//   void                          the endless water, which is nowhere
//   sol/earth/-31.55,159.08       star / body / latitude,longitude (degrees; east is +): Lord Howe Island
//
// What is built somewhere is kept in metres in that place's own flat map (things/things.js), so a world needs only this to be
// built on. (Colin, 25 December 2026: go to any star; what is there is made when somebody first gets there, "first light", and
// kept the same for everyone.)
import { BODIES } from '../solar/bodies.js';
import { worldAt } from '../worlds/recipe.mjs';
const BLOWS = { sea: [3, 0, 4.6], dust: [3.7, 0, 6], cloud: [0.5, 0, 0.9], haze: [0.6, 0, 1] };          // the wind down on a made world (m/s), by its kind: the thicker its air, the slower

export const ISLAND = 'sol/earth/-31.55,159.08', VOID = 'void';
const R = 8.314462618, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const deg = (v) => String(Math.round(v * 1000) / 1000 + 0);

export function readSite(s) {
  const m = /^([a-z0-9-]{1,40})\/([a-z0-9-]{1,40})\/(-?\d{1,2}(?:\.\d{1,6})?),(-?\d{1,3}(?:\.\d{1,6})?)$/.exec(String(s || ''));
  if (!m || Math.abs(+m[3]) > 90 || Math.abs(+m[4]) > 180) return null;
  if (m[1] === 'sol' && (!own(BODIES, m[2]) || !standable(m[2]))) return null;
  return { star: m[1], body: m[2], lat: +m[3], lon: +m[4] };
}
export const siteName = (star, body, lat, lon) => `${star}/${body}/${deg(clamp(lat, -90, 90))},${deg(((lon + 540) % 360) - 180)}`;
/** the same place written the one way it is written, or null: nothing else is believed */
export function cleanSite(s) {
  if (s === VOID) return VOID;
  const p = readSite(s); return p && siteName(p.star, p.body, p.lat, p.lon);
}
/** is there ground to stand on: not a star's, nor a giant's */
export const standable = (id) => { const b = BODIES[id]; return !!b && b.kind !== 'star' && !['jupiter', 'saturn', 'uranus', 'neptune'].includes(id); };
/** the pull at a body's surface (m/s2), from its mass and size */
export const pullOf = (b) => { const r = Math.cbrt(b.radii[0] * b.radii[1] * b.radii[2]); return b.gm / (r * r) * 1000; };
// what a mole of its air weighs (g), by its main gases
const GAS = { N2: 28.01, O2: 32, CO2: 44.01, CH4: 16.04, H2: 2.016, He: 4.003, Ar: 39.95, CO: 28.01 };
function moleOf(gas) {
  let sum = 0, n = 0; for (const m of String(gas || '').matchAll(/([A-Z][A-Za-z0-9]*)\s*<?\s*([\d.]+)\s*%/g)) if (own(GAS, m[1])) { sum += GAS[m[1]] * +m[2]; n += +m[2]; }
  return n > 40 ? sum / n : 29;
}
// Titan's lakes are of methane and ethane, lighter than water (kg/m3); and the wind on the ground (m/s) where there is air: slow, where it is thick
// how fast sound goes in an air (m/s), by its pressure (Pa) and weight; carbon dioxide springs back less
const soundIn = (p, rho, co2) => (rho > 0 ? Math.round(Math.sqrt((1.4 - 0.1 * co2) * p / rho)) : 0);
const SEAS = { titan: 560 }, DOWN_WIND = { mars: [3.7, 0, 6], titan: [0.4, 0, 0.8], venus: [0.5, 0, 0.8], triton: [0, 0, 0], pluto: [0, 0, 0] };
/** what it is like there: g (m/s2); air, how heavy it is (kg/m3); brine, how heavy its sea is, or 0 where there is none */
export function siteOf(s) {
  if (s === VOID) return { g: 9.81, air: 1.225, sound: 340, co2: 0, brine: 1000, water: true, name: 'the void' };
  const p = readSite(s); if (!p) return null;
  if (p.star !== 'sol') { const B = worldAt(`${p.star}/${p.body}`); const co2 = B && (B.kind === 'dust' || B.kind === 'cloud' || B.kind === 'ember') ? 1 : 0; return B ? { g: Math.round(B.g * 1000) / 1000, air: B.rho || 0, sound: B.rho ? soundIn((B.o?.p || 0) * 101325, B.rho, co2) : 0, co2, brine: B.sea ? 1025 : 0, water: !!B.sea, wind: BLOWS[B.kind] || [0, 0, 0], name: B.name } : null; }          // a made world, once its star's page is at hand
  const b = BODIES[p.body], a = b.atmosphere, earth = p.body === 'earth';
  const air = earth ? 1.225 : a ? (a.pressure * moleOf(a.gas) / 1000) / (R * (a.temperature || 40)) : 0, co2 = /CO2 9/.test(a?.gas || '') ? 1 : 0;
  return { g: Math.round(pullOf(b) * 1000) / 1000, air, sound: soundIn(a?.pressure || 0, air, co2), co2, brine: earth ? 1025 : SEAS[p.body] || 0, water: earth || !!SEAS[p.body], ...(DOWN_WIND[p.body] ? { wind: DOWN_WIND[p.body] } : {}), name: b.name };
}
