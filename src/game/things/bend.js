// bend.js — A LENGTH OF SOMETHING GIVES. A piece four times as long as it is thick is a beam: what lies on it, what holds it
// and its own weight bend it, by how stiff its stuff is and how thick it is (Euler and Bernoulli's), and where that asks more of
// it than its stuff bears in bending (../../build.mjs MATTER `bends`) it snaps there, in two. The solid stays straight for the
// touches; how far each place of it is moved is kept beside it, for the eye and for the foot. Pure numbers.
import { MATTER } from '../../build.mjs';
import { add, cross, dot, len, mul, quatM, sub } from './hull.js';

export const AT = 11, SLIM = 4; const N = AT - 1, nil = () => Array.from({ length: AT }, () => [0, 0, 0]);
/** what is needed to bend a piece, or null when it is too stout, or hangs like cloth. `R`: how it lies in its body */
export function slimOf(x) {
  const M = MATTER[x.of], d = x.d; if (!M.stiff || x.hull.ball || d.form === 'wedge') return null;
  let a = 1, w; if (d.form === 'pole') { const l = Math.hypot(d.n[3] - d.n[0], d.n[4] - d.n[1], d.n[5] - d.n[2]); w = [2 * d.n[6], l, 2 * d.n[6]]; } else w = d.form === 'beam' ? [d.n[6], Math.hypot(d.n[3] - d.n[0], d.n[4] - d.n[1], d.n[5] - d.n[2]), d.n[7]] : d.n.slice(3, 6);
  if (d.form === 'box') a = w.indexOf(Math.max(...w)); const [p, q] = [0, 1, 2].filter((k) => k !== a), L = w[a]; if (L < SLIM * Math.min(w[p], w[q])) return null;
  const R = quatM(x.q), col = (k) => [R[k], R[3 + k], R[6 + k]], off = a === 1 ? x.hull.off?.[1] || 0 : 0;
  // its weight lies along it as it is thick there: a horn's point weighs next to nothing
  const wide = Array.from({ length: AT }, (_, k) => (d.form === 'pole' ? (d.n[6] + (d.n[7] - d.n[6]) * k / N) ** 2 : 1) * (k && k < N ? 1 : 0.5)), all = wide.reduce((n, v) => n + v, 0), share = wide.map((v) => v / all);
  return { share, a, L, lo: -L / 2 - off, u: col(a), p: col(p), q: col(q), wp: w[p], wq: w[q], F: nil(), M: nil(), used: false, w: nil(), v: nil(), want: nil(), most: 0, over: 0, big: 0, on: [] };
}
const place = (S, s) => Math.max(0, Math.min(N, (s - S.lo) / S.L * N));
function put(S, to, s, F) { const k = place(S, s), i = Math.min(N - 1, Math.floor(k)), f = k - i; for (let c = 0; c < 3; c++) { to[i][c] += F[c] * (1 - f); to[i + 1][c] += F[c] * f; } }
/** a force on it, spread evenly between two places along it */
export function lay(S, s0, s1, F, to = S.F) { if (Math.abs(s1 - s0) < 0.02) { put(S, to, (s0 + s1) / 2, F); return; } const f = mul(F, 0.2); for (let k = 0; k < 5; k++) put(S, to, s0 + (s1 - s0) * (k + 0.5) / 5, f); }
/** where along it a place is; `r`: from the piece's middle, in its body */
export const along = (S, r) => dot(r, S.u);

// how thick it is at a place along it: { [bending toward p], [toward q] }: second moments of area, and how far its skin is
function cut(x, S, t) {
  const k = 1 - x.burnt, h = x.d.hollow || 0;
  if (x.d.form === 'pole') { const r = Math.max(1e-3, Math.max(x.d.n[6] + (x.d.n[7] - x.d.n[6]) * t, 0.3 * Math.max(x.d.n[6], x.d.n[7])) * k), i = h ? Math.max(0, r - h) : 0, I = Math.PI / 4 * (r ** 4 - i ** 4); return [I, r, I, r]; }
  const p = S.wp * k, q = S.wq * k, a = h ? Math.max(0, p - 2 * h) : 0, b = h ? Math.max(0, q - 2 * h) : 0; return [(q * p ** 3 - b * a ** 3) / 12, p / 2, (p * q ** 3 - a * b ** 3) / 12, q / 2];
}
/** how it is bent by what is laid on it (forces and turnings at its places, in its body): fills `want`, and answers { ask, at }: the most that is asked of its stuff, and where */
export function bent(x, S, up) {
  const M = MATTER[x.of], ds = S.L / N, th = nil(), w = nil(); let ask = 0, at = 0;
  for (let k = 0; k < N; k++) {
    let T = [0, 0, 0]; for (let i = 0; i < AT; i++) { const s = (i - k - 0.5) * ds, m = add(cross(mul(S.u, s), S.F[i]), S.M[i]); T = add(T, m, i > k ? 0.5 : -0.5); }
    const [Ip, cp, Iq, cq] = cut(x, S, (k + 0.5) / N), mp = dot(T, S.q), mq = dot(T, S.p), E = M.stiff * 1e9;             // a turning about q bends it toward p
    const s = x.d.form === 'pole' ? Math.hypot(mp, mq) * cp / Ip : Math.abs(mp) * cp / Ip + Math.abs(mq) * cq / Iq, r = s / (M.bends * 1e6); if (r > ask) { ask = r; at = (k + 0.5) / N; }
    th[k + 1] = add(add(th[k], S.q, mp / (E * Ip) * ds), S.p, mq / (E * Iq) * ds); w[k + 1] = add(w[k], cross(mul(add(th[k], th[k + 1]), 0.5), S.u), ds);
  }
  // what holds it up stays where it is, and the rest is moved from there
  let held = S.on.filter((o) => dot(o.F, up) > 0); if (!held.length) held = S.on; if (held.length) {
    const F = Math.max(...held.map((o) => len(o.F))); held = held.filter((o) => len(o.F) > F * 0.08); const a = Math.min(...held.map((o) => place(S, o.s0))), b = Math.max(...held.map((o) => place(S, o.s1))), get = (l, k) => { const i = Math.min(N - 1, Math.floor(k)); return add(mul(l[i], 1 - k + i), l[i + 1], k - i); }, wa = get(w, a);
    const tilt = b - a > 1.2 ? mul(sub(get(w, b), wa), 1 / (b - a)) : mul(cross(get(th, a), S.u), ds); for (let k = 0; k < AT; k++) w[k] = sub(sub(w[k], wa), mul(tilt, k - a));
  }
  const cap = S.L * 0.2; S.most = 0; for (let k = 0; k < AT; k++) { const l = len(w[k]); if (l > cap) w[k] = mul(w[k], cap / l); S.want[k] = w[k]; S.most = Math.max(S.most, Math.min(l, cap)); }
  return { ask, at };
}
/** it goes to where it is bent to, and past it, and back: as fast as so much give swings under its load. True while it is seen to move */
export function swing(S, dt, g) {
  const f = Math.max(7, Math.min(40, Math.sqrt(g / Math.max(1e-4, S.most)))), n = Math.ceil(dt * f * 3), h = dt / n; let moved = 0, big = 0;
  for (let k = 0; k < AT; k++) { const w = S.w[k], v = S.v[k], t = S.want[k]; for (let c = 0; c < 3; c++) { const was = w[c]; for (let i = 0; i < n; i++) { v[c] += ((t[c] - w[c]) * f * f - v[c] * 0.3 * f) * h; w[c] += v[c] * h; } moved = Math.max(moved, Math.abs(w[c] - was)); big = Math.max(big, Math.abs(w[c])); } }
  S.big = big; return moved > 1e-5;
}
/** how far the place at `r` (from the piece's middle, in its body) is moved, in its body */
export function gives(S, r) { const k = place(S, along(S, r)), i = Math.min(N - 1, Math.floor(k)); return add(mul(S.w[i], 1 - k + i), S.w[i + 1], k - i); }
/** a design's piece cut in two at `t` of its length */
export function halves(d, S, x, t) {
  const n = d.n, r3 = (v) => Math.round(v * 1e3) / 1e3, { lit, ...of } = d;
  if (d.form === 'box') { const R = quatM(x.q), e = [R[S.a], R[3 + S.a], R[6 + S.a]], one = (a, b) => { const m = [...n], c = ((a + b) / 2 - 0.5) * S.L; for (let k = 0; k < 3; k++) m[k] = r3(n[k] + e[k] * c); m[3 + S.a] = r3((b - a) * S.L); return { ...of, n: m }; }; return [one(0, t), one(t, 1)]; }
  const c = [0, 1, 2].map((k) => r3(n[k] + (n[3 + k] - n[k]) * t)), tail = n.slice(6); if (d.form === 'beam') return [{ ...of, n: [...n.slice(0, 3), ...c, ...tail] }, { ...of, n: [...c, ...n.slice(3, 6), ...tail] }];
  const r = r3(n[6] + (n[7] - n[6]) * t); return [{ ...of, n: [...n.slice(0, 3), ...c, n[6], r] }, { ...of, n: [...c, ...n.slice(3, 6), r, n[7]] }];
}
