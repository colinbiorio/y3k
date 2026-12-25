// physics.js — WHAT HAPPENS TO THINGS. Rigid bodies made of pieces (hull.js), each piece as heavy as its stuff
// (../../build.mjs MATTER): pulled down at 9.81 m/s², held up by the ground and by one another with friction, carried by the
// water with the weight of what they push aside, slowed by it. A body is what is joined; whether a joint holds is asked
// twenty times a second (strain, below) of the forces that are really on it, and one that is asked too much opens.
//
// Fixed steps of 1/120 s. Contacts are solved together, one after another, many times over (sequential impulses, begun
// from the last step's answer), so that what is stacked stands and what leans too far does not. Pure numbers: no page, no three.
import { MATTER } from '../../build.mjs';
import { add, cross, dot, few, inv, len, mm, mul, mv, placed, qmul, qnorm, quatM, solidOf, sub, tmv, touch, tr, unit } from './hull.js';

// what a place does to things: its pull (m/s²), how heavy its air and its water are (kg/m³). Earth's, by its sea; any other place gives its own
export const EARTH = { g: 9.81, air: 1.225, brine: 1025 };
export const STEP = 1 / 120, ROUNDS = 12, SETTLE = 4;
const SLOP = 0.003, GAP = 0.015, SLEEP = { v: 0.035, w: 0.05, t: 0.7 };
const outer = (r, m) => { const d = dot(r, r); return [m * (d - r[0] * r[0]), -m * r[0] * r[1], -m * r[0] * r[2], -m * r[1] * r[0], m * (d - r[1] * r[1]), -m * r[1] * r[2], -m * r[2] * r[0], -m * r[2] * r[1], m * (d - r[2] * r[2])]; };

let uids = 1;
/** a design's pieces, each a solid with its weight, and which are joined to which (they touch, and neither is loose) */
export function assemble(pieces) {
  const list = pieces.map((d) => {
    const s = solidOf(d), M = MATTER[d.of], inner = d.hollow ? Math.max(0, 1 - 2 * d.hollow / s.thin) : 0, full = M.rho * s.v, m = full * (1 - inner ** 3);
    return { uid: uids++, of: d.of, form: d.form, d, hull: s.hull, p: s.p, q: s.q, thin: s.thin, v: s.v, m, I: s.I.map((x) => x * M.rho * (1 - inner ** 5)), loose: !!d.loose, wet: samples(s.hull, s.v) };
  });
  const at = list.map((x) => placed(x.hull, x.p, x.q)), joints = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    if (list[i].loose || list[j].loose) continue;
    const t = touch(at[i], at[j], GAP); if (!t) continue;
    let c = [0, 0, 0]; for (const p of t.points) c = add(c, p.p, 1 / t.points.length);
    const small = Math.min(list[i].thin, list[j].thin); joints.push({ a: i, b: j, c, n: t.n, A: Math.max(t.area, 0.25 * small * small) });
  }
  return { list, joints };
}
// where the water is asked how much of a piece is under it: points through the inside of it, each standing for its share
function samples(h, v) {
  if (h.ball) { const r = h.r * 0.55, o = [[0, 0, 0]]; for (const x of [-r, r]) o.push([x, 0, 0], [0, x, 0], [0, 0, x]); return { at: o, v: v / o.length, half: h.r * 0.5 }; }
  const lo = [0, 1, 2].map((k) => Math.min(...h.verts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...h.verts.map((p) => p[k]))), big = Math.max(...hi.map((x, k) => x - lo[k])), n = hi.map((x, k) => Math.max(2, Math.min(6, Math.round((x - lo[k]) / big * 6)))), o = [];
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) { const p = [i, j, k].map((x, a) => lo[a] + (hi[a] - lo[a]) * (x + 0.5) / n[a]); if (h.faces.every((f) => dot(f.n, p) <= dot(f.n, h.verts[f.i[0]]))) o.push(p); }
  if (!o.length) o.push([0, 0, 0]);
  return { at: o, v: v / o.length, half: Math.min(...hi.map((x, k) => (x - lo[k]) / n[k])) / 2 };
}

// how joined pieces give: the first is held still, and the rest solved exactly (Cholesky, each row from its first number on).
// Asked with a push and a twist for every piece that together come to nothing, it answers how far each has moved and turned.
function stiff(N, J, X) {
  const M = 6 * (N - 1), from = new Int32Array(M), rows = []; for (let i = 0; i < M; i++) from[i] = i - (i % 6);
  for (const { a, b } of J) { const hi = Math.max(a, b) - 1, lo = Math.min(a, b) - 1; if (lo >= 0) for (let q = 0; q < 6; q++) from[hi * 6 + q] = Math.min(from[hi * 6 + q], lo * 6); }
  for (let i = 0; i < M; i++) rows.push(new Float64Array(i - from[i] + 1));
  const S = ([x, y, z]) => [0, -z, y, z, 0, -x, -y, x, 0], put6 = (p, q, m) => { if (p < 0 || q < 0) return; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const r = p * 6 + i, c = q * 6 + j; if (c <= r) rows[r][c - from[r]] += m[i * 6 + j]; } };
  J.forEach(({ a, b, A }, k) => {
    // a joint's give: what one side moves at it less the other. B = [I, -S(r)] for each side, and B' B with the bending
    const block = (r1, r2, sign) => { const m = new Array(36).fill(0), s1 = S(r1), s2 = S(r2), ss = mm(tr(s1), s2); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { m[i * 6 + j] = i === j ? sign * A : 0; m[i * 6 + 3 + j] = -sign * A * s2[i * 3 + j]; m[(i + 3) * 6 + j] = -sign * A * s1[j * 3 + i]; m[(i + 3) * 6 + 3 + j] = sign * A * (ss[i * 3 + j] + (i === j ? X[k].kr : 0)); } return m; };
    const { ra, rb } = X[k]; put6(a - 1, a - 1, block(ra, ra, 1)); put6(b - 1, b - 1, block(rb, rb, 1)); if (a > b) put6(a - 1, b - 1, block(ra, rb, -1)); else put6(b - 1, a - 1, block(rb, ra, -1));
  });
  for (let i = 0; i < M; i++) { const r = rows[i], fi = from[i]; for (let j = fi; j <= i; j++) { const c = rows[j], fj = from[j]; let v = r[j - fi]; for (let k = Math.max(fi, fj); k < j; k++) v -= r[k - fi] * c[k - fj]; r[j - fi] = j === i ? Math.sqrt(Math.max(v, 1e-12)) : v / c[j - fj]; } }
  return (f) => { const u = new Float64Array(6 * N); for (let i = 0; i < M; i++) { let v = f[i + 6]; const r = rows[i], fi = from[i]; for (let k = fi; k < i; k++) v -= r[k - fi] * u[k + 6]; u[i + 6] = v / r[i - fi]; } for (let i = M - 1; i >= 0; i--) { const r = rows[i], fi = from[i], v = u[i + 6] /= r[i - fi]; for (let k = fi; k < i; k++) u[k + 6] -= r[k - fi] * v; } return u; };
}

let ids = 1;
/** a body of joined pieces, set down at `p`, turned `q` (the design's own middle is put there) */
export function bodyOf(list, joints, p = [0, 0, 0], q = [0, 0, 0, 1], v = [0, 0, 0], w = [0, 0, 0]) {
  let m = 0, c = [0, 0, 0]; for (const x of list) { m += x.m; c = add(c, x.p, x.m); } c = mul(c, 1 / m);
  let I = new Array(9).fill(0); const parts = list.map((x) => { const r = sub(x.p, c), R = quatM(x.q), J = mm(mm(R, x.I), tr(R)), o = outer(r, x.m); I = I.map((k, i) => k + J[i] + o[i]); return { ...x, p: r, p0: x.p, J }; });
  const R = quatM(q), b = { id: ids++, parts, joints: joints.map((j) => ({ ...j, c: sub(j.c, c), c0: j.c })), m, im: 1 / m, I, iI: inv(I), p: add(p, mv(R, c)), q: [...q], v: [...v], w: [...w], still: 0, asleep: false, at: parts.map(() => ({})), f: [], t: [], n: 0, K: null, wetness: 0, came: c };
  b.r = Math.max(...parts.map((x) => len(x.p) + x.hull.r)); b.face = parts.reduce((n, x) => n + x.v ** (2 / 3), 0); b.vol = parts.reduce((n, x) => n + x.v, 0); b.side = b.vol ** (2 / 3); put(b); return b;
}
/** the bodies a design falls into: what is joined moves as one */
export function bodiesOf(list, joints, p, q, v, w) {
  const of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; };
  for (const j of joints) of[root(j.a)] = root(j.b);
  const groups = new Map(); list.forEach((_, i) => { const r = root(i); groups.has(r) ? groups.get(r).push(i) : groups.set(r, [i]); });
  return [...groups.values()].map((g) => bodyOf(g.map((i) => list[i]), joints.filter((j) => g.includes(j.a)).map((j) => ({ ...j, a: g.indexOf(j.a), b: g.indexOf(j.b) })), p, q, v, w));
}
/** where the design's own middle is now */
export const originOf = (b) => sub(b.p, mv(b.R, b.came));
function put(b) {
  b.R = quatM(b.q); b.lo = Infinity; b.hi = -Infinity;
  b.parts.forEach((x, i) => { const o = placed(x.hull, add(b.p, mv(b.R, x.p)), qmul(b.q, x.q), b.at[i]); if (o.lo < b.lo) b.lo = o.lo; if (o.hi > b.hi) b.hi = o.hi; });
  b.W = mm(mm(b.R, b.iI), tr(b.R));
}
export const speedAt = (b, x) => add(b.v, cross(b.w, sub(x, b.p)));
export const wake = (b) => { b.asleep = false; b.still = 0; };
/** a push (N·s) at a place in the world, on one of its pieces */
export function push(b, i, x, J) { wake(b); b.v = add(b.v, J, b.im); b.w = add(b.w, mv(b.W, cross(sub(x, b.p), J))); feel(b, i, x, mul(J, 1 / STEP)); }
// what each piece is asked to bear, kept for the strain: a force at a place
function feel(b, i, x, F) { (b.f[i] ||= [0, 0, 0]); (b.t[i] ||= [0, 0, 0]); const t = cross(sub(x, b.p), F); for (let k = 0; k < 3; k++) { b.f[i][k] += F[k]; b.t[i][k] += t[k]; } }

/** `floor(x, z)`: how high the ground is; `sea`: how high the water stands, or null; `rub`: the ground's friction */
export function createPhysics({ floor = () => 0, sea = null, rub = 0.75, most = 480, here = EARTH } = {}) {
  const { g: G, air: AIR, brine: SEA } = { ...EARTH, ...here };
  const P = { bodies: [], events: [], floor, sea, rub, broke: 0 }; let kept = new Map(), left = 0, ticks = 0;
  P.add = (list, joints, p, q) => { const made = bodiesOf(list, joints, p, q); P.bodies.push(...made); return made; };
  P.remove = (gone) => { for (const b of P.bodies) if (!gone.includes(b) && gone.some((g) => len(sub(g.p, b.p)) < g.r + b.r + 0.2)) wake(b); P.bodies = P.bodies.filter((b) => !gone.includes(b)); };
  P.pieces = () => P.bodies.reduce((n, b) => n + b.parts.length, 0); P.room = (n) => P.pieces() + n <= most;

  function contacts(h) {
    const out = [], was = kept; kept = new Map();
    const meet = (a, ia, b, ib, t, mu, e) => {
      const key = a.id + ':' + ia + '|' + (b ? b.id + ':' + ib : 'g'), old = was.get(key), c = { a, ia, b, ib, n: t.n, mu, pts: [] };
      const x = Math.abs(t.n[0]) < 0.6 ? [1, 0, 0] : [0, 0, 1], t1 = unit(cross(t.n, x)), t2 = cross(t.n, t1); c.t = [t1, t2];
      for (const q of t.points) {
        const ra = sub(q.p, a.p), rb = b ? sub(q.p, b.p) : null, K = (d) => { const ca = cross(ra, d); let k = a.im + dot(ca, mv(a.W, ca)); if (b) { const cb = cross(rb, d); k += b.im + dot(cb, mv(b.W, cb)); } return 1 / k; };
        let vr = speedAt(a, q.p); if (b) vr = sub(vr, speedAt(b, q.p)); const into = dot(vr, t.n);
        const s = { p: q.p, ra, rb, s: q.s, kn: K(t.n), k1: K(t1), k2: K(t2), jn: 0, j1: 0, j2: 0, up: into > 0.8 ? e * into : 0, hard: into };
        const o = old?.pts.find((k) => len(sub(k.p, q.p)) < 0.03); if (o && dot(old.n, t.n) > 0.95) { s.jn = o.jn; const f = add(mul(old.t[0], o.j1), old.t[1], o.j2); s.j1 = dot(f, t1); s.j2 = dot(f, t2); }
        c.pts.push(s);
      }
      kept.set(key, c); out.push(c);
    };
    const L = P.bodies;
    for (const a of L) {
      if (a.asleep) continue;
      const top = P.floor(a.p[0], a.p[2]), reach = a.r * 1.6;           // land that rises past its side within its own width is asked for corner by corner
      if (a.lo < top + reach) a.parts.forEach((x, i) => {
        const o = a.at[i], pts = [], g = (q, r) => { const y = P.floor(q[0], q[2]); if (q[1] - r > y + GAP) return; const e = 0.12, n = unit([P.floor(q[0] - e, q[2]) - P.floor(q[0] + e, q[2]), 2 * e, P.floor(q[0], q[2] - e) - P.floor(q[0], q[2] + e)]), s = (q[1] - y) * n[1] - r; if (s < GAP) pts.push({ p: add(q, n, -r - s / 2), s, n }); };
        if (x.hull.ball) g(o.p, x.hull.r); else for (const q of o.v) g(q, 0);
        if (!pts.length) return; let n = [0, 0, 0]; for (const q of pts) n = add(n, q.n); n = unit(n);
        meet(a, i, null, 0, { n: mul(n, -1), points: few(pts, n) }, Math.sqrt(MATTER[x.of].rub * P.rub), MATTER[x.of].spring * 0.3);
      });
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.asleep && b.asleep) continue;
      const D = sub(a.p, b.p), R = a.r + b.r + GAP; if (dot(D, D) > R * R || a.lo > b.hi + GAP || b.lo > a.hi + GAP) continue;
      for (let x = 0; x < a.parts.length; x++) {
        const o = a.at[x], d = sub(o.p, b.p), k = o.r + b.r + GAP; if (dot(d, d) > k * k) continue;
        for (let y = 0; y < b.parts.length; y++) {
          const t = touch(o, b.at[y], GAP); if (!t) continue;
          const key = laps.size && lapOf(a.parts[x], b.parts[y]), lap = key && laps.get(key); if (lap) { const now = Math.min(lap, Math.max(0, ...t.points.map((q) => -q.s))); if (now > 0) laps.set(key, now); else laps.delete(key); for (const q of t.points) q.s += now; }
          if (a.asleep && (len(b.v) > 0.15 || len(b.w) > 0.2)) wake(a); if (b.asleep && (len(a.v) > 0.15 || len(a.w) > 0.2)) wake(b);
          const A = MATTER[a.parts[x].of], B = MATTER[b.parts[y].of]; meet(a, x, b, y, t, Math.sqrt(A.rub * B.rub), Math.min(A.spring, B.spring));
        }
      }
    }
    return out;
  }
  const hit = (c, s, d, j) => { const a = c.a, b = c.b, J = mul(d, j); if (!a.asleep) { a.v = add(a.v, J, -a.im); a.w = sub(a.w, mv(a.W, cross(s.ra, J))); } if (b && !b.asleep) { b.v = add(b.v, J, b.im); b.w = add(b.w, mv(b.W, cross(s.rb, J))); } };
  function solve(list, h, lean) {
    for (const c of list) for (const s of c.pts) {
      // n goes from a into what it touches: they near one another while this is more than 0
      let v = c.a.asleep ? [0, 0, 0] : add(c.a.v, cross(c.a.w, s.ra)); if (c.b && !c.b.asleep) v = sub(v, add(c.b.v, cross(c.b.w, s.rb)));
      const most = c.mu * s.jn; let j1 = s.j1 + dot(v, c.t[0]) * s.k1, j2 = s.j2 + dot(v, c.t[1]) * s.k2; const l = Math.hypot(j1, j2); if (l > most) { j1 *= most / l; j2 *= most / l; }
      const f = add(mul(c.t[0], j1 - s.j1), c.t[1], j2 - s.j2); s.j1 = j1; s.j2 = j2; hit(c, s, f, 1);
      v = c.a.asleep ? [0, 0, 0] : add(c.a.v, cross(c.a.w, s.ra)); if (c.b && !c.b.asleep) v = sub(v, add(c.b.v, cross(c.b.w, s.rb)));
      const want = s.s > 0 ? s.s / h : lean ? -Math.min(1.5, Math.max(0, -s.s - SLOP) * 0.2 / h) : 0, jn = Math.max(0, s.jn + (dot(v, c.n) - Math.max(want, -9) + (lean ? s.up : s.up)) * s.kn);
      const d = jn - s.jn; s.jn = jn; if (d) hit(c, s, c.n, d);
    }
  }
  function water(b, h) {
    b.wetness = 0; if (P.sea === null || b.lo > P.sea) return;
    let under = 0;
    b.parts.forEach((x, i) => {
      const o = b.at[i], W = x.wet; let F = [0, 0, 0], T = [0, 0, 0], sub_ = 0;
      const side = b.side * x.v / b.vol / W.at.length;
      for (const q of W.at) {
        const p = add(o.p, mv(o.m, q)), f = Math.min(1, Math.max(0, (P.sea - p[1]) / (2 * W.half) + 0.5)); if (!f) continue;
        const v = speedAt(b, p), s = len(v), k = SEA * f * 0.22 * side * s, up = SEA * f * W.v * 1.6;       // it pushes back as the square of the speed; bobbing, it carries the water under it with it, and slows
        const J = [-v[0] * (k + up * 0.03), SEA * G * W.v * f - v[1] * (k * 3 + up), -v[2] * (k + up * 0.03)]; F = add(F, J); T = add(T, cross(sub(p, b.p), J)); sub_ += f;
      }
      if (!sub_) return; under += sub_ / W.at.length * x.v;
      b.v = add(b.v, F, b.im * h); b.w = add(b.w, mv(b.W, T), h); (b.f[i] ||= [0, 0, 0]); (b.t[i] ||= [0, 0, 0]); b.f[i] = add(b.f[i], F); b.t[i] = add(b.t[i], T);
    });
    b.wetness = under / b.parts.reduce((n, x) => n + x.v, 0);
  }
  function once(h) {
    for (const b of P.bodies) if (!b.asleep) {
      b.v[1] -= G * h; b.w = mul(b.w, 1 - 0.05 * h); b.parts.forEach((x, i) => feel(b, i, b.at[i].p, [0, -x.m * G, 0]));
      if (P.sea !== null) water(b, h);
      if (AIR) { const s = len(b.v), k = Math.min(0.5, 0.5 * AIR * b.face * s * h * b.im); if (s > 0.5) b.v = mul(b.v, 1 - k); }      // the air, on the side it shows
    }
    const list = contacts(h);
    for (const c of list) for (const s of c.pts) if (s.jn) hit(c, s, add(add(mul(c.n, s.jn), c.t[0], s.j1), c.t[1], s.j2), 1);
    for (let i = 0; i < ROUNDS; i++) solve(list, h, true);
    for (const b of P.bodies) if (!b.asleep) {
      const s = len(b.v), t = len(b.w); if (!(s < 60)) b.v = s > 60 ? mul(b.v, 60 / s) : [0, 0, 0]; if (!(t < 30)) b.w = t > 30 ? mul(b.w, 30 / t) : [0, 0, 0];
      b.p = add(b.p, b.v, h); const [x, y, z] = b.w, d = qmul([x, y, z, 0], b.q); b.q = qnorm(b.q.map((k, i) => k + d[i] * h / 2)); put(b);
    }
    for (let i = 0; i < SETTLE; i++) solve(list, h, false);
    // what each touch asked of each piece, and how hard they met
    const stands = new Map();
    for (const c of list) {
      const eased = !c.b && c.a.joints.length > 0; if (eased) { let l = stands.get(c.a); if (!l) stands.set(c.a, l = []); let wide = 0.01; for (const s of c.pts) wide = Math.max(wide, len(sub(s.p, c.pts[0].p))); const w = wide * wide / c.pts.length; for (const s of c.pts) l.push({ w, i: c.ia, p: s.p, n: c.n, f: s.jn / h, r: mul(add(mul(c.t[0], s.j1), c.t[1], s.j2), 1 / h) }); }
      let J = 0, H = 0; for (const s of c.pts) { const F = mul(add(add(mul(c.n, s.jn), c.t[0], s.j1), c.t[1], s.j2), 1 / h); if (!c.a.asleep && !eased) feel(c.a, c.ia, s.p, mul(F, -1)); if (c.b && !c.b.asleep) feel(c.b, c.ib, s.p, F); J += s.jn; H = Math.max(H, s.hard); }
      if (H > 0.6 && J > 0) P.events.push({ type: 'knock', at: [...c.pts[0].p], hard: H, m: c.b ? Math.min(c.a.m, c.b.m) : c.a.m, of: [c.a.parts[c.ia].of, c.b ? c.b.parts[c.ib].of : null] });
    }
    for (const [b, l] of stands) { ease(l); for (const s of l) feel(b, s.i, s.p, mul(add(s.r, s.n, s.f), -1)); }
    for (const b of [...P.bodies]) if (!b.asleep) { b.n += 1; if (b.n >= 6) { if (b.joints.length && !(b.set > 0)) strain(b); b.set = (b.set || 0) - 6 * h; b.f = []; b.t = []; b.n = 0; } }
    rest(list, h);
  }
  // a heap sleeps when all of it has been still for a while
  function rest(list, h) {
    const of = new Map(P.bodies.map((b) => [b, b])), root = (b) => { while (of.get(b) !== b) b = of.get(b); return b; };
    for (const c of list) if (c.b) of.set(root(c.a), root(c.b));
    const least = new Map(); for (const b of P.bodies) { if (b.asleep) continue; b.still = len(b.v) < SLEEP.v && len(b.w) < SLEEP.w ? b.still + h : 0; const r = root(b); least.set(r, Math.min(least.get(r) ?? Infinity, b.still)); }
    for (const b of P.bodies) if (!b.asleep && least.get(root(b)) > SLEEP.t && b.wetness === 0) { b.asleep = true; b.K = null; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
  }
  // pieces of one thing that were drawn into one another, as builders' notches are, and are not joined (any more): they are let
  // lie as deep as they do, and no deeper
  const laps = new Map(), lapOf = (x, y) => (x.uid < y.uid ? x.uid + ':' + y.uid : y.uid + ':' + x.uid);
  P.lap = (bs) => { for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j]; if (len(sub(a.p, b.p)) > a.r + b.r) continue; a.at.forEach((o, x) => b.at.forEach((k, y) => { if (o.lo > k.hi || k.lo > o.hi) return; const t = touch(o, k, 0), d = t ? Math.max(0, ...t.points.map((q) => -q.s)) : 0; if (d > 0.002) laps.set(lapOf(a.parts[x], b.parts[y]), d); })); } };
  // what stands on many feet: a stiff thing's weight could be shared among them in endless ways, and the solver finds any one
  // of them, three stones of forty carrying it all. The ground gives a little, so they share it: evenly, but for the lean, a wide foot more
  // than a thin one
  function ease(l) {
    let on = l.filter((s) => s.f >= 0); if (on.length < 4) return; let S = 0, x = 0, z = 0; for (const s of l) S += s.f; if (!(S > 0)) return;
    for (const s of l) { x += s.p[0] / l.length; z += s.p[2] / l.length; } let mx = 0, mz = 0, far = 0; for (const s of l) { mx += s.f * (s.p[0] - x); mz += s.f * (s.p[2] - z); far = Math.max(far, (s.p[0] - x) ** 2 + (s.p[2] - z) ** 2); }
    for (let k = 0; k < 8 && on.length > 2; k++) {
      const m = new Array(9).fill(0); for (const s of on) { const v = [1, s.p[0] - x, s.p[2] - z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] += s.w * v[i] * v[j]; } const e = m[0] * (far * 1e-6 + 1e-9); m[4] += e; m[8] += e;
      const c = mv(inv(m), [S, mx, mz]), of = on.map((s) => s.w * (c[0] + c[1] * (s.p[0] - x) + c[2] * (s.p[2] - z))); if (!of.every(Number.isFinite)) return;
      if (of.every((v) => v >= 0)) { for (const s of l) s.f = 0; on.forEach((s, i) => { s.f = of[i]; }); rubs(l, S); return; } on = on.filter((_, i) => of[i] > 0);
    }
  }
  // and what holds it from sliding, likewise: by the weight on each, and round their middle for what would turn it
  function rubs(l, S) {
    let F = [0, 0, 0], x = 0, z = 0, T = 0, I = 1e-9; for (const s of l) { F = add(F, s.r); x += s.f * s.p[0] / S; z += s.f * s.p[2] / S; }
    for (const s of l) { const a = s.p[0] - x, c = s.p[2] - z; T += c * s.r[0] - a * s.r[2]; I += s.f * (a * a + c * c); }
    for (const s of l) { const k = s.f / S, t = T * s.f / I; s.r = [F[0] * k + t * (s.p[2] - z), F[1] * k, F[2] * k - t * (s.p[0] - x)]; }
  }
  // WHETHER ITS JOINTS HOLD. The pieces are stiff and the joints give a little, each by its width: which way the whole has to
  // give for the forces really on it is one set of equations, and says what every joint bears, however many ways round there
  // are. The equations are worked out once (stiff, below) and kept until a joint opens or it sleeps. More than its stuff holds, in pull and bending or in shear, and the worst of them opens.
  function strain(b) {
    const N = b.parts.length, R = b.R, f = new Float64Array(6 * N), n = b.n; let F = [0, 0, 0], T = [0, 0, 0];
    for (let i = 0; i < N; i++) { b.f[i] = b.f[i] ? mul(b.f[i], 1 / n) : [0, 0, 0]; b.t[i] = b.t[i] ? mul(b.t[i], 1 / n) : [0, 0, 0]; F = add(F, b.f[i]); T = add(T, b.t[i]); }
    const a = tmv(R, mul(F, b.im)), w = tmv(R, b.w), al = mv(b.iI, sub(tmv(R, T), cross(w, mv(b.I, w))));
    for (let i = 0; i < N; i++) {
      const x = b.parts[i], fi = tmv(R, b.f[i]), ti = sub(tmv(R, b.t[i]), cross(x.p, fi)), ai = add(add(a, cross(al, x.p)), cross(w, cross(w, x.p)));      // about the piece's own middle, less what it takes to move it as it is moved
      const fo = add(fi, ai, -x.m), to = sub(ti, add(mv(x.J, al), cross(w, mv(x.J, w)))); for (let k = 0; k < 3; k++) { f[i * 6 + k] = fo[k]; f[i * 6 + 3 + k] = to[k]; }
    }
    const J = b.joints, X = J.map((j) => ({ ra: sub(j.c, b.parts[j.a].p), rb: sub(j.c, b.parts[j.b].p), kr: j.A / 12 }));
    const load = (u, k) => { const { ra, rb, kr } = X[k], { a, b: c, A } = J[k], ua = a * 6, ub = c * 6, da = add([u[ua], u[ua + 1], u[ua + 2]], cross([u[ua + 3], u[ua + 4], u[ua + 5]], ra)), db = add([u[ub], u[ub + 1], u[ub + 2]], cross([u[ub + 3], u[ub + 4], u[ub + 5]], rb)); return [mul(sub(db, da), A), mul([u[ub + 3] - u[ua + 3], u[ub + 4] - u[ua + 4], u[ub + 5] - u[ua + 5]], A * kr)]; };
    b.K ||= stiff(N, J, X); const u = b.K(f);
    let worst = 1, bad = -1; b.load = 0;
    J.forEach((j, k) => {
      const [Q, M] = load(u, k), pull = dot(Q, j.n), shear = len(sub(Q, mul(j.n, pull))), hold = 1e6 * Math.min(MATTER[b.parts[j.a].of].hold, MATTER[b.parts[j.b].of].hold);
      const s = Math.max((pull / j.A + len(M) * 6 / j.A ** 1.5) / hold, 1.5 * shear / j.A / hold); j.load = s; if (s > b.load) b.load = s; if (s > worst) { worst = s; bad = k; }
    });
    if (bad >= 0) part(b, bad);
  }
  function part(b, k) {
    const j = b.joints[k], at = add(b.p, mv(b.R, j.c)); P.broke += 1; P.events.push({ type: 'broke', at, of: [b.parts[j.a].of, b.parts[j.b].of], load: j.load }); b.joints.splice(k, 1); b.K = null;
    const made = bodiesOf(b.parts.map((x) => ({ ...x, p: x.p0 })), b.joints.map((x) => ({ ...x, c: x.c0 })), originOf(b), b.q, b.v, b.w); if (made.length < 2) return;
    for (const m of made) { m.v = speedAt(b, m.p); m.thing = b.thing; }
    P.bodies.splice(P.bodies.indexOf(b), 1, ...made); P.lap(made); P.events.push({ type: 'parted', from: b, into: made });
  }
  /** time passes; `each(h)` is asked before every step (a person's weight is put on there) */
  P.here = { g: G, air: AIR, brine: SEA };
  P.step = (dt, each = null) => { left = Math.min(left + dt, 0.05); while (left >= STEP) { left -= STEP; ticks += 1; each?.(STEP); if (P.bodies.some((b) => !b.asleep)) once(STEP); } };
  P.shift = (dx, dy, dz) => { for (const b of P.bodies) { b.p = [b.p[0] - dx, b.p[1] - dy, b.p[2] - dz]; put(b); } kept = new Map(); };
  return P;
}
