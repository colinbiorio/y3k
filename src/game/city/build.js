// build.js — THE MASON'S KIT: panels, blocks, turned columns and rounded bodies, gathered into one list of triangles, each
// corner knowing which painted sheet it shows and where (u, v in that sheet), and a colour laid over it. No page; three only
// at the end (geometry()). In the city's frame (plan.js): x along the axis, y up, z across.
import * as THREE from 'three';

// the painted sheets (scripts/city/paint/sheets.js), each its width and height in metres
export const SHEET = { great: [0, 10.7, 17.2], north: [1, 8.6, 10.6], south: [2, 8.6, 10.6], heads: [3, 17, 8.5], gateSide: [4, 23.2, 30], farSide: [5, 23.2, 30], wall: [6, 21, 14], strips: [7, 12.8, 12.8], stone: [8, 6.4, 6.4], lime: [9, 6.4, 6.4], mud: [10, 1, 1], brick: [11, 1, 1], lamp: [12, 1, 1], leaf: [13, 1, 1], wash: [14, 1, 1] };
// (the last five are no sheets: stage.js reckons them where they are seen: plastered mud, bare brick, a window that is lit at
// night, leaves, and sandstone under a white wash)
// where each run lies in `strips` [from, to] (m up the sheet)
export const RUN = { textA: [11.45, 12.75], textB: [10.05, 11.35], cornice: [7.93, 9.97], torus: [7.42, 7.88], sun: [5.33, 7.37], vultures: [1.62, 5.28], life: [0.52, 1.58], blocks: [0.03, 0.47] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const WHITE = [1, 1, 1];

export function kit() {
  const P = [], N = [], U = [], L = [], T = [], I = [];
  const put = (p, n, u, v, l, t) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(u, v); L.push(l); T.push(t[0], t[1], t[2]); return P.length / 3 - 1; };
  const K = {
    get triangles() { return I.length / 3; },
    // a flat panel: from its lower left corner `o` as it is looked at, `right` and `up` (unit), w by h metres. paint: { s: sheet,
    // u, v: where in the sheet its corner lies (m), flip: mirrored, k: how many metres of wall a metre of sheet covers, tint }
    panel(o, right, up, w, h, { s = 'stone', u = 0, v = 0, flip = false, k = 1, tint = WHITE, vh = 0, uw = 0 } = {}) {
      const [l, W, H] = SHEET[s], n = norm(cross(right, up)), at = (x, y) => [o[0] + right[0] * x + up[0] * y, o[1] + right[1] * x + up[1] * y, o[2] + right[2] * x + up[2] * y];
      const U0 = (x) => (u + ((flip ? w - x : x) * (uw ? uw / w : 1)) / (uw ? 1 : k)) / W, V0 = (y) => (v + (y * (vh ? vh / h : 1)) / (vh ? 1 : k)) / H;
      const a = put(at(0, 0), n, U0(0), V0(0), l, tint), b = put(at(w, 0), n, U0(w), V0(0), l, tint), c = put(at(w, h), n, U0(w), V0(h), l, tint), d = put(at(0, h), n, U0(0), V0(h), l, tint);
      I.push(a, b, c, a, c, d); return K;
    },
    // any four corners, the way round they are seen
    quad(p, uv, { s = 'stone', tint = WHITE, n = null } = {}) {
      const [l, W, H] = SHEET[s], m = n || norm(cross([p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]])), i = p.map((q, j) => put(q, m, uv[j][0] / W, uv[j][1] / H, l, tint));
      I.push(i[0], i[1], i[2], i[0], i[2], i[3]); return K;
    },
    // a block with upright or leaning faces: `lean` metres in, per metre up. faces: 'wesnt' (west -x, east +x, north -z, south +z,
    // top), 'b' its underside; paints by face, or one for all
    block(x0, x1, z0, z1, y0, y1, { faces = 'wesnt', paint = {}, lean = 0, ...by } = {}) {
      const h = y1 - y0, d = lean * h, of = (f) => ({ s: 'stone', ...paint, ...(by[f] || {}) });
      const X = [x0, x1], Z = [z0, z1], c = (i, j, t) => [X[i] + (i ? -d : d) * t, y0 + h * t, Z[j] + (j ? -d : d) * t];
      const side = (f, p, w) => { const q = of(f), [, , H] = SHEET[q.s], k = q.k || 1, u = q.u ?? (f === 'w' || f === 'e' ? z0 : x0), v = q.v ?? (H === 6.4 ? y0 : 0), vh = q.vh || h / k, uw = q.uw || w / k; const uv = [[u, v], [u + uw, v], [u + uw, v + vh], [u, v + vh]]; if (q.flip) { [uv[0], uv[1]] = [uv[1], uv[0]]; [uv[2], uv[3]] = [uv[3], uv[2]]; } K.quad(p, uv, q); };
      if (faces.includes('w')) side('w', [c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1)], z1 - z0);
      if (faces.includes('e')) side('e', [c(1, 1, 0), c(1, 0, 0), c(1, 0, 1), c(1, 1, 1)], z1 - z0);
      if (faces.includes('n')) side('n', [c(1, 0, 0), c(0, 0, 0), c(0, 0, 1), c(1, 0, 1)], x1 - x0);
      if (faces.includes('s')) side('s', [c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1)], x1 - x0);
      if (faces.includes('t')) { const q = of('t'), g = (i, j) => [X[i], Z[j]]; K.quad([c(0, 1, 1), c(1, 1, 1), c(1, 0, 1), c(0, 0, 1)], [g(0, 1), g(1, 1), g(1, 0), g(0, 0)], { ...q, s: q.flat ? q.s : 'stone' }); }
      if (faces.includes('b')) { const q = of('b'), u = q.u || 0, v = q.v || 0, k = q.k || 1; K.quad([c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0)], q.along ? [[u + x0 / k, v], [u + x1 / k, v], [u + x1 / k, v + q.along], [u + x0 / k, v + q.along]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], q); }
      return K;
    },
    // something turned on a wheel round (x, z): rings [y, radius, v in the sheet (m), sharp: this ring's edge is not rounded over]
    turned(x, z, rings, { seg = 32, s = 'stone', around = null, tint = WHITE, u = 0, from = 0, to = Math.PI * 2 } = {}) {
      const [l, W, H] = SHEET[s], span = around ?? W; let last = null;
      for (let r = 0; r < rings.length; r++) {
        const [y, R, v, sharp] = rings[r], slope = (i, j) => { const a = rings[i], b = rings[j]; return a && b ? norm([b[0] - a[0], -(b[1] - a[1]), 0]) : null; }, before = slope(r - 1, r), after = slope(r, r + 1);
        const ring = (m) => { const out = []; for (let i = 0; i <= seg; i++) { const t = from + ((to - from) * i) / seg, c = Math.cos(t), q = Math.sin(t); out.push(put([x + c * R, y, z - q * R], [c * m[0], m[1], -q * m[0]], (u + (i / seg) * span) / W, v / H, l, tint)); } return out; };
        const mean = before && after ? norm([before[0] + after[0], before[1] + after[1], 0]) : before || after, down = ring(sharp && before ? before : mean);
        if (last) for (let i = 0; i < seg; i++) { const a = last[i], b = last[i + 1], c = down[i + 1], d = down[i]; I.push(a, b, c, a, c, d); }
        last = sharp && after ? ring(after) : down;
      }
      return K;
    },
    // a rounded body along stations [centre [x, y, z], half width, half height, colour]: rings standing across its way, closed at both ends
    body(stations, { seg = 10, tint = WHITE, up = [0, 1, 0], s = 'stone', power = 1 } = {}) {
      const n = stations.length, [l, W, H] = SHEET[s], rings = [];
      const dir = (i) => { const a = stations[Math.max(0, i - 1)][0], b = stations[Math.min(n - 1, i + 1)][0]; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };
      for (let i = 0; i < n; i++) {
        const [c, w, h, col] = stations[i], d = dir(i), r = norm(cross(d, up)), q = cross(r, d), row = [], next = stations[Math.min(n - 1, i + 1)], prev = stations[Math.max(0, i - 1)], run = Math.hypot(next[0][0] - prev[0][0], next[0][1] - prev[0][1], next[0][2] - prev[0][2]) || 1, fall = -((next[1] + next[2]) - (prev[1] + prev[2])) / 2 / run;
        for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, C = Math.cos(t), S = Math.sin(t), cx = Math.sign(C) * Math.abs(C) ** power, sy = Math.sign(S) * Math.abs(S) ** power, p = [0, 1, 2].map((k) => c[k] + r[k] * cx * w + q[k] * sy * h), m = norm([0, 1, 2].map((k) => (r[k] * C) / Math.max(w, 1e-3) * w + (q[k] * S) / Math.max(h, 1e-3) * h + d[k] * fall)); row.push(put(p, m, (j / seg) * 2 / W, i * 0.3 / H, l, col || tint)); }
        rings.push(row);
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j]; I.push(a, b, c, a, c, d); }
      for (const [i, sgn] of [[0, -1], [n - 1, 1]]) { const [c, , , col] = stations[i], d = dir(i).map((v) => v * sgn), m = put(c, d, 0, 0, l, col || tint), row = rings[i].map((k) => put([P[3 * k], P[3 * k + 1], P[3 * k + 2]], d, 0, 0, l, col || tint)); for (let j = 0; j < seg; j++) sgn > 0 ? I.push(m, row[j], row[j + 1]) : I.push(m, row[j + 1], row[j]); }
      return K;
    },
    ball(c, r, { tint = WHITE, seg = 10 } = {}) { const st = [], [a, b, d] = Array.isArray(r) ? r : [r, r, r]; for (let i = 0; i <= 7; i++) { const t = -Math.PI / 2 + (i / 7) * Math.PI, k = Math.max(0.02, Math.cos(t)); st.push([[c[0], c[1] + Math.sin(t) * b, c[2]], a * k, d * k]); } return K.body(st, { seg, tint, up: [0, 0, 1] }); },
    // a profile [out, up, v (m in `strips`)] carried along an edge from p to q, standing out to `out` (unit); its ends mitred by `m0`, `m1`
    along(p, q, out, profile, { s = 'strips', tint = WHITE, u = 0, m0 = 0, m1 = 0, smooth = true } = {}) {
      const len = Math.hypot(q[0] - p[0], q[2] - p[2]), d = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), [l, W, H] = SHEET[s];
      const nor = profile.map((_, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], g = Math.hypot(x, y) || 1; return [out[0] * (y / g), -x / g, out[2] * (y / g)]; });
      const row = (e, m, x) => profile.map(([o, y, v], i) => put([e[0] + out[0] * o + d[0] * m * o, e[1] + y, e[2] + out[2] * o + d[2] * m * o], nor[i], (u + x + m * o) / W, v / H, l, tint));
      const a = row(p, m0, 0), b = row(q, m1, len), face = cross(d, [0, 1, 0]), right = face[0] * out[0] + face[2] * out[2] > 0;
      for (let i = 0; i < profile.length - 1; i++) right ? I.push(a[i], b[i], b[i + 1], a[i], b[i + 1], a[i + 1]) : I.push(b[i], a[i], a[i + 1], b[i], a[i + 1], b[i + 1]);
      return K;
    },
    // everything drawn by `fn` (a kit of its own) set down here: turned by `yaw` about the upright, grown by `k`
    add(other, [x, y, z] = [0, 0, 0], yaw = 0, k = 1, mirror = 1) {
      const o = other.raw(), c = Math.cos(yaw), s = Math.sin(yaw), base = P.length / 3;
      for (let i = 0; i < o.P.length; i += 3) { const X = o.P[i] * mirror, Z = o.P[i + 2], nx = o.N[i] * mirror, nz = o.N[i + 2]; P.push(x + (X * c + Z * s) * k, y + o.P[i + 1] * k, z + (-X * s + Z * c) * k); N.push(nx * c + nz * s, o.N[i + 1], -nx * s + nz * c); }
      for (const v of o.U) U.push(v); for (const v of o.L) L.push(v); for (const v of o.T) T.push(v);
      for (let i = 0; i < o.I.length; i += 3) mirror > 0 ? I.push(base + o.I[i], base + o.I[i + 1], base + o.I[i + 2]) : I.push(base + o.I[i], base + o.I[i + 2], base + o.I[i + 1]);
      return K;
    },
    raw: () => ({ P, N, U, L, T, I }),
    geometry() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aSheet', new THREE.Float32BufferAttribute(L, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(T, 3));
      g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    },
  };
  return K;
}
// the hollow cornice every wall ends in, and the round moulding under it: [out, up, v]
export const cavetto = (h, out, y = 0, n = 9) => { const p = []; for (let i = 0; i <= n; i++) { const t = (i / n) * 1.25; p.push([out * (1 - Math.cos(t)) / (1 - Math.cos(1.25)), y + h * 0.84 * (Math.sin(t) / Math.sin(1.25)), RUN.cornice[0] + (RUN.cornice[1] - RUN.cornice[0]) * (i / n)]); } p.push([out, y + h, RUN.torus[1]], [out - 0.02, y + h, RUN.torus[1]], [-0.3, y + h, RUN.torus[1]]); return p; };
export const torus = (r, y = 0, n = 8) => { const p = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + (i / n) * Math.PI; p.push([Math.cos(t) * r, y + r + Math.sin(t) * r, RUN.torus[0] + (RUN.torus[1] - RUN.torus[0]) * (i / n)]); } return p; };
