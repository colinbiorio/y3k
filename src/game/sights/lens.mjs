// lens.mjs: HOW A BLACK HOLE BENDS THE LIGHT, as numbers. Pure. Lengths in its own radius (Schwarzschild's), angles from the line to
// its middle, for an eye that holds still at `r`. A ray's way is u'' = -u + 1.5 u^2 (u = 1/r, by the angle gone round): the true one.
//
// bend(r): of a line of sight at angle a, the angle b on the sky it comes from (below nought: from the other side; still less: once
// round and more), or that it never comes out (a under `edge`: the dark). The other way round, `image`: where a star at b is seen,
// each on its own side and once more, fainter, on the other; and how much its light is gathered.
export const ROWS = 512, PHOTON = 1.5;
/** the angle under which nothing comes back */
export function edgeOf(r) { const s = 1.5 * Math.sqrt(3) * Math.sqrt(1 - 1 / r) / r; return r > PHOTON ? Math.asin(Math.min(1, s)) : Math.PI - Math.asin(Math.min(1, s)); }
/** where a line of sight at angle a comes from, or -Infinity */
export function bentTo(r, a) {
  const u0 = 1 / r, s = Math.sin(a); if (a <= edgeOf(r)) return -Infinity; if (s < 1e-9) return Math.PI; let u = u0, v = u0 * Math.sqrt(1 - u0) * Math.cos(a) / s, p = 0;
  const f = (x) => -x + 1.5 * x * x;
  for (let i = 0; i < 4000; i++) {
    const h = Math.min(0.06, 0.03 + 0.03 * Math.abs(u - 0.6667)), k1 = v, l1 = f(u), k2 = v + h / 2 * l1, l2 = f(u + h / 2 * k1), k3 = v + h / 2 * l2, l3 = f(u + h / 2 * k2), k4 = v + h * l3, l4 = f(u + h * k3), nu = u + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), nv = v + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4);
    if (nu <= 0) { let x = 0; for (let j = 0; j < 4; j++) { const t = u + x * v + x * x / 2 * f(u); x -= t / (v + x * f(u)); } return Math.PI - (p + x); }          // out to where there is no end
    if (nu >= 1) return -Infinity; u = nu; v = nv; p += h;
  }
  return -Infinity;
}
// a row's angle: fine by the edge, and from there on ever wider
const FINE = 2e-3;
export const angleAt = (edge, y) => edge * (1 + FINE * Math.expm1(y * Math.log1p((Math.PI / edge - 1) / FINE)));
export const rowOf = (edge, a) => Math.log1p(Math.max(0, a / edge - 1) / FINE) / Math.log1p((Math.PI / edge - 1) / FINE);
export const spread = (r) => Math.min(1, Math.sqrt(2 / r)), wide = (r, y) => spread(r) * Math.sinh(y * Math.asinh(Math.PI / spread(r)));
/** the two tables for an eye at r: bend[ROWS], and image[2 x ROWS] (angle, and how the angle grows with b) for b from -pi to pi */
export function bend(r, out = { bend: new Float32Array(ROWS), image: new Float32Array(2 * ROWS) }) {
  const edge = edgeOf(r), B = out.bend, A = new Float64Array(ROWS), n = ROWS; out.r = r; out.edge = edge; out.spread = spread(r);
  for (let i = 0; i < n; i++) { A[i] = angleAt(edge, i / (n - 1)); const b = i ? i === n - 1 ? Math.PI : bentTo(r, A[i]) : -Infinity; B[i] = Math.max(-20, b); }
  let j = 1; for (let i = 0; i < n; i++) {
    const b = wide(r, 2 * i / (n - 1) - 1); while (j < n - 1 && B[j] < b) j++; const d = B[j] - B[j - 1], t = Math.max(0, Math.min(1, (b - B[j - 1]) / (d || 1)));
    out.image[2 * i] = A[j - 1] + (A[j] - A[j - 1]) * t; out.image[2 * i + 1] = (A[j] - A[j - 1]) / (d || 1);
  }
  return out;
}
/** where something at angle b (0..pi) is seen: on its own side, or (other) on the far one; and how many times its light */
export function image(L, b, other = false) {
  const x = other ? -b : b, y = (Math.asinh(x / L.spread) / Math.asinh(Math.PI / L.spread) + 1) / 2 * (ROWS - 1), i = Math.min(ROWS - 2, Math.floor(y)), t = y - i, a = L.image[2 * i] * (1 - t) + L.image[2 * i + 2] * t, g = L.image[2 * i + 1] * (1 - t) + L.image[2 * i + 3] * t;
  return { a, more: Math.abs(Math.sin(a) * g / Math.max(1e-6, Math.sin(b))) };
}
