// lead.mjs: BEING TAKEN TO A PLACE (../../show.mjs says which there are). Where a ship stands to see a world at its best, how
// long the way there is, and whether its ground has the Sun. Pure: the ship asks it (space.js), and the site, for what it tells
// their AI. test/show.test.mjs.
import { SHOWS, SHOW_IDS } from '../../show.mjs';
import { C, createSol } from './sol.mjs';
import { add, cross, dot, len, standOff, sub, unit } from './flight.mjs';
import { groundWay } from './way.mjs';

const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** where to stand (km from the middle of its world) and which way to look: { rel, look, up }. For those seen from space (`by`) */
export function vantage(sys, s) {
  const b = sys.by[s.by], sun = unit(b.at).map((x) => -x), pole = sys.turn(b).slice(6, 9);
  if (s.rise) {          // low over it, another world just above its edge, the Sun low over the ground before one, so that it has its shadows
    const r = b.r + s.high, to = unit(sub(sys.by[s.rise].at, b.at)), dip = Math.acos(b.r / r), a = Math.PI / 2 + dip - s.above * D, side = sub(sun, to.map((x) => x * dot(sun, to))), w = len(side) > 0.02 ? unit(side) : unit(cross(to, [0, 1, 0])), q = cross(to, w), k = clamp((0.34 - Math.cos(a) * dot(sun, to)) / (Math.sin(a) * Math.max(len(side), 0.02)), -1, 1), u = add(add(to.map((x) => x * Math.cos(a)), w, Math.sin(a) * k), q, Math.sin(a) * Math.sqrt(1 - k * k));
    return { rel: u.map((x) => x * r), look: unit(add(to, u, -0.06)), up: u };
  }
  let u;
  if (s.before) { const out = unit(sub(b.at, sys.by[s.before].at)), n = unit(cross(pole, out)); u = unit(add(add(out, n, 0.46), pole, 0.05)); }          // the great one behind it, to its side
  else {          // so far round from the Sun, so high over its equator, as near to both as can be
    const p = s.phase * D, along = dot(sun, pole), flat = sub(pole, sun.map((x) => x * along)), h = len(flat), a = h > 1e-3 ? flat.map((x) => x / h) : unit(cross(sun, [0, 1, 0])), c = cross(sun, a), k = h > 1e-3 ? clamp((Math.sin((s.tilt || 0) * D) - Math.cos(p) * along) / (Math.sin(p) * h), -1, 1) : 0;
    u = unit(add(add(sun.map((x) => x * Math.cos(p)), a, Math.sin(p) * k), c, Math.sin(p) * Math.sqrt(1 - k * k)));
  }
  const up = unit(sub(pole, u.map((x) => x * dot(pole, u))));
  return { rel: u.map((x) => x * b.r * s.far), look: unit(add(u.map((x) => -x), up, -0.1)), up };          // (it stands a little over the middle: the ship is under it)
}
/** how far round from the Sun one stands to a world: 0 the lit side, 180 behind it */
export const phaseOf = (b, rel) => Math.acos(clamp(-dot(unit(b.at), unit(rel)), -1, 1)) / D;

let sol = null;
/** the world of this system one has to come to for it; '' among the stars */
export const bodyOf = (s) => (s.sight ? '' : s.on || s.by || s.deep || 'earth');
/** minutes to each from `by` (a world of ours; '' from another star), and those whose ground is in the night at `ms` */
export function waysFrom(by, ms) {
  sol ||= createSol(); sol.update(ms); const from = by === '' ? null : sol.by[by] || sol.by.earth, way = {}, dark = [];
  for (const id of SHOW_IDS) {
    const s = SHOWS[id], b = sol.by[bodyOf(s)]; if (s.sight) { way[id] = 0.8; continue; }
    const d = !from ? Math.max(0, len(b.at) - 1.5 * 1.496e8) : b === from ? 0 : Math.max(0, len(sub(b.at, from.at)) - standOff(b)); way[id] = 0.6 + d / C / 60;
    if (s.on && s.on !== 'earth') { const then = ms + way[id] * 60000; sol.update(then); if (dot(groundWay(sol.turn(b), s.lat, s.lon).up, unit(b.at)) > -0.03) dark.push(id); sol.update(ms); }
  }
  return { way, dark };
}
