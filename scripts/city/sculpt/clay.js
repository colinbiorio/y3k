// clay.js — SHAPES MADE OF SOFT LUMPS, AND THE SKIN TAKEN OFF THEM: how the city's statues and its gods' bodies are made,
// beforehand, in Node (scripts/city/sculpt.mjs). A shape is a list of parts, each a distance (how far a place is from its
// skin, less than nothing inside), melted into one another; the skin is found on a grid, pulled tight to the true shape,
// and made of as few triangles as keep it. Each corner keeps its colour, a second colour for stripes, where along the
// stripes it is, how deep they are cut, how shut in it is (so the folds are dark), and which bones it follows.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), step01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = Math.sign, Q = Math.sqrt;

// ---- the parts
export const ball = (c, r) => ({ c, r, d: (x, y, z) => Q((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r });
// an egg: its three half-widths, along its own axes (X, Y; the third is square to them)
export function egg(c, r, X = [1, 0, 0], Y = [0, 1, 0]) {
  X = norm(X); const Z = norm(cross(X, Y)); Y = cross(Z, X); const [a, b, e] = r, m = Math.min(a, b, e);
  return { c, r: Math.max(a, b, e), d: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const u = x * X[0] + y * X[1] + z * X[2], v = x * Y[0] + y * Y[1] + z * Y[2], w = x * Z[0] + y * Z[1] + z * Z[2], k0 = Q((u / a) ** 2 + (v / b) ** 2 + (w / e) ** 2), k1 = Q((u / (a * a)) ** 2 + (v / (b * b)) ** 2 + (w / (e * e)) ** 2); return k1 < 1e-9 ? -m : (k0 * (k0 - 1)) / k1; } };
}
// a limb between two balls
export function cone(a, b, ra, rb = ra) {
  const ba = sub(b, a), l2 = dot(ba, ba), rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2, c = mul(add(a, b), 0.5), r = Q(l2) / 2 + Math.max(ra, rb);
  if (a2 <= 0) return ra > rb ? ball(a, ra) : ball(b, rb);
  return { c, r, d: (px, py, pz) => {
    const x = px - a[0], y = py - a[1], z = pz - a[2], Y = x * ba[0] + y * ba[1] + z * ba[2], Z = Y - l2, wx = x * l2 - ba[0] * Y, wy = y * l2 - ba[1] * Y, wz = z * l2 - ba[2] * Y, x2 = wx * wx + wy * wy + wz * wz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = S(rr) * rr * rr * x2;
    if (S(Z) * a2 * z2 > k) return Q(x2 + z2) * il2 - rb; if (S(Y) * a2 * y2 < k) return Q(x2 + y2) * il2 - ra; return (Q(x2 * a2 * il2) + Y * rr) * il2 - ra;
  } };
}
// a smooth way through stations [x, y, z, …any numbers]
export function smooth(st, n = 4) {
  const out = [], P = (i) => st[clamp(i, 0, st.length - 1)];
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  out.push([...st[st.length - 1]]); return out;
}
// round all along: stations [x, y, z, r]; at(x, y, z) says how far along (0 to 1) a place is
export function tube(st, n = 4) {
  const p = n > 1 ? smooth(st, n) : st, seg = []; let L = 0; const run = [0]; for (let i = 0; i < p.length - 1; i++) { seg.push(cone(p[i], p[i + 1], Math.max(1e-4, p[i][3]), Math.max(1e-4, p[i + 1][3]))); L += len(sub(p[i + 1], p[i])); run.push(L); }
  return { ...bound(p, (q) => q[3]), d: (x, y, z) => { let m = 1e9; for (const s of seg) { const e = Q((x - s.c[0]) ** 2 + (y - s.c[1]) ** 2 + (z - s.c[2]) ** 2) - s.r; if (e < m) { const v = s.d(x, y, z); if (v < m) m = v; } } return m; },
    at: (x, y, z) => { let m = 1e9, t = 0; for (let i = 0; i < seg.length; i++) { const v = seg[i].d(x, y, z); if (v < m) { m = v; const a = p[i], b = p[i + 1], ba = sub(b, a); t = (run[i] + clamp(dot(sub([x, y, z], a), ba) / dot(ba, ba), 0, 1) * (run[i + 1] - run[i])) / L; } } return t; }, length: L };
}
function bound(p, r) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of p) { const e = r(q); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k] - e); hi[k] = Math.max(hi[k], q[k] + e); } } const c = mul(add(lo, hi), 0.5); return { c, r: len(sub(hi, c)) }; }
// oval all along: stations [x, y, z, a, b]: half-widths across (square to `up` and the way) and up; `pow` above 2 is squarer
// (`flat`: its ends are cut square, not rounded off)
export function loft(st, { up = [0, 1, 0], n = 4, pow = 2, flat = false } = {}) {
  const p = n > 1 ? smooth(st, n) : st, m = p.length - 1, dir = [], side = [], over = [], l2 = [], run = [0]; let L = 0;
  for (let i = 0; i < m; i++) { const d = sub(p[i + 1], p[i]), l = len(d); L += l; run.push(L); l2.push(l * l); const t = norm(d), s = norm(cross(t, up)); dir.push(d); side.push(s); over.push(cross(s, t)); }
  const near = (x, y, z) => { let best = 1e18, bi = 0, bt = 0; for (let i = 0; i < m; i++) { const a = p[i], d = dir[i], vx = x - a[0], vy = y - a[1], vz = z - a[2], t = clamp((vx * d[0] + vy * d[1] + vz * d[2]) / l2[i], 0, 1), ex = vx - d[0] * t, ey = vy - d[1] * t, ez = vz - d[2] * t, e = ex * ex + ey * ey + ez * ez; if (e < best) { best = e; bi = i; bt = t; } } return [bi, bt]; };
  return { ...bound(p, (q) => Math.max(q[3], q[4])), length: L, near,
    d: (x, y, z) => { const [i, t] = near(x, y, z), a = p[i], b = p[i + 1], vx = x - mix(a[0], b[0], t), vy = y - mix(a[1], b[1], t), vz = z - mix(a[2], b[2], t), A = Math.max(1e-4, mix(a[3], b[3], t)), B = Math.max(1e-4, mix(a[4], b[4], t)), s = side[i], o = over[i], u = (vx * s[0] + vy * s[1] + vz * s[2]) / A, v = (vx * o[0] + vy * o[1] + vz * o[2]) / B, w2 = flat ? 0 : Math.max(0, vx * vx + vy * vy + vz * vz - (u * A) ** 2 - (v * B) ** 2), mn = Math.min(A, B), w = Q(w2) / mn, e = pow === 2 ? Q(u * u + v * v + w * w) : Q(Math.pow(Math.pow(Math.abs(u), pow) + Math.pow(Math.abs(v), pow), 2 / pow) + w * w);
      // (how far, the way an egg's skin is told: nearer the truth where one half-width is much the larger)
      const g = Q((u / A) ** 2 + (v / B) ** 2 + (w / mn) ** 2), r = g < 1e-9 ? -mn : (e * (e - 1)) / Math.max(g, (e / Math.max(A, B)) * 1); if (!flat) return r;
      const a0 = p[0], d0 = dir[0], b1 = p[m], d1 = dir[m - 1], s0 = i === 0 ? -((x - a0[0]) * d0[0] + (y - a0[1]) * d0[1] + (z - a0[2]) * d0[2]) / Q(l2[0]) : -1e9, s1 = i === m - 1 ? ((x - b1[0]) * d1[0] + (y - b1[1]) * d1[1] + (z - b1[2]) * d1[2]) / Q(l2[m - 1]) : -1e9; return Math.max(r, s0, s1); },
    at: (x, y, z) => { const [i, t] = near(x, y, z); return mix(run[i], run[i + 1], t) / L; },
    round: (x, y, z) => { const [i, t] = near(x, y, z), a = p[i], b = p[i + 1], v = [x - mix(a[0], b[0], t), y - mix(a[1], b[1], t), z - mix(a[2], b[2], t)]; return Math.atan2(dot(v, over[i]) / mix(a[4], b[4], t), dot(v, side[i]) / mix(a[3], b[3], t)); } };
}
export function box(c, h, round = 0.01, X = [1, 0, 0], Y = [0, 1, 0]) {
  X = norm(X); const Z = norm(cross(X, Y)); Y = cross(Z, X);
  return { c, r: len(h) + round, d: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const u = Math.abs(x * X[0] + y * X[1] + z * X[2]) - h[0] + round, v = Math.abs(x * Y[0] + y * Y[1] + z * Y[2]) - h[1] + round, w = Math.abs(x * Z[0] + y * Z[1] + z * Z[2]) - h[2] + round; return Q(Math.max(u, 0) ** 2 + Math.max(v, 0) ** 2 + Math.max(w, 0) ** 2) + Math.min(Math.max(u, v, w), 0) - round; } };
}
// all but what a shape holds: cut with it, and only what lies in the shape is left
export const beyond = (s) => ({ c: s.c, r: 1e9, d: (x, y, z) => -s.d(x, y, z) });
// anything told by a rule of its own: its middle, how far it reaches, and the rule
export const rule = (c, r, d, more = {}) => ({ c, r, d, ...more });
export const mirrored = (s, ax = 2) => { const f = (x, y, z) => (ax === 2 ? [x, y, -z] : [-x, y, z]), c = f(...s.c); return { ...s, c, d: (x, y, z) => (ax === 2 ? s.d(x, y, -z) : s.d(-x, y, z)), at: s.at && ((x, y, z) => s.at(...f(x, y, z))), round: s.round && ((x, y, z) => s.round(...f(x, y, z))) }; };

// ---- the lump: parts in the order they are put on
export function clay() {
  const parts = [], bones = [];
  const put = (shape, o = {}) => { const p = { ...shape, k: 0.02, col: [0.7, 0.6, 0.45], op: 1, bone: 0, skin: 0, ...o }; parts.push(p); return p; };
  const M = {
    parts, bones,
    bone(name, at, parent = null) { bones.push({ name, at, parent: parent === null ? -1 : bones.findIndex((b) => b.name === parent) }); return bones.length - 1; },
    put, both: (shape, o = {}, ax = 2) => [put(shape, { ...o, bone: typeof o.bone === 'function' ? o.bone(1) : o.bone }), put(mirrored(shape, ax), { ...o, bone: typeof o.bone === 'function' ? o.bone(-1) : o.bone, col: typeof o.col === 'function' ? (x, y, z, q) => (ax === 2 ? o.col(x, y, -z, q) : o.col(-x, y, z, q)) : o.col })],
    cut: (shape, o = {}) => put(shape, { ...o, op: -1 }),
    d(x, y, z) {
      let d = 1e9; for (let i = 0; i < parts.length; i++) { const p = parts[i], far = Q((x - p.c[0]) ** 2 + (y - p.c[1]) ** 2 + (z - p.c[2]) ** 2) - p.r, k = p.k;
        if (p.op > 0) { if (far > d + k) { continue; } if (d > 1e8) { d = far > 4 * p.r + 1 ? far : p.d(x, y, z); continue; } const e = p.d(x, y, z), h = clamp(0.5 + (0.5 * (d - e)) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h); }
        else { if (far > -d + k && far > k) continue; const e = -p.d(x, y, z), h = clamp(0.5 - (0.5 * (d - e)) / k, 0, 1); d = d + (e - d) * h + k * h * (1 - h); } }
      return d;
    },
  };
  return M;
}

// ---- the skin
export function skin(M, { cell, lo, hi, tris = 5000, also = [], care = null, eps = cell * 0.5, colourCare = 0.02, soft = cell * 2, shut = cell * 12, log = () => {} }) {
  const B = 8, n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell / B) * B), at = (i, k) => lo[k] + i * cell, diag = Q(3) * cell * B * 0.5, V = new Map(), pos = [], quads = [], W = n[0] + 2, H = n[1] + 2, key = (i, j, k) => i + W * (j + H * k), g = new Float32Array((B + 1) ** 3), G = (a, b, c) => a + (B + 1) * (b + (B + 1) * c);
  let blocks = 0;
  for (let bk = 0; bk < n[2]; bk += B) for (let bj = 0; bj < n[1]; bj += B) for (let bi = 0; bi < n[0]; bi += B) {
    if (Math.abs(M.d(at(bi + B / 2, 0), at(bj + B / 2, 1), at(bk + B / 2, 2))) > diag * 1.45) continue; blocks++;
    for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) g[G(a, b, c)] = M.d(at(bi + a, 0), at(bj + b, 1), at(bk + c, 2));
    for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      let ins = 0, x = 0, y = 0, z = 0, m = 0; for (let q = 0; q < 8; q++) if (g[G(a + (q & 1), b + ((q >> 1) & 1), c + (q >> 2))] < 0) ins++; if (ins === 0 || ins === 8) continue;
      for (let q = 0; q < 12; q++) { const ax = q >> 2, u = q & 1, v = (q >> 1) & 1, p0 = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], p1 = [...p0]; p1[ax] = 1; const d0 = g[G(a + p0[0], b + p0[1], c + p0[2])], d1 = g[G(a + p1[0], b + p1[1], c + p1[2])]; if (d0 < 0 === d1 < 0) continue; const t = d0 / (d0 - d1); x += p0[0] + (p1[0] - p0[0]) * t; y += p0[1] + (p1[1] - p0[1]) * t; z += p0[2] + (p1[2] - p0[2]) * t; m++; }
      const i = bi + a, j = bj + b, k = bk + c; V.set(key(i, j, k), pos.length / 3); pos.push(at(i + x / m, 0), at(j + y / m, 1), at(k + z / m, 2));
      const o = g[G(a, b, c)] < 0; for (let ax = 0; ax < 3; ax++) { const e = g[G(a + (ax === 0), b + (ax === 1), c + (ax === 2))] < 0; if (o !== e) quads.push(i, j, k, ax, o ? 1 : 0); }
    }
  }
  const F = []; for (let q = 0; q < quads.length; q += 5) { const [i, j, k, ax, o] = quads.slice(q, q + 5), c = ax === 0 ? [[i, j, k], [i, j - 1, k], [i, j - 1, k - 1], [i, j, k - 1]] : ax === 1 ? [[i, j, k], [i, j, k - 1], [i - 1, j, k - 1], [i - 1, j, k]] : [[i, j, k], [i - 1, j, k], [i - 1, j - 1, k], [i, j - 1, k]], v = c.map((p) => V.get(key(...p))); if (v.some((e) => e === undefined)) continue; if (o) F.push(v[0], v[1], v[2], v[0], v[2], v[3]); else F.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
  log(`${blocks} blocks, ${F.length / 3} triangles found`);
  const P = Float64Array.from(pos), grad = (x, y, z, e = eps) => norm([M.d(x + e, y, z) - M.d(x - e, y, z), M.d(x, y + e, z) - M.d(x, y - e, z), M.d(x, y, z + e) - M.d(x, y, z - e)]);
  const pull = (A, count, most) => { for (let i = 0; i < count; i++) for (let r = 0; r < 2; r++) { const x = A[3 * i], y = A[3 * i + 1], z = A[3 * i + 2], d = M.d(x, y, z), g3 = grad(x, y, z), m = clamp(d, -most, most); A[3 * i] -= g3[0] * m; A[3 * i + 1] -= g3[1] * m; A[3 * i + 2] -= g3[2] * m; } };
  pull(P, P.length / 3, cell * 0.6);
  const colours = colourCare > 0 ? Float32Array.from({ length: P.length }, () => 0) : null; if (colours) for (let i = 0; i < P.length / 3; i++) colours.set(paintAt(M, P[3 * i], P[3 * i + 1], P[3 * i + 2], soft).c, 3 * i);
  const made = (want) => {
  const slim = fewer(P, F, want, { care: care && ((i) => care(P[3 * i], P[3 * i + 1], P[3 * i + 2])), colours, colourCare: colourCare * cell * cell });
  log(`${slim.F.length / 3} kept`); pull(slim.P, slim.P.length / 3, cell);
  // what each corner carries
  const N = slim.P.length / 3, out = { n: N, F: slim.F, P: slim.P, N: new Float32Array(3 * N), C: new Float32Array(3 * N), C2: new Float32Array(3 * N), stripe: new Float32Array(N), groove: new Float32Array(N), phase: new Float32Array(N), shut: new Float32Array(N), bones: M.bones, B: new Uint8Array(4 * N), W: new Float32Array(4 * N), kind: new Float32Array(N) };
  for (let i = 0; i < N; i++) {
    const x = out.P[3 * i], y = out.P[3 * i + 1], z = out.P[3 * i + 2], nn = grad(x, y, z), p = paintAt(M, x, y, z, soft); out.N.set(nn, 3 * i); out.C.set(p.c, 3 * i); out.C2.set(p.c2, 3 * i); out.stripe[i] = p.stripe; out.groove[i] = p.groove; out.phase[i] = p.phase; out.kind[i] = p.kind;
    let o = 0, w = 0; for (let q = 1; q <= 5; q++) { const h = (shut * q * q) / 25, d = M.d(x + nn[0] * h, y + nn[1] * h, z + nn[2] * h), k = 1 / q; o += k * clamp(d / h, 0, 1); w += k; } out.shut[i] = o / w;
    if (M.bones.length) { const W4 = p.bones.sort((a, b) => b[1] - a[1]).slice(0, 4), s = W4.reduce((t, b) => t + b[1], 0) || 1; W4.forEach(([b, v], q) => { out.B[4 * i + q] = b; out.W[4 * i + q] = v / s; }); }
  }
  return out;
  };
  return [made(tris), ...also.map((t) => made(t))];
}
// pieces of one thing, in one list of corners
export function join(list) {
  const n = list.reduce((t, m) => t + m.n, 0), out = { n, F: [], bones: list[0].bones }; for (const [k, T, w] of [['P', Float64Array, 3], ['N', Float32Array, 3], ['C', Float32Array, 3], ['C2', Float32Array, 3], ['stripe', Float32Array, 1], ['groove', Float32Array, 1], ['phase', Float32Array, 1], ['shut', Float32Array, 1], ['kind', Float32Array, 1], ['B', Uint8Array, 4], ['W', Float32Array, 4]]) { out[k] = new T(n * w); let at = 0; for (const m of list) { out[k].set(m[k], at); at += m[k].length; } }
  let at = 0; for (const m of list) { for (const v of m.F) out.F.push(v + at); at += m.n; } return out;
}
// what a place's skin is painted, and which bones have it
function paintAt(M, x, y, z, soft) {
  let best = 1e9, who = null; const all = []; for (const p of M.parts) { if (p.op < 0) continue; const far = Q((x - p.c[0]) ** 2 + (y - p.c[1]) ** 2 + (z - p.c[2]) ** 2) - p.r; if (far > best + 12 * soft) continue; const d = p.d(x, y, z) - (p.over || 0); all.push([p, d]); if (d < best) { best = d; who = p; } }
  let c = [0, 0, 0], w = 0; const bones = new Map(), lead = {}; for (const [p, d] of all) { const s = Math.exp(-(d - best) / soft); if (s > 0.004) { const q = {}, col = typeof p.col === 'function' ? p.col(x, y, z, q) : p.col; c = add(c, mul(col, s)); w += s; if (p === who) Object.assign(lead, q); } const b = Math.exp(-(d - best) / (p.skin || soft * 2)); if (b > 0.01) for (const [n, w2] of p.weigh ? p.weigh(x, y, z) : [[p.bone, 1]]) if (w2 > 0) bones.set(n, Math.max(bones.get(n) || 0, b * w2)); }
  return { c: mul(c, 1 / (w || 1)), c2: lead.c2 || [0, 0, 0], stripe: lead.stripe || 0, groove: lead.groove || 0, phase: lead.phase || 0, kind: lead.kind ?? who?.kind ?? 0, bones: [...bones] };
}

// ---- as few triangles as keep the shape (Garland and Heckbert, 1997: each corner keeps the sum of its planes' errors)
export function fewer(P0, F0, want, { care = null, colours = null, colourCare = 0 } = {}) {
  const P = Float64Array.from(P0), nv = P.length / 3, F = Int32Array.from(F0), nf = F.length / 3, K = new Float64Array(10 * nv), alive = new Uint8Array(nf).fill(1), faces = Array.from({ length: nv }, () => []), C = colours ? Float32Array.from(colours) : null, gone = new Uint8Array(nv), stamp = new Uint32Array(nv), I = care ? Float32Array.from({ length: nv }, (_, i) => care(i)) : null;
  const plane = (f) => { const a = 3 * F[3 * f], b = 3 * F[3 * f + 1], c = 3 * F[3 * f + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Q(nx * nx + ny * ny + nz * nz); return [nx / (l || 1), ny / (l || 1), nz / (l || 1), l]; };
  for (let f = 0; f < nf; f++) { const [nx, ny, nz, l] = plane(f), a = 3 * F[3 * f], d = -(nx * P[a] + ny * P[a + 1] + nz * P[a + 2]), q = [nx * nx, nx * ny, nx * nz, nx * d, ny * ny, ny * nz, ny * d, nz * nz, nz * d, d * d]; for (let k = 0; k < 3; k++) { const v = F[3 * f + k], w = (l / 2) * (I ? I[v] : 1); faces[v].push(f); for (let j = 0; j < 10; j++) K[10 * v + j] += q[j] * w; } }
  const err = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const best = (a, b) => {
    const q = new Float64Array(10); for (let j = 0; j < 10; j++) q[j] = K[10 * a + j] + K[10 * b + j]; const ax = P[3 * a], ay = P[3 * a + 1], az = P[3 * a + 2], bx = P[3 * b], by = P[3 * b + 1], bz = P[3 * b + 2], L2 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    const det = q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2]); let p = null;
    if (Math.abs(det) > 1e-14) { const x = -(q[3] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[6] * q[7] - q[5] * q[8]) + q[2] * (q[6] * q[5] - q[4] * q[8])) / det, y = -(q[0] * (q[6] * q[7] - q[8] * q[5]) - q[3] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[8] - q[6] * q[2])) / det, z = -(q[0] * (q[4] * q[8] - q[5] * q[6]) - q[1] * (q[1] * q[8] - q[6] * q[2]) + q[3] * (q[1] * q[5] - q[4] * q[2])) / det; if ((x - (ax + bx) / 2) ** 2 + (y - (ay + by) / 2) ** 2 + (z - (az + bz) / 2) ** 2 < 2 * L2) p = [x, y, z]; }
    if (!p) { const m = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], c = [[ax, ay, az], [bx, by, bz], m]; p = c.sort((u, v) => err(q, ...u) - err(q, ...v))[0]; }
    let e = Math.max(0, err(q, ...p)); if (C) { const dc = (C[3 * a] - C[3 * b]) ** 2 + (C[3 * a + 1] - C[3 * b + 1]) ** 2 + (C[3 * a + 2] - C[3 * b + 2]) ** 2; e += dc * L2 * colourCare / (1e-9 + colourCare) * 0.02 * Math.min(1, colourCare > 0 ? 1 : 0); } return [e + L2 * 1e-9, p];
  };
  // a heap of edges, cheapest first; an edge whose ends have changed since is passed over
  const hE = [], hA = [], hB = [], hS = [], hT = [], hP = []; const less = (i, j) => hE[i] < hE[j], swap = (i, j) => { for (const h of [hE, hA, hB, hS, hT, hP]) { const t = h[i]; h[i] = h[j]; h[j] = t; } };
  const push = (a, b) => { const [e, p] = best(a, b); let i = hE.length; hE.push(e); hA.push(a); hB.push(b); hS.push(stamp[a]); hT.push(stamp[b]); hP.push(p); while (i > 0) { const u = (i - 1) >> 1; if (!less(i, u)) break; swap(i, u); i = u; } };
  const pop = () => { const r = [hE[0], hA[0], hB[0], hS[0], hT[0], hP[0]], l = hE.length - 1; swap(0, l); for (const h of [hE, hA, hB, hS, hT, hP]) h.pop(); let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < l && less(a, m)) m = a; if (b < l && less(b, m)) m = b; if (m === i) break; swap(i, m); i = m; } return r; };
  for (let f = 0; f < nf; f++) for (let k = 0; k < 3; k++) { const a = F[3 * f + k], b = F[3 * f + ((k + 1) % 3)]; if (a < b) push(a, b); }
  let left = nf; const round = (v) => { const s = new Set(); for (const f of faces[v]) if (alive[f]) for (let k = 0; k < 3; k++) if (F[3 * f + k] !== v) s.add(F[3 * f + k]); return s; };
  while (left > want && hE.length) {
    const [, a, b, sa, sb, p] = pop(); if (gone[a] || gone[b] || stamp[a] !== sa || stamp[b] !== sb) continue;
    const ra = round(a), rb = round(b); let shared = 0; for (const v of ra) if (rb.has(v)) shared++; if (shared !== 2) continue;
    let bad = false; for (const [v, o] of [[a, b], [b, a]]) for (const f of faces[v]) { if (!alive[f]) continue; const t = [F[3 * f], F[3 * f + 1], F[3 * f + 2]]; if (t.includes(o)) continue; const old = plane(f), q = t.map((e) => (e === v ? p : [P[3 * e], P[3 * e + 1], P[3 * e + 2]])), nn = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = len(nn); if (l < 1e-14 || (nn[0] * old[0] + nn[1] * old[1] + nn[2] * old[2]) / l < 0.25) { bad = true; break; } const e2 = Math.max(...[0, 1, 2].map((k) => dot(sub(q[(k + 1) % 3], q[k]), sub(q[(k + 1) % 3], q[k])))); if (l / e2 < 0.02) { bad = true; break; } } if (bad) continue;
    P[3 * a] = p[0]; P[3 * a + 1] = p[1]; P[3 * a + 2] = p[2]; for (let j = 0; j < 10; j++) K[10 * a + j] += K[10 * b + j]; if (C) for (let j = 0; j < 3; j++) C[3 * a + j] = (C[3 * a + j] + C[3 * b + j]) / 2; if (I) I[a] = Math.max(I[a], I[b]);
    gone[b] = 1; stamp[a]++; for (const f of faces[b]) { if (!alive[f]) continue; const t = [F[3 * f], F[3 * f + 1], F[3 * f + 2]]; if (t.includes(a)) { alive[f] = 0; left--; } else { for (let k = 0; k < 3; k++) if (F[3 * f + k] === b) F[3 * f + k] = a; faces[a].push(f); } } faces[a] = faces[a].filter((f) => alive[f]); faces[b] = [];
    for (const v of round(a)) push(a, v);
  }
  const to = new Int32Array(nv).fill(-1), OP = [], OF = []; for (let f = 0; f < nf; f++) if (alive[f]) for (let k = 0; k < 3; k++) { const v = F[3 * f + k]; if (to[v] < 0) { to[v] = OP.length / 3; OP.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); } OF.push(to[v]); }
  return { P: Float64Array.from(OP), F: OF };
}

// ---- kept small: one file, a line of JSON and then the numbers (figure.js reads it)
export function pack(list) {
  const heads = [], bufs = []; let at = 0; const u8 = (v) => clamp(Math.round(v * 255), 0, 255), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  for (const [name, m] of Object.entries(list)) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.P[3 * i + k]); hi[k] = Math.max(hi[k], m.P[3 * i + k]); }
    // corners near one another in the list, triangles in the order that uses them
    const order = new Int32Array(m.n).fill(-1); let c = 0; const F = m.F.map((v) => { if (order[v] < 0) order[v] = c++; return order[v]; }), back = new Int32Array(m.n); order.forEach((v, i) => { if (v >= 0) back[v] = i; });
    const p = new Uint16Array(3 * m.n), n3 = new Int8Array(3 * m.n), col = new Uint8Array(4 * m.n), col2 = new Uint8Array(4 * m.n), line = new Float32Array(m.n), cut = new Uint8Array(2 * m.n), bone = m.bones.length ? new Uint8Array(8 * m.n) : null;
    for (let q = 0; q < m.n; q++) { const i = back[q]; for (let k = 0; k < 3; k++) { p[3 * q + k] = Math.round(((m.P[3 * i + k] - lo[k]) / (hi[k] - lo[k] || 1)) * 65535); n3[3 * q + k] = Math.round(m.N[3 * i + k] * 127); col[4 * q + k] = u8(srgb(m.C[3 * i + k])); col2[4 * q + k] = u8(srgb(m.C2[3 * i + k])); } col[4 * q + 3] = u8(m.shut[i]); col2[4 * q + 3] = u8(m.stripe[i]); line[q] = m.phase[i]; cut[2 * q] = u8(m.groove[i]); cut[2 * q + 1] = clamp(Math.round(m.kind[i]), 0, 255); if (bone) for (let k = 0; k < 4; k++) { bone[8 * q + k] = m.B[4 * i + k]; bone[8 * q + 4 + k] = u8(m.W[4 * i + k]); } }
    const idx = m.n < 65536 ? Uint16Array.from(F) : Uint32Array.from(F), parts = [idx, p, n3, col, col2, line, cut, ...(bone ? [bone] : [])], sizes = []; for (const a of parts) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; sizes.push(b.length); bufs.push(b, Buffer.alloc(pad)); at += b.length + pad; }
    heads.push({ name, n: m.n, f: F.length / 3, lo, hi, sizes, bones: m.bones.map((b) => ({ n: b.name, p: b.parent, at: b.at.map((v) => +v.toFixed(5)) })) });
  }
  let head = Buffer.from(JSON.stringify(heads)); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(head.length); return Buffer.concat([n, head, ...bufs]);
}
