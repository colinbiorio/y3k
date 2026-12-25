// flesh-read.js — A PERSON'S SHAPE, OUT OF THE NUMBERS (./flesh.js): one body between a woman's and a man's and between
// three peoples' shapes, as broad and as deep as they are built, with a face of its own; and the second skin its clothes
// are cut from. Everything stands straight in the bones' own space: the soles at 0, the hips' joints at 0.96, facing +Z,
// the left at +X, the arms down. No page, no three.
import * as F from './flesh.js';

const raw = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
export const BONES = F.BONES, ID = Object.fromEntries(BONES.map(([n], i) => [n, i]));
const kept = {};
function part(name) {
  if (kept[name]) return kept[name];
  const p = F[name], f = (x, k) => Float32Array.from(raw(x, Int16Array), (v) => v * k), pos = f(p.pos, 1 / 30000);
  for (let i = 1; i < pos.length; i += 3) pos[i] += 0.9;
  const bw = Float32Array.from(raw(p.bw, Uint8Array)); for (let i = 0; i < bw.length; i += 4) { const t = bw[i] + bw[i + 1] + bw[i + 2] + bw[i + 3]; for (let j = 0; j < 4; j++) bw[i + j] /= t; }      // (whole again: a two-hundredth short is a centimetre at the head)
  return (kept[name] = { n: p.n, pos, ways: [f(p.man, 1e-5), f(p.south, 1e-5), f(p.east, 1e-5)], bi: raw(p.bi, Uint8Array), bw, shut: p.shut && Float32Array.from(raw(p.shut, Uint8Array), (v) => v / 255), lip: p.lip && Float32Array.from(raw(p.lip, Uint8Array), (v) => v / 255), quads: raw(p.quads, Uint16Array) });
}
const sat = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (dx, dy, dz, r) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (r * r));
export { sat, ss };

// who: { man (-1 a woman … 1 a man), south, east (0 … 1 of a people's shape), wide, deep, limb (how the build differs: 1 is
// the even one), belly, head (1; a child's is larger), and the face's own: nose, jaw, brow, cheek, lips, eyes (-1 … 1) }
export function shapeOf(who = {}) {
  const w = { man: 0, south: 0, east: 0, wide: 1, deep: 1, limb: 1, belly: 0, head: 1, nose: 0, jaw: 0, brow: -0.45, cheek: 0.25, lips: -0.9, eyes: 0, age: 0, smile: 2.3, ...who }, k = [w.man, w.south, w.east];
  const blend = ([a, b, c, d]) => a.map((x, i) => x + k[0] * b[i] + k[1] * c[i] + k[2] * d[i]);
  const J = F.JOINTS.map(blend), E = F.EYES.map(blend), at = (n) => J[ID[n]], Hd = at('head'), sh = at('armL');
  // the shoulders of a broad one are further apart, and all the arm goes with them
  const out = (sh[0] - 0.02) * (0.35 + 0.65 * w.wide - 1), ew = 1 + 0.03 * w.eyes;
  const armed = new Set(['arm', 'fore', 'turn', 'hand', ...[1, 2, 3, 4, 5].flatMap((f) => [`f${f}a`, `f${f}b`])]), isArm = BONES.map(([n]) => (armed.has(n.slice(0, -1)) ? (n.endsWith('L') ? 1 : -1) : 0));
  const eyeY = E[0][1], eyeZ = E[0][2], chin = eyeY - 0.105;
  // what a build and a face do to one place, given its bones
  function put(P, o, bi, bw, q) {
    let x = P[o], y = P[o + 1], z = P[o + 2], arm = 0, side = 0, leg = 0, hand = 0, head = 0, body = 0, foot = 0;
    for (let j = 0; j < 4; j++) { const b = bi[q + j], v = bw[q + j]; if (!v) continue; const n = BONES[b][0]; if (isArm[b]) { arm += v; side = isArm[b]; if (/^(hand|f\d)/.test(n)) hand += v; } else if (/^(thigh|shin)/.test(n)) leg += v; else if (/^(foot|toe)/.test(n)) foot += v; else if (/^(head|jaw|lid|under|brow)/.test(n)) head += v; else body += v; }
    if (arm > 0) { const s = side > 0 ? 'L' : 'R', a = at('arm' + s), f = 1 + (w.limb - 1) * (1 - 0.7 * hand / Math.max(arm, 1e-6)) * ss(1.5, 1.3, y); x += arm * ((x - a[0]) * (f - 1) + side * out); z += arm * (z - a[2]) * (f - 1); }
    if (leg > 0) { const s = x > 0 ? 'L' : 'R', a = at('thigh' + s), f = 1 + (w.limb - 1) * ss(0.06, 0.2, y); x += leg * (x - a[0]) * (f - 1); z += leg * (z - a[2]) * (f - 1); }
    if (body > 0) {
      const up = ss(1.56, 1.44, y), kx = 1 + (w.wide - 1) * (0.35 + 0.65 * up) * up, kz = 1 + (w.deep - 1) * up;
      x += body * x * (kx - 1); z += body * (z + 0.01) * (kz - 1);
      if (w.belly) { const b = bump(x / 1.15, y - 1.09, 0, 0.15); z += body * w.belly * 0.07 * b * ss(-0.02, 0.08, z); x += body * w.belly * 0.03 * b * Math.sign(x) * ss(0.02, 0.1, Math.abs(x)); }
    }
    if (head > 0.02) {
      const ax = Math.abs(x), sx = Math.sign(x) || 1, front = ss(eyeZ - 0.06, eyeZ - 0.01, z), d = [0, 0, 0];
      const nose = bump(ax * 1.6, y - (eyeY - 0.042), z - (eyeZ + 0.03), 0.026), bridge = bump(ax * 1.6, (y - (eyeY - 0.012)) * 0.8, z - (eyeZ + 0.018), 0.022);
      d[2] += w.nose * (0.0045 * nose + 0.0045 * bridge); d[1] -= w.nose * 0.003 * nose; d[0] -= w.nose * 0.0018 * sx * nose * ss(0, 0.01, ax);
      const jaw = ss(eyeY - 0.03, chin, y) * ss(-0.03, 0.03, z); d[0] += w.jaw * 0.006 * sx * jaw * ss(0.01, 0.045, ax); d[1] -= w.jaw * 0.0035 * jaw * front; d[2] += w.jaw * 0.0025 * bump(ax, y - chin, z - eyeZ, 0.03);
      const br = bump(ax - 0.03, (y - (eyeY + 0.021)) * 1.5, (z - eyeZ - 0.012) * 0.6, 0.026); d[2] += w.brow * 0.004 * br; d[1] -= w.brow * 0.0018 * br;
      const ck = bump(ax - 0.047, y - (eyeY - 0.03), (z - eyeZ + 0.004) * 0.7, 0.024); d[0] += w.cheek * 0.0045 * sx * ck; d[2] += w.cheek * 0.0035 * ck; const hol = bump(ax - 0.05, y - (eyeY - 0.062), (z - eyeZ + 0.012) * 0.7, 0.026); d[0] -= (0.005 * w.age + 0.0035 * Math.max(0, w.cheek)) * sx * hol; d[2] -= 0.004 * w.age * hol;
      const lp = bump(ax * 0.75, (y - (eyeY - 0.071)) * 1.7, z - (eyeZ + 0.018), 0.02); d[2] += w.lips * 0.0035 * lp; d[1] += w.lips * 0.0016 * lp * Math.sign(y - (eyeY - 0.0705));
      d[1] -= 0.004 * w.age * bump(ax - 0.045, y - (eyeY - 0.075), (z - eyeZ) * 0.6, 0.028);
      const sm = bump(ax - 0.024, y - (eyeY - 0.071), (z - eyeZ) * 0.5, 0.014); d[1] += w.smile * 0.0040 * sm; d[2] -= w.smile * 0.0010 * sm; d[0] += w.smile * 0.0016 * sx * sm; d[1] += w.smile * 0.0012 * bump(ax - 0.044, y - (eyeY - 0.034), (z - eyeZ) * 0.6, 0.02);
      const ey = bump(ax - 0.032, (y - eyeY) * 1.2, (z - eyeZ) * 0.7, 0.024); d[0] += (ew - 1) * 0.032 * sx * ey;
      x += head * d[0]; y += head * d[1]; z += head * d[2];
      if (w.head !== 1) { x += head * (x - Hd[0]) * (w.head - 1); y += head * (y - Hd[1]) * (w.head - 1); z += head * (z - Hd[2]) * (w.head - 1); }
    }
    return [x, y, z];
  }
  const mesh = (name) => {
    const p = part(name), P = new Float32Array(p.pos.length); for (let i = 0; i < P.length; i++) P[i] = p.pos[i] + k[0] * p.ways[0][i] + k[1] * p.ways[1][i] + k[2] * p.ways[2][i];
    for (let v = 0; v < p.n; v++) { const q = put(P, 3 * v, p.bi, p.bw, 4 * v); P[3 * v] = q[0]; P[3 * v + 1] = q[1]; P[3 * v + 2] = q[2]; }
    return { ...p, pos: P };
  };
  const HB = new Set(['jaw', 'lidL', 'lidR', 'underL', 'underR', 'browL', 'browR']);
  BONES.forEach(([n], i) => { if (isArm[i]) J[i][0] += isArm[i] * out; if (HB.has(n)) for (let c = 0; c < 3; c++) J[i][c] = Hd[c] + (J[i][c] - Hd[c]) * w.head; });
  for (const e of E) { for (let c = 0; c < 3; c++) e[c] = Hd[c] + (e[c] - Hd[c]) * w.head; e[3] *= w.head; e[0] *= ew; }
  // the arm is one line down, and the leg: what the stride's bones are
  for (const s of ['L', 'R']) { const a = J[ID['arm' + s]]; for (const n of ['fore', 'turn', 'hand']) { J[ID[n + s]][0] = a[0]; J[ID[n + s]][2] = a[2]; } }
  return { who: w, J, eyes: E, at: (n) => J[ID[n]], mesh, body: mesh('BODY'), lashes: mesh('LASHES'), tights: () => finer(mesh('TIGHTS')) };
}

// each face of four made four, and the whole rounded (Catmull and Clark, 1978): the second skin is coarse as it comes
export function finer(m) {
  const { n, pos, quads: Q } = m, nf = Q.length / 4, edge = new Map(), fp = [], ep = [], E = [];
  const cen = (f, k) => (pos[3 * Q[f] + k] + pos[3 * Q[f + 1] + k] + pos[3 * Q[f + 2] + k] + pos[3 * Q[f + 3] + k]) / 4;
  for (let f = 0; f < nf; f++) { fp.push(cen(4 * f, 0), cen(4 * f, 1), cen(4 * f, 2)); for (let c = 0; c < 4; c++) { const a = Q[4 * f + c], b = Q[4 * f + ((c + 1) % 4)], key = a < b ? a * 65536 + b : b * 65536 + a; let e = edge.get(key); if (!e) { edge.set(key, (e = { i: E.length, a, b, f: [] })); E.push(e); } e.f.push(f); } }
  const N = n + E.length + nf, P = new Float32Array(3 * N), bi = new Uint8Array(4 * N), bw = new Float32Array(4 * N), val = new Uint8Array(n), Fa = new Float32Array(3 * n), Ra = new Float32Array(3 * n), rim = new Uint8Array(n), Rb = new Float32Array(3 * n), nb = new Uint8Array(n), nfv = new Uint8Array(n);
  for (const e of E) { const o = 3 * (n + e.i), two = e.f.length === 2; for (let k = 0; k < 3; k++) { const m2 = (pos[3 * e.a + k] + pos[3 * e.b + k]) / 2; P[o + k] = two ? (2 * m2 + fp[3 * e.f[0] + k] + fp[3 * e.f[1] + k]) / 4 : m2; Ra[3 * e.a + k] += m2; Ra[3 * e.b + k] += m2; if (!two) { Rb[3 * e.a + k] += m2; Rb[3 * e.b + k] += m2; } } val[e.a]++; val[e.b]++; if (!two) { rim[e.a] = rim[e.b] = 1; nb[e.a]++; nb[e.b]++; } }
  for (let f = 0; f < nf; f++) for (let c = 0; c < 4; c++) { const v = Q[4 * f + c]; nfv[v]++; for (let k = 0; k < 3; k++) Fa[3 * v + k] += fp[3 * f + k]; }
  for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) { const p = pos[3 * v + k], q = val[v]; P[3 * v + k] = rim[v] ? (nb[v] ? 0.5 * p + 0.5 * (Rb[3 * v + k] / nb[v]) : p) : (Fa[3 * v + k] / nfv[v] + (2 * Ra[3 * v + k]) / q + (q - 3) * p) / q; }
  P.set(fp, 3 * (n + E.length));
  const mixW = (o, vs) => { const t = new Map(); for (const v of vs) for (let j = 0; j < 4; j++) if (m.bw[4 * v + j]) t.set(m.bi[4 * v + j], (t.get(m.bi[4 * v + j]) || 0) + m.bw[4 * v + j]); const a = [...t].sort((x, y) => y[1] - x[1]).slice(0, 4), s = a.reduce((u, x) => u + x[1], 0) || 1; a.forEach(([b, w], j) => { bi[4 * o + j] = b; bw[4 * o + j] = w / s; }); };
  for (let v = 0; v < n; v++) mixW(v, [v]); for (const e of E) mixW(n + e.i, [e.a, e.b]); for (let f = 0; f < nf; f++) mixW(n + E.length + f, [Q[4 * f], Q[4 * f + 1], Q[4 * f + 2], Q[4 * f + 3]]);
  const q2 = new Uint32Array(16 * nf), id = (a, b) => n + edge.get(a < b ? a * 65536 + b : b * 65536 + a).i;
  for (let f = 0; f < nf; f++) { const v = [Q[4 * f], Q[4 * f + 1], Q[4 * f + 2], Q[4 * f + 3]], c = n + E.length + f; for (let k = 0; k < 4; k++) q2.set([v[k], id(v[k], v[(k + 1) % 4]), c, id(v[(k + 3) % 4], v[k])], 16 * f + 4 * k); }
  return { n: N, pos: P, bi, bw, quads: q2 };
}
// the way each corner faces
export function normalsOf(m, pos = m.pos) {
  const N = new Float32Array(pos.length), Q = m.quads;
  for (let f = 0; f < Q.length; f += 4) { const a = 3 * Q[f], b = 3 * Q[f + 1], c = 3 * Q[f + 2], d = 3 * Q[f + 3], ux = pos[c] - pos[a], uy = pos[c + 1] - pos[a + 1], uz = pos[c + 2] - pos[a + 2], vx = pos[d] - pos[b], vy = pos[d + 1] - pos[b + 1], vz = pos[d + 2] - pos[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c, d]) { N[v] += x; N[v + 1] += y; N[v + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
// who each corner is next to, and a surface smoothed by them (cloth does not follow a body into its hollows)
export function rings(m) { if (m.rings) return m.rings; const R = Array.from({ length: m.n }, () => []), Q = m.quads; for (let f = 0; f < Q.length; f += 4) for (let c = 0; c < 4; c++) { const a = Q[f + c], b = Q[f + ((c + 1) % 4)]; if (!R[a].includes(b)) R[a].push(b); if (!R[b].includes(a)) R[b].push(a); } return (m.rings = R); }
export function smoothed(m, times, keep = null) { let A = m.pos; const R = rings(m); for (let t = 0; t < times; t++) { const B = new Float32Array(A.length); for (let v = 0; v < m.n; v++) { const r = R[v], h = keep ? keep(v) : 0; for (let k = 0; k < 3; k++) { let s = 0; for (const o of r) s += A[3 * o + k]; const a = A[3 * v + k]; B[3 * v + k] = r.length ? a + (s / r.length - a) * 0.6 * (1 - h) : a; } } A = B; } return A; }
