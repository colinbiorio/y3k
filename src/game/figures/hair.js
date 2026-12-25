// hair.js — HAIR, LOCK BY LOCK. Each lock is a thin ribbon that starts on the scalp and is combed: which way, how long, how
// close it lies and how it curls is what makes a crop, a head of curls, hair drawn back to a tail or a braid, a bun, or hair
// let down. Under it the scalp itself is painted dark (./stuffs.js), so nothing shows between. What hangs is a line of points
// that swings (../shape.js's cloth), and carries its own ribbons.
import * as THREE from 'three';
import { ss, sat } from './flesh-read.js';

// where hair begins: how far over the hairline a place on the head is, in metres (less than nothing: bare)
const LINE = [[0, 0.064], [30, 0.066], [48, 0.05], [62, 0.022], [74, -0.012], [84, -0.016], [92, 0.012], [101, 0.0], [110, -0.028], [122, -0.045], [140, -0.056], [160, -0.062], [180, -0.066]];
export function overLine(shape, x, y, z) {
  const e = shape.eyes[0], k = e[3] / 0.0145, th = (Math.abs(Math.atan2(x, z - (e[2] - 0.093 * k))) * 180) / Math.PI; let i = 0; while (i < LINE.length - 2 && th > LINE[i + 1][0]) i++;
  const [a, u] = LINE[i], [b, v] = LINE[i + 1], t = ss(0, 1, (th - a) / (b - a)); return (y - e[1]) / k - (u + (v - u) * t);
}
export const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// the head as hair feels it: how far its skin is from its middle, any way one looks; and places to grow from
export function scalpOf(shape) {
  if (shape.scalp) return shape.scalp;
  const m = shape.body, P = m.pos, e = shape.eyes[0], k = e[3] / 0.0145, C = V(0, e[1] + 0.028 * k, e[2] - 0.093 * k), NU = 40, NV = 20, R = new Float32Array(NU * (NV + 1)), W = new Float32Array(R.length), over = new Float32Array(m.n).fill(-1), v = V();
  for (let i = 0; i < m.n; i++) { if (P[3 * i + 1] < e[1] - 0.13 * k || Math.hypot(P[3 * i], P[3 * i + 2] - C.z) > 0.12 * k) continue; over[i] = overLine(shape, P[3 * i], P[3 * i + 1], P[3 * i + 2]); const ax = Math.abs(P[3 * i]); if (over[i] < -0.05 || (ax > 0.079 * k && P[3 * i + 1] < e[1] + 0.012 * k)) continue; v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).sub(C); const l = v.length(), a = (Math.atan2(v.x, v.z) / (2 * Math.PI) + 1) % 1, b = Math.acos(v.y / l) / Math.PI; for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) { const u = (Math.round(a * NU) + du + NU) % NU, w = Math.round(b * NV) + dv; if (w < 0 || w > NV) continue; const d = Math.exp(-((u / NU - a) ** 2 * 900 + (w / NV - b) ** 2 * 400)); R[w * NU + u] += l * d; W[w * NU + u] += d; } }
  for (let i = 0; i < R.length; i++) R[i] = W[i] > 1e-4 ? R[i] / W[i] : 0; for (let t = 0; t < 12; t++) for (let w = 0; w <= NV; w++) for (let u = 0; u < NU; u++) if (!W[w * NU + u]) { let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = w + b; if (q < 0 || q > NV) continue; const x = R[q * NU + ((u + a + NU) % NU)]; if (x) { s += x; n++; } } if (n) R[w * NU + u] = s / n; }
  const reach = (d) => { const l = d.length() || 1, a = ((Math.atan2(d.x, d.z) / (2 * Math.PI) + 1) % 1) * NU, b = (Math.acos(Math.max(-1, Math.min(1, d.y / l))) / Math.PI) * NV, u = Math.floor(a), w = Math.min(NV - 1, Math.floor(b)), f = a - u, g = b - w, r = (x, y) => R[y * NU + (x % NU)]; return (r(u, w) * (1 - f) + r(u + 1, w) * f) * (1 - g) + (r(u, w + 1) * (1 - f) + r(u + 1, w + 1) * f) * g; };
  // places on the scalp, spread evenly: triangles of it by their size
  const tris = [], area = []; let sum = 0; const Q = m.quads; for (let f = 0; f < Q.length; f += 4) for (const t of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = t.map((q) => Q[f + q]); if (over[a] < 0.001 || over[b] < 0.001 || over[c] < 0.001) continue; const ar = V(P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]).cross(V(P[3 * c] - P[3 * a], P[3 * c + 1] - P[3 * a + 1], P[3 * c + 2] - P[3 * a + 2])).length(); if ([a, b, c].some((q) => Math.abs(P[3 * q]) > 0.071 * k && P[3 * q + 1] < e[1] + 0.034 * k && P[3 * q + 2] < e[2] - 0.055 * k && P[3 * q + 2] > e[2] - 0.135 * k)) continue; tris.push([a, b, c]); sum += ar; area.push(sum); }
  const root = (rnd) => { const x = rnd() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const h = (lo + hi) >> 1; if (area[h] < x) lo = h + 1; else hi = h; } let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const t = tris[lo], p = V(); for (const [q, w] of [[t[0], 1 - a - b], [t[1], a], [t[2], b]]) p.add(V(P[3 * q], P[3 * q + 1], P[3 * q + 2]).multiplyScalar(w)); return p; };
  // roots kept apart from one another, so that no part of the head is thin
  const roots = (n, seed) => { const rnd = seeded(seed), out = []; for (let i = 0; i < n; i++) { let best = null, far = -1; for (let j = 0; j < 5; j++) { const p = root(rnd); let d = 1e9; for (let q = Math.max(0, out.length - 260); q < out.length; q++) d = Math.min(d, p.distanceToSquared(out[q])); if (d > far) { far = d; best = p; } } out.push(best); } return out; };
  return (shape.scalp = { C, k, reach, roots, over: (p) => overLine(shape, p.x, p.y, p.z), eye: e });
}

// ribbons gathered into one mesh: line(points, widths, faceOf, id): `across` cells wide, bent a little round its own length
export function ribbons() {
  const pos = [], nor = [], hair = [], al = [], idx = [];
  return {
    line(pts, wide, outOf, id, { across = 2, round = 0.5, dark = 0.3, from = 0, to = 1 } = {}) {
      const n = pts.length, base = pos.length / 3, t = V(), s = V(), o = V(), q = V();
      for (let i = 0; i < n; i++) {
        t.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); o.copy(outOf(pts[i], i)); s.crossVectors(t, o).normalize(); o.crossVectors(s, t).normalize(); const w = wide(i / (n - 1));
        for (let j = 0; j <= across; j++) { const x = (2 * j) / across - 1, bend = round * w * (1 - x * x) * 0.5; q.copy(pts[i]).addScaledVector(s, x * w).addScaledVector(o, bend); pos.push(q.x, q.y, q.z); q.copy(o).addScaledVector(s, x * round * 1.3).normalize(); nor.push(q.x, q.y, q.z); hair.push(from + ((to - from) * i) / (n - 1), id, dark + (1 - dark) * sat((i / (n - 1)) * 1.6), j / across); al.push(t.x, t.y, t.z); }
        if (i) for (let j = 0; j < across; j++) { const a = base + (i - 1) * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      }
    },
    geo() { const g = new THREE.BufferGeometry(), f = (a, w) => new THREE.BufferAttribute(new Float32Array(a), w); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('aHair', f(hair, 4)); g.setAttribute('aAlong', f(al, 3)); g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); return g; },
  };
}
// a lock combed over the head: from its root, each step turned by comb(p, i) and kept `over(u)` off the skin
function comb(S, root, steps, len, way, off, cling = null) {
  const pts = [root.clone()], d = V(), n = V(), p = root.clone(); let dir = null;
  for (let i = 1; i <= steps; i++) { n.copy(p).sub(S.C).normalize(); d.copy(way(p, i / steps, n)); dir = dir ? dir.lerp(d, 0.6).normalize() : d.clone().normalize(); p.addScaledVector(dir, len / steps); n.copy(p).sub(S.C); const l = n.length(), r = S.reach(n) + off(i / steps); const c = cling ? cling(p) : 0; if (l < r) p.copy(S.C).addScaledVector(n, r / l); else if (c) p.copy(S.C).addScaledVector(n, (l + (r - l) * c) / l); pts.push(p.clone()); }
  return pts;
}
const outward = (S) => { const o = V(); return (p) => o.copy(p).sub(S.C).normalize(); };

// the styles: each answers a geometry in the resting body's own space, and where what hangs from it is bound
export function hairOf(shape, style, { lite = false, seed = 11, volume = 1 } = {}) {
  const S = scalpOf(shape), k = S.k, B = ribbons(), rnd = seeded(seed * 97 + 5), out = outward(S), n = (x) => Math.round(x * (lite ? 0.55 : 1)), fat = lite ? 1.35 : 1, crown = V(0.012 * k, S.C.y + 0.075 * k, S.C.z - 0.04 * k), tie = { tail: V(0, S.C.y + 0.035 * k, S.C.z - 0.108 * k), braid: V(0, S.C.y - 0.05 * k, S.C.z - 0.094 * k), bun: V(0, S.C.y + 0.088 * k, S.C.z - 0.066 * k) };
  for (const t of Object.values(tie)) { const d = V().copy(t).sub(S.C), l = d.length(); t.copy(S.C).addScaledVector(d, (S.reach(d) + 0.009 * k) / l); }
  const lay = (p, to, nn) => { const d = V().copy(to); return d.addScaledVector(nn, -d.dot(nn)).normalize(); };
  if (style === 'crop' || style === 'short') {
    // short: turned out from the crown, forward over the brow and to one side, closer at the sides
    for (const r of S.roots(n(1500), seed)) { const o = S.over(r) / k, topk = ss(0.005, 0.07, o) * ss(-0.02, 0.04, r.y - S.C.y), front = ss(-0.02, 0.06, r.z - S.C.z) * topk, len = k * (0.014 + 0.026 * topk + 0.014 * front) * (0.75 + 0.5 * rnd()) * volume, tw = (rnd() - 0.5) * 0.7, lift = 0.10 + 0.55 * topk * rnd() + 0.35 * front;
      const pts = comb(S, r, 4, len, (p, u, nn) => { const d = lay(p, V(p.x - crown.x + 0.045 * k * front + tw * 0.04, (p.y - crown.y) * 1 - 0.02 * k, p.z - crown.z + 0.02 * k), nn); return d.addScaledVector(nn, lift * (1 - 0.9 * u) + 0.02).add(V(0.12 * tw, -0.25 * u * (1 - topk), 0)); }, (u) => k * (0.0012 + 0.007 * topk * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (0.5 + rnd() * 0.6)));
      if (pts.some((p) => Math.abs(p.x) > 0.0735 * k && p.y < S.eye[1] + 0.022 * k && p.z > S.eye[2] - 0.125 * k)) continue;                                 // (none across the ears)
      B.line(pts, (u) => fat * k * 0.0036 * (0.75 + 0.45 * topk) * (1 - 0.9 * u ** 1.5), out, rnd(), { dark: 0.42 }); }
  } else if (style === 'curls') {
    for (const r of S.roots(n(640), seed)) { const o = S.over(r) / k, topk = ss(0.0, 0.05, o), nn0 = V().copy(r).sub(S.C).normalize(), turns = 1.6 + 1.5 * rnd(), rad = k * (0.0046 + 0.0036 * rnd()), len = k * (0.016 + 0.036 * topk) * (0.75 + 0.5 * rnd()) * volume, a0 = rnd() * 6.283, steps = lite ? 9 : 14, side = V(1, 0.3, 0).cross(nn0).normalize(), up = V().crossVectors(nn0, side), lean = V(0, -0.55, 0.1 * ss(0, 0.05, r.z - S.C.z)), pts = [];
      for (let i = 0; i <= steps; i++) { const u = i / steps, a = a0 + u * turns * 6.283, q = V().copy(r).addScaledVector(nn0, len * u + k * 0.001).addScaledVector(lean, len * u * u * 0.6), w = rad * Math.min(1, u * 3); q.addScaledVector(side, Math.cos(a) * w - Math.cos(a0) * rad * 0.3).addScaledVector(up, Math.sin(a) * w); const d = V().copy(q).sub(S.C), l = d.length(), m = S.reach(d) + k * 0.001; if (l < m) q.copy(S.C).addScaledVector(d, m / l); pts.push(q); }
      const id = rnd(); B.line(pts, (u) => fat * k * 0.0029 * (1 - 0.5 * u ** 3), (p, i) => V().copy(p).sub(V().copy(r).addScaledVector(nn0, (len * i) / steps)).normalize().addScaledVector(nn0, 0.3), id, { dark: 0.22, round: 0.7 }); }
  } else if (style === 'tail' || style === 'braid' || style === 'bun') {
    // drawn back: every lock runs over the head to where it is bound
    const T = tie[style];
    for (const r of S.roots(n(style === 'bun' ? 460 : 420), seed)) { const id = rnd(), far = r.distanceTo(T), steps = Math.max(4, Math.round(far / (0.02 * k))), pts = [r.clone()], p = r.clone(), hi = k * (0.0015 + 0.0055 * rnd()) * volume; for (let i = 1; i <= steps; i++) { const nn = V().copy(p).sub(S.C).normalize(), d = V().copy(T).sub(p), l = d.length(); d.addScaledVector(nn, -d.dot(nn) * 0.9).normalize(); p.addScaledVector(d, Math.min(l, far / steps) * 1.06); const e = V().copy(p).sub(S.C), q = S.reach(e) + hi * Math.sin(Math.PI * Math.min(0.75, 0.1 + i / steps)); p.copy(S.C).addScaledVector(e, q / e.length()); pts.push(p.clone()); if (p.distanceTo(T) < 0.013 * k) break; } if (pts.length > 1) B.line(pts, (u) => fat * k * (0.0068 - 0.0032 * u), out, id, { dark: 0.55, to: 0.35 }); }
    if (style === 'bun') { const c = V().copy(T).add(V(0, 0.014 * k, -0.022 * k)), ax = V(0, 0.55, -0.83).normalize(), a = V(1, 0, 0), b = V().crossVectors(ax, a); for (let i = 0; i < n(70); i++) { const ph = rnd() * 6.283, R = k * (0.011 + 0.017 * rnd()), pts = [], tilt = rnd() * 0.9; for (let j = 0; j <= 10; j++) { const t = ph + (j / 10) * 3.6, h = k * 0.020 * Math.cos((R / (k * 0.030)) * 1.5) + k * 0.004 * Math.sin(t * 2 + tilt * 6); pts.push(V().copy(c).addScaledVector(a, Math.cos(t) * R).addScaledVector(b, Math.sin(t) * R).addScaledVector(ax, h)); } B.line(pts, () => fat * k * 0.0055, (p) => V().copy(p).sub(c).normalize(), rnd(), { dark: 0.6, to: 0.5 }); } }
  } else if (style === 'long') {
    // let down: parted in the middle, over the ears and behind the shoulders
    for (const r of S.roots(n(620), seed)) { const sx = Math.sign(r.x + 0.004 * (rnd() - 0.5)) || 1, len = k * (0.25 + 0.09 * rnd()) * volume, id = rnd(), hi = k * (0.003 + 0.010 * rnd()), wv = rnd() * 6.283, back = ss(0.03, -0.06, r.z - S.C.z);
      const pts = comb(S, r, lite ? 8 : 12, len, (p, u, nn) => { const low = ss(S.C.y + 0.02 * k, S.C.y - 0.05 * k, p.y), d = lay(p, V(sx * (0.9 - 0.8 * back), -0.5 - 0.4 * back, -0.62), nn).multiplyScalar(1 - low); return d.add(V(0.05 * Math.sin(wv + u * 9), -1.15 * low, -0.16 * low + 0.05 * Math.cos(wv + u * 8))).addScaledVector(nn, 0.25 * (1 - u) * (1 - low)); }, (u) => hi * (0.4 + u), (p) => ss(S.C.y - 0.045 * k, S.C.y + 0.0 * k, p.y));
      for (const p of pts) { const lowz = S.C.z - 0.035 * k; if (p.y < S.eye[1] - 0.07 * k) p.z = Math.min(p.z, lowz - 0.012 * k * rnd()); } B.line(pts, (u) => fat * k * 0.0066 * (1 - 0.6 * u ** 3), (p) => V(p.x - S.C.x, Math.max(0, p.y - S.C.y), p.z - S.C.z).normalize(), id, { dark: 0.5 }); }
  }
  return { geo: B.geo(), tie: tie[style] || null, scalp: S };
}
// what hangs, drawn on its line of points: `n` ribbons round it, or a plait of three
export function tress({ rows, seg = 3, count = 16, plait = false, wide = 0.0075, thick, len, scale = 1 }) {
  const N = (rows) * seg + 1, L = plait ? 3 : count, A = plait ? 5 : 2, per = N * (A + 1), pos = new Float32Array(3 * L * per), nor = new Float32Array(pos.length), al = new Float32Array(pos.length), hair = new Float32Array(4 * L * per), idx = [], g = new THREE.BufferGeometry(), rnd = seeded(41), who = Array.from({ length: L }, (_, i) => ({ a: (i / L) * 6.283 + rnd() * 0.3, r: plait ? 0 : 0.35 + 0.65 * Math.sqrt(rnd()), id: rnd(), w: 0.8 + 0.5 * rnd(), end: 0.82 + 0.18 * rnd() }));
  for (let l = 0; l < L; l++) for (let i = 0; i < N; i++) for (let j = 0; j <= A; j++) { const o = l * per + i * (A + 1) + j; hair.set([0.35 + (0.65 * i) / (N - 1), who[l].id, 0.55 + 0.45 * who[l].r, j / A], 4 * o); if (i && j < A) { const a = o - A - 1; idx.push(a, a + 1, o, a + 1, o + 1, o); } }
  for (const [k, a, w] of [['position', pos, 3], ['normal', nor, 3], ['aAlong', al, 3], ['aHair', hair, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, w).setUsage(w === 4 ? THREE.StaticDrawUsage : THREE.DynamicDrawUsage)); g.setIndex(idx);
  const p = V(), t = V(), nx = V(), bx = V(), a = V(), b = V(), c = V(), d = V(), q = V(), o2 = V(), s2 = V(), at = (P, i, v) => { i = Math.max(0, Math.min(rows, i)); return v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]); };
  return { geo: g, set(P, front) {
    nx.set(front[0], front[1], front[2]);
    for (let i = 0; i < N; i++) {
      const f = i / seg, r = Math.min(rows - 1, Math.floor(f)), u = f - r; at(P, r - 1, a); at(P, r, b); at(P, r + 1, c); at(P, r + 2, d); for (const k of ['x', 'y', 'z']) { p[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); t[k] = 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u); }
      t.normalize(); nx.addScaledVector(t, -nx.dot(t)); if (nx.lengthSq() < 1e-6) nx.set(1, 0, 0).addScaledVector(t, -t.x); nx.normalize(); bx.crossVectors(t, nx); const v = i / (N - 1), R = thick(v) * scale;
      for (let l = 0; l < L; l++) { const w = who[l]; let px, pn, wd;
        if (plait) { const ph = v * len * 6.283 * 9 + (l * 6.283) / 3; px = Math.sin(ph) * R * 0.95; pn = Math.sin(2 * ph) * R * 0.45; wd = R * 0.78; o2.copy(nx).multiplyScalar(-1); q.copy(bx).multiplyScalar(Math.cos(ph) * 0.9).add(t).normalize(); } else { const e = Math.min(1, v / w.end); px = Math.cos(w.a) * R * w.r; pn = Math.sin(w.a) * R * w.r; wd = wide * scale * w.w * (1 - 0.8 * e ** 3); o2.copy(bx).multiplyScalar(Math.cos(w.a)).addScaledVector(nx, Math.sin(w.a)); q.copy(t); }
        s2.crossVectors(q, o2).normalize(); for (let j = 0; j <= A; j++) { const x = (2 * j) / A - 1, o = 3 * (l * per + i * (A + 1) + j), h = plait ? Math.sqrt(Math.max(0, 1 - x * x)) * wd * 0.85 : (1 - x * x) * wd * 0.35;
          pos[o] = p.x + bx.x * px + nx.x * pn + s2.x * x * wd + o2.x * h; pos[o + 1] = p.y + bx.y * px + nx.y * pn + s2.y * x * wd + o2.y * h; pos[o + 2] = p.z + bx.z * px + nx.z * pn + s2.z * x * wd + o2.z * h;
          const m = plait ? 1.3 : 0.7, X = o2.x + s2.x * x * m, Y = o2.y + s2.y * x * m, Z = o2.z + s2.z * x * m, nl = Math.hypot(X, Y, Z) || 1; nor[o] = X / nl; nor[o + 1] = Y / nl; nor[o + 2] = Z / nl; al[o] = q.x; al[o + 1] = q.y; al[o + 2] = q.z; } }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.aAlong.needsUpdate = true;
  } };
}
