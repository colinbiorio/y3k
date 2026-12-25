// beast-shape.js — A CREATURE'S BODY, FROM ITS PARTS (../../live.mjs): one skin drawn over all of them, as flesh lies over bone,
// so that a neck grows out of a chest and not beside it. Every part is a cone with round ends; where two meet they run together;
// the skin is where that shape ends, found on a grid. Each point of it follows the bones nearest to it. Numbers only.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
import { linear } from './plant-shape.js';
const TRUNK = ['body', 'neck', 'head', 'tail'];
// how far a point is from a cone with round ends
function far(c, x, y, z) { const ax = x - c.a[0], ay = y - c.a[1], az = z - c.a[2], t = clamp((ax * c.d[0] + ay * c.d[1] + az * c.d[2]) / c.l2, 0, 1); const u = ax - c.d[0] * t, v = ay - c.d[1] * t, w = az - c.d[2] * t; return Math.sqrt(u * u + v * v + w * w) - (c.ra + (c.rb - c.ra) * t); }
const cone = (a, b, ra, rb, bone, color) => { const d = sub(b, a); return { a, b, d, l2: Math.max(1e-9, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), ra, rb, bone, color }; };

/** its bones: [{ is, at (where it turns, in the resting body), up (the bone it hangs from), side, dir, long }], and what hangs on them */
export function beastBones(d, thin = 1) {
  const bones = [], cones = [], legs = [], wings = [], eyes = [], fins = []; const sides = (p) => (Math.abs(p.n[0]) > 0.004 || (/leg|arm|wing/.test(p.is) && Math.abs(p.n[3]) > 0.004) ? [1, -1] : [1]), flip = (v, s) => [v[0] * s, v[1], v[2]];
  const nearest = (x, own = TRUNK) => { let best = 0, bd = Infinity; for (const c of cones) if (own.includes(bones[c.bone].is)) { const q = Math.abs(far(c, ...x)) + (far(c, ...x) < 0 ? 0 : 0.0); if (q < bd - 1e-6 || (far(c, ...x) < 0 && bd > 0)) { bd = far(c, ...x) < 0 ? 0 : q; best = c.bone; } } return best; };
  // what was drawn a little off the body is set on it: how far, and which way
  const seat = (x, own = TRUNK) => { let best = null; for (const c of cones) if (own.includes(bones[c.bone].is)) { const q = far(c, ...x); if (!best || q < best.q) best = { q, c }; } if (!best || best.q <= 0) return [0, 0, 0]; const c = best.c, t = clamp(((x[0] - c.a[0]) * c.d[0] + (x[1] - c.a[1]) * c.d[1] + (x[2] - c.a[2]) * c.d[2]) / c.l2, 0, 1), to = sub(add(c.a, c.d, t), x); return unit(to).map((v) => v * (best.q + (c.ra + (c.rb - c.ra) * t) * 0.25)); };
  const parts = [...d.parts].sort((a, b) => rank(a) - rank(b));
  // the middle one of its bodies carries the rest
  const bodies = parts.filter((p) => p.is === 'body'), legsZ = parts.filter((p) => p.is === 'leg'), mid = legsZ.length ? legsZ.reduce((n, p) => n + p.n[2], 0) / legsZ.length : bodies.reduce((n, p) => n + (p.n[2] + p.n[5]) / 2, 0) / bodies.length; bodies.sort((a, b) => Math.abs((a.n[2] + a.n[5]) / 2 - mid) - Math.abs((b.n[2] + b.n[5]) / 2 - mid));
  for (const p of [...bodies, ...parts.filter((q) => q.is !== 'body')]) for (const s of sides(p)) {
    let n = [...p.n]; if (p.is !== 'body' && cones.length) { const own = p.is === 'horn' ? ['head', 'neck', 'body', 'tail', 'horn'] : TRUNK, o = seat(flip(n.slice(0, 3), s), own), m = flip(o, s), hold = /leg|arm|neck|head|tail/.test(p.is) ? 3 : p.is === 'eye' ? (len(o) > n[3] * 0.4 ? 3 : 0) : 6; n = n.map((v, i) => (i < hold ? v + m[i % 3] : v)); } const a = flip(n.slice(0, 3), s), col = linear(p.color);
    if (p.is === 'eye') { eyes.push({ x: a, r: n[3], color: col, bone: nearest(a, ['head', 'neck', 'body']) }); continue; }
    const b = flip(n.slice(3, 6), s);
    if (p.is === 'leg' || p.is === 'arm') {
      const f = flip(n.slice(6, 9), s), up = nearest(a, ['body', 'neck']), k = thin, r0 = n[9] * Math.max(1, Math.min(k, 2.2)), r1 = n[10] * k, rk = mix(r0, r1, 0.62); if (p.is === 'leg') f[1] = 0;
      const i = bones.push({ is: p.is, at: a, up, side: s, dir: sub(b, a) }) - 1, j = bones.push({ is: 'shin', at: b, up: i, side: s, dir: sub(f, b) }) - 1, foot = [f[0], f[1] + r1 * 0.9, f[2]];
      cones.push(cone(a, b, r0, rk, i, col), cone(b, foot, rk * 0.94, r1, j, col), cone(foot, add(foot, [0, -r1 * 0.12, r1 * 1.7]), r1 * 1.05, r1 * 0.78, j, col.map((v) => v * 0.55)));
      legs.push({ is: p.is, hip: i, knee: j, a, b, f, side: s, l1: len(sub(b, a)), l2: len(sub(f, b)), z: a[2] }); continue;
    }
    if (p.is === 'wing') { const up = nearest(a, ['body']), m = a.map((v, k) => mix(v, b[k], 0.45)), i = bones.push({ is: 'wing', at: a, up, side: s, dir: sub(b, a) }) - 1, j = bones.push({ is: 'tip', at: m, up: i, side: s, dir: sub(b, m) }) - 1; wings.push({ a, m, b, wide: n[6], side: s, i, j, color: col }); cones.push(cone(a, m, n[6] * 0.075, n[6] * 0.045, i, col), cone(m, add(m, sub(b, m), 0.8), n[6] * 0.045, n[6] * 0.012, j, col)); continue; }
    if (p.is === 'fin') { fins.push({ a, b, wide: n[6], bone: nearest(a), color: col, side: s }); continue; }
    if (!bones.length) { bones.push({ is: 'body', at: a.map((v, k) => (v + b[k]) / 2), up: -1, side: 1, dir: sub(b, a) }); cones.push(cone(a, b, n[6], n[7], 0, col)); continue; }
    const plume = p.is === 'tail' && d.skin === 'feathers' && !parts.some((q) => q !== p && q.is === 'tail' && len(sub(q.n.slice(0, 3), b)) < 0.02); if (plume) { n[6] *= 0.8; n[7] *= 0.4; }
    const from = p.is === 'body' ? (len(sub(a, bones[0].at)) < len(sub(b, bones[0].at)) ? a : b) : a, i = bones.push({ is: p.is, at: from, up: nearest(from), side: s, dir: sub(b, a) }) - 1; if (plume) fins.push({ a, b: add(a, sub(b, a), 1.12), wide: Math.max(n[6] * 3, len(sub(b, a)) * 0.75), bone: i, color: col, side: s, fan: true });
    const c = cone(a, b, n[6], p.is === 'horn' || p.is === 'beak' ? n[6] * 0.22 : p.is === 'ear' ? n[6] * 0.35 : n[7], i, col); c.hard = p.is === 'horn' || p.is === 'beak'; cones.push(c);
  }
  return { bones, cones, legs, wings, eyes, fins };
}
const rank = (p) => ['body', 'neck', 'head', 'tail', 'ear', 'horn', 'beak', 'arm', 'leg', 'wing', 'fin', 'eye'].indexOf(p.is);

/** { rig, skin: { pos, nor, col, bone, weight, idx, n }, sheets (wings and fins, the same, and uv), tall, long, belly } */
export function beastShape(d, { thin = 1, lite = false } = {}) {
  const rig = beastBones(d, thin), { cones } = rig, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const c of cones) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c.a[k] - c.ra, c.b[k] - c.rb); hi[k] = Math.max(hi[k], c.a[k] + c.ra, c.b[k] + c.rb); }
  const size = sub(hi, lo), big = Math.max(...size), least = Math.min(...cones.map((c) => Math.max(c.ra, c.rb))); let cell = clamp(least * 0.7, big / (lite ? 60 : 104), big / 34); while ((size[0] / cell + 5) * (size[1] / cell + 5) * (size[2] / cell + 5) > (lite ? 260000 : 900000)) cell *= 1.1;
  const N = size.map((v) => Math.ceil(v / cell) + 5), O = lo.map((v) => v - 2 * cell), [X, Y, Z] = N, F = new Float32Array(X * Y * Z).fill(1e3), at = (i, j, k) => i + X * (j + Y * k);
  // what is thinner than the grid can hold (a horn, a beak, a bird's leg) is drawn by itself, round and whole
  const thinOnes = cones.filter((c) => c.hard || Math.max(c.ra, c.rb) < cell * 0.95), fleshed = cones.filter((c) => !thinOnes.includes(c));
  for (const c of fleshed) {
    const ra = Math.max(c.ra, cell * 0.72), rb = Math.max(c.rb, c.hard ? cell * 0.25 : cell * 0.62), q = { ...c, ra, rb }, blend = (c.hard ? 0.12 : 0.5) * Math.max(cell, Math.min(ra, rb, 1)), pad = Math.max(ra, rb) + blend * 2 + cell * 2, a = [0, 1, 2].map((k) => clamp(Math.floor((Math.min(c.a[k], c.b[k]) - pad - O[k]) / cell), 0, N[k] - 1)), b = [0, 1, 2].map((k) => clamp(Math.ceil((Math.max(c.a[k], c.b[k]) + pad - O[k]) / cell), 0, N[k] - 1));
    for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) { const n = at(i, j, k), v = far(q, O[0] + i * cell, O[1] + j * cell, O[2] + k * cell), f = F[n], h = Math.max(0, blend - Math.abs(f - v)) / blend; F[n] = Math.min(f, v) - h * h * blend * 0.25; }
  }
  // the skin: a point in every cell the shape's end passes through, and a face across every edge it cuts
  const pos = [], nor = [], idx = [], id = new Int32Array(X * Y * Z).fill(-1), C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = []; for (let a = 0; a < 8; a++) for (const w of [1, 2, 4]) if (!(a & w)) E.push([a, a | w]);
  const v = new Float64Array(8); for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + C[c][0], j + C[c][1], k + C[c][2])]; if (v[c] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += mix(C[a][0], C[b][0], t); y += mix(C[a][1], C[b][1], t); z += mix(C[a][2], C[b][2], t); n++; }
    x /= n; y /= n; z /= n; id[at(i, j, k)] = pos.length / 3; pos.push(O[0] + (i + x) * cell, O[1] + (j + y) * cell, O[2] + (k + z) * cell);
    const g = (p) => mix(mix(v[0 + p[0]], v[p[1]], p[3]), mix(v[p[2]], v[p[0] + p[1] + p[2]], p[3]), p[4]); void g;
    const gx = (v[1] + v[3] + v[5] + v[7]) - (v[0] + v[2] + v[4] + v[6]), gy = (v[2] + v[3] + v[6] + v[7]) - (v[0] + v[1] + v[4] + v[5]), gz = (v[4] + v[5] + v[6] + v[7]) - (v[0] + v[1] + v[2] + v[3]), l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, e, turn) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (turn) idx.push(a, b, c, a, c, e); else idx.push(a, c, b, a, e, c); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const s = F[at(i, j, k)] < 0; if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  const rods = []; for (const c of thinOnes) { const S = lite ? 6 : 9, w = unit(c.d), a = unit(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(w, a), from = pos.length / 3, H = c.hard ? 0.35 : 0, rows = [[-c.ra * 0.5, 0.75], [0, 1], [0.35, 1], [0.7, 1], [1, 1]]; rows.forEach(([t, k], i) => { const u = i ? t : 0, x = add(add(c.a, c.d, u), w, i ? 0 : t), r = (c.ra + (c.rb - c.ra) * (c.hard ? u ** 1.1 : u)) * k; for (let j = 0; j < S; j++) { const g = j / S * Math.PI * 2, m = add(a.map((v) => v * Math.cos(g)), b, Math.sin(g)), p = add(x, m, r); pos.push(...p); nor.push(...unit(add(m, w, (c.ra - c.rb) / Math.sqrt(c.l2) + H * 0))); } }); for (let i = 0; i < 4; i++) for (let j = 0; j < S; j++) { const p = from + i * S + j, q = from + i * S + (j + 1) % S; idx.push(p, q, p + S, q, q + S, p + S); } const e = pos.length / 3; pos.push(...add(c.b, w, c.rb * 0.7)); nor.push(...w); for (let j = 0; j < S; j++) idx.push(from + 4 * S + j, from + 4 * S + (j + 1) % S, e); rods.push([from, e + 1, c]); }
  const n = pos.length / 3, col = new Float32Array(n * 3), bone = new Uint16Array(n * 4), weight = new Float32Array(n * 4);
  for (const [a, b, c] of rods) for (let i = a; i < b; i++) { col.set(c.color, i * 3); bone[i * 4] = c.bone; weight[i * 4] = 1; }
  for (let i = 0; i < (rods[0]?.[0] ?? n); i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], near = fleshed.map((c) => [far(c, x, y, z), c]).sort((a, b) => a[0] - b[0]).slice(0, 5), d0 = near[0][0], soft = Math.max(cell * 0.9, near[0][1].ra * 0.28), W = new Map(); let cs = 0; const cc = [0, 0, 0];
    for (const [q, c] of near) { const w = Math.exp(-(q - d0) / soft), wc = Math.exp(-(q - d0) / (soft * 0.45)); W.set(c.bone, (W.get(c.bone) || 0) + w); cs += wc; for (let k = 0; k < 3; k++) cc[k] += c.color[k] * wc; } for (let k = 0; k < 3; k++) col[i * 3 + k] = cc[k] / cs;
    const w = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((q, b) => q + b[1], 0); w.forEach(([b, q], k) => { bone[i * 4 + k] = b; weight[i * 4 + k] = q / sum; });
  }
  const trunk = cones.filter((c) => rig.bones[c.bone].is === 'body'), belly = Math.min(...trunk.map((c) => Math.min(c.a[1] - c.ra, c.b[1] - c.rb)));
  return { rig, skin: { pos: new Float32Array(pos), nor: new Float32Array(nor), col, bone, weight, idx: new Uint32Array(idx), n }, sheets: sheets(rig, d, lite), tall: hi[1], long: size[2], wide: size[0], belly, cell };
}
/** wings and fins: thin sheets, `uv` along and across; kind 1 feathers, 2 skin, 3 clear, 4 a fin */
function sheets(rig, d, lite) {
  const o = { pos: [], nor: [], col: [], uv: [], bone: [], weight: [], idx: [], n: 0 }; const put = (x, n, c, uv, b, w) => { o.pos.push(...x); o.nor.push(...n); o.col.push(...c); o.uv.push(...uv); o.bone.push(b[0], b[1] ?? 0, 0, 0); o.weight.push(w[0], w[1] ?? 0, 0, 0); return o.n++; };
  const grid = (S, C, f) => { const first = o.n; for (let i = 0; i <= S; i++) for (let j = 0; j <= C; j++) f(i / S, j / C); for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) { const p = first + i * (C + 1) + j, q = p + C + 1; o.idx.push(p, q, p + 1, p + 1, q, q + 1); } };
  const kind = d.skin === 'feathers' ? 1 : d.skin === 'shell' ? 3 : 2;
  for (const w of rig.wings) { const out = unit(sub(w.b, w.a)), back = unit(sub([0, 0, -1], out.map((v) => v * -out[2]))), up = unit(cross(back, out)).map((v) => v * (w.side > 0 ? 1 : 1)), n = up[1] < 0 ? up.map((v) => -v) : up;
    grid(lite ? 8 : 14, lite ? 3 : 5, (t, u) => { const lead = kind === 3 ? 0 : 0.1 * Math.sin(Math.PI * t) * w.wide, wide = w.wide * (kind === 1 ? 0.72 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) - 0.45 * t ** 3 : kind === 2 ? (1 - 0.75 * t ** 1.6) * (1 - 0.16 * Math.sin(Math.PI * ((t * 3) % 1))) : 0.45 + 0.65 * Math.sin(Math.PI * (0.15 + 0.72 * t))), x = add(add(add(w.a, sub(w.b, w.a), t), back, u * wide - lead), n, Math.sin(Math.PI * Math.min(1, u * 1.1)) * w.wide * 0.05 - u * u * w.wide * 0.06), k = clamp((t - 0.36) / 0.18, 0, 1); put(x, n, w.color, [t, u, kind, len(sub(w.b, w.a)) / w.wide], [w.i, w.j], [1 - k, k]); }); }
  for (const f of rig.fins) { const out = unit(sub(f.b, f.a)), flat = Math.abs(f.a[0]) < 0.004 && Math.abs(f.b[0]) < 0.01, wdir = f.fan ? [1, 0, 0] : unit(cross(out, flat ? [1, 0, 0] : Math.abs(out[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), n = unit(cross(wdir, out)); grid(6, 4, (t, u) => put(add(add(f.a, sub(f.b, f.a), t), wdir, (u - 0.5) * f.wide * (f.fan ? 0.3 + 0.7 * t : 0.45 + 0.55 * t)), n, f.color, f.fan ? [u * 0.8, t, 1, 1] : [t, u, 4, 2], [f.bone], [1])); }
  return { pos: new Float32Array(o.pos), nor: new Float32Array(o.nor), col: new Float32Array(o.col), uv: new Float32Array(o.uv), bone: new Uint16Array(o.bone), weight: new Float32Array(o.weight), idx: new Uint32Array(o.idx), n: o.n };
}
