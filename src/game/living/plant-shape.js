// plant-shape.js — A PLANT'S OWN BODY, FROM ITS MEASURES (../../live.mjs): its stem, its boughs and twigs, every leaf, flower and
// fruit, worked out once at its full size, and with each point the place it grew from and when. How it looks at any age is then a
// little arithmetic over those numbers (`grownTo`): the young tree is not the old one made small, it has fewer boughs and leaves
// as big as they will ever be. No page, no three: the suite runs it.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const seeded = (s = 7) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const linear = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const KINDS = { solid: 0, oval: 1, needle: 2, round: 3, heart: 4, blade: 5, frond: 6, lobed: 7, spray: 8, needles: 9, petal: 10 };
export const MOST = { leaves: 2600, lite: 900 };

/** { solid, leaf }: each { pos, nor, col, born (when, 0..1), b1, k1 (where its bough grew from, when), b2 (where it hangs from), uv, sway, idx } */
export function plantShape(d, { seed = 1, lite = false, share = 1 } = {}) {
  const R = seeded(seed), H = d.stem.tall, r0 = d.stem.r, solid = sheet(), leaf = sheet(), bark = linear(d.stem.color), glow = d.glow ? 1 : 0;
  const fleshy = !d.leaves && !d.cap && r0 > H * 0.02, tips = [], twigs = [], alongs = [], T = d.stem.many;
  // ---- the stems
  const stems = []; for (let s = 0; s < T; s++) {
    const a = R() * TAU, out = T > 1 ? 0.25 + R() * 0.5 : 0, lean = T > 1 ? out * 0.5 : d.stem.bend * 0.25, tall = H * (s ? 0.65 + 0.35 * R() : 1), n = clamp(Math.round(tall / Math.max(0.02, r0 * 5)), 4, lite ? 9 : 14), pts = []; let x = [Math.cos(a) * r0 * (T > 1 ? 1.6 : 0) * R(), 0, Math.sin(a) * r0 * (T > 1 ? 1.6 : 0) * R()], way = unit([Math.cos(a) * lean, 1, Math.sin(a) * lean]);
    for (let i = 0; i <= n; i++) { pts.push([...x]); const w = d.stem.bend * 0.32 * (i ? 1 : 0.3); way = unit([way[0] + (R() - 0.5) * w, way[1] + 0.12, way[2] + (R() - 0.5) * w]); x = add(x, way, tall / n); }
    // (a crowded stem is as thick as it was said to be; one of many is thinner)
    const thick = (t) => r0 * (s ? 0.75 : 1) * (fleshy ? (1 - 0.18 * t) * Math.min(1, 0.45 + (1 - t) * 9) : d.cap ? 1 - 0.25 * t : d.branches || !d.leaves || d.leaves.shape !== 'frond' ? Math.max(0.12, (1 - t) ** 0.8 * 0.92 + 0.08) : 1 - 0.3 * t) * (H > 1.5 ? 1 + 0.55 * Math.exp(-t * H / Math.max(0.1, r0 * 3)) : 1);
    tube(solid, pts, thick, bark, { sides: fleshy ? (lite ? 12 : 22) : H > 3 ? (lite ? 7 : 10) : lite ? 4 : 6, sway: (t) => t * t, rough: H > 3 ? 1 : 0, kind: fleshy ? 4 : H > 1.2 ? 1 : 0 }); stems.push({ pts, thick, tall });
    if (!d.branches) { const e = pts.at(-1), w = unit(add(e, pts.at(-2), -1)); tips.push({ x: e, way: w, b: [0, 0, 0], k: 0, born: 0.55, sway: 1 }); alongs.push({ pts, b: [0, 0, 0], k: 0, sway: 1, main: true }); }
  }
  const onStem = (st, t) => { const f = clamp(t, 0, 0.9999) * (st.pts.length - 1), i = Math.floor(f); return st.pts[i].map((v, k) => mix(v, st.pts[i + 1][k], f - i)); };
  // ---- the boughs, a turn of the golden angle between one and the next; and twigs on what is long enough to bear them
  const B = d.branches; if (B) {
    const all = Math.min(90, B.n * Math.min(T, 8)), n = lite ? Math.min(all, 36) : all; let turn = R() * TAU;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? Math.min(1, Math.floor(i / stems.length) / Math.max(1, Math.ceil(n / stems.length) - 1)) : 0.6, st = stems[i % stems.length], t = mix(B.from, 0.97, u), from = onStem(st, t); turn += 2.39996 + (R() - 0.5) * 0.5;
      const shape = { round: Math.sqrt(Math.max(0.12, 1 - (2 * u - 0.75) ** 2 / 1.7)), cone: 1.02 - 0.92 * u, spread: 0.5 + 0.52 * Math.sin(Math.PI * Math.min(1, u * 0.82 + 0.1)), column: 0.75 - 0.3 * u, weeping: 0.55 + 0.5 * Math.sin(Math.PI * Math.min(1, u + 0.15)) }[B.crown];
      const long = B.long * shape * (0.8 + 0.35 * R()), rise = ({ round: B.up + 25 * u, cone: B.up - 8 * (1 - u), spread: B.up + 42 * u * u, column: 72, weeping: B.up + 10 }[B.crown] + (R() - 0.5) * 16) * Math.PI / 180, bend = { weeping: -1.7, round: 0.25, cone: 0.12, spread: -0.12, column: 0.35 }[B.crown];
      const lift = fleshy ? 0.12 : rise; let way = [Math.cos(turn) * Math.cos(lift), Math.sin(lift), Math.sin(turn) * Math.cos(lift)], x = [...from]; const segs = lite ? 4 : 6, pts = [[...x]]; for (let k = 0; k < segs; k++) { x = add(x, way, long / segs); pts.push([...x]); way = unit([way[0] + (R() - 0.5) * 0.3, way[1] + (fleshy ? (k < 1 ? 0 : 1.3) : bend / segs) + (R() - 0.5) * 0.16, way[2] + (R() - 0.5) * 0.3]); }
      const born = 0.08 + 0.62 * t * (0.85 + 0.3 * R()), foot = fleshy ? r0 * 0.62 : Math.min(st.thick(t) * 0.62, Math.max(0.0015, long * 0.03)), thick = fleshy ? (q) => foot * Math.min(1, 0.45 + (1 - q) * 5) : (q) => foot * (1 - 0.82 * q), at = { b: from, k: born, born, sway: 0.35 + 0.65 * t };
      tube(solid, pts, thick, bark, { sides: fleshy ? 14 : lite ? 3 : long > 1.2 ? 6 : 4, ...at, sway: (q) => at.sway * (t * t + q * 0.55), kind: fleshy ? 4 : H > 1.2 ? 1 : 0, cap: fleshy });
      tips.push({ x: pts.at(-1), way, ...at }); alongs.push({ pts, ...at });
      const m = fleshy ? 0 : long > 0.7 ? Math.min(lite ? 3 : 7, 2 + Math.floor(long * 1.6)) : 0;
      for (let j = 0; j < m; j++) { const q = 0.3 + 0.62 * (j + R() * 0.6) / m, f = q * segs, e = Math.floor(f), p0 = pts[e].map((v, k) => mix(v, pts[e + 1][k], f - e)), dir = unit(add(pts[e + 1], pts[e], -1)), side = unit(cross(dir, [0, 1, 0.01])), s = j % 2 ? 1 : -1, l = long * (0.5 - 0.28 * q) * (0.8 + 0.4 * R()); let w2 = unit(add(add(dir, side, s * 0.9), [0, 1, 0], B.crown === 'weeping' ? -0.7 : 0.15 + 0.3 * R())); const tp = [p0]; for (let k = 0; k < 3; k++) { tp.push(add(tp.at(-1), w2, l / 3)); w2 = unit([w2[0] + (R() - 0.5) * 0.3, w2[1] + bend * 0.3, w2[2] + (R() - 0.5) * 0.3]); } tube(solid, tp, (z) => foot * 0.42 * (1 - 0.8 * z), bark, { sides: 3, ...at, sway: (z) => at.sway * (t * t + 0.4 + z * 0.4), kind: 0, cap: false }); tips.push({ x: tp.at(-1), way: w2, ...at }); twigs.push({ pts: tp, ...at }); }
    }
  }
  // ---- the leaves
  const L = d.leaves; if (L) {
    const c = linear(L.color), most = Math.round((lite ? MOST.lite : MOST.leaves) * share), homes = B ? (twigs.length ? [...twigs, ...alongs] : alongs) : alongs, wood = homes.reduce((n, a) => n + length(a.pts), 0);
    // a mind says "nine hundred" of an oak and means a full crown: hundreds on a tree are never fewer than its wood would carry. A few are a few.
    const bears = B ? Math.round(wood / Math.max(0.003, L.long * (T > 1 ? 0.42 : 0.15))) : 0;
    let want = (B && L.n >= 100 ? Math.max(L.n, bears) : L.n) || (B ? bears : L.shape === 'frond' ? 14 : L.shape === 'blade' ? Math.max(5, T * 4) : clamp(Math.round(H / Math.max(0.01, L.long * 0.45)), 4, 60)); if (d.many > 20) want = Math.min(want, 60);
    // a tree has more leaves than can be drawn one by one: past that, each card is a spray of them, as big as it must be to carry as much leaf
    const kind0 = KINDS[L.shape], few = Math.min(want, most, d.many > 6 ? Math.max(8, Math.round(9000 / d.many)) : most), spray = B && want > few && L.long < 0.3 && L.shape !== 'frond', k = spray ? Math.sqrt(want / few) : 1, long = spray ? clamp(L.long * Math.max(4.8, k * 1.5), Math.max(L.long * 4.8, B.long * (L.shape === 'needle' ? 0.16 : 0.1)), Math.max(0.3, B.long * 0.42)) : L.long * (want > few ? Math.min(1.6, Math.sqrt(want / few)) : 1), wide = spray ? long * (L.shape === 'needle' ? 0.6 : 0.95) : L.wide * long / L.long, kind = spray ? (L.shape === 'needle' ? KINDS.needles : KINDS.spray) : kind0;
    const crown = B ? centre(tips) : null, hang = B?.crown === 'weeping' ? -0.8 : 0;
    for (let i = 0; i < few; i++) {
      let x, dir, at, base;
      if (!B && (L.shape === 'frond' || (L.shape === 'blade' && H < L.long * 1.2))) { const st = stems[i % stems.length]; x = onStem(st, 0.995 - 0.03 * R()); const a = i * 2.39996, up = L.shape === 'frond' ? mix(1.15, -0.1, i / few) : mix(1.45, 0.75, R()); dir = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)]; at = { b: [0, 0, 0], k: 0, sway: 1 }; base = 0.02 + 0.3 * i / few; }
      else { const h = pick(homes, i, few, R), q = h.main ? mix(0.12, 0.96, (i + 0.5) / few) : 0.25 + 0.75 * Math.sqrt(R()), f = q * (h.pts.length - 1) * 0.9999, e = Math.floor(f); x = h.pts[e].map((v, z) => mix(v, h.pts[e + 1][z], f - e)); const w = unit(add(h.pts[e + 1], h.pts[e], -1)), a = i * 2.39996 + R(), s1 = unit(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), s2 = cross(w, s1); dir = unit(add(add(add(s1.map((v) => v * Math.cos(a)), s2, Math.sin(a)), w, 0.7), [0, 1, 0], 0.25 + hang)); at = h; base = h.main ? 0.02 + 0.75 * q : h.k + (1 - h.k) * 0.25 * R(); if (spray) x = add(x, dir, -long * 0.18); }
      const tone = 0.78 + 0.44 * R(), col = c.map((v, z) => v * tone * (z === 0 ? 0.9 + 0.3 * R() : 1)), flat = kind === KINDS.needle || spray ? 0 : L.shape === 'frond' ? 1.25 : L.shape === 'blade' ? 0.7 : 0.45;
      blade(leaf, x, dir, long * (0.8 + 0.35 * R()), wide, { kind, col, droop: flat, segs: long > 0.22 && !spray ? (lite ? 3 : 6) : lite ? 1 : 2, roll: spray ? R() * TAU : (R() - 0.5) * 0.8, b: at.b, k: at.k, born: base, sway: at.sway, out: crown, seed: R(), glow });
    }
  }
  // ---- flowers and fruit, at the ends of things
  const ends = tips.length ? tips : [{ x: [0, H, 0], way: [0, 1, 0], b: [0, 0, 0], k: 0, sway: 1 }], F = d.flowers;
  const spot = (i, n) => { if (L?.shape === 'frond' && !B) { const a = i * 2.4, r = r0 * 1.1 + 0.4 * (d.fruit?.size || 0); return { x: add(ends[i % ends.length].x, [Math.cos(a) * r, -0.35 * (d.fruit?.size || 0.1) * (1 + i % 3), Math.sin(a) * r]), way: [Math.cos(a), 0.4, Math.sin(a)], b: [0, 0, 0], k: 0, sway: 1 }; } if (i < ends.length && n <= ends.length) return ends[Math.floor(i * ends.length / n)]; if (i < ends.length) return ends[i]; const h = alongs[i % alongs.length], q = 0.45 + 0.5 * R(), f = q * (h.pts.length - 1) * 0.999, e = Math.floor(f), a = R() * TAU; return { x: h.pts[e].map((v, z) => mix(v, h.pts[e + 1][z], f - e)), way: unit([Math.cos(a), 0.7, Math.sin(a)]), b: h.b, k: h.k, sway: h.sway }; };
  // more flowers than can be drawn one by one: a cluster of them to a card
  const cloud = F && B && F.n > 90; if (cloud) {
    const n = Math.min(lite ? 260 : 900, Math.max(120, F.n)), c = linear(F.color), long = clamp(F.size * Math.max(6, 4 * Math.sqrt(F.n / n)), F.size * 3, B.long * 0.3), homes = twigs.length ? [...twigs, ...alongs] : alongs, mid = centre(tips);
    for (let i = 0; i < n; i++) { const h = pick(homes, i, n, R), q = 0.25 + 0.75 * Math.sqrt(R()), f = q * (h.pts.length - 1) * 0.9999, e = Math.floor(f), x = h.pts[e].map((v, z) => mix(v, h.pts[e + 1][z], f - e)), a = R() * TAU, dir = unit([Math.cos(a), 0.6 * R(), Math.sin(a)]), tone = 0.86 + 0.24 * R(); blade(leaf, add(x, dir, -long * 0.4), dir, long, long, { kind: 11, col: c.map((v) => v * tone), droop: 0, segs: 1, roll: R() * TAU, b: h.b, k: h.k, born: 0.72 + 0.1 * R(), sway: h.sway, out: mid, seed: R(), glow }); }
  }
  if (F && !cloud) {
    const n = Math.min(F.n, lite ? 40 : 200), pc = linear(F.color), hc = linear(F.heart), rows = F.petals > 12 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const e = spot(i, n), big = F.size * (0.85 + 0.3 * R()), up = unit(n <= 24 && F.cup < 0.5 && !d.cap ? add(add(e.way, [0, 1, 0], 0.2), SUN, 1.5) : F.cup < 0 ? e.way : add(e.way, [0, 1, 0], 0.35)), s1 = unit(cross(up, Math.abs(up[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), s2 = cross(up, s1), born = 0.72 + 0.12 * R(), hr = big * (F.petals > 14 ? 0.2 : 0.13), at = { b: e.b, k: e.k, born, sway: e.sway, hang: e.x };
      for (let p = 0; p < F.petals; p++) { const row = rows > 1 && p % 2, a = p / F.petals * TAU, open = mix(0.1, 1.42, F.cup) - (row ? 0.12 : 0), out = add(s1.map((v) => v * Math.cos(a)), s2, Math.sin(a)), dir = unit(add(out.map((v) => v * Math.cos(open)), up, Math.sin(open))), long = big * 0.5 / Math.max(0.55, Math.cos(open)) * (row ? 0.86 : 1), tone = 0.88 + 0.2 * R(); blade(leaf, add(e.x, out, hr * 0.5), dir, long, Math.min(long * 0.95, (F.cup > 0.5 && F.petals < 9 ? 1.5 : 1) * big * Math.PI * (F.petals < 9 ? 1.15 : 0.72 + 0.6 * F.cup) / F.petals * rows), { kind: KINDS.petal, col: pc.map((v) => v * tone), droop: F.cup > 0.5 ? -0.95 : 0.25, segs: lite ? 1 : 3, roll: 0, face: up, ...at, seed: 0.5, glow }); }
      blob(solid, add(e.x, up, hr * 0.25), [hr, hr * 0.62, hr], hc, lite ? 5 : 7, { ...at, kind: 3, glow });
      if (!B || F.size > 0.05) { const g = linear('#6a8a3c'); blob(solid, add(e.x, up, -hr * 0.4), [hr * 0.7, hr * 0.8, hr * 0.7], g, 5, at); }
    }
  }
  if (d.fruit) { const f = d.fruit, c = linear(f.color), n = Math.min(f.n, lite ? 40 : 120); for (let i = 0; i < n; i++) { const e = spot(i, n), s = f.size * (0.85 + 0.3 * R()), x = B ? add(e.x, [(R() - 0.5) * s, -s * 0.75, (R() - 0.5) * s]) : add(e.x, [0, d.flowers ? -s * 0.2 : s * 0.1, 0]); blob(solid, x, [s / 2, s * 0.52, s / 2], c.map((v) => v * (0.8 + 0.4 * R())), lite ? 6 : 9, { b: e.b, k: e.k, born: 0.84, sway: e.sway, hang: e.x, kind: 2, glow }); } }
  if (d.cap) for (const st of stems) { const c = d.cap, k = st.tall / H, e = st.pts.at(-1), at = { b: [0, 0, 0], k: 0, born: 0, sway: 1, hang: e, glow }; dome(solid, e, c.r * k, c.high * k, linear(c.color), c.dots ? linear(c.dots) : null, lite ? 14 : 26, at, R); }
  return { solid: solid.done(), leaf: leaf.done(), tall: H };
}
// which way a flower looks: up, and to one side (the page turns a field of them all to the light)
const SUN = [0, 0.5, 0.85];
const length = (p) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); return n; };
const centre = (l) => { const c = [0, 0, 0]; for (const t of l) for (let k = 0; k < 3; k++) c[k] += t.x[k] / l.length; return c; };
// homes taken in turn by how long they are, so that no bough is bare
function pick(homes, i, n, R) { if (!homes.sum) { let s = 0; homes.sum = homes.map((h) => (s += length(h.pts))); } const at = ((i + R()) / n) * homes.sum.at(-1); let lo = 0, hi = homes.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (homes.sum[m] < at) lo = m + 1; else hi = m; } return homes[lo]; }

function sheet() {
  const o = { pos: [], nor: [], col: [], uv: [], b1: [], t: [], b2: [], idx: [], n: 0 };
  // `at`: b, k (its bough's place and time), hang, born (its own), sway; kind, glow
  o.v = (x, n, c, uv, at, sway = at.sway) => { o.pos.push(...x); o.nor.push(...n); o.col.push(...c); o.uv.push(uv[0], uv[1], at.kind || 0, at.seed || 0); o.b1.push(...at.b, at.k || 0); o.b2.push(...(at.hang || x), at.hang ? at.born || 0 : -1); o.t.push(typeof sway === 'number' ? sway : 1, at.glow || 0); return o.n++; };
  o.done = () => ({ pos: new Float32Array(o.pos), nor: new Float32Array(o.nor), col: new Float32Array(o.col), uv: new Float32Array(o.uv), b1: new Float32Array(o.b1), b2: new Float32Array(o.b2), t: new Float32Array(o.t), idx: new Uint32Array(o.idx), n: o.n });
  return o;
}
function tube(o, pts, thick, col, { sides, sway, b = [0, 0, 0], k = 0, kind = 0, cap = true }) {
  let side = unit(cross(unit(add(pts[1], pts[0], -1)), [0.13, 0.1, 1])), run = 0; const n = pts.length, first = o.n;
  for (let i = 0; i < n; i++) { const w = unit(add(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)], -1)); side = unit(add(side, w, -(side[0] * w[0] + side[1] * w[1] + side[2] * w[2]))); const up = cross(w, side), t = i / (n - 1), r = thick(t); if (i) run += Math.hypot(...add(pts[i], pts[i - 1], -1)); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, m = add(side.map((v) => v * Math.cos(a)), up, Math.sin(a)); o.v(add(pts[i], m, r), m, col, [j / sides, run], { b, k, kind, sway: sway(t) }); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const p = first + i * (sides + 1) + j, q = p + sides + 1; o.idx.push(p, p + 1, q, q, p + 1, q + 1); }
  if (cap) { const e = o.v(add(pts.at(-1), unit(add(pts.at(-1), pts.at(-2), -1)), thick(1) * 0.5), unit(add(pts.at(-1), pts.at(-2), -1)), col, [0.5, run], { b, k, kind, sway: sway(1) }), p = first + (n - 1) * (sides + 1); for (let j = 0; j < sides; j++) o.idx.push(p + j, p + j + 1, e); }
}
// how wide each kind is along its length, so that what is cut away of a card is little
const WIDTH = { 1: (v) => Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04) ** 0.8), 2: (v) => 1 - v * 0.7, 3: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)), 4: (v) => Math.min(1, v * 7 + 0.35) * (1 - v) ** 0.55 * 1.08, 5: (v) => Math.min(1, 0.55 + v * 2) * (1 - v) ** 0.5, 10: (v) => Math.min(1, 0.34 + v * 1.25) * Math.min(1, (1 - v) * 5 + 0.3) };
// a leaf, a petal, a frond or a spray: a strip that bows under its own weight
function blade(o, x, dir, long, wide, { kind, col, droop = 0.4, segs = 2, roll = 0, face = null, b, k, born, sway, out = null, seed = 0, glow = 0 }) {
  let w = [...dir], side = unit(cross(w, face || (Math.abs(w[1]) > 0.93 ? [1, 0, 0.01] : [0, 1, 0]))); if (roll) { const u = cross(side, w); side = unit(add(side.map((v) => v * Math.cos(roll)), u, Math.sin(roll))); }
  const W = WIDTH[kind], first = o.n, at = { b, k, born, sway, hang: x, kind, seed, glow }; let p = [...x];
  for (let i = 0; i <= segs; i++) {
    const v = i / segs, half = wide / 2 * (W ? Math.max(0.12, W(v)) : 1), n0 = cross(side, w), n = out ? unit(add(n0[1] < 0 ? n0.map((q) => -q) : n0, unit(add(p, out, -1)), 1.5)) : n0[1] < 0 && !face ? n0.map((q) => -q) : n0;
    for (const s of [-1, 1]) o.v(add(p, side, s * half), n, col, [s * (W ? half / (wide / 2) : 1), v], at, sway + v * 0.25);
    p = add(p, w, long / segs); if (face) { w = unit(add(w, face, -droop / segs * 0.8)); } else w = unit([w[0], w[1] - droop / segs * Math.hypot(w[0], w[2]) - 0.02, w[2]]);
  }
  for (let i = 0; i < segs; i++) { const a = first + i * 2; o.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
}
function blob(o, c, r, col, seg, at) {
  const first = o.n, rows = Math.max(3, Math.round(seg * 0.7)); for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, e = i / rows * Math.PI, n = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; o.v([c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2]], n, col, [j / seg, i / rows], at); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const p = first + i * (seg + 1) + j, q = p + seg + 1; o.idx.push(p, p + 1, q, q, p + 1, q + 1); }
}
// a mushroom's cap: its crown, its lip, the gills beneath
function dome(o, c, r, high, col, dots, seg, at, R) {
  const rings = [[0, 1], [0.3, 0.95], [0.55, 0.82], [0.76, 0.6], [0.92, 0.3], [1, 0.02], [0.97, -0.08], [0.7, 0.04], [0.35, 0.1], [0.05, 0.1]], first = o.n, gill = col.map((v, i) => mix(v, [0.72, 0.62, 0.48][i], 0.75)), spots = dots ? Array.from({ length: 16 }, () => [R() * TAU, 0.15 + 0.75 * Math.sqrt(R()), 0.06 + 0.07 * R()]) : [];
  const fine = dots ? 3 : 1, rows = []; rings.forEach((q, i) => { rows.push(q); if (i < 5) for (let k = 1; k < fine; k++) rows.push([mix(q[0], rings[i + 1][0], k / fine), mix(q[1], rings[i + 1][1], k / fine)]); }); const S = seg * (dots ? 2 : 1), under = rows.length - 4;
  rows.forEach(([a, y], i) => { const [pa, py] = rows[Math.max(0, i - 1)], [na, ny] = rows[Math.min(rows.length - 1, i + 1)], sl = unit([-(ny - py) * high, (na - pa) * r, 0]); for (let j = 0; j <= S; j++) { const t = j / S * TAU, n = i >= under ? unit([Math.cos(t) * 0.15, -1, Math.sin(t) * 0.15]) : i === 0 ? [0, 1, 0] : [sl[0] * Math.cos(t), Math.max(0.05, sl[1]), sl[0] * Math.sin(t)], x = Math.cos(t) * a, z = Math.sin(t) * a, dot = i < under && spots.some(([sa, sr, s]) => Math.hypot(x - Math.cos(sa) * sr, z - Math.sin(sa) * sr) < s); o.v([c[0] + x * r, c[1] + y * high, c[2] + z * r], n, i >= under ? gill.map((v) => v * (j % 2 ? 0.62 : 1)) : dot ? dots : col.map((v) => v * (0.8 + 0.28 * a)), [j / S, i / rows.length], { ...at, kind: 3 }); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < S; j++) { const p = first + i * (S + 1) + j, q = p + S + 1; o.idx.push(p, p + 1, q, q, p + 1, q + 1); }
}

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** the plant at `g` of its growth (0..1), leaves `full` of what they will be (1; 0 when bare), written into `out` (3 numbers a point) */
export function grownTo(s, g, out, { full = 1, tall = 1 } = {}) {
  const { pos, b1, b2, n } = s, size = Math.max(0.02, g), near = Math.min(1, 0.25 + size * 2.4) / size * full;       // a leaf is soon as big as it will be, whatever the size of what bears it
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = i * 4, k = b1[b + 3], q = k ? ease((g - k * 0.8) / Math.max(0.08, 1 - k * 0.8) * 1.15) : 1; let x = pos[a], y = pos[a + 1], z = pos[a + 2]; const own = b2[b + 3];
    if (own >= 0) { const e = ease((g - own * 0.85) / 0.16) * Math.min(near, k ? 6 : 8); x = b2[b] + (x - b2[b]) * e; y = b2[b + 1] + (y - b2[b + 1]) * e; z = b2[b + 2] + (z - b2[b + 2]) * e; }
    out[a] = size * (b1[b] + (x - b1[b]) * q); out[a + 1] = size * (b1[b + 1] + (y - b1[b + 1]) * q) * tall; out[a + 2] = size * (b1[b + 2] + (z - b1[b + 2]) * q);
  }
  return out;
}
