// look.mjs: how a made world is drawn: its air, how its ground gives light back, its rings. What draw.js knows of our own worlds by
// name, for the ones that have none. Pure.
import { dice } from './making.mjs';

const KIND = { ember: 6, bare: 3, dust: 6, ice: 6, sea: 2, cloud: 5, haze: 5, blue: 4, giant: 4 };
const MEAN = { ember: [0.05, 0.04, 0.035], bare: [0.18, 0.17, 0.15], dust: [0.35, 0.16, 0.08], ice: [0.55, 0.57, 0.6], sea: [0.05, 0.09, 0.16], cloud: [0.65, 0.58, 0.46], haze: [0.5, 0.24, 0.05], blue: [0.35, 0.45, 0.55], giant: [0.55, 0.45, 0.35] };
/** a star's colour beside our own Sun's, by its warmth, the brightest part of it 1 */
export function hueOf(T) { const x = Math.log(T / 5772), c = [Math.exp(-0.75 * x), Math.exp(-0.05 * x), Math.exp(0.95 * x)], m = Math.max(...c); return c.map((v) => Math.max(0.12, v / m)); }
export function airOf(b) {
  const o = b.look, g = b.gm / b.r ** 2 * 1000, H = (heavy) => Math.min(0.03, 8.31 * (o.T + 25) / heavy / g / 1000 / b.r), p = o.p || 0;
  if (o.t === 'sea') { const k = Math.min(2.2, p ** 0.8); return { H: H(0.029), ray: [0.046 * k, 0.108 * k, 0.265 * k], dust: 0.02, tint: [1, 1, 1], g: 0.75, top: 9, glow: 0.5 }; }
  if (o.t === 'dust') return { H: H(0.042), ray: [0.002, 0.004, 0.01], dust: 0.03 + 1.4 * p, tint: [1, 0.74, 0.52], g: 0.65, top: 6 };
  if (o.t === 'cloud') return { H: H(0.043), ray: [0.015, 0.02, 0.02], dust: 0.2, tint: [1, 0.93, 0.78], g: 0.7, top: 7 };
  if (o.t === 'haze') return { H: Math.max(0.008, H(0.028)), ray: [0.05, 0.1, 0.24], dust: 1.4, tint: [1, 0.66, 0.26], g: 0.5, top: 9 };
  if (o.t === 'blue') return { H: 25 / b.r, ray: [0.02, 0.08, 0.15], dust: 0.02, tint: [0.75, 0.95, 1], g: 0.5, top: 8 };
  if (o.t === 'ember' && p) return { H: H(0.044), ray: [0.004, 0.003, 0.002], dust: 0.05, tint: [1, 0.55, 0.3], g: 0.6, top: 6 };
  return null;
}
export const lookOf = (b) => ({ kind: KIND[b.look.t], air: airOf(b), mean: MEAN[b.look.t], law: b.look.t === 'sea' ? 1 : KIND[b.look.t] >= 4 && KIND[b.look.t] < 6 ? 0.92 : 0, ring: b.look.ring || null, grain: b.look.t === 'sea' ? 420 : [3, 6].includes(KIND[b.look.t]) ? 57 : 0 });
/** its rings as a strip from their inner edge to their outer: { n, bytes } (its colour, and how much light goes through) */
export function ringOf(o, n = 512) {
  const d = dice(o.s ^ 0x9e37), bytes = new Uint8Array(4 * n), cold = o.T < 170, gaps = Array.from({ length: 2 + Math.floor(4 * d()) }, () => [d(), 0.004 + 0.03 * d() * d()]), w = Array.from({ length: 7 }, (_, k) => [(3 + 9 * d()) * 1.9 ** k, d() * 6.28, 0.75 ** k]);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n; let v = 0, m = 0; for (const [f, p, a] of w) { v += a * Math.sin(u * f + p); m += a; } let deep = o.ring[2] * (0.75 + 0.75 * v / m) * Math.min(1, u * 14, (1 - u) * 9);
    for (const [at, wide] of gaps) { const x = Math.abs(u - at) / wide; if (x < 1.5) deep *= Math.min(1, Math.max(0.04, (x - 0.8) / 0.7)); }
    const k = 0.7 + 0.3 * v / m, c = cold ? [0.8, 0.74, 0.66] : [0.42, 0.36, 0.31]; for (let q = 0; q < 3; q++) bytes[4 * i + q] = 255 * Math.min(1, c[q] * k); bytes[4 * i + 3] = 255 * Math.exp(-1.7 * Math.max(0, deep));
  }
  return { n, bytes };
}
