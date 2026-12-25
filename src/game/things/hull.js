// hull.js — A PIECE OF SOMETHING, AS A SOLID: a convex body of flat faces (a round one has twelve sides, as wide as holds the
// same stuff), or a ball. What it weighs and how it resists being turned come from its volume; whether two of them touch,
// where, and which way they press apart, from their faces and edges (separating axes). Pure numbers.
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// 3 by 3, rows first
export const quatM = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
export const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const tmv = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const mm = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
export const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const inv = (m) => { const a = m[4] * m[8] - m[5] * m[7], b = m[5] * m[6] - m[3] * m[8], c = m[3] * m[7] - m[4] * m[6], d = 1 / (m[0] * a + m[1] * b + m[2] * c); return [a * d, (m[2] * m[7] - m[1] * m[8]) * d, (m[1] * m[5] - m[2] * m[4]) * d, b * d, (m[0] * m[8] - m[2] * m[6]) * d, (m[2] * m[3] - m[0] * m[5]) * d, c * d, (m[1] * m[6] - m[0] * m[7]) * d, (m[0] * m[4] - m[1] * m[3]) * d]; };
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qnorm = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
export const qaxis = (a, by) => { const s = Math.sin(by / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(by / 2)]; };
/** the turn that takes +y to `d` */
export function qup(d) { const u = unit(d); if (u[1] < -0.999999) return [1, 0, 0, 0]; return qnorm([u[2], 0, -u[0], 1 + u[1]]); }

const SIDES = 12, ROUND = Math.sqrt(2 * Math.PI / (SIDES * Math.sin(2 * Math.PI / SIDES)));
function solid(verts, loops) {
  const faces = loops.map((i) => { let n = [0, 0, 0]; for (let k = 0; k < i.length; k++) n = add(n, cross(verts[i[k]], verts[i[(k + 1) % i.length]])); return { i, n: unit(n) }; });
  const dirs = [], edges = [], seen = new Set();
  for (const { i } of faces) for (let k = 0; k < i.length; k++) {
    const a = i[k], b = i[(k + 1) % i.length], key = Math.min(a, b) + ',' + Math.max(a, b); if (seen.has(key)) continue; seen.add(key);
    const d = unit(sub(verts[b], verts[a])); let j = dirs.findIndex((x) => Math.abs(dot(x, d)) > 0.9999); if (j < 0) { j = dirs.length; dirs.push(d); edges.push([]); } edges[j].push([a, b]);
  }
  return { verts, faces, dirs, edges, r: Math.max(...verts.map(len)) };
}
function boxHull(w, h, d) {
  const v = []; for (const y of [-h / 2, h / 2]) v.push([-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]);
  return solid(v, [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]);
}
// full height at its back (−z), down to nothing at its front
const wedgeHull = (w, h, d) => solid([[-w / 2, -h / 2, -d / 2], [w / 2, -h / 2, -d / 2], [w / 2, -h / 2, d / 2], [-w / 2, -h / 2, d / 2], [-w / 2, h / 2, -d / 2], [w / 2, h / 2, -d / 2]], [[0, 1, 2, 3], [0, 4, 5, 1], [4, 3, 2, 5], [0, 3, 4], [1, 5, 2]]);
function poleHull(r0, r1, l) {
  const v = [], n = SIDES, tip0 = r0 < 0.004, tip1 = r1 < 0.004, ring = (r, y, tip) => { const at = v.length; if (tip) v.push([0, y, 0]); else for (let k = 0; k < n; k++) { const a = (k + 0.5) * 2 * Math.PI / n; v.push([Math.cos(a) * r * ROUND, y, Math.sin(a) * r * ROUND]); } return (k) => (tip ? at : at + k % n); };
  const lo = ring(r0, -l / 2, tip0), hi = ring(r1, l / 2, tip1), f = [];
  if (!tip0) f.push(Array.from({ length: n }, (_, k) => lo(k))); if (!tip1) f.push(Array.from({ length: n }, (_, k) => hi(n - 1 - k)));
  for (let k = 0; k < n; k++) f.push([...new Set([lo(k), hi(k), hi(k + 1), lo(k + 1)])]);
  return solid(v, f);
}
/** volume, middle, and how it resists turning (about its middle, for one kg/m³), summed over the pyramids its faces make */
export function massOf(h) {
  if (h.ball) { const v = 4 / 3 * Math.PI * h.r ** 3, i = 0.4 * v * h.r * h.r; return { v, c: [0, 0, 0], I: [i, 0, 0, 0, i, 0, 0, 0, i] }; }
  let v = 0, c = [0, 0, 0]; const s = [0, 0, 0, 0, 0, 0];            // xx yy zz xy yz zx
  for (const { i } of h.faces) for (let k = 1; k + 1 < i.length; k++) {
    const a = h.verts[i[0]], b = h.verts[i[k]], d = h.verts[i[k + 1]], det = dot(a, cross(b, d)), q = add(add(a, b), d);
    v += det / 6; c = add(c, q, det / 24);
    const f = (x, y) => det / 120 * (q[x] * q[y] + a[x] * a[y] + b[x] * b[y] + d[x] * d[y]);
    [[0, 0], [1, 1], [2, 2], [0, 1], [1, 2], [2, 0]].forEach(([x, y], j) => { s[j] += f(x, y); });
  }
  c = mul(c, 1 / v); const xx = s[0] - v * c[0] * c[0], yy = s[1] - v * c[1] * c[1], zz = s[2] - v * c[2] * c[2], xy = s[3] - v * c[0] * c[1], yz = s[4] - v * c[1] * c[2], zx = s[5] - v * c[2] * c[0];
  return { v, c, I: [yy + zz, -xy, -zx, -xy, xx + zz, -yz, -zx, -yz, xx + yy] };
}
const RAD = Math.PI / 180;
/** a design's piece (../../build.mjs) as a solid: { hull, p, q } with p its middle in the design, and its smallest width */
export function solidOf({ form, n }) {
  let hull, p, q = [0, 0, 0, 1], thin;
  if (form === 'ball') { hull = { ball: true, r: n[3], verts: [[0, 0, 0]], faces: [], dirs: [], edges: [] }; p = n.slice(0, 3); thin = 2 * n[3]; }
  else if (form === 'box' || form === 'wedge') { hull = (form === 'box' ? boxHull : wedgeHull)(n[3], n[4], n[5]); p = n.slice(0, 3); q = qmul(qmul(qaxis([0, 1, 0], n[6] * RAD), qaxis([1, 0, 0], n[7] * RAD)), qaxis([0, 0, 1], n[8] * RAD)); thin = Math.min(n[3], n[4], n[5]); }
  else {
    const a = n.slice(0, 3), b = n.slice(3, 6), d = sub(b, a), l = len(d); p = mul(add(a, b), 0.5); q = qup(d);
    if (form === 'pole') { hull = poleHull(n[6], n[7], l); thin = Math.min(2 * Math.max(n[6], n[7]), l); }
    else {
      // a beam's width lies level and its height stands up, whichever way it runs
      const y = unit(d), side = Math.abs(y[1]) > 0.999 ? [1, 0, 0] : unit(cross([0, 1, 0], y)), z = cross(side, y), M = [side[0], y[0], z[0], side[1], y[1], z[1], side[2], y[2], z[2]];
      hull = boxHull(n[6], l, n[7]); q = quatOf(M); thin = Math.min(n[6], n[7], l);
    }
  }
  // measured from its true middle
  const m = massOf(hull); if (!hull.ball && len(m.c) > 1e-9) { for (const v of hull.verts) for (let k = 0; k < 3; k++) v[k] -= m.c[k]; hull.r = Math.max(...hull.verts.map(len)); hull.off = m.c; p = add(p, mv(quatM(q), m.c)); }
  return { hull, p, q, thin, v: m.v, I: m.I };
}
export function quatOf(m) {
  const t = m[0] + m[4] + m[8]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; }
  return qnorm(q);
}

/** a solid set down in the world: its corners, faces and edges' ways there. `o` is kept and filled again. */
export function placed(hull, p, q, o = {}) {
  const m = quatM(q); o.hull = hull; o.p = p; o.m = m; o.r = hull.r;
  const n = hull.verts.length; o.v ||= Array.from({ length: n }, () => [0, 0, 0]);
  for (let i = 0; i < n; i++) { const a = hull.verts[i], b = o.v[i]; b[0] = p[0] + m[0] * a[0] + m[1] * a[1] + m[2] * a[2]; b[1] = p[1] + m[3] * a[0] + m[4] * a[1] + m[5] * a[2]; b[2] = p[2] + m[6] * a[0] + m[7] * a[1] + m[8] * a[2]; }
  o.n = hull.faces.map((f) => mv(m, f.n)); o.at = hull.faces.map((f, i) => dot(o.n[i], o.v[f.i[0]])); o.d = hull.dirs.map((d) => mv(m, d));
  let lo = Infinity, hi = -Infinity; for (const x of o.v) { if (x[1] < lo) lo = x[1]; if (x[1] > hi) hi = x[1]; } o.lo = hull.ball ? p[1] - hull.r : lo; o.hi = hull.ball ? p[1] + hull.r : hi;
  return o;
}
const most = (v, n) => { let m = -Infinity; for (const p of v) { const d = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; if (d > m) m = d; } return m; };
const least = (v, n) => { let m = Infinity; for (const p of v) { const d = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; if (d < m) m = d; } return m; };

/** Do two placed solids touch, or come within `gap`? { n (from a to b), points: [{ p, s }], area } or null. s: how far apart (less than 0: into one another). */
export function touch(a, b, gap = 0.01) {
  const D = sub(b.p, a.p), R = a.r + b.r + gap; if (dot(D, D) > R * R || a.lo > b.hi + gap || b.lo > a.hi + gap) return null;
  if (a.hull.ball || b.hull.ball) return a.hull.ball ? round(a, b, gap) : flip(round(b, a, gap));
  let best = -Infinity, how = null;
  for (let i = 0; i < a.n.length; i++) { const s = least(b.v, a.n[i]) - a.at[i]; if (s > gap) return null; if (s > best) { best = s; how = [0, i]; } }
  let bestB = -Infinity, iB = 0;
  for (let i = 0; i < b.n.length; i++) { const s = least(a.v, b.n[i]) - b.at[i]; if (s > gap) return null; if (s > bestB) { bestB = s; iB = i; } }
  if (bestB > best + 0.0005) { best = bestB; how = [1, iB]; }
  let edge = -Infinity, en = null, ei = 0, ej = 0;
  for (let i = 0; i < a.d.length; i++) for (let j = 0; j < b.d.length; j++) {
    let n = cross(a.d[i], b.d[j]); const l = len(n); if (l < 0.02) continue; n = mul(n, (dot(n, D) < 0 ? -1 : 1) / l);
    const s = least(b.v, n) - most(a.v, n); if (s > gap) return null; if (s > edge) { edge = s; en = n; ei = i; ej = j; }
  }
  if (en && edge > best * 0.95 + 0.0015) {
    const E = (o, k, n, far) => { let e = null, m = -Infinity; for (const [x, y] of o.hull.edges[k]) { const v = far * (dot(o.v[x], n) + dot(o.v[y], n)); if (v > m) { m = v; e = [o.v[x], o.v[y]]; } } return e; };
    const [p1, p2] = E(a, ei, en, 1), [q1, q2] = E(b, ej, en, -1), u = sub(p2, p1), v = sub(q2, q1), w = sub(p1, q1), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), uw = dot(u, w), vw = dot(v, w), den = uu * vv - uv * uv;
    if (den > 1e-12) { const s = Math.max(0, Math.min(1, (uv * vw - vv * uw) / den)), t = Math.max(0, Math.min(1, (uu * vw - uv * uw) / den)); return { n: en, points: [{ p: mul(add(add(p1, u, s), add(q1, v, t)), 0.5), s: edge }], area: 0 }; }
  }
  // face to face: the other's face that looks back at this one, cut to this one's outline
  const [A, B] = how[0] ? [b, a] : [a, b], fi = how[1], n = A.n[fi], f = A.hull.faces[fi].i;
  let j = 0, m = Infinity; for (let k = 0; k < B.n.length; k++) { const d = dot(B.n[k], n); if (d < m) { m = d; j = k; } }
  let poly = B.hull.faces[j].i.map((k) => B.v[k]);
  for (let k = 0; k < f.length && poly.length; k++) {
    const p = A.v[f[k]], out = cross(sub(A.v[f[(k + 1) % f.length]], p), n), o = dot(out, p), next = [];
    for (let q = 0; q < poly.length; q++) { const x = poly[q], y = poly[(q + 1) % poly.length], dx = dot(out, x) - o, dy = dot(out, y) - o; if (dx <= 0) next.push(x); if (dx * dy < 0) next.push(add(x, sub(y, x), dx / (dx - dy))); }
    poly = next;
  }
  let area = 0; for (let k = 1; k + 1 < poly.length; k++) area += Math.abs(dot(cross(sub(poly[k], poly[0]), sub(poly[k + 1], poly[0])), n)) / 2;
  const pts = poly.map((x) => { const s = dot(n, x) - A.at[fi]; return { p: add(x, n, -s / 2), s }; }).filter((x) => x.s < gap);
  return pts.length ? { n: how[0] ? mul(n, -1) : n, points: few(pts, n), area } : null;
}
const flip = (t) => (t ? { ...t, n: mul(t.n, -1) } : null);
// four points say as much as twenty: the deepest, the one furthest from it, and the two furthest to either side
export function few(pts, n) {
  if (pts.length <= 4) return pts;
  const a = pts.reduce((x, y) => (y.s < x.s ? y : x)), b = pts.reduce((x, y) => (len(sub(y.p, a.p)) > len(sub(x.p, a.p)) ? y : x)), side = cross(n, sub(b.p, a.p));
  let hi = null, lo = null, H = 1e-6, L = -1e-6; for (const x of pts) { const d = dot(side, sub(x.p, a.p)); if (d > H) { H = d; hi = x; } if (d < L) { L = d; lo = x; } }
  return [...new Set([a, b, hi, lo].filter(Boolean))];
}
/** the nearest place on a placed solid to a point outside it: { p, d, n } (n: from the solid to the point); inside it, d < 0 by the nearest face */
export function nearest(o, x) {
  if (o.hull.ball) { const v = sub(x, o.p), l = len(v), n = l > 1e-9 ? mul(v, 1 / l) : [0, 1, 0]; return { p: add(o.p, n, o.r), d: l - o.r, n }; }
  let inside = -Infinity, fi = 0, best = null;
  for (let i = 0; i < o.n.length; i++) {
    const s = dot(o.n[i], x) - o.at[i]; if (s > inside) { inside = s; fi = i; } if (s <= 0) continue;
    const f = o.hull.faces[i].i, foot = add(x, o.n[i], -s); let ok = true;
    for (let k = 0; k < f.length; k++) {
      const a = o.v[f[k]], b = o.v[f[(k + 1) % f.length]], e = sub(b, a); if (dot(cross(e, o.n[i]), sub(foot, a)) <= 0) continue; ok = false;
      const t = Math.max(0, Math.min(1, dot(sub(x, a), e) / dot(e, e))), p = add(a, e, t), d = len(sub(x, p)); if (!best || d < best.d) best = { p, d };
    }
    if (ok && (!best || s < best.d)) best = { p: foot, d: s };
  }
  if (!best) return { p: add(x, o.n[fi], -inside), d: inside, n: o.n[fi] };
  return { ...best, n: best.d > 1e-9 ? mul(sub(x, best.p), 1 / best.d) : o.n[fi] };
}
function round(a, b, gap) { const c = nearest(b, a.p), s = c.d - a.r; return s > gap ? null : { n: mul(c.n, -1), points: [{ p: add(c.p, c.n, s / 2), s }], area: Math.PI * (a.r * 0.35) ** 2 }; }
/** a line from `x` along `d` into a placed solid: { t, n } where it goes in, or null */
export function ray(o, x, d, far = 1) {
  if (o.hull.ball) { const v = sub(x, o.p), A = dot(d, d), B = dot(v, d), C = dot(v, v) - o.r * o.r, D = B * B - A * C; if (D < 0 || C < 0) return null; const t = (-B - Math.sqrt(D)) / A; return t < 0 || t > far ? null : { t, n: unit(add(v, d, t)) }; }
  let t0 = 0, t1 = far, n = null;
  for (let i = 0; i < o.n.length; i++) { const s = o.at[i] - dot(o.n[i], x), v = dot(o.n[i], d); if (Math.abs(v) < 1e-12) { if (s < 0) return null; continue; } const t = s / v; if (v < 0) { if (t > t0) { t0 = t; n = o.n[i]; } } else if (t < t1) t1 = t; if (t0 > t1) return null; }
  return n ? { t: t0, n } : null;
}
