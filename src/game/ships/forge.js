// ships/forge.js — WHAT A HULL IS PUT TOGETHER FROM. Colin, 24 Dec 2026, with a picture of a low faceted ship under a
// grey sky: "i'm not suggesting you follow closely but as a level of detail to strive for". What that picture has is
// real depth: plates laid over a dark frame with gaps between them, windows set deep in their walls, sharp fins. So the
// ships are made that way: a surface is cut into quads, and each quad becomes a plate with its own gap, thickness, bevel
// and worn edge, or a window down in its frame, or a louvred vent, or bare machinery.
//
// It is all one geometry, drawn at once. Each corner says what it is made of (aSurf: its stuff, how near an edge it is,
// how much of the sky it sees, a number of its own), and hull.js's one material paints it from that.
import * as THREE from 'three';

// what a corner is made of (hull.js reads these)
export const STUFF = { plate: 0, second: 1, trim: 2, frame: 3, glass: 4, lamp: 5, own: 6, panes: 7 };
const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, glass: GLASS, own: OWN } = STUFF;

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// a point of a quad [a, b, c, d] (anticlockwise seen from outside): s along a to b, t along a to d
export const on = (q, s, t) => mix3(mix3(q[0], q[1], s), mix3(q[3], q[2], s), t);
// a part of a quad
export const part = (q, s0, s1, t0, t1) => [on(q, s0, t0), on(q, s1, t0), on(q, s1, t1), on(q, s0, t1)];
export const normalOf = (q) => unit(cross(sub3(q[2], q[0]), sub3(q[3], q[1])));
// the same dice every time: a ship is the same ship whenever it is made
export function dice(seed = 1) { let s = (seed * 48271) % 2147483647 || 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; }

export function createForge({ lite = false, seed = 7, unit: U = 0.1 } = {}) {
  const P = [], N = [], S = [], C = [];
  const rnd = dice(seed);
  let flip = false, tint = [1, 1, 1], own = 0;             // `flip`: the other side of the ship is being made (x turned about)
  const put = (p, n, stuff, edge) => { P.push(flip ? -p[0] : p[0], p[1], p[2]); N.push(flip ? -n[0] : n[0], n[1], n[2]); S.push(stuff, edge, 1, own); C.push(tint[0], tint[1], tint[2]); };
  const tri = (a, b, c, stuff, e = [0, 0, 0], n = null) => {
    const m = n || unit(cross(sub3(b, a), sub3(c, a))), ns = Array.isArray(m[0]) ? m : [m, m, m];
    if (flip) { put(a, ns[0], stuff, e[0]); put(c, ns[2], stuff, e[2]); put(b, ns[1], stuff, e[1]); } else { put(a, ns[0], stuff, e[0]); put(b, ns[1], stuff, e[1]); put(c, ns[2], stuff, e[2]); }
  };
  const quad = (q, stuff = PLATE, e = [0, 0, 0, 0], ns = null) => {
    const n = ns || normalOf(q), at = (i) => (Array.isArray(n[0]) ? n[i] : n);
    tri(q[0], q[1], q[2], stuff, [e[0], e[1], e[2]], [at(0), at(1), at(2)]); tri(q[0], q[2], q[3], stuff, [e[0], e[2], e[3]], [at(0), at(2), at(3)]);
  };
  // a quad set in from its own edges by m metres, its corners cut by c metres, h metres up along its normal: four corners,
  // or eight where they are cut
  const inset = (q, n, m, c, h, cut) => {
    const ls = (len(sub3(q[1], q[0])) + len(sub3(q[2], q[3]))) / 2 || 1, lt = (len(sub3(q[3], q[0])) + len(sub3(q[2], q[1]))) / 2 || 1;
    const ms = Math.min(0.48, m / ls), mt = Math.min(0.48, m / lt), cs = Math.min(0.49 - ms, c / ls), ct = Math.min(0.49 - mt, c / lt);
    const st = cut ? [[ms, mt + ct], [ms + cs, mt], [1 - ms - cs, mt], [1 - ms, mt + ct], [1 - ms, 1 - mt - ct], [1 - ms - cs, 1 - mt], [ms + cs, 1 - mt], [ms, 1 - mt - ct]]
      : [[ms, mt], [1 - ms, mt], [1 - ms, 1 - mt], [ms, 1 - mt]];
    return st.map(([s, t]) => { const p = on(q, s, t); return [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h]; });
  };
  const ring = (a, b, stuff, e0 = 0, e1 = 0) => { for (let i = 0, k = a.length; i < k; i++) { const j = (i + 1) % k; if (len(sub3(a[i], a[j])) < 1e-6 && len(sub3(b[i], b[j])) < 1e-6) continue; quad([a[i], a[j], b[j], b[i]], stuff, [e0, e0, e1, e1]); } };
  const cap = (a, stuff, e = 0, n = null) => { for (let i = 1; i < a.length - 1; i++) tri(a[0], a[i], a[i + 1], stuff, [e, e, e], n); };

  const F = {
    rnd, quad, tri, U,
    // make the same again on the ship's other side
    both(fn) { const was = flip; for (const f of [false, true]) { flip = f; fn(f ? -1 : 1); } flip = was; },
    other(fn) { const was = flip; flip = true; fn(-1); flip = was; },
    tinted(c, fn) { const was = tint; tint = c; fn(); tint = was; },

    // A PLATE over the frame: the frame shows in the gap round it; its sides, its bevel and its face, worn toward the edge
    plate(q, { gap = U * 0.075, rise = U * 0.35, bevel = U * 0.16, wear = U * 0.6, stuff = PLATE, cut = 0, base = true } = {}) {
      const n = normalOf(q); own = rnd();
      if (base) quad(q, FRAME, [0, 0, 0, 0], n);
      const c = !!cut, a0 = inset(q, n, gap, cut, 0, c), a1 = inset(q, n, gap, cut, Math.max(0, rise - bevel), c), a2 = inset(q, n, gap + bevel, cut, rise, c);
      if (!lite && rise > bevel) ring(a0, a1, stuff, 0.15, 0.6);
      ring(lite ? a0 : a1, a2, stuff, 0.9, 1);
      if (lite) cap(a2, stuff, 0.25, n);
      else { const a3 = inset(q, n, gap + bevel + wear, cut, rise, c); ring(a2, a3, stuff, 1, 0); cap(a3, stuff, 0, n); }
    },
    // A WINDOW: a plate with a hole in it, a bright lip, walls going down, and the glass at the bottom
    window(q, { gap = U * 0.075, rise = U * 0.35, bevel = U * 0.14, frame = U * 1.1, depth = U * 0.9, cut = U * 0.9, stuff = PLATE, lip = TRIM, base = true, glass = GLASS } = {}) {
      const n = normalOf(q); own = rnd();
      if (base) ring(q, inset(q, n, gap + bevel, 0, 0, false), FRAME);                // (only round it: what is under it is the hole)
      const a0 = inset(q, n, gap, 0, 0, true), a1 = inset(q, n, gap, 0, rise - bevel, true), a2 = inset(q, n, gap + bevel, 0, rise, true);
      if (!lite) ring(a0, a1, stuff, 0.15, 0.6);
      ring(lite ? a0 : a1, a2, stuff, 0.9, 1);
      const w0 = inset(q, n, gap + frame, cut, rise, true), w1 = inset(q, n, gap + frame + U * 0.12, cut, rise - U * 0.1, true), w2 = inset(q, n, gap + frame + U * 0.3, cut, rise - depth, true);
      ring(a2, w0, stuff, 0.8, 0.5); ring(w0, w1, lip, 1, 0.8); ring(w1, w2, FRAME, 0.4, 0); cap(w2, glass, 0, n);
    },
    // A VENT: a recess with slats across it (along s if `along`)
    vent(q, { gap = U * 0.075, rise = U * 0.35, bevel = U * 0.14, frame = U * 0.5, depth = U * 0.8, slats = 5, along = false, stuff = PLATE, slat = SECOND } = {}) {
      const n = normalOf(q); own = rnd();
      const a0 = inset(q, n, gap, 0, 0, false), a2 = inset(q, n, gap + bevel, 0, rise, false), w0 = inset(q, n, gap + frame, 0, rise, false), w1 = inset(q, n, gap + frame, 0, rise - depth, false);
      ring(q, inset(q, n, gap + bevel, 0, 0, false), FRAME); ring(a0, a2, stuff, 0.6, 1); ring(a2, w0, stuff, 1, 0.4); ring(w0, w1, FRAME, 0.4, 0); cap(w1, FRAME, 0, n);
      const f = along ? [w1[0], w1[3], w1[2], w1[1]] : w1, up = (p, h) => [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], k = lite ? Math.ceil(slats / 2) : slats;
      for (let i = 0; i < k; i++) {
        const t0 = (i + 0.12) / k, t1 = (i + 0.86) / k, l = on(f, 0, t0), r = on(f, 1, t0), l2 = up(on(f, 0, t1), depth * 0.85), r2 = up(on(f, 1, t1), depth * 0.85);
        const s = [l, r, r2, l2], m = normalOf(s), out = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0;
        quad(out ? s : [r, l, l2, r2], slat, [0, 0, 0.7, 0.7]);
      }
    },
    // BARE MACHINERY: the frame with boxes and pipes of many heights on it
    works(q, { many = 9, high = U * 1.1, stuff = FRAME } = {}) {
      quad(q, FRAME); const m = lite ? Math.ceil(many / 3) : many;
      for (let i = 0; i < m; i++) {
        const w = 0.08 + 0.26 * rnd(), h = 0.06 + 0.2 * rnd(), s = rnd() * (1 - w), t = rnd() * (1 - h);
        F.plate(part(q, s, s + w, t, t + h), { gap: 0, rise: high * (0.25 + 0.75 * rnd()), bevel: U * 0.08, wear: U * 0.12, stuff: rnd() < 0.12 ? TRIM : stuff, base: false });
      }
    },
    // A SURFACE CUT INTO PLATES of unequal sizes, as a shipwright would: halved the long way until each is near `size`
    panels(q, { size = U * 6, stuff = PLATE, rise = U * 0.35, vary = 0.35, seconds = 0, bare = 0, cut = 0, each = null, gap = U * 0.075 } = {}) {
      const cutUp = (p) => {
        const ls = (len(sub3(p[1], p[0])) + len(sub3(p[2], p[3]))) / 2, lt = (len(sub3(p[3], p[0])) + len(sub3(p[2], p[1]))) / 2, big = Math.max(ls, lt);
        if (big > size * (lite ? 1.7 : 1.15)) { const k = 0.38 + 0.24 * rnd(); if (ls >= lt) { cutUp(part(p, 0, k, 0, 1)); cutUp(part(p, k, 1, 0, 1)); } else { cutUp(part(p, 0, 1, 0, k)); cutUp(part(p, 0, 1, k, 1)); } return; }
        if (each && each(p, ls, lt)) return;
        if (bare && rnd() < bare) { F.works(p, { many: 6, high: rise }); return; }
        F.plate(p, { gap, rise: rise * (1 - vary * rnd()), stuff: seconds && rnd() < seconds ? SECOND : stuff, cut: cut && rnd() < 0.4 ? cut : 0 });
      };
      cutUp(q);
    },
    // A HULL DRAWN THROUGH ITS SECTIONS: `rows` are lines of points (each the same many), one after another along the ship;
    // what each cell becomes is `cell(q, i, j)`'s to say. A cell is turned to face away from its rows' middle
    loft(rows, cell, { closed = false, from = null } = {}) {
      const m = rows[0].length;
      for (let i = 0; i < rows.length - 1; i++) {
        const all = [...rows[i], ...rows[i + 1]], mid = from ? from(i) : all.reduce((o, p) => [o[0] + p[0] / all.length, o[1] + p[1] / all.length, o[2] + p[2] / all.length], [0, 0, 0]);
        for (let j = 0; j < (closed ? m : m - 1); j++) {
          const k = (j + 1) % m; let q = [rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k]];
          const n = normalOf(q), c = on(q, 0.5, 0.5);
          if (n[0] * (c[0] - mid[0]) + n[1] * (c[1] - mid[1]) + n[2] * (c[2] - mid[2]) < 0) q = [q[1], q[0], q[3], q[2]];
          cell(q, i, j);
        }
      }
    },
    // A FIN, a blade: from its root (leading corner, trailing corner) to its tip, thick at a ridge a third of the way back
    // and sharp at both edges, plated in strips along its length, its leading edge bright
    blade({ root, tip, thick = U, tipThick = U * 0.15, side = [0, 1, 0], ridge = 0.38, strips = 5, stuff = PLATE, under = SECOND, edge = TRIM, rise = U * 0.14, inlay = 0 }) {
      const n = unit(side), off = (p, h) => [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], k = lite ? Math.max(2, strips - 2) : strips;
      const row = (t) => { const a = mix3(root[0], tip[0], t), b = mix3(root[1], tip[1], t), th = (thick + (tipThick - thick) * t) / 2, e = mix3(a, b, 0.07), r = mix3(a, b, ridge); return { a, b, e: [off(e, th * 0.34), off(e, -th * 0.34)], r: [off(r, th), off(r, -th)], aft: off(b, 0) }; };
      const face = (q, up) => { const m = normalOf(q); return (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) * up < 0 ? [q[1], q[0], q[3], q[2]] : q; };
      for (let i = 0; i < k; i++) {
        const A = row(i / k), B = row((i + 1) / k);
        for (const [w, up] of [[0, 1], [1, -1]]) {
          const st = up > 0 ? stuff : under; own = rnd();
          quad(face([A.a, B.a, B.e[w], A.e[w]], up), edge, [1, 1, 0.5, 0.5]);
          F.plate(face([A.e[w], B.e[w], B.r[w], A.r[w]], up), { rise, stuff: inlay && i % 2 ? SECOND : st, gap: U * 0.06, bevel: U * 0.07, wear: U * 0.4 });
          F.plate(face([A.r[w], B.r[w], B.aft, A.aft], up), { rise: rise * 0.7, stuff: st, gap: U * 0.06, bevel: U * 0.07, wear: U * 0.4 });
        }
      }
      const e = row(1); if (len(sub3(e.a, e.b)) > U * 0.2) for (const [w, up] of [[0, 1], [1, -1]]) quad(face([e.a, e.r[w], e.b, e.b], up), edge);
    },
    // a bar from a to b with n sides, r0 thick at a and r1 at b (round if n > 6)
    bar(a, b, r0, r1 = r0, { n = 6, stuff = FRAME, ends = true, edge = 0.4 } = {}) {
      const d = unit(sub3(b, a)), x = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x); own = rnd();
      const at = (p, r, k, off = 0) => { const an = ((k + off) / n) * 2 * Math.PI, c = Math.cos(an), s = Math.sin(an); return { p: [p[0] + (x[0] * c + y[0] * s) * r, p[1] + (x[1] * c + y[1] * s) * r, p[2] + (x[2] * c + y[2] * s) * r], n: [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s] }; };
      for (let k = 0; k < n; k++) {
        const o = n <= 6 ? 0.5 : 0, A = at(a, r0, k, o), B = at(a, r0, k + 1, o), D = at(b, r1, k, o), E = at(b, r1, k + 1, o);
        quad([A.p, B.p, E.p, D.p], stuff, [edge, edge, edge, edge], n > 6 ? [A.n, B.n, E.n, D.n] : null);
        if (ends) { tri(b, D.p, E.p, stuff, [0, 0.6, 0.6]); tri(a, B.p, A.p, stuff, [0, 0.6, 0.6]); }
      }
    },
    // a shape turned about the line through `at` along +Z: its outline [radius, z, stuff?] with z falling (its faces look out)
    turned(line, { at = [0, 0, 0], n = 24, stuff = FRAME, smooth = true, edge = 0.3, arc = [0, 1] } = {}) {
      const k = lite ? Math.max(8, Math.round(n * 0.6)) : n;
      const pt = (r, z, a) => [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a), at[2] + z];
      own = rnd();
      for (let i = 0; i < line.length - 1; i++) {
        const [r0, z0, s0] = line[i], [r1, z1] = line[i + 1], dr = r1 - r0, dz = z1 - z0, l = Math.hypot(dr, dz) || 1, nr = -dz / l, nz = dr / l;
        for (let j = 0; j < k; j++) {
          const a = 2 * Math.PI * (arc[0] + ((arc[1] - arc[0]) * j) / k), b = 2 * Math.PI * (arc[0] + ((arc[1] - arc[0]) * (j + 1)) / k);
          const na = [nr * Math.cos(a), nr * Math.sin(a), nz], nb = [nr * Math.cos(b), nr * Math.sin(b), nz];
          quad([pt(r0, z0, a), pt(r1, z1, a), pt(r1, z1, b), pt(r0, z0, b)], s0 ?? stuff, [edge, edge, edge, edge], smooth ? [na, na, nb, nb] : null);
        }
      }
    },
    // a box between two corners (x, y, z), plated or plain
    box(a, b, { stuff = PLATE, plated = false, rise = U * 0.2, skip = '' } = {}) {
      const [x0, y0, z0] = a, [x1, y1, z1] = b;
      const f = { top: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], bottom: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], left: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
        right: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], fore: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], aft: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] };
      for (const k of Object.keys(f)) { if (skip.includes(k)) continue; own = rnd(); if (plated) F.plate(f[k], { rise, stuff }); else F.plate(f[k], { gap: 0, rise: 0, bevel: 0, wear: U * 0.3, stuff, base: false }); }
      return f;
    },
    // something three.js made, put in (its own normals kept)
    add(g, stuff = OWN, edge = 0) {
      const m = g.index ? g.toNonIndexed() : g, p = m.attributes.position, nn = m.attributes.normal; own = rnd();
      for (let i = 0; i < p.count; i += 3) {
        const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), n = [0, 1, 2].map((k) => [nn.getX(i + k), nn.getY(i + k), nn.getZ(i + k)]);
        tri(v[0], v[1], v[2], stuff, [edge, edge, edge], n);
      }
      if (m !== g) m.dispose(); g.dispose();
    },
    get count() { return P.length / 9; },
    // all of it, as one geometry; `shade` says how much of the sky each corner sees (0: it is not worked out)
    geometry({ shade = 1 } = {}) {
      if (shade) seeSky(P, N, S, shade, lite);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aSurf', new THREE.Float32BufferAttribute(S, 4)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
  return F;
}

// HOW MUCH OF THE SKY EACH CORNER SEES. The ship is written into a coarse grid of what is solid, and from each corner a
// few lines are walked out through it: under a wing, in the crook of a fin, down in a recess it is darker. Done once, when
// the ship is made (some tens of milliseconds), and it is most of what makes the parts sit on one another.
const DIRS = (() => { const out = [], n = 26; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; out.push([r * Math.cos(a), y, r * Math.sin(a)]); } return out; })();
// The same ship is made again at every coming down and every way up: what was worked out for it is kept (the last few of them).
const SEEN = new Map();
export function shapeKey(P, N, strength, lite) { let a = 0x811c9dc5 | 0; for (const l of [P, N]) for (let i = 0; i < l.length; i++) a = Math.imul(a ^ Math.round(l[i] * 8192), 0x01000193) ^ (a >>> 15); return `${P.length},${strength},${!!lite},${a}`; }
function seeSky(P, N, S, strength, lite) {
  const key = shapeKey(P, N, strength, lite), had = SEEN.get(key);
  if (had) { for (let i = 0; i < had.length; i++) S[i * 4 + 2] = had[i]; return; }
  reckonSky(P, N, S, strength, lite); const out = new Float32Array(P.length / 3); for (let i = 0; i < out.length; i++) out[i] = S[i * 4 + 2];
  SEEN.set(key, out); if (SEEN.size > 12) SEEN.delete(SEEN.keys().next().value);
}
function reckonSky(P, N, S, strength, lite) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
  const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), h = big / (lite ? 72 : 120), dim = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 3);
  const grid = new Uint8Array(dim[0] * dim[1] * dim[2]), at = (x, y, z) => { const i = Math.floor((x - lo[0]) / h) + 1, j = Math.floor((y - lo[1]) / h) + 1, k = Math.floor((z - lo[2]) / h) + 1; return i < 0 || j < 0 || k < 0 || i >= dim[0] || j >= dim[1] || k >= dim[2] ? -1 : i + dim[0] * (j + dim[1] * k); };
  for (let i = 0; i < P.length; i += 9) {
    const e1 = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], e2 = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
    const n = Math.min(60, Math.max(1, Math.ceil(Math.max(len(e1), len(e2), len(sub3(e1, e2))) / (h * 0.8))));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
      // a hair inside its own surface, so a plate does not stand in its own light
      const u = a / n, v = b / n, c = at(P[i] + e1[0] * u + e2[0] * v - N[i] * h * 0.5, P[i + 1] + e1[1] * u + e2[1] * v - N[i + 1] * h * 0.5, P[i + 2] + e1[2] * u + e2[2] * v - N[i + 2] * h * 0.5);
      if (c >= 0) grid[c] = 1;
    }
  }
  const known = new Map(), steps = lite ? 7 : 11;
  for (let i = 0, v = 0; i < P.length; i += 3, v += 4) {
    const nx = N[i], ny = N[i + 1], nz = N[i + 2];
    const key = `${Math.round(P[i] / h * 2)},${Math.round(P[i + 1] / h * 2)},${Math.round(P[i + 2] / h * 2)},${Math.round(nx * 3)},${Math.round(ny * 3)},${Math.round(nz * 3)}`;
    let s = known.get(key);
    if (s === undefined) {
      let seen = 0, all = 0;
      for (const d of DIRS) {
        const c = d[0] * nx + d[1] * ny + d[2] * nz; if (c < 0.12) continue;
        all += c; let clear = 1;
        for (let k = 0; k < steps; k++) {
          const r = h * (1.3 + k * (1 + k * 0.12)), g = at(P[i] + nx * h * 0.9 + d[0] * r, P[i + 1] + ny * h * 0.9 + d[1] * r, P[i + 2] + nz * h * 0.9 + d[2] * r);
          if (g < 0) break;
          if (grid[g]) { clear = 0.55 * (k / steps); break; }
        }
        seen += c * clear;
      }
      s = all > 0 ? seen / all : 1; known.set(key, s);
    }
    S[v + 2] = Math.max(0.3, 1 - strength * (1 - s));
  }
}
