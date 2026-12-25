// system.mjs: ANOTHER STAR'S SYSTEM, as space asks for it: the same questions sol.mjs answers for our own (list, by, update, turn,
// sunSeen), from a page of numbers (settle.mjs). The star itself is called 'sun' here, so that whoever asks for the sun gets it.
import { sunSeen } from '../space/sol.mjs';
import { hueOf } from './look.mjs';

const AU = 149597870.7, TAU = Math.PI * 2, GM = 1.32712440018e11;
/** where a body is on its way round (km, from what it goes round), `ms` on the clock */
export function onItsWay(o, gm, ms, out = [0, 0, 0]) {
  const a = o.parent === 'sun' ? o.a * AU : o.a, n = Math.sqrt(gm / a ** 3), M = (o.M + n * (ms / 1000 % (TAU / n))) % TAU; let E = M; for (let k = 0; k < 7; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
  const x = a * (Math.cos(E) - o.e), y = a * Math.sqrt(1 - o.e * o.e) * Math.sin(E), cw = Math.cos(o.w), sw = Math.sin(o.w), cW = Math.cos(o.W), sW = Math.sin(o.W), ci = Math.cos(o.i), si = Math.sin(o.i), u = x * cw - y * sw, v = x * sw + y * cw;
  out[0] = u * cW - v * ci * sW; out[1] = v * si; out[2] = -(u * sW + v * ci * cW); return out;
}
export const roundTime = (o, gm) => TAU * Math.sqrt((o.parent === 'sun' ? o.a * AU : o.a) ** 3 / gm) / 86400;

export function createSystem(star, S) {
  const sun = { id: 'sun', name: star.name, kind: 'star', parent: null, r: star.r, radii: [star.r, star.r, star.r], gm: GM * star.m, solid: false, giant: false, albedo: 1, at: [0, 0, 0], frame: [1, 0, 0, 0, 0, -1, 0, 1, 0], reach: Infinity, sun: 1, T: star.T, L: star.L, M: star.M, bv: star.bv, hue: hueOf(star.T) };
  const list = [sun, ...S.list.map((o) => { const gas = o.t === 'giant' || o.t === 'blue', flat = gas && o.d ? Math.min(0.1, 0.012 / o.d ** 2) : 0;
    return { id: o.id, name: o.name, kind: o.parent === 'sun' ? 'planet' : 'moon', parent: o.parent, r: o.r, radii: [o.r, o.r, o.r * (1 - flat)], gm: o.gm, solid: !gas, giant: gas, albedo: { ember: 0.08, bare: 0.12, dust: 0.25, cloud: 0.7, sea: 0.32, ice: 0.62, haze: 0.22, blue: 0.4, giant: 0.5 }[o.t], look: o, at: [0, 0, 0], frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], reach: Infinity, sun: 1 }; })];
  const by = Object.fromEntries(list.map((b) => [b.id, b])), P = [0, 0, 0];
  function update(ms) {
    for (const b of list) { if (b === sun) continue; const p = by[b.parent]; onItsWay(b.look, p.gm, ms, P); for (let k = 0; k < 3; k++) b.at[k] = p.at[k] + P[k]; b.then = ms; }
    for (const b of list) { if (b === sun) continue; const p = by[b.parent], a = Math.hypot(b.at[0] - p.at[0], b.at[1] - p.at[1], b.at[2] - p.at[2]); b.reach = Math.max(1.6 * b.r, a * Math.pow(b.gm / p.gm, 0.4)); b.sun = p === sun ? 1 : sunSeen(b.at, p, b.r, sun.r); }
  }
  /** its own axes (x its prime meridian, z its north) as three columns */
  function turn(b) {
    const F = b.frame; if (b === sun) return F; const o = b.look, ct = Math.cos(o.tilt), st = Math.sin(o.tilt), cl = Math.cos(o.W), sl = Math.sin(o.W);
    const Z = [st * cl, ct, st * sl]; let X;
    if (!o.d) { const p = by[b.parent], w = [p.at[0] - b.at[0], p.at[1] - b.at[1], p.at[2] - b.at[2]], k = w[0] * Z[0] + w[1] * Z[1] + w[2] * Z[2]; X = [w[0] - k * Z[0], w[1] - k * Z[1], w[2] - k * Z[2]]; }          // one face to what it goes round
    else { const a = o.M + ((b.then / 86400000 / o.d) % 1) * TAU, U = [ct * cl, -st, ct * sl], V = [Z[1] * U[2] - Z[2] * U[1], Z[2] * U[0] - Z[0] * U[2], Z[0] * U[1] - Z[1] * U[0]]; X = [0, 1, 2].map((k) => U[k] * Math.cos(a) + V[k] * Math.sin(a)); }
    const l = Math.hypot(...X) || 1; for (let k = 0; k < 3; k++) { F[k] = X[k] / l; F[6 + k] = Z[k]; } F[3] = Z[1] * F[2] - Z[2] * F[1]; F[4] = Z[2] * F[0] - Z[0] * F[2]; F[5] = Z[0] * F[1] - Z[1] * F[0]; return F;
  }
  /** the world to come to first: one with seas, else what there is most to see of */
  const first = (S.list.filter((o) => o.t === 'sea').sort((a, b) => b.r - a.r)[0] || S.list.filter((o) => o.ring).sort((a, b) => b.r - a.r)[0] || S.list.filter((o) => o.parent === 'sun').sort((a, b) => b.r - a.r)[0])?.id || 'sun';
  return { id: star.id, name: star.name, place: star.p, star: sun, list, by, update, turn, first, sunSeen: (p, not = null) => { let s = 1; for (const b of list) if (b !== sun && b !== not) s = Math.min(s, sunSeen([p[0], p[1], p[2]], b, 0, sun.r)); return s; } };
}
