// ground.mjs: THE GROUND OF A MADE WORLD, from the page of numbers it is seen by from space (settle.mjs, face.mjs). Pure: the page,
// its worker, the server and the suite read it. ../worlds/ stands on it and draws it, as it does the Moon and Mars.
//
// Such a world has no survey: its face is asked instead, at the place itself, so the coast one saw from the ship is the coast one
// comes down on. What is finer than the face is the recipe's (../worlds/recipe.mjs). Nothing of it is stored.
import { createRecipe } from '../worlds/recipe.mjs';
import { createFace } from './face.mjs';
import { airOf, hueOf } from './look.mjs';
import { OWN, createOwn, likeOf, veins } from './own.mjs';

const D = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), times = (a, b, k = 1) => a.map((v, i) => v * b[i] * k);
export const keyOf = (star, id) => `${star}/${id}`;
/** is there ground on it: not on a giant */
export const solid = (o) => !!o && o.t !== 'giant' && o.t !== 'blue';

// rough, old, deep, many, rocks: recipe.mjs WORLDS; ridge: how far its hills are crests; pits, wind: the small craters and the ripples
// that are drawn; gain: how wide the eye opens; air: how much light it scatters
const GROUND = {
  ember: { rough: [0.02, 0.13], old: [20, 90], deep: 0.7, many: 0.3, rocks: 0.9, ridge: 0.7, pits: 0.3, wind: 0, gain: 1.7 },
  bare: { rough: [0.012, 0.075], old: [230, 900], deep: 1, many: 0.92, rocks: 0.55, ridge: 0, pits: 1, wind: 0, gain: 1.35 },
  dust: { rough: [0.010, 0.11], old: [30, 160], deep: 0.55, many: 0.45, rocks: 1, ridge: 0.6, pits: 0.8, wind: 1, gain: 1.25 },
  cloud: { rough: [0.014, 0.10], old: [10, 40], deep: 0.5, many: 0.1, rocks: 1, ridge: 0.5, pits: 0, wind: 0, gain: 1.1 },
  sea: { rough: [0.02, 0.17], old: [1, 1], deep: 0.5, many: 0, rocks: 0.5, ridge: 0.8, pits: 0, wind: 0, gain: 1.15 },
  ice: { rough: [0.012, 0.09], old: [40, 200], deep: 0.5, many: 0.35, rocks: 0.35, ridge: 0.6, pits: 0.35, wind: 0, gain: 0.95 },
  haze: { rough: [0.012, 0.09], old: [10, 40], deep: 0.5, many: 0.12, rocks: 0.5, ridge: 0.5, pits: 0, wind: 1, gain: 1.2 },
};
// the sky by day, over head and at the horizon, and about a low sun; in white light. thick: the sun is never seen through it
const SKY = {
  sea: { sky: [0.46, 0.58, 0.72], zenith: [0.075, 0.18, 0.44], dusk: [0.95, 0.42, 0.16], air: 0.8, fog: 1.3e-5 },
  dust: { sky: [0.46, 0.35, 0.235], zenith: [0.20, 0.155, 0.11], dusk: [0.36, 0.42, 0.52], air: 0.6, fog: 1.1e-5 },
  cloud: { sky: [0.50, 0.41, 0.26], zenith: [0.60, 0.51, 0.34], dusk: [0, 0, 0], air: 1, fog: 1.6e-4, thick: 1 },
  haze: { sky: [0.42, 0.25, 0.085], zenith: [0.30, 0.17, 0.055], dusk: [0.30, 0.13, 0.02], air: 1, fog: 7e-5, thick: 0.75 },
  ember: { sky: [0.16, 0.07, 0.04], zenith: [0.035, 0.02, 0.018], dusk: [0.6, 0.2, 0.08], air: 0.4, fog: 2e-5 },
};
/** what ../worlds/ must know of a world: { R, name, o, ... }. star: star.mjs's */
export function worldFrom(star, o) {
  const G = GROUND[o.t], g = o.gm / o.r ** 2 * 1000, A = airOf({ r: o.r, gm: o.gm, look: o }), hue = hueOf(star.T), S = A && SKY[o.t], soft = hue.map((v) => 0.35 + 0.65 * v);
  return { R: o.r * 1000, name: o.name, rho: airAt(o), star: star.id, starName: star.name, o, g, kind: o.t, hue, ...G, air: 0, sea: o.t === 'sea', ...(o.own ? { like: likeOf(o, star.T, g) } : {}), ...(S ? { ...S, sky: times(S.sky, soft), zenith: times(S.zenith, soft), dusk: times(S.dusk, soft), high: clamp(A.H * o.r * 1000, 3000, 40000) } : {}) };
}
/** what its air weighs (kg/m3), by its pressure (that of the Earth's: 1) */
export const airAt = (o) => { const heavy = { sea: 29, dust: 43, cloud: 43, haze: 28, ember: 44 }[o.t]; return heavy && o.p ? o.p * 101325 * heavy / 1000 / (8.314462618 * Math.max(90, o.T + (o.t === 'cloud' ? 400 : o.t === 'sea' ? 33 : 0))) : 0; };

/** its ground, as ../worlds/recipe.mjs answers; heights over its sea, or over the middle of them where it has none */
export function madeRecipe(B) {
  // (under cloud or haze the face from space is the cloud's: the ground is a desert's there, or ice)
  const o = B.o, F = createFace(o.t === 'cloud' ? { ...o, t: 'dust', T: 300 } : o.t === 'haze' ? { ...o, t: 'ice' } : o), depth = clamp(Math.round(Math.log(B.R / 3800) / Math.log(2.13)) + 1, 6, 11), out = [0, 0], v = [0, 0, 0], zero = B.sea ? F.level : 0;
  const way = (lat, lon) => { const c = Math.cos(lat * D); v[0] = c * Math.cos(lon * D); v[1] = c * Math.sin(lon * D); v[2] = Math.sin(lat * D); };
  const frozen = () => F.tint(v[0], v[1], v[2], F.level - 1, 0)[3] === 0;
  // a coast is steeper than the country behind it, or the shallows would go on for miles
  const shore = (h) => h * (1 + 6 * Math.exp(-Math.abs(h) / 80));
  function survey(lat, lon) {
    way(lat, lon); let h = F.height(v[0], v[1], v[2], depth) - zero; const belt = F.belt; if (B.sea) { h = shore(h); if (h < 0 && frozen()) h = Math.max(h, 1.2); }
    out[0] = h; out[1] = belt; return out;
  }
  const C = createRecipe(keyOf(B.star, o.id), { survey, px: Math.min(22000, B.R / 40) }, B), fine = C.fine;
  // the sea stays where it is: what is finer never lifts its floor out of it, nor sinks the land under it
  C.fine = (lat, lon, S, broken, h = survey(lat, lon)[0]) => { const f = fine(lat, lon, S, broken); if (B.sea) { const most = h > 0 && h < 1.3 ? 0.5 : Math.abs(h) * 0.85 + 0.25; f[0] = most * Math.tanh(f[0] / most); } return f; };
  C.height = (lat, lon, S = 4) => { const s = survey(lat, lon), h = s[0]; return h + C.fine(lat, lon, S, s[1], h)[0]; };
  /** its colour there, linear, into `col`; [how much it glows, how white with ice]. h: C.height's; slope: rise over run */
  C.colour = (lat, lon, h, slope, col) => { way(lat, lon); const q = F.tint(v[0], v[1], v[2], h + zero, Math.min(1, slope * 1.2)); col[0] = q[0]; col[1] = q[1]; col[2] = q[2]; const dark = Math.min(q[0], q[1], q[2]); return [B.kind === 'ember' ? q[3] : B.like?.k === 'under' ? veins(v[0], v[1], v[2], B.like.seed) * clamp(1 - slope, 0, 1) : 0, clamp((dark - 0.42) / 0.25, 0, 1)]; };
  // what it has of its own (own.mjs). What is alive keeps off the ice, and all of it off the sea
  if (B.like) { const c = [0, 0, 0]; C.own = createOwn(keyOf(B.star, o.id), B.R, B.like, (lat, lon) => { if (!B.sea) return true; const h = survey(lat, lon)[0]; return h > 2.5 && (!OWN[B.like.k].alive || C.colour(lat, lon, h, 0, c)[1] < 0.25); }); }
  return C;
}
