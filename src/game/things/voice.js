// voice.js — WHAT A PIECE SOUNDS LIKE WHEN IT IS STRUCK. A bar of anything has its own note, by how thick and how long it is and
// how stiff and heavy its stuff (f = 1.028 h/l² √(E/ρ), a bar free at its ends); a stretched skin has one by its width; and how long
// it rings is its stuff's. So a row of bars, each shorter than the last, is a xylophone, and nobody wrote its notes down.
import { MATTER } from '../../build.mjs';

const RING = { metal: 2.4, glass: 1.1, cane: 0.35, wood: 0.28, ice: 0.3, marble: 0.35, stone: 0.16, brick: 0.09 }, DULL = { lead: 0.12, concrete: 0.08 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** { kind: 'skin' | 'bar' | 'plate', hz, ring (s) }, or null for what only thuds */
export function voiceOf(x) {
  const M = MATTER[x.of], d = x.d, n = d.n; if (!M || d.form === 'ball' || d.form === 'wedge') return null;
  let w; if (d.form === 'box') w = n.slice(3, 6); else { const l = Math.hypot(n[3] - n[0], n[4] - n[1], n[5] - n[2]); w = d.form === 'beam' ? [n[6], n[7], l] : [2 * Math.max(n[6], n[7]), 2 * Math.max(n[6], n[7]), l]; } w.sort((a, b) => a - b);
  const [h, m, l] = w;
  if (x.of === 'leather') return h < 0.08 && m > 5 * h && m > 0.1 ? { kind: 'skin', hz: clamp(76 / m, 38, 520), ring: clamp(0.35 + m * 0.35, 0.3, 1.1) } : null;      // stretched: waves go over it at about 100 m/s
  const ring = DULL[x.of] ?? RING[M.look]; if (!ring || !M.stiff) return null; const c = Math.sqrt(M.stiff * 1e9 / M.rho);
  if (d.hollow && l < 4 * h) return { kind: 'bar', hz: clamp(95 / h, 60, 900), ring };                                             // a box of air
  const broad = m > l * 0.45 && h < m * 0.12, hz = broad ? 0.9 * h / (m * l) * c : Math.min(1.028 * h * (d.hollow ? 1.35 : 1) / (l * l) * c, c / (2 * l)); return hz < 25 ? null : { kind: broad ? 'plate' : 'bar', hz: Math.min(hz, 4200), ring: ring * clamp(Math.sqrt(600 / hz), 0.4, 1.6) };
}
/** the parts of its sound (../sound.js): [wave, from Hz, to Hz, s, how loud, begins after, sharpness] */
export function partsOf({ kind, hz, ring }) {
  const s = (k, v, r = 1) => ['sine', hz * k, hz * k, Math.max(0.05, ring * r), v];
  if (kind === 'skin') return [['sine', hz * 1.25, hz, ring, 0.5], s(1.59, 0.16, 0.5), s(2.3, 0.08, 0.35), ['hiss', 1400, 300, 0.05, 0.28, 0, 0.7]];
  if (kind === 'plate') return [s(1, 0.1), s(1.73, 0.07, 0.9), s(2.71, 0.05, 0.8), ['hiss', Math.min(9000, 3000 + hz * 3), 5200, Math.max(0.06, ring * 0.7), ring > 0.8 ? 0.16 : 0.08, 0, 0.7]];
  return [s(1, 0.3), s(2.756, 0.08, 0.4), ['hiss', 2200, 900, 0.03, 0.16, 0, 0.9]];
}
