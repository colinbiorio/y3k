// cloud-worker.js: makes the nebula (cloud.mjs), and a small box of noise for its finest threads, off the page's
// thread: first a rough one, in a second, and then the fine one, in some seven.
import { makeCloud, noise } from './cloud.mjs';
/** a box of noise that meets itself at its sides: four sizes of it, each its own byte */
export function grains(n = 32) {
  const o = new Uint8Array(4 * n * n * n), one = (x, y, z, f, s) => { const w = (v) => ((v % f) + f) % f, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = (t) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), q = e(z - k); let t = 0; for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2; t += (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? q : 1 - q) * noise(w(i + a) + s, w(j + b), w(k + d)); } return t; };
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { let t = 0, a = 0.6; for (const f of [4, 8, 16]) { t += a * one(i * f / n, j * f / n, k * f / n, f, 100 * c); a *= 0.55; } o[4 * (i + n * (j + n * k)) + c] = Math.max(0, Math.min(255, 128 + 150 * t)); }
  return o;
}
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof document === 'undefined') self.onmessage = ({ data }) => { const g = grains(32); self.postMessage({ grain: g, n: 32 }, [g.buffer]); for (const n of data.cloud || []) { const c = makeCloud(n, (v) => self.postMessage({ v })); self.postMessage({ cloud: c, n, last: n === data.cloud.at(-1) }, [c.buffer]); } };
