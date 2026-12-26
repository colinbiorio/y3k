// heaven.js — WHAT STANDS OVER BABYLON AT NIGHT, AND WHAT IT WAS CALLED HERE. The figures are named as the star lists of this land name them
// (the "three stars each" lists of the twelfth century BC, and MUL.APIN, copied a little later; BABYLON.md). Pure.
import { overhead } from '../city/overhead.js';
import { BABYLON } from './plan.js';

/** `line`: for somebody who looks; `god`: for one of the gods who is asked; `lines`: its stars, joined, in degrees at J2000 (right ascension, declination) */
export const FIGURES = {
  shepherd: { name: 'the True Shepherd of Anu', now: 'Orion', god: 'the True Shepherd of Anu, whom visitors call Orion', near: 12, lines: [[[88.79, 7.41], [85.19, -1.94], [86.94, -9.67], [78.63, -8.2], [83, -0.3], [81.28, 6.35], [88.79, 7.41]], [[85.19, -1.94], [84.05, -1.2], [83, -0.3]]] },
  wagon: { name: 'the Wagon', now: 'the Big Dipper', god: 'the Wagon, which visitors call the Big Dipper', near: 12, lines: [[[206.89, 49.31], [200.98, 54.93], [193.51, 55.96], [183.86, 57.03], [165.93, 61.75], [165.46, 56.38], [178.46, 53.69], [183.86, 57.03]]] },
  // (Sirius moves: over these three thousand years, by twice the Moon's width. Its place here is where it stood in 974 BC)
  arrow: { name: 'the Arrow', now: 'Sirius', god: 'the Arrow, whom visitors call Sirius', near: 6, lines: [[[101.76, -15.71], [104.66, -28.97], [107.1, -26.39], [111.02, -29.3]]] },
  bristle: { name: 'the Stars', now: 'the Pleiades', god: 'the Stars, seven of them close together, which visitors call the Pleiades', near: 5, lines: [[[57.29, 24.05], [56.87, 24.11], [56.58, 23.95], [56.3, 23.62]], [[56.87, 24.11], [56.46, 24.37], [56.22, 24.11]]] },
  bull: { name: 'the Bull of Heaven', now: 'Taurus', god: 'the Bull of Heaven, which visitors call Taurus, the bull, to this day', near: 10, lines: [[[81.57, 28.61], [68.98, 16.51], [84.41, 21.14]], [[68.98, 16.51], [64.95, 15.63], [60.17, 12.49]]] },
  lion: { name: 'the Lion', now: 'Leo', god: 'the Lion, which visitors call Leo, the lion, to this day', near: 13, lines: [[[152.09, 11.97], [154.99, 19.84], [168.53, 20.52], [177.26, 14.57], [168.56, 15.43], [152.09, 11.97]], [[154.99, 19.84], [148.19, 26.01], [146.46, 23.77]]] },
  scorpion: { name: 'the Scorpion', now: 'Scorpius', god: 'the Scorpion, which visitors call Scorpius, to this day', near: 13, lines: [[[241.36, -19.81], [240.08, -22.62], [245.3, -25.59], [247.35, -26.43], [248.97, -28.22], [252.54, -34.29], [253.08, -38.05], [264.33, -43], [265.62, -39.03], [263.4, -37.1]], [[240.08, -22.62], [239.71, -26.11]]] },
};
export const WANDERERS = { moon: 'the Moon', venus: 'Dilbat, whom visitors call Venus', jupiter: 'the planet visitors call Jupiter', saturn: 'the steady one, whom visitors call Saturn', mars: 'the red one, whom visitors call Mars', mercury: 'the planet visitors call Mercury' };
const MIDDLE = Object.fromEntries(Object.entries(FIGURES).map(([id, f]) => { const v = [0, 0, 0]; for (const l of f.lines) for (const [a, d] of l) { const A = a * Math.PI / 180, D = d * Math.PI / 180; v[0] += Math.cos(D) * Math.cos(A); v[1] += Math.cos(D) * Math.sin(A); v[2] += Math.sin(D); } return [id, [(Math.atan2(v[1], v[0]) * 180 / Math.PI + 360) % 360, Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI, f.near]]; }));
/** those of them that are up at `ms`: [{ id, way: [east, up, south], alt, near }] */
export const heaven = (ms, least = 6) => overhead(ms, least, BABYLON, MIDDLE);
/** the same words for ../../gods.mjs */
export const NAMED = { ...Object.fromEntries(Object.entries(FIGURES).map(([k, f]) => [k, f.god])), ...WANDERERS };
