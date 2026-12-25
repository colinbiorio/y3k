// grain-worker.js: a box of noise that meets itself at its sides, made off the page's thread. Four kinds in it, each spread evenly
// from nothing to all, so that "a third of the sky" is a third of the sky.
import { noise } from '../sights/cloud.mjs';
export function clouds(n = 64) {
  const o = new Uint8Array(4 * n ** 3), e = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  [[3, 6, 12, 24], [4, 8, 16, 32], [6, 12, 24], [5, 10, 20]].forEach((freqs, c) => {
    const v = new Float32Array(n ** 3);
    freqs.forEach((fr, lv) => {
      const N = fr, G = new Float32Array(N ** 3), at = new Int16Array(n), up = new Int16Array(n), w = new Float32Array(n), a = 0.56 ** lv; for (let i = 0; i < N ** 3; i++) G[i] = noise(i % N + 40 * c + 7 * lv, Math.floor(i / N) % N + 11, Math.floor(i / N / N) + 3 * c);
      for (let i = 0; i < n; i++) { const x = i * N / n, k = Math.floor(x); at[i] = k; up[i] = (k + 1) % N; w[i] = e(x - k); }
      for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) { const a0 = N * (at[j] + N * at[k]), a1 = N * (up[j] + N * at[k]), a2 = N * (at[j] + N * up[k]), a3 = N * (up[j] + N * up[k]), wj = w[j], wk = w[k]; for (let i = 0; i < n; i++, q++) { const x0 = at[i], x1 = up[i], u = w[i], m = (b) => G[b + x0] + (G[b + x1] - G[b + x0]) * u, p = m(a0) + (m(a1) - m(a0)) * wj, r = m(a2) + (m(a3) - m(a2)) * wj, s = p + (r - p) * wk; v[q] += a * (c === 1 ? 1 - 2 * Math.abs(s) : s); } }
    });
    // spread evenly: each by its rank
    let lo = Infinity, hi = -Infinity; for (const x of v) { if (x < lo) lo = x; if (x > hi) hi = x; } const B = 2048, H = new Uint32Array(B + 1); for (const x of v) H[Math.floor((x - lo) / (hi - lo) * B)]++; let s = 0; const C = Array.from(H, (h) => (s += h) / v.length); for (let q = 0; q < v.length; q++) o[4 * q + c] = Math.round(255 * C[Math.floor((v[q] - lo) / (hi - lo) * B)]);
  });
  return o;
}
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof document === 'undefined') self.onmessage = ({ data: n }) => { const g = clouds(n); self.postMessage({ g, n }, [g.buffer]); };
