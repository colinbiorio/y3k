// garb.js — CLOTHES, CUT AND SEWN. A garment that lies on the body is cut from the second skin (./flesh.js TIGHTS): pushed out
// along the way it faces, smoothed so that it does not follow every hollow, and ended where a distance says (`edge`, in metres:
// above nothing is cloth), so a neckline is a clean curve and not the mesh's teeth. Its hems are rolled: a cord sewn along
// that line. A garment that hangs is a coarse cloth that swings (../shape.js), drawn through a finer one with folds in it that
// deepen where the cloth is gathered. What is wholly under another thing is not drawn.
import * as THREE from 'three';
import { cloth } from '../shape.js';
import { BONES, rings, normalsOf, smoothed, ss, sat } from './flesh-read.js';
import { geometryOf } from './bones.js';

const PI = Math.PI, ARM = new Set(BONES.flatMap(([n], i) => (/^(arm|fore|turn|hand|f\d.)[LR]$/.test(n) ? [i] : []))), LEG = new Set(BONES.flatMap(([n], i) => (/^(thigh|shin|foot|toe)/.test(n) ? [i] : []))), HAND = new Set(BONES.flatMap(([n], i) => (/^(hand|f\d.)/.test(n) ? [i] : []))), HEAD = new Set(BONES.flatMap(([n], i) => (/^(head|jaw|lid|under|brow)/.test(n) ? [i] : [])));
// where every corner is, as a tailor asks it: { x, y, z, ax (either side the same), s (which side), arm, leg, hand, head (how much of each), d (how far down the arm), a (how far round from the front, 0 … pi), u, v (metres of cloth across, down) }
export function places(shape, m) {
  const A = shape.at('armL'), T = shape.at('thighL'), nk = shape.at('neck'), out = new Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2], ax = Math.abs(x); let arm = 0, leg = 0, hand = 0, head = 0;
    for (let j = 0; j < 4; j++) { const b = m.bi[4 * i + j], w = m.bw[4 * i + j]; if (ARM.has(b)) arm += w; if (LEG.has(b)) leg += w; if (HAND.has(b)) hand += w; if (HEAD.has(b)) head += w; }
    const at = Math.abs(Math.atan2(ax, z + 0.012)), aa = Math.abs(Math.atan2(ax - A[0], z - A[2])), al = Math.abs(Math.atan2(ax - T[0], z)), L = ss(0.4, 0.6, leg), a = arm > 0.5 ? aa : at + (al - at) * L;
    out[i] = { i, x, y, z, ax, s: x < 0 ? -1 : 1, arm, leg, hand, head, d: A[1] - y, a, u: arm > 0.5 ? aa * 0.052 : at * 0.15 + (al * 0.075 - at * 0.15) * L, v: 1.75 - y, t: at, neck: Math.hypot(ax * 0.92, Math.min(0, y - nk[1] + 0.006) * 0.95) - Math.max(0, y - nk[1] + 0.006) * 1.3 };
  }
  return out;
}
// what hangs. { on: a joint of the rig, at: where that joint is on the resting body, top: points held (resting space), rows, len, dir, out, closed, mat, gather: how deep its folds, count: how many, stiff, free, pleat: pleats a metre }
export function hanger({ rig, K, lite = false, scale = 1, cloths, draw }) {
  function hang({ on, at, top, rows, len, dir, out = null, closed = false, mat, gather = 0.012, count = 14, stiff = 0.14, free = false, pleat = 0, sx = 4, sy = 3, side = 0, cord: edge = null, seed = 1, gravity = 7, sides = true, tuck = 0 }) {
    if (lite) { sx = Math.max(1, Math.round(sx / 2)); sy = Math.max(1, Math.round(sy / 2)); }
    const cols = top.length, c = cloth({ anchor: on, cols, rows, len, closed, scale, gravity, top: top.map((p) => [p[0] - at[0], p[1] - at[1], p[2] - at[2]]), dir, out }); c.geo.dispose();
    const spans = closed ? cols : cols - 1, MX = spans * sx + 1, MY = rows * sy + 1, n = MX * MY, P = c.points, mid = new Float32Array(3 * (rows + 1) * MX), flat = new Float32Array(3 * n), pos = new Float32Array(3 * n), nor = new Float32Array(3 * n), ca = new Float32Array(4 * n), ed = new Float32Array(n), idx = [], L = [0]; for (let r = 1; r <= rows; r++) L.push(L[r - 1] + (Array.isArray(len) ? len[r - 1] : len));
    const cr = (u) => [(-u + 2 * u * u - u ** 3) / 2, (2 - 5 * u * u + 3 * u ** 3) / 2, (u + 4 * u * u - 3 * u ** 3) / 2, (-u * u + u ** 3) / 2], XI = [], YI = [];
    for (let i = 0; i < MX; i++) { const s = Math.min(spans - 1, Math.floor(i / sx)), w = cr(i / sx - s), k = (q) => (closed ? (q + cols) % cols : Math.max(0, Math.min(cols - 1, q))); XI.push([k(s - 1), k(s), k(s + 1), k(s + 2), ...w]); } for (let j = 0; j < MY; j++) { const s = Math.min(rows - 1, Math.floor(j / sy)), w = cr(j / sy - s), k = (q) => Math.max(0, Math.min(rows, q)); YI.push([k(s - 1), k(s), k(s + 1), k(s + 2), ...w]); }
    // how wide it was cut, row by row, and the folds it was hung in
    const across = [0]; for (let i = 1; i < cols + (closed ? 1 : 0); i++) { const a = top[i - 1], b = top[i % cols]; across.push(across[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.35); } const wid = across[across.length - 1], fold = new Float32Array(MX), us = new Float32Array(MX);
    for (let i = 0; i < MX; i++) { const u = i / (MX - 1), s = Math.min(spans - 1, Math.floor(i / sx)); us[i] = across[s] + (across[s + 1] - across[s]) * (i / sx - s); const w = u * 2 * PI, c1 = closed ? Math.round(count) : count; fold[i] = 0.72 * Math.sin(w * c1 + 0.9 * Math.sin(2 * w + seed) + seed) + 0.28 * Math.sin(w * (closed ? Math.round(c1 * 1.7) : c1 * 1.7) + 2.1 * seed); }
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const o = j * MX + i, yy = L[Math.min(rows - 1, Math.floor(j / sy))] + (L[Math.min(rows, Math.floor(j / sy) + 1)] - L[Math.min(rows - 1, Math.floor(j / sy))]) * (j / sy - Math.min(rows - 1, Math.floor(j / sy))), v = j / (MY - 1); ca.set([us[i], yy + 0.7, 0.62 + 0.38 * sat(0.5 + 0.5 * fold[i] * ss(0, 0.25, v) + 0.25), us[i] * pleat], 4 * o); ed[o] = Math.min(L[rows] - yy, closed || !sides ? 9 : Math.min(us[i], wid - us[i])); if (i && j) { const a = o - MX - 1; idx.push(a, o - 1, a + 1, a + 1, o - 1, o); } }
    const g = new THREE.BufferGeometry(); for (const [k, a, w, d] of [['position', pos, 3, 1], ['normal', nor, 3, 1], ['aCloth', ca, 4], ['aEdge', ed, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, w).setUsage(d ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage)); g.setIndex(idx); K.own(rig.group, g, mat, { cull: false });
    const faces = (A) => { for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const o = 3 * (j * MX + i), l = i ? o - 3 : closed ? 3 * (j * MX + MX - 2) : o, r = i < MX - 1 ? o + 3 : closed ? 3 * (j * MX + 1) : o, u = j ? o - 3 * MX : o, d = j < MY - 1 ? o + 3 * MX : o, ax = A[r] - A[l], ay = A[r + 1] - A[l + 1], az = A[r + 2] - A[l + 2], bx = A[u] - A[d], by = A[u + 1] - A[d + 1], bz = A[u + 2] - A[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[o] = x * m; nor[o + 1] = y * m; nor[o + 2] = z * m; } };
    // which way is out: the mesh is turned so that its faces look that way (columns run one way or the other round)
    const seams = []; if (edge) for (const e of [].concat(edge)) { const k = 5, m = MY, sp = new Float32Array(3 * k * m), sn = new Float32Array(sp.length), ru = new Float32Array(2 * k * m), ix = []; for (let j = 0; j < m; j++) for (let q = 0; q < k; q++) { ru.set([(e.from || 0) + ca[4 * j * MX + 1], e.r * scale], 2 * (j * k + q)); if (j) { const a = (j - 1) * k + q, b = (j - 1) * k + ((q + 1) % k), c2 = j * k + q, d = j * k + ((q + 1) % k); ix.push(a, b, c2, b, d, c2); } } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('normal', new THREE.BufferAttribute(sn, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('aRun', new THREE.BufferAttribute(ru, 2)); sg.setIndex(ix); K.own(rig.group, sg, e.mat, { cull: false }); seams.push({ e, sp, sn, sg, k }); }
    const amp = gather * scale;
    draw.push(() => {
      for (let r = 0; r <= rows; r++) for (let i = 0; i < MX; i++) { const X = XI[i], o = 3 * (r * MX + i), a = 3 * (r * cols + X[0]), b = 3 * (r * cols + X[1]), d = 3 * (r * cols + X[2]), e = 3 * (r * cols + X[3]); for (let k = 0; k < 3; k++) mid[o + k] = P[a + k] * X[4] + P[b + k] * X[5] + P[d + k] * X[6] + P[e + k] * X[7]; }
      for (let j = 0; j < MY; j++) { const Y = YI[j], a = 3 * Y[0] * MX, b = 3 * Y[1] * MX, d = 3 * Y[2] * MX, e = 3 * Y[3] * MX, w = 3 * j * MX; for (let i = 0; i < 3 * MX; i++) flat[w + i] = mid[a + i] * Y[4] + mid[b + i] * Y[5] + mid[d + i] * Y[6] + mid[e + i] * Y[7]; }
      faces(flat); for (let j = 0; j < MY; j++) { const v = j / (MY - 1), f = amp * (tuck + (1 - tuck) * Math.min(1, v * 2.2)) * (0.55 + 0.45 * v); for (let i = 0; i < MX; i++) { const o = 3 * (j * MX + i), h = f * (0.55 + fold[i]); pos[o] = flat[o] + nor[o] * h; pos[o + 1] = flat[o + 1] + nor[o + 1] * h; pos[o + 2] = flat[o + 2] + nor[o + 2] * h; } }
      faces(pos); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      for (const { e, sp, sn, sg, k } of seams) { const i = e.at === 'end' ? MX - 1 : 0, j2 = e.at === 'end' ? -1 : 1, R = e.r * scale; for (let j = 0; j < MY; j++) { const o = 3 * (j * MX + i), s = o + 3 * j2; let tx = pos[s] - pos[o], ty = pos[s + 1] - pos[o + 1], tz = pos[s + 2] - pos[o + 2]; const l = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= l * j2; ty *= l * j2; tz *= l * j2; for (let q = 0; q < k; q++) { const g2 = (q / k) * 2 * PI, cn = Math.cos(g2), sn2 = Math.sin(g2), w = 3 * (j * k + q), x = nor[o] * cn + tx * sn2, y = nor[o + 1] * cn + ty * sn2, z = nor[o + 2] * cn + tz * sn2; sn[w] = x; sn[w + 1] = y; sn[w + 2] = z; sp[w] = pos[o] + x * R; sp[w + 1] = pos[o + 1] + y * R; sp[w + 2] = pos[o + 2] + z * R; } } sg.attributes.position.needsUpdate = sg.attributes.normal.needsUpdate = true; }
    });
    cloths.push({ cloth: c, stiff, free }); return c;
  }
  return hang;
}
export function tailor({ rig, K, B, shape, lite = false, scale = 1 }) {
  const T = lite ? shape.mesh('TIGHTS') : shape.tights(), Q = places(shape, T), body = shape.body, near = rings(T), layers = [], cloths = [], draw = [];
  // where the arm begins, evened out: a sleeve's hole is a curve
  for (let k = 0; k < (lite ? 2 : 5); k++) { const a = Q.map((q, v) => { let s = 0; for (const o of near[v]) s += Q[o].arm; return 0.5 * q.arm + 0.5 * (s / (near[v].length || 1)); }); a.forEach((x, v) => { Q[v].arm = x; }); }
  // how shut in the cloth is: as the skin under it is
  const cell = (x, y, z) => Math.floor(x / 0.03 + 200) * 1e6 + Math.floor(y / 0.03 + 200) * 1e3 + Math.floor(z / 0.03 + 200), sums = new Map(); for (let v = 0; v < body.n; v++) { const k = cell(body.pos[3 * v], body.pos[3 * v + 1], body.pos[3 * v + 2]), s = sums.get(k); if (s) { s[0] += body.shut[v]; s[1]++; } else sums.set(k, [body.shut[v], 1]); }
  let shut = new Float32Array(T.n); for (let v = 0; v < T.n; v++) { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const q = sums.get(cell(T.pos[3 * v] + a * 0.03, T.pos[3 * v + 1] + b * 0.03, T.pos[3 * v + 2] + c * 0.03)); if (q) { s += q[0]; n += q[1]; } } shut[v] = n ? sat(0.25 + 0.85 * s / n) : 0.9; }

  // a layer: { mat, edge(q), off(q) metres, soft (times smoothed), pleat(q) the count of pleats passed, pin(q) how much the smoothing leaves alone }
  const wear = (o) => { const l = { off: 0.008, soft: 3, pleat: () => 0, solid: true, ...o, e: new Float32Array(T.n) }; for (let i = 0; i < T.n; i++) l.e[i] = l.edge(Q[i]); layers.push(l); return l; };
  // where a layer ends, as lines on it: each point { p, n, w: the bones it goes with }
  function lines(l, at = 0, seen = null) {
    const seg = new Map(), pts = new Map(), P = l.pos, N = l.nor, cut = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!pts.has(k)) { const t = (at - l.e[a]) / (l.e[b] - l.e[a]), w = new Map(); for (const [v, f] of [[a, 1 - t], [b, t]]) for (let j = 0; j < 4; j++) { const g = T.bw[4 * v + j] * f; if (g > 0.001) w.set(T.bi[4 * v + j], (w.get(T.bi[4 * v + j]) || 0) + g); } pts.set(k, { p: [0, 1, 2].map((c) => P[3 * a + c] + (P[3 * b + c] - P[3 * a + c]) * t), n: [0, 1, 2].map((c) => N[3 * a + c] + (N[3 * b + c] - N[3 * a + c]) * t), w: [...w].sort((x, y) => y[1] - x[1]).slice(0, 4) }); } return k; };
    for (let f = 0; f < T.quads.length; f += 4) for (const t of [[0, 1, 2], [0, 2, 3]]) { const v = t.map((c) => T.quads[f + c]), on = v.map((c) => l.e[c] > at); if (on[0] === on[1] && on[1] === on[2]) continue; if (seen && !seen(v)) continue; const ks = []; for (let c = 0; c < 3; c++) if (on[c] !== on[(c + 1) % 3]) ks.push(cut(v[c], v[(c + 1) % 3])); if (ks.length === 2) for (const [a, b] of [ks, [ks[1], ks[0]]]) { if (!seg.has(a)) seg.set(a, []); seg.get(a).push(b); } }
    const been = new Set(), out = []; for (const start of [...seg.keys()].sort((a, b) => seg.get(a).length - seg.get(b).length)) { if (been.has(start)) continue; const run = [start]; been.add(start); let at2 = start; for (;;) { const nx = seg.get(at2).find((k) => !been.has(k)); if (nx === undefined) break; been.add(nx); run.push(nx); at2 = nx; } const closed = run.length > 5 && seg.get(at2).includes(start); if (run.length > 3) { const L = run.map((k) => pts.get(k)); out.push({ pts: even(L, closed, lite ? 0.022 : 0.011), closed }); } }
    return out;
  }
  // the same line with its points evenly spaced, and eased
  function even(L, closed, step) {
    const src = closed ? [...L, L[0]] : L, d = [0]; for (let i = 1; i < src.length; i++) d.push(d[i - 1] + Math.hypot(...src[i].p.map((c, k) => c - src[i - 1].p[k]))); const n = Math.max(3, Math.round(d[d.length - 1] / step)), out = []; let j = 0;
    for (let i = 0; i < (closed ? n : n + 1); i++) { const s = (d[d.length - 1] * i) / n; while (j < src.length - 2 && d[j + 1] < s) j++; const t = d[j + 1] > d[j] ? (s - d[j]) / (d[j + 1] - d[j]) : 0, a = src[j], b = src[j + 1]; out.push({ p: a.p.map((c, k) => c + (b.p[k] - c) * t), n: a.n.map((c, k) => c + (b.n[k] - c) * t), w: t < 0.5 ? a.w : b.w, s }); }
    for (let t = 0; t < 2; t++) { const c = out.map((o) => o.p.slice()), m = out.length; for (let i = 0; i < m; i++) { if (!closed && (i === 0 || i === m - 1)) continue; const a = c[(i + m - 1) % m], b = c[(i + 1) % m]; out[i].p = c[i].map((x, k) => 0.5 * x + 0.25 * (a[k] + b[k])); } } return out;
  }
  // a cord along such lines: `r` thick (across, out), sunk by `sink`
  function cord(list, mat, { r = 0.0028, flat = 1, lift = 0, seg = lite ? 4 : 6, run = false } = {}) {
    const pos = [], nor = [], bi = [], bw = [], ex = [], idx = []; const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
    for (const { pts: L, closed } of list) { const m = L.length, base = pos.length / 3; for (let i = 0; i < m; i++) { const a = L[closed ? (i + m - 1) % m : Math.max(0, i - 1)], c = L[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], o = L[i], rr = typeof r === 'function' ? r(i / (m - 1), o) : r; t.set(c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]).normalize(); n.set(...o.n); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
      for (let j = 0; j < seg; j++) { const g = (j / seg) * 2 * PI, cn = Math.cos(g), sn = Math.sin(g); pos.push(o.p[0] + n.x * (lift + cn * rr * flat) + b.x * sn * rr, o.p[1] + n.y * (lift + cn * rr * flat) + b.y * sn * rr, o.p[2] + n.z * (lift + cn * rr * flat) + b.z * sn * rr); const fl = sn * flat, nl = 1 / (Math.hypot(cn, fl) || 1); nor.push((n.x * cn + b.x * fl) * nl, (n.y * cn + b.y * fl) * nl, (n.z * cn + b.z * fl) * nl); let sum = 0; for (const [, w] of o.w) sum += w; for (let q = 0; q < 4; q++) { bi.push(o.w[q]?.[0] || 0); bw.push((o.w[q]?.[1] || 0) / sum); } if (run) ex.push(o.s, rr); else ex.push(o.s, (j / seg) * rr * 6.283, 1, 0); } }
      for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < seg; j++) { const a = base + i * seg + j, c = base + i * seg + ((j + 1) % seg), d = base + ((i + 1) % m) * seg + j, e = base + ((i + 1) % m) * seg + ((j + 1) % seg); idx.push(a, d, c, c, d, e); } }
    if (!idx.length) return null; const g = new THREE.BufferGeometry(), f = (k, a, w, C = Float32Array) => g.setAttribute(k, new THREE.BufferAttribute(new C(a), w)); f('position', pos, 3); f('normal', nor, 3); f('skinIndex', bi, 4, Uint8Array); f('skinWeight', bw, 4); if (run) f('aRun', ex, 2); else { f('aCloth', ex, 4); f('aEdge', new Array(pos.length / 3).fill(0.05), 1); } g.setIndex(idx); K.mat(mat); return B.skin(g, mat);
  }
  // sewn: every layer's surface made, what is under another left out; answers which of the body's own faces are still seen
  function sew() {
    const soft = new Map(); layers.forEach((l, z) => {
      if (!soft.has(l.soft)) { const p = smoothed(T, lite ? Math.ceil(l.soft / 2) : l.soft, (v) => Math.max(Q[v].hand, 0)); soft.set(l.soft, { p, n: normalsOf(T, p) }); }
      const b = soft.get(l.soft), P = (l.pos = new Float32Array(3 * T.n)), over = layers.slice(z + 1).filter((o) => o.solid), sh = new Float32Array(4 * T.n);
      for (let v = 0; v < T.n; v++) { const q = Q[v], raw = typeof l.off === 'function' ? l.off(q) : l.off, dn = (b.p[3 * v] - T.pos[3 * v]) * b.n[3 * v] + (b.p[3 * v + 1] - T.pos[3 * v + 1]) * b.n[3 * v + 1] + (b.p[3 * v + 2] - T.pos[3 * v + 2]) * b.n[3 * v + 2], o = raw + Math.max(0, -dn); for (let k = 0; k < 3; k++) P[3 * v + k] = b.p[3 * v + k] + b.n[3 * v + k] * o; if (l.shape) l.shape(q, P, 3 * v);
        let by = 1; for (const u of over) if (u.e[v] < 0) by = Math.min(by, 1 - 0.5 * Math.exp(u.e[v] / 0.016)); sh[4 * v] = q.u; sh[4 * v + 1] = q.v; sh[4 * v + 2] = shut[v] * by; sh[4 * v + 3] = l.pleat(q); }
      l.nor = normalsOf(T, P); const E = l.e, D = T.quads, hid = (v) => over.some((u) => u.e[v] > (u.hide ?? 0.016)); K.mat(l.mat);
      const g = geometryOf(T, P, l.nor, (f) => { let on = false, h = true; for (let c = 0; c < 4; c++) { const v = D[f + c]; if (E[v] > 0) on = true; if (!hid(v)) h = false; } return on && !h; }, { aCloth: [sh, 4], aEdge: [E, 1] }); l.mesh = B.skin(g, l.mat);
      if (l.trim) { const c = lines(l, 0, (v) => !over.some((u) => v.every((i) => u.e[i] > 0.002))); l.cord = cord(c, l.trim.mat || l.mat, { r: l.trim.r || 0.0028, flat: l.trim.flat ?? 0.8 }); }
    });
    const S = places(shape, body), cov = layers.filter((l) => l.solid), gone = new Uint8Array(body.n); for (let v = 0; v < body.n; v++) if (S[v].head < 0.4 && cov.some((l) => l.edge(S[v]) > (l.hide ?? 0.02))) gone[v] = 1; return (f) => !(gone[body.quads[f]] && gone[body.quads[f + 1]] && gone[body.quads[f + 2]] && gone[body.quads[f + 3]]);
  }
  // how far the body goes out at a height, any way round (0 the front, a quarter turn its left): (y) => (th) => [x, z]
  const girth = (y, out = 0) => { const N = 48, r = new Float32Array(N), w = new Float32Array(N); for (const q of Q) { if (Math.abs(q.y - y) > 0.035 || q.arm > 0.3) continue; const th = Math.atan2(q.x, q.z), l = Math.hypot(q.x, q.z), c = (th / (2 * PI)) * N; for (let i = Math.floor(c) - 2; i <= c + 3; i++) { const g = Math.exp(-((i - c) ** 2) * 0.5 - ((q.y - y) / 0.014) ** 2), k = ((i % N) + N) % N; r[k] += g * l; w[k] += g; } } for (let i = 0; i < N; i++) r[i] = w[i] > 1e-5 ? r[i] / w[i] : 0.13; return (th, more = 0) => { const c = (((th / (2 * PI)) % 1) + 1) % 1 * N, i = Math.floor(c), f = c - i, l = r[i % N] * (1 - f) + r[(i + 1) % N] * f + out + more; return [Math.sin(th) * l, Math.cos(th) * l]; }; };

  // how far forward the body comes at (x, y)
  const ahead = (x, y) => { let z = 0.05; for (const q of Q) if (q.arm < 0.4 && Math.hypot(q.x - x, q.y - y) < 0.022) z = Math.max(z, q.z); return z; };
  const hang = hanger({ rig, K, lite, scale, cloths, draw });
  // a line drawn on the body or on what it wears: points near it (resting space) laid on the nearest surface, `lift` proud
  function onto(points, { surfaces = [{ m: body, pos: body.pos, nor: shape.bodyNormals }], lift = 0.0008, step = 0.006 } = {}) {
    const cur = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = Math.max(6, Math.round(cur.getLength() / step)), out = [];
    for (let i = 0; i <= n; i++) { const p = cur.getPointAt(i / n); let best = null; for (const { m, pos, nor, e } of surfaces) { const c = []; for (let v = 0; v < m.n; v++) { if (e && e[v] < 0) continue; const d = (pos[3 * v] - p.x) ** 2 + (pos[3 * v + 1] - p.y) ** 2 + (pos[3 * v + 2] - p.z) ** 2; if (c.length < 5 || d < c[4][0]) { c.push([d, v]); c.sort((a, b) => a[0] - b[0]); if (c.length > 5) c.pop(); } } if (c.length && (!best || c[0][0] < best.c[0][0])) best = { c, m, pos, nor }; }
      const { c, m, pos, nor } = best, N = [0, 0, 0], O = [0, 0, 0], w = new Map(); let s = 0; for (const [d, v] of c) { const g = 1 / (d + 4e-6); s += g; for (let k = 0; k < 3; k++) { N[k] += g * nor[3 * v + k]; O[k] += g * pos[3 * v + k]; } for (let j = 0; j < 4; j++) if (m.bw[4 * v + j]) w.set(m.bi[4 * v + j], (w.get(m.bi[4 * v + j]) || 0) + g * m.bw[4 * v + j]); } const l = Math.hypot(...N); for (let k = 0; k < 3; k++) { N[k] /= l; O[k] /= s; } const h = (O[0] - p.x) * N[0] + (O[1] - p.y) * N[1] + (O[2] - p.z) * N[2] + lift;
      out.push({ p: [p.x + N[0] * h, p.y + N[1] * h, p.z + N[2] * h], n: N, w: [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s: 0 }); }
    return { pts: even(out, false, step), closed: false };
  }
  return { lite, shape, K, T, Q, wear, sew, hang, girth, ahead, lines, cord, onto, cloths, draw, layers };
}
