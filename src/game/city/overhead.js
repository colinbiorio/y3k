// overhead.js: WHAT STANDS OVER THE CITY AT NIGHT, AND WHAT IT WAS CALLED HERE. A few figures and wanderers with the names people of Thebes had for
// them (CITY.md has the sources), and where each is at an instant. Somebody who looks up at one a while is told its name.
import { horizonMatrix, sky } from '../solar/ephemeris.js';
import { CITY } from './plan.js';

/** The names people here had for them: `line` for somebody who looks up at it, `god` for one of them who is
 *  asked. The planets' names of that time we could not check, so none is given (CITY.md). */
export const OVERHEAD = {
  orion: { line: 'Orion · in Thebes they called him Sah', god: 'Sah, whom visitors call Orion' }, sirius: { line: 'Sirius · in Thebes she was Sopdet, the sharp one', god: 'Sopdet, "the sharp one", whom visitors call Sirius' },
  dipper: { line: 'the Big Dipper · in Thebes it was Meskhetyu, the leg of a bull', god: 'Meskhetyu, the leg of a bull, which visitors call the Big Dipper' }, moon: { line: '', god: 'Iah, the Moon' },
  venus: { line: 'Venus', god: 'the planet visitors call Venus' }, jupiter: { line: 'Jupiter', god: 'the planet visitors call Jupiter' }, saturn: { line: 'Saturn', god: 'the planet visitors call Saturn' }, mars: { line: 'Mars', god: 'the red planet visitors call Mars' }, mercury: { line: 'Mercury', god: 'the planet visitors call Mercury' },
};
const D = Math.PI / 180, H = new Array(9), S = {};
/** the middle of each, in degrees at J2000 (right ascension, declination), and how near a look must come */
export const FIGURES = { orion: [83.8, -1, 11], sirius: [101.29, -16.72, 6], dipper: [184, 56, 12] };
const WANDER = ['moon', 'venus', 'jupiter', 'saturn', 'mars', 'mercury'];
/** Those that are up at `ms`: [{ id, way: [east, up, south], alt, near }], the figures first. */
export function overhead(ms, least = 6, at = CITY, figures = FIGURES) {
  horizonMatrix(at.lat, at.lon, ms, H); const out = [], add = (id, way, near) => { const alt = Math.asin(way[1]) / D; if (alt > least) out.push({ id, way, alt, near }); };
  // (the matrix's rows are east, north, up)
  for (const [id, [ra, dec, near]] of Object.entries(figures)) { const c = Math.cos(dec * D), v = [c * Math.cos(ra * D), c * Math.sin(ra * D), Math.sin(dec * D)], row = (k) => H[3 * k] * v[0] + H[3 * k + 1] * v[1] + H[3 * k + 2] * v[2]; add(id, [row(0), row(2), -row(1)], near); }
  sky(at.lat, at.lon, ms, S, { ids: ['sun', ...WANDER] }); for (const id of WANDER) add(id, [S[id].east, S[id].up, -S[id].north], 4); return out;
}
/** the side of the sky a way points to */
export const SIDES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], sideOf = (way) => SIDES[((Math.round(Math.atan2(way[0], -way[2]) / (Math.PI / 4)) % 8) + 8) % 8];
/** Which of them is looked at: the nearest to the way of the eye, when it is near enough; else null. */
export function lookedAt(list, way) { let best = null, d = 1e9; for (const o of list) { const a = Math.acos(Math.max(-1, Math.min(1, o.way[0] * way[0] + o.way[1] * way[1] + o.way[2] * way[2]))) / D; if (a < o.near && a / o.near < d) { d = a / o.near; best = o; } } return best; }
