// physics.js — WHAT HAPPENS TO THINGS. Rigid bodies made of pieces (hull.js), each piece as heavy as its stuff
// (../../build.mjs MATTER): pulled down at 9.81 m/s², held up by the ground and by one another with friction, carried by the
// water with the weight of what they push aside, slowed by it. A body is what is joined; whether a joint holds is asked
// twenty times a second (strain, below) of the forces that are really on it, and one that is asked too much opens.
//
// Fixed steps of 1/120 s. Contacts are solved together, one after another, many times over (sequential impulses, begun
// from the last step's answer), so that what is stacked stands and what leans too far does not. Pure numbers: no page, no three.
import { MATTER, wayOf, moved } from '../../build.mjs';
import { along, bent, halves, lay, slimOf, swing } from './bend.js';
import { burnt, TICK } from './fire.js';
import { abeam, hold, sailOf, slips } from './sail.js';
import { bears as strung, ends, lies, madeFast, fly, hold as holds, runs, taut, wound } from './rope.js';
import { after, bite, engage, geared, mesh } from './gear.js';
import { asked, hang, hingeOf, ready, turn } from './hinge.js';
import { add, cross, dot, few, inv, len, mm, mul, mv, placed, qaxis, qmul, qnorm, quatM, solidOf, sub, tmv, touch, tr, unit } from './hull.js';

// what a place does to things: its pull (m/s²), how heavy its air and its water are (kg/m³). Earth's, by its sea; any other place gives its own
export const EARTH = { g: 9.81, air: 1.225, brine: 1025 };
export const STEP = 1 / 120, ROUNDS = 12, SETTLE = 4;
const ROLL = 0.03, SLOP = 0.003, GAP = 0.015, NEAR = 0.05, SLEEP = { v: 0.035, w: 0.05, t: 0.7 };
// a sail: a board or a cloth ten times as broad as it is thick
export function broadOf(x) { if (x.hull.ball || x.d.form === 'pole' || x.d.wheel) return false; const w = x.d.form === 'beam' ? [x.d.n[6], x.v / x.d.n[6] / x.d.n[7], x.d.n[7]] : x.d.n.slice(3, 6), k = w.indexOf(Math.min(...w)), [a, c] = w.filter((_, i) => i !== k); return Math.min(a, c) > 4 * w[k] && a * c > 0.15 ? { k, A: a * c } : false; }
// a wheel is round: the lowest place of each of its two rims, whichever way it has turned
function rimOf(x, o, n) {
  const u = [o.m[1], o.m[4], o.m[7]], k = dot(u, n), across = Math.sqrt(Math.max(0, 1 - k * k)); if (across < 0.45) return null;
  const l = x.d.n, half = Math.hypot(l[3] - l[0], l[4] - l[1], l[5] - l[2]) / 2, off = x.hull.off?.[1] || 0, d = mul(sub(mul(u, k), n), (1 - x.burnt) / across);
  return [[-1, l[6]], [1, l[7]]].map(([e, r]) => add(add(o.p, u, e * half - off), d, r));
}
const outer = (r, m) => { const d = dot(r, r); return [m * (d - r[0] * r[0]), -m * r[0] * r[1], -m * r[0] * r[2], -m * r[1] * r[0], m * (d - r[1] * r[1]), -m * r[1] * r[2], -m * r[2] * r[0], -m * r[2] * r[1], m * (d - r[2] * r[2])]; };

// what a joiner can peg, lash, nail or weld holds by all of the thinner piece, wherever they meet; stone and clay by where they lie
const REACHES = 0.35;                                          // m: how far from the rest a piece may be drawn and still be meant to touch it
const PEGGED = new Set(['wood', 'cane', 'straw', 'cloth', 'hide', 'metal', 'rubber']);
// drawn into one another of the one stone, two pieces are one block, carved; and what is limp hangs, and asks no bending of what holds it
const CARVED = new Set(['stone', 'marble', 'ice', 'clay', 'glass']), LIMP = new Set(['rope', 'canvas', 'leather']);
let uids = 1;
/** a design's piece as a solid with its weight, and how it bends */
// canvas is drawn no thinner than two fingers, and is a sailcloth a millimetre and a half thick: it weighs what that weighs
const CLOTH = 0.0015, SILK = 0.00025, cloth = (d, s) => (d.of === 'canvas' && d.form === 'box' && s.thin <= 0.03 ? (d.silk ? SILK : CLOTH) / s.thin : 1);
function pieceOf(d) {
  const s = solidOf(d), M = MATTER[d.of], inner = d.hollow ? Math.max(0, 1 - 2 * d.hollow / s.thin) : 0, thinly = cloth(d, s), full = M.rho * s.v * thinly, m = full * (1 - inner ** 3);
  const x = { uid: uids++, of: d.of, form: d.form, d, hull: s.hull, p: s.p, q: s.q, thin: s.thin, v: s.v, m, I: s.I.map((x) => x * M.rho * thinly * (1 - inner ** 5)), loose: !!d.loose, burnt: 0, heat: d.lit ? 1 : 0, lit: !!d.lit, tame: !!d.lit, wet: samples(s.hull, s.v * thinly) };
  x.slim = slimOf(x); return x;
}
// eaten away by fire, or melted: `k` of its thickness is gone. It weighs less, bears less, and takes less room
export function wane(x, k) {
  const was = 1 - x.burnt, now = 1 - k, f = now / was, w = x.d.form === 'pole' ? [2 * x.d.n[6], Math.hypot(x.d.n[3] - x.d.n[0], x.d.n[4] - x.d.n[1], x.d.n[5] - x.d.n[2]), 2 * x.d.n[6]] : x.d.form === 'beam' ? [x.d.n[6], Math.hypot(x.d.n[3] - x.d.n[0], x.d.n[4] - x.d.n[1], x.d.n[5] - x.d.n[2]), x.d.n[7]] : x.hull.ball ? [1, 1, 1] : x.d.n.slice(3, 6);
  const thin = Math.min(...w), k3 = w.map((v) => (v < 2.5 * thin ? f : 1)), all = k3[0] * k3[1] * k3[2]; x.burnt = k; x.m *= all; x.v *= all; x.I = x.I.map((v) => v * all * f); x.wet = { ...x.wet, v: x.wet.v * all };
  if (x.hull.ball) x.hull.r *= f; else { for (const v of x.hull.verts) for (let q = 0; q < 3; q++) v[q] *= k3[q]; x.hull.r = Math.max(...x.hull.verts.map(len)); }
}
/** a design as a builder would read it: what was drawn hanging in the air, a hand or two from the rest, is moved up to it (a ladder's top rung) */
export function straighten(pieces, turns = [], cords = []) {
  const { list, joints, hinges } = assemble(pieces, turns), at = list.map((x) => placed(x.hull, x.p, x.q)), of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i]; return i; };
  for (const j of joints) of[root(j.a)] = root(j.b); for (const h of hinges) of[root(h.n[0])] = root(h.n[1]); const low = Math.min(...at.map((o) => o.lo)), sets = new Map(); list.forEach((_, i) => { const r = root(i); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(i); });
  if (sets.size < 2) return pieces; const slung = new Set((cords || []).flatMap((c) => madeFast(c, list.map(lies), root)).filter((i) => i >= 0).map(root)); const big = [...sets.values()].reduce((a, b) => (b.reduce((n, i) => n + list[i].m, 0) > a.reduce((n, i) => n + list[i].m, 0) ? b : a)), out = [...pieces];
  for (const l of sets.values()) {
    if (l === big || slung.has(root(l[0])) || l.some((i) => pieces[i].loose || pieces[i].wheel || pieces[i].turn || at[i].lo < low + 0.05)) continue; let best = null;
    for (const i of l) for (let k = 0; k < list.length; k++) if (!l.includes(k) && !pieces[k].loose) { const t = touch(at[k], at[i], REACHES); if (!t) continue; const s = Math.min(...t.points.map((q) => q.s)); if (!best || s < best.s) best = { s, n: t.n }; }
    if (best && best.s > 0) for (const i of l) out[i] = { ...pieces[i], n: moved(pieces[i].form, pieces[i].n, mul(best.n, -best.s - 0.004)) };
  }
  return out;
}
/** a design's pieces, each a solid with its weight; which are joined to which (they touch, and neither is loose); and what turns on what */
/** the most a piece shows to the wind (m²), and along which of its own lines it is thin, if it is */
function showsOf(x) { if (x.hull.ball) return { A: Math.PI * x.hull.r ** 2, k: -1 }; const w = [0, 1, 2].map((k) => { const l = x.hull.verts.map((v) => v[k]); return Math.max(...l) - Math.min(...l); }), q = [...w].sort((a, b) => a - b); return { A: q[1] * q[2], k: q[0] < q[1] * 0.25 ? w.indexOf(q[0]) : -1 }; }
/** a tall thin thing that stands on one foot is given a wider one, as a post is that nobody can dig in: two beams across, at its foot */
const TALL = 1.2, FOOTED = 0.22, NARROW = 0.08;      // (narrow both ways; or very narrow one way)
export function footed(pieces, turns = [], most = 72) {
  const { list, joints } = assemble(pieces, turns), at = list.map((x) => placed(x.hull, x.p, x.q)), of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i]; return i; }; for (const j of joints) of[root(j.a)] = root(j.b);
  const sets = new Map(); list.forEach((_, i) => { const r = root(i); sets.has(r) ? sets.get(r).push(i) : sets.set(r, [i]); }); const low = Math.min(...at.map((o) => o.lo)), out = [...pieces];
  for (const l of sets.values()) {
    if (l.some((i) => pieces[i].turn || pieces[i].wheel || pieces[i].loose)) continue; const lo = Math.min(...l.map((i) => at[i].lo)), H = Math.max(...l.map((i) => at[i].hi)) - lo; if (lo > low + 0.05 || H < TALL) continue;
    const feet = l.flatMap((i) => (list[i].hull.ball ? [] : list[i].hull.verts.map((v) => add(at[i].p, mv(at[i].m, v))).filter((v) => v[1] < lo + 0.06))); if (!feet.length || l.some((i) => list[i].hull.ball && at[i].lo < lo + 0.06)) continue;
    const e = [0, 2].map((k) => [Math.min(...feet.map((v) => v[k])), Math.max(...feet.map((v) => v[k]))]), main = l.reduce((a, b) => (list[b].m > list[a].m ? b : a)), look = MATTER[list[main].of].look, stuff = look === 'wood' ? list[main].of : 'oak', w = Math.max(0.08, Math.min(0.2, H * 0.05)), long = H * 0.36;
    if (!['wood', 'cane', 'metal'].includes(look)) continue;      // (a standing stone stands by its weight)
    for (const k of [0, 1]) for (const c1 of e[1 - k][1] - e[1 - k][0] > 0.4 ? [e[1 - k][0] + w / 2, e[1 - k][1] - w / 2] : [(e[1 - k][0] + e[1 - k][1]) / 2]) {
      if (e[k][1] - e[k][0] >= H * (e[1 - k][1] - e[1 - k][0] < H * FOOTED ? FOOTED : NARROW) || out.length >= most) continue; const c = k ? [c1, (e[1][0] + e[1][1]) / 2] : [(e[0][0] + e[0][1]) / 2, c1], n = [c[0], lo + w / 2, c[1], ...(k ? [w, w, long] : [long, w, w]), 0, 0, 0].map((v) => Math.round(v * 1000) / 1000), p = { of: stuff, form: 'box', n };
      const x = pieceOf(p), o = placed(x.hull, x.p, x.q); if (!list.some((y, i) => !l.includes(i) && touch(o, at[i], NEAR))) out.push(p);
    }
  }
  return out;
}
export function assemble(pieces, turns = []) {
  const list = pieces.map(pieceOf);
  // a part that turns is a body of its own: a wheel by itself, and all the pieces of one "turning about" together
  const at = list.map((x) => placed(x.hull, x.p, x.q)), joints = [], team = pieces.map((d, i) => (d.wheel ? 'w' + i : d.turn ? 't' + d.turn : '')), meets = new Map();
  // drawn a finger apart, by a hand that meant them to touch: joined as well, where nothing else joins those two parts of it
  const of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }, met = new Set(), held = new Set();
  for (const gap of [GAP, NEAR]) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    if (list[i].loose || list[j].loose || (pieces[i].cog && pieces[j].cog && team[i] !== team[j]) || (gap === NEAR && (team[i] === team[j] ? root(i) === root(j) : met.has(team[i] + '|' + team[j]) || (team[i] && team[j] && held.has(team[i]) && held.has(team[j]))))) continue;      // (two that hang side by side, a chime's, are not held to one another)
    const tied = gap === NEAR && [i, j].some((k) => MATTER[list[k].of].look === 'cloth') ? 5 : 1;      // (cloth is laced to what is beside it, with a hand's length of cord)
    let t = touch(at[i], at[j], gap * tied); if (!t) continue; if (team[i] === team[j]) of[root(i)] = root(j); else if (gap === GAP) { met.add(team[i] + '|' + team[j]).add(team[j] + '|' + team[i]); held.add(team[i]).add(team[j]); }
    if (gap === NEAR) t = touch(at[i], placed(list[j].hull, add(list[j].p, t.n, -Math.min(...t.points.map((q) => q.s))), list[j].q), GAP) || t;      // as wide as it would be, moved up to it
    let c = [0, 0, 0]; for (const p of t.points) c = add(c, p.p, 1 / t.points.length);
    if (team[i] !== team[j]) { for (const [k, o] of [[i, j], [j, i]]) if (team[k]) { if (!meets.has(team[k])) meets.set(team[k], []); meets.get(team[k]).push({ me: k, on: o, c }); } continue; }
    const one = list[i].of === list[j].of && CARVED.has(MATTER[list[i].of].look), limp = [i, j].some((k) => LIMP.has(list[k].of)), small = Math.min(list[i].thin, list[j].thin), deep = -Math.min(...t.points.map((q) => q.s)); joints.push({ a: i, b: j, c, n: t.n, one: one && deep > 0.2 * small, limp, span: [list[i], list[j]].map((x) => { const S = x.slim; if (!S) return null; const l = t.points.map((q) => along(S, sub(q.p, x.p))); return [Math.min(...l), Math.max(...l)]; }), A: Math.max(t.area, (PEGGED.has(MATTER[list[i].of].look) && PEGGED.has(MATTER[list[j].of].look) ? 0.75 : 0.25) * small * small) * (deep > 0.25 * small ? 1 + 2 * Math.min(2, deep / small) : 1) });          // let into one another, it holds all round
  }
  const hinges = [], hung = new Set(), n = {}; for (const w of team) if (w) n[w] = (n[w] || 0) + 1;
  // the lighter part first, on what holds it nearest its line; two that hold each other are held once
  for (const w of [...meets.keys()].sort((x, y) => n[x] - n[y])) {
    const k = team.indexOf(w), wheel = w[0] === 'w', T = wheel ? null : turns[+w.slice(1) - 1]; if (!wheel && !T) continue;
    const at0 = wheel ? list[k].p : T.at, way = wheel ? unit(mv(quatM(list[k].q), [0, 1, 0])) : wayOf(T), far = (c) => { const d = sub(c, at0); return len(sub(d, mul(way, dot(d, way)))); };
    // (a part with a name, a cog wheel: one of the works of a machine, held by its frame where it touches that, whatever else it passes)
    const works = T?.name || pieces.some((p, i) => p.cog && team[i] === w), firm = works && meets.get(w).some((q) => !team[q.on]);
    const all = meets.get(w).filter((q) => !hung.has(team[q.on] + '|' + w) && !(firm && team[q.on])).sort((x, y) => far(x.c) - far(y.c)), by = new Set();
    // (by each separate thing that holds it: a pin between two posts lies in both)
    for (const m of all) { if (by.has(root(m.on)) || by.size > 1) continue; by.add(root(m.on)); hung.add(w + '|' + team[m.on]);
    hinges.push(hingeOf(list[m.on].uid, list[m.me].uid, [...at0], way, Math.max(0.01, Math.min(0.08, list[m.on].thin / 2, list[m.me].thin / 2)), [m.on, m.me])); }
  }
  return { list, joints, hinges };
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
  b.r = Math.max(...parts.map((x) => len(x.p) + x.hull.r)); b.face = parts.reduce((n, x) => n + x.v ** (2 / 3), 0); b.slim = parts.some((x) => x.slim); b.vol = parts.reduce((n, x) => n + x.v, 0); b.side = b.vol ** (2 / 3); put(b); return b;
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
function feel(b, i, x, F, T = null, mid = null) {
  const S = b.parts[i].slim; if (S) { const s = along(S, sub(tmv(b.R, sub(x, b.p)), b.parts[i].p)), e = mid ? along(S, sub(tmv(b.R, sub(mid, b.p)), b.parts[i].p)) : s, f = tmv(b.R, F); lay(S, s, e, f); S.on.push({ s0: Math.min(s, e), s1: Math.max(s, e), F: f }); }
  (b.f[i] ||= [0, 0, 0]); (b.t[i] ||= [0, 0, 0]); const t = cross(sub(x, b.p), F); for (let k = 0; k < 3; k++) { b.f[i][k] += F[k]; b.t[i][k] += t[k] + (T ? T[k] : 0); } }

// what is on all of it alike: its weight, the water. T: about the piece's own middle
function evenly(b, i, F, T) { (b.f[i] ||= [0, 0, 0]); (b.t[i] ||= [0, 0, 0]); b.f[i] = add(b.f[i], F); b.t[i] = add(add(b.t[i], T), cross(sub(b.at[i].p, b.p), F)); const S = b.parts[i].slim; if (S) { const f = tmv(b.R, F); S.share.forEach((k, q) => { for (let c = 0; c < 3; c++) S.F[q][c] += f[c] * k; }); } }

/** `floor(x, z)`: how high the ground is; `sea`: how high the water stands, or null; `rub`: the ground's friction */
export function createPhysics({ floor = () => 0, sea = null, rub = 0.75, most = 6000, here = EARTH } = {}) {
  const { g: G, air: AIR, brine: SEA, burns = true } = { ...EARTH, ...here };
  const P = { bodies: [], events: [], cords: [], links: [], hand: null, hinges: [], wind: [0, 0, 0], floor, sea, rub, broke: 0, stamp: 0 }; let lookedAt = '', where = new Map(), hung = [], tied = [], geared0 = [], trains = [], flown = new Set();
  const find = (uid) => where.get(uid), look = () => { const k = P.stamp + ':' + P.bodies.length; if (k === lookedAt) return; lookedAt = k; where = new Map(); for (const b of P.bodies) b.parts.forEach((x, i) => where.set(x.uid, { b, i })); };
  const same = new Set(), pair = (a, b) => (a.id < b.id ? a.id * 1e7 + b.id : b.id * 1e7 + a.id);         // two that a hinge joins do not press on one another
  let kept = new Map(), left = 0, ticks = 0;
  P.add = (list, joints, p, q) => { const made = bodiesOf(list, joints, p, q); P.bodies.push(...made); P.stamp += 1; return made; };
  P.remove = (gone) => { for (const b of P.bodies) if (!gone.includes(b) && gone.some((g) => len(sub(g.p, b.p)) < g.r + b.r + 0.2)) wake(b); P.bodies = P.bodies.filter((b) => !gone.includes(b)); P.stamp += 1; const u = new Set(gone.flatMap((b) => b.parts.map((x) => x.uid))); P.hinges = P.hinges.filter((h) => !u.has(h.a) && !u.has(h.b)); P.cords = P.cords.filter((k) => !u.has(k.ua) && !u.has(k.ub)); };
  // a foot set into the ground stays as deep as it was dug, and no deeper
  P.turned = (b, at, w, a) => { const q = qaxis(w, a), d = mv(quatM(q), sub(b.p, at)); b.q = qnorm(qmul(q, b.q)); b.p = add(at, d); put(b); };
  P.dig = (bs) => { for (const b of bs) b.parts.forEach((x, i) => { if (x.hull.ball || x.d.wheel) return; const d = b.at[i].v.map((v) => Math.max(0, P.floor(v[0], v[2]) - v[1])); x.dug = d.some((k) => k > 0.002) ? d : null; }); };
  /** a push that goes on, and does not keep awake what it cannot move */
  P.press = (b, i, x, J) => { b.v = add(b.v, J, b.im); b.w = add(b.w, mv(b.W, cross(sub(x, b.p), J))); feel(b, i, x, mul(J, 1 / STEP)); };
  P.pieces = () => P.bodies.reduce((n, b) => n + b.parts.length, 0); P.room = (n) => P.pieces() + n <= most;

  // which way the ground faces at a place
  const steep = (q, e = 0.12) => unit([P.floor(q[0] - e, q[2]) - P.floor(q[0] + e, q[2]), 2 * e, P.floor(q[0], q[2] - e) - P.floor(q[0], q[2] + e)]);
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
      kept.set(key, c); out.push(c); return c;
    };
    const L = P.bodies;
    for (const a of L) {
      if (a.asleep) continue;
      const top = P.floor(a.p[0], a.p[2]), reach = a.r * 1.6;           // land that rises past its side within its own width is asked for corner by corner
      if (a.lo < top + reach) a.parts.forEach((x, i) => {
        const o = a.at[i], pts = [], g = (q, r, vi = -1) => { let y = P.floor(q[0], q[2]); if (q[1] - r > y + GAP) return; const dug = vi >= 0 && x.dug ? x.dug[vi] = Math.min(x.dug[vi], Math.max(0, y - q[1])) : 0; y -= dug; const n = steep(q), s = (q[1] - y) * n[1] - r; if (s < GAP) pts.push({ p: add(q, n, -r - s / 2), s, n }); };
        const rim = x.d.wheel && rimOf(x, o, steep(o.p)); if (x.hull.ball) g(o.p, x.hull.r); else if (rim) for (const q of rim) g(q, 0); else o.v.forEach((q, vi) => g(q, 0, vi));
        if (!pts.length) return; let n = [0, 0, 0]; for (const q of pts) n = add(n, q.n); n = unit(n);
        const c = meet(a, i, null, 0, { n: mul(n, -1), points: few(pts, n) }, x.dug ? 2.5 : Math.sqrt(MATTER[x.of].rub * P.rub), MATTER[x.of].spring * 0.3); if (rim) c.roll = { x: [o.m[1], o.m[4], o.m[7]], r: ROLL * Math.max(x.d.n[6], x.d.n[7]), j: 0 }; else if (x.hull.ball && !a.joints.length) c.roll = { ball: true, r: (['stone', 'straw', 'clay', 'ice'].includes(MATTER[x.of].look) ? 0.35 : 0.09) * x.hull.r, j: [0, 0, 0] };          // a rough stone is no marble: it takes a slope of one in three
      });
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if ((a.asleep && b.asleep) || (same.size && same.has(pair(a, b)))) continue;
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
    for (const k of hung) turn(k, lean); for (const k of tied) holds(k, lean); for (const g of trains) mesh(g, lean); for (const l of geared0) bite(l, lean);
    // the ground gives under what rolls, and it takes a little to roll it out
    for (const c of list) if (c.roll?.ball && !c.a.asleep) { let N = 0; for (const s of c.pts) N += s.jn; const k = 1 / c.a.W[0]; let j = add(c.roll.j, c.a.w, -k); const l = len(j), m = c.roll.r * N; if (l > m) j = mul(j, m / l); c.a.w = add(c.a.w, mv(c.a.W, sub(j, c.roll.j))); c.roll.j = j; } else if (c.roll && !c.a.asleep) { const { x, r } = c.roll, W = mv(c.a.W, x); let N = 0; for (const s of c.pts) N += s.jn; const j = Math.max(-r * N, Math.min(r * N, c.roll.j - dot(c.a.w, x) / dot(x, W))), d = j - c.roll.j; c.roll.j = j; c.a.w = add(c.a.w, W, d); }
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
    let under = 0; const slim = slips(b);
    b.parts.forEach((x, i) => {
      const o = b.at[i], W = x.wet; let F = [0, 0, 0], T = [0, 0, 0], sub_ = 0;
      const side = b.side * x.v / b.vol / W.at.length;
      for (const q of W.at) {
        const p = add(o.p, mv(o.m, q)), f = Math.min(1, Math.max(0, (P.sea - p[1]) / (2 * W.half) + 0.5)); if (!f) continue;
        const v = speedAt(b, p), s = len(v), k = SEA * f * 0.22 * side * s * slim, up = SEA * f * W.v * 1.6;       // it pushes back as the square of the speed; bobbing, it carries the water under it with it, and slows
        const J = [-v[0] * (k + up * 0.03), SEA * G * W.v * f - v[1] * (k * 3 + up), -v[2] * (k + up * 0.03)]; F = add(F, J); T = add(T, cross(sub(p, b.p), J)); sub_ += f;
      }
      if (sub_ > 0.35 * W.at.length) { if (x.lit) { x.lit = false; P.events.push({ type: 'hiss', at: [...o.p], of: [x.of, null] }); } x.heat = 0; x.soaked = 40; }
      if (!sub_) return; under += sub_ / W.at.length * x.v;
      b.v = add(b.v, F, b.im * h); b.w = add(b.w, mv(b.W, T), h); evenly(b, i, F, sub(T, cross(sub(o.p, b.p), F)));
    });
    b.wetness = under / b.parts.reduce((n, x) => n + x.v, 0); if (b.wetness > 0.01) abeam(b, P.sea, h);
  }
  // THE WIND on what is broad and thin and free to go with it: a mill's sails, a boat's. It presses square to the face, by how
  // fast it meets it there, so a sail that lies flat to it is only pushed, and one turned a little is driven round
  function blow(b, h, set = false) {
    b.parts.forEach((x, i) => {
      const w = x.broad ??= broadOf(x); if (!w) return; const o = b.at[i], n = [o.m[w.k], o.m[3 + w.k], o.m[6 + w.k]], v = sub(P.wind, speedAt(b, o.p)), s = dot(v, n), F = mul(n, 0.5 * AIR * 1.6 * w.A * (set ? b.reef ?? 1 : 1) * s * (set ? len(v) : Math.abs(s)));      // (a sail that somebody sets is pressed as a flat thing is, by the whole of the wind)
      b.v = add(b.v, F, b.im * h); b.w = add(b.w, mv(b.W, cross(sub(o.p, b.p), F)), h); evenly(b, i, F, [0, 0, 0]);
    });
  }
  // what is light and hangs (a wind chime's tongue, a lantern) swings with the gusts: a wind is never even
  let blown = 0; const LIGHT = 15, light = (b) => b.m < LIGHT && !b.parts.some((x) => (x.broad ??= broadOf(x))) && b.lo > 0.02 + P.floor(b.p[0], b.p[2]);
  function sway(b, h) {
    const t = blown, s = b.p[0] * 0.13 + b.p[2] * 0.17, g = Math.max(0, 0.75 + 0.6 * Math.sin(t * 1.9 - s) * Math.sin(t * 0.53 + s) + 0.45 * Math.sin(t * 3.7 - s * 2)), W = mul(P.wind, g);
    b.parts.forEach((x, i) => {
      const e = x.shows ||= showsOf(x), o = b.at[i], v = sub(W, speedAt(b, o.p)), l = len(v); if (l < 0.01) return; const flat = e.k < 0 ? 1 : Math.abs(dot([o.m[e.k], o.m[3 + e.k], o.m[6 + e.k]], v)) / l, F = mul(v, Math.min(0.6 * AIR * e.A * flat * l, 0.2 * b.m / h));
      b.v = add(b.v, F, b.im * h); b.w = add(b.w, mv(b.W, cross(sub(o.p, b.p), F)), h);
    });
  }
  function once(h) {
    blown += h;
    tied = []; flown.clear(); if (P.cords.length) { look(); for (const k of P.cords) if ((k.runs ? runs : ends)(k, find, k.thing === P.held ? P.hand : null)) { if (k.to === 'hand' && !k.kite) { if (k.d > k.l - 0.05 || !k.runs) wake(k.A); } else if (k.to === 'hand') { wake(k.A); flown.add(k.A); for (const x of k.A.parts) x.broad ??= broadOf(x); } else if (k.B && k.A.asleep !== k.B.asleep) { wake(k.A); wake(k.B); } tied.push(k); } }
    hung = []; same.clear(); if (P.hinges.length) { look(); for (const k of P.hinges) if (hang(k, find)) { if (k.A.asleep !== k.B.asleep) { wake(k.A); wake(k.B); } if (!k.A.asleep) hung.push(k); same.add(pair(k.A, k.B)); } }
    // (what is geared together is a work of wheels: its parts go past one another)
    geared0 = []; if (P.links.length) { look(); const sets = new Map(); for (const l of P.links) if (geared(l, find, P.hinges)) { if (l.b) { if (l.a.asleep !== l.b.asleep) { wake(l.a); wake(l.b); } const s = sets.get(l.thing) || sets.set(l.thing, new Set()).get(l.thing); for (const b of [l.a, l.b]) { for (const o of s) if (o !== b) same.add(pair(o, b)); s.add(b); } } if (!l.a.asleep) geared0.push(l); } }
    for (const b of P.bodies) if (!b.asleep) {
      b.v[1] -= G * h; b.w = mul(b.w, 1 - 0.05 * h); b.parts.forEach((x, i) => evenly(b, i, [0, -x.m * G, 0], [0, 0, 0])); if (b.bears) for (const l of b.bears) if (l.i < b.parts.length) P.press(b, l.i, l.x, mul(l.F, h));          // the water it holds, the storm that leans on it (rain.js)
      if (P.sea !== null) water(b, h);
      if (AIR) { const s = len(b.v), k = Math.min(0.5, 0.5 * AIR * b.face * s * h * b.im); if (s > 0.5) b.v = mul(b.v, 1 - k); }      // the air, on the side it shows
    }
    const sails = P.sea === null ? null : new Set(hung.filter((k) => k.A.wetness > 0 && sailOf(k, broadOf)).map((k) => k.B)); if (sails?.size) for (const k of hung) if (sails.has(k.B) && k.sail) hold(k, P.helm, AIR ? P.wind : [0, 0, 0], h);
    if (AIR) for (const b of new Set([...hung.map((k) => k.B), ...P.bodies.filter((b) => b.wetness > 0), ...flown])) if (!b.asleep) { if (flown.has(b) && !b.wetness) { fly(b, P.wind, AIR, h, b.p[1] - P.floor(b.p[0], b.p[2]), blown); continue; } if (b.wetness === 0 && light(b)) sway(b, h); else blow(b, h, sails?.has(b)); }
    const list = contacts(h); for (const g of trains) for (const b of g.at.keys()) b.train = null; for (const k of hung) ready(k, h); trains = geared0.length ? engage(geared0, h, G) : []; tied = tied.filter((k) => taut(k, h));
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
      let J = 0, H = 0, mid = [0, 0, 0]; for (const s of c.pts) mid = add(mid, s.p, 1 / c.pts.length);
      for (const s of c.pts) { const F = mul(add(add(mul(c.n, s.jn), c.t[0], s.j1), c.t[1], s.j2), 1 / h); if (!c.a.asleep && !eased) feel(c.a, c.ia, s.p, mul(F, -1), null, mid); if (c.b && !c.b.asleep) feel(c.b, c.ib, s.p, F, null, mid); J += s.jn; H = Math.max(H, s.hard); }
      if (H > (c.b && Math.min(c.a.m, c.b.m) < 5 ? 0.12 : 0.6) && J > 0) P.events.push({ type: 'knock', at: [...c.pts[0].p], hard: H, m: c.b ? Math.min(c.a.m, c.b.m) : c.a.m, of: [c.a.parts[c.ia].of, c.b ? c.b.parts[c.ib].of : null], x: [c.a.parts[c.ia], c.b ? c.b.parts[c.ib] : null] });
    }
    for (const k of hung) asked(k, h, feel); for (const k of tied) strung(k, h, feel); for (const k of P.cords) if (k.pts && k.B !== undefined && (k.to !== 'hand' || k.thing === P.held)) wound(k, h);
    for (const l of geared0) after(l, G, (e) => P.events.push({ type: 'tick', at: [...e.a.p], beat: e.beat }));
    for (const [b, l] of stands) { ease(l); b.feet = l; for (const s of l) feel(b, s.i, s.p, mul(add(s.r, s.n, s.f), -1)); }
    for (const b of [...P.bodies]) if (!b.asleep) { b.n += 1; if (b.n >= 6) { if ((b.joints.length || b.slim) && !(b.set > 0)) strain(b); b.set = (b.set || 0) - 6 * h; b.f = []; b.t = []; b.n = 0; for (const x of b.parts) if (x.slim) { for (const l of [x.slim.F, x.slim.M]) for (const v of l) v[0] = v[1] = v[2] = 0; x.slim.on = []; } } }
    rest(list, h);
  }
  // a heap sleeps when all of it has been still for a while
  function rest(list, h) {
    const of = new Map(P.bodies.map((b) => [b, b])), root = (b) => { while (of.get(b) !== b) b = of.get(b); return b; };
    for (const c of list) if (c.b) of.set(root(c.a), root(c.b)); for (const k of hung) of.set(root(k.A), root(k.B)); for (const k of P.cords) if (k.B && k.A && of.has(k.A) && of.has(k.B)) of.set(root(k.A), root(k.B));
    const least = new Map(); for (const b of P.bodies) { if (b.asleep) continue; b.still = len(b.v) < SLEEP.v && len(b.w) < SLEEP.w ? b.still + h : 0; const r = root(b); least.set(r, Math.min(least.get(r) ?? Infinity, b.still)); }
    const sails = new Set(hung.filter((k) => k.want === undefined).flatMap((k) => [k.A, k.B]).filter((b) => b && (b.poured = Math.max(0, (b.poured || 0) - h)) > 0 || b && ((P.wind[0] || P.wind[2]) && (b.parts.some((x) => x.broad) || (b.m < LIGHT && light(b))))).map(root));      // (a mill is slow to start; a door on its latch is not waited for)
    for (const b of P.bodies) if (!b.asleep && least.get(root(b)) > (sails.has(root(b)) || b.wetness > 0 ? 8 : SLEEP.t) && (b.wetness === 0 || (b.feet?.length && b.wetness * b.vol * 1025 < b.m * 0.85))) {          // (a house or a pier that stands in the sea rests as well, when the ground bears most of it)
      b.asleep = true; b.K = null; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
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
  // WHO BEARS WHAT, looked at again before anything is said to be too weak: each foot was set down bearing its own, so what stands
  // well by itself is not carried by its neighbour. The ground under each foot and the joints between them give together, and no
  // foot pulls. Changes `f`, what is on each piece; answers whether it did
  function bears(b, f, u0, n) {
    let on = b.feet; const M = on.length, N = b.parts.length; if (M > 140) return false;
    const E = on.map((s) => { const x = b.parts[s.i], d = tmv(b.R, mul(s.n, -1)), t = cross(sub(tmv(b.R, sub(s.p, b.p)), x.p), d); return { o: s.i * 6, v: [...d, ...t] }; }), at = (u, e) => { let k = 0; for (let q = 0; q < 6; q++) k += e.v[q] * u[e.o + q]; return k; };
    const U = E.map((e) => { const g = new Float64Array(6 * N); for (let q = 0; q < 6; q++) g[e.o + q] = e.v[q]; return b.K(g); }), rigid = on.map((s) => [1, s.p[0] - b.p[0], s.p[2] - b.p[2]]); let list = on.map((_, i) => i), to = null;
    for (let turn = 0; turn < 8 && list.length > 3; turn++) {
      // more or less on each foot (d), and how the whole settles (three more): what bears is as far down as it is pressed
      const m = list.length, Q = m + 3, A = Array.from({ length: Q }, () => new Float64Array(Q + 1)), off = on.map((s, i) => (list.includes(i) ? 0 : -s.f)), still = [0, 0, 0]; off.forEach((v, i) => { if (v) for (let k = 0; k < 3; k++) still[k] -= v * rigid[i][k]; });
      list.forEach((i, p) => { const k = 1 / (3 * on[i].w); list.forEach((j, q) => { A[p][q] = at(U[j], E[i]); }); A[p][p] += k; let z = -(on[i].f * k + at(u0, E[i])); off.forEach((v, j) => { if (v) z -= v * at(U[j], E[i]); }); for (let q = 0; q < 3; q++) { A[p][m + q] = rigid[i][q]; A[m + q][p] = rigid[i][q]; } A[p][Q] = z; }); for (let q = 0; q < 3; q++) { A[m + q][m + q] = -1e-9; A[m + q][Q] = still[q]; }
      for (let c = 0; c < Q; c++) { let p = c; for (let r = c + 1; r < Q; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-14) return false; [A[c], A[p]] = [A[p], A[c]]; for (let r = c + 1; r < Q; r++) { const g = A[r][c] / A[c][c]; if (g) for (let k = c; k <= Q; k++) A[r][k] -= g * A[c][k]; } }
      const x = new Float64Array(Q); for (let c = Q - 1; c >= 0; c--) { let v = A[c][Q]; for (let k = c + 1; k < Q; k++) v -= A[c][k] * x[k]; x[c] = v / A[c][c]; } if (!x.every(Number.isFinite)) return false;
      const now = off.slice(); list.forEach((i, p) => { now[i] = x[p]; }); const pulls = list.filter((i) => on[i].f + now[i] < -1e-6); if (!pulls.length) { to = now; break; } list = list.filter((i) => !pulls.includes(i));
    }
    if (!to) return false; to.forEach((d, i) => { if (!d) return; const e = E[i], s = on[i]; for (let q = 0; q < 6; q++) f[e.o + q] += e.v[q] * d; if (b.parts[s.i].slim) feel(b, s.i, s.p, mul(s.n, -d * n)); });
    return true;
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
    const J = b.joints; if (!J.length) { b.load = 0; flex(b, n, a, al, w, null); return; } const X = J.map((j) => ({ ra: sub(j.c, b.parts[j.a].p), rb: sub(j.c, b.parts[j.b].p), kr: j.A / 12 * (j.limp ? 0.02 : 1) }));
    const load = (u, k) => { const { ra, rb, kr } = X[k], { a, b: c, A } = J[k], ua = a * 6, ub = c * 6, da = add([u[ua], u[ua + 1], u[ua + 2]], cross([u[ua + 3], u[ua + 4], u[ua + 5]], ra)), db = add([u[ub], u[ub + 1], u[ub + 2]], cross([u[ub + 3], u[ub + 4], u[ub + 5]], rb)); return [mul(sub(db, da), A), mul([u[ub + 3] - u[ua + 3], u[ub + 4] - u[ua + 4], u[ub + 5] - u[ua + 5]], A * kr)]; };
    b.K ||= stiff(N, J, X); let u = b.K(f), worst, bad;
    const judge = () => { worst = 1; bad = -1; b.load = 0; J.forEach((j, k) => {
      const [Q, M] = load(u, k), pull = dot(Q, j.n), shear = len(sub(Q, mul(j.n, pull))), hold = 1e6 * (j.one ? MATTER[b.parts[j.a].of].bends / 2 : Math.min(MATTER[b.parts[j.a].of].hold, MATTER[b.parts[j.b].of].hold));
      const s = Math.max((pull / j.A + (j.limp ? 0 : len(M) * 6 / j.A ** 1.5)) / hold, 1.5 * shear / j.A / hold); j.load = s; if (s > b.load) b.load = s; if (s > worst) { worst = s; bad = k; }
    }); };
    judge(); if (b.load > 0.7 && b.feet?.length > 3 && len(b.v) < 0.1 && len(b.w) < 0.1 && bears(b, f, u, n)) { u = b.K(f); judge(); }
    // a joint a little too weak for the thing's own weight is seen as it is put up, and braced
    // (and one that only just bears it is made to bear twice as much, as a builder would: or a hand laid on it later brings it down)
    if (worst < 3.5 && b.load > 0.6 && P.fresh?.(b)) { for (const j of b.joints) if (j.load > 0.6) { const k = j.load / 0.5; j.A0 = (j.A0 || j.A) * k; j.A *= k; } b.K = null; if (bad >= 0) P.events.push({ type: 'braced', from: b }); bad = -1; }
    if (bad >= 0) part(b, bad); else if (b.slim) flex(b, n, a, al, w, (k) => load(u, k));
  }
  // HOW ITS PIECES BEND, and whether one snaps (bend.js): what was on each, what its joints ask of it, less what it takes to move it
  function flex(b, n, a, al, w, load) {
    const up = tmv(b.R, [0, 1, 0]), L = load ? b.joints.map((_, k) => load(k)) : []; let worst = null; b.bends = false;
    b.parts.forEach((x, i) => {
      const S = x.slim; if (!S) return; for (const v of S.F) for (let k = 0; k < 3; k++) v[k] /= n; for (const o of S.on) o.F = mul(o.F, 1 / n);
      for (let k = 0; k < S.F.length; k++) { const p = add(x.p, S.u, S.lo + S.L * k / (S.F.length - 1)), acc = add(add(a, cross(al, p)), cross(w, cross(w, p))), m = x.m * S.share[k]; for (let c = 0; c < 3; c++) S.F[k][c] -= acc[c] * m; }
      b.joints.forEach((j, k) => { const me = j.a === i ? 0 : j.b === i ? 1 : -1; if (me < 0) return; const sg = me ? -1 : 1, [s0, s1] = j.span?.[me] || [0, 1].map(() => along(S, sub(j.c, x.p))), F = mul(L[k][0], sg); lay(S, s0, s1, F); lay(S, s0, s1, mul(L[k][1], sg), S.M); S.on.push({ s0, s1, F }); });
      // what lies along the ground is held all along
      const ends = [0.25, 0.5, 0.75].map((t) => add(b.p, mv(b.R, add(x.p, S.u, S.lo + S.L * t)))); if (ends.every((p) => p[1] - P.floor(p[0], p[2]) < Math.max(S.wp, S.wq) / 2 + 0.03)) { S.most = 0; for (const v of S.want) v[0] = v[1] = v[2] = 0; S.over = 0; return; }
      const { ask, at } = bent(x, S, up); S.ask = ask; if (S.most > 0.0005) b.bends = true; S.over = ask > 1 ? S.over + 1 : 0; if (S.over > 1 && (!worst || ask > worst.ask)) worst = { ask, at, i };
    });
    // one that lies on another goes where that one goes
    if (b.bends && b.joints.length) {
      const main = b.parts.reduce((m, x, i) => (b.at[i].lo < b.at[m].lo - 0.01 ? i : m), 0); const q = [main], by = new Map([[main, [0, 0, 0]]]);
      const gave = (i, c) => { const x = b.parts[i], S = x.slim, o = by.get(i); if (!S) return o; const k = Math.max(0, Math.min(S.want.length - 1, Math.round((along(S, sub(c, x.p)) - S.lo) / S.L * (S.want.length - 1)))); return add(o, S.want[k]); };
      for (const i of q) for (const j of b.joints) for (const [m, o] of [[j.a, j.b], [j.b, j.a]]) if (m === i && !by.has(o)) { const g = gave(i, j.c); by.set(o, [0, 0, 0]); by.set(o, sub(g, gave(o, j.c))); q.push(o); }
      for (const [i, o] of by) { const x = b.parts[i]; if (x.slim) x.slim.want = x.slim.want.map((v) => add(v, o)); else x.go = o; } b.gone = true;
    }
    if (worst) snap(b, worst);
  }
  function snap(b, { i, at, ask }) {
    const x = b.parts[i], t = Math.max(0.12, Math.min(0.88, at)); if (x.slim.L < 0.3) { x.slim.over = -1e9; return; }
    const two = halves(x.d, x.slim, { q: x.q }, t), n = P.onsnap ? P.onsnap(b.thing, x.i, two) : -2; if (n === -1) { x.slim.over = -1e9; return; }
    const cut = x.slim.lo + t * x.slim.L, half = two.map((d, k) => { const y = pieceOf(d); y.i = k ? n : x.i; y.heat = x.heat; y.lit = x.lit; if (x.burnt) wane(y, x.burnt); return y; }), base = b.parts.map((y) => ({ ...y, p: y.p0 })), last = base.length, side = (c) => (along(x.slim, sub(c, x.p0)) > cut ? 1 : 0); base[i] = half[0]; base.push(half[1]);
    const joints = b.joints.map((j) => { const c = j.c0, o = { ...j, c }; for (const [k, m] of [['a', 0], ['b', 1]]) if (j[k] === i) { const s = side(c); if (s) o[k] = last; const S = half[s].slim, l = S && along(S, sub(c, half[s].p)), e = j.span?.[m]; o.span = [...(j.span || [null, null])]; o.span[m] = S && e ? [Math.max(S.lo, l + e[0] - along(x.slim, sub(c, x.p0))), Math.min(S.lo + S.L, l + e[1] - along(x.slim, sub(c, x.p0)))] : null; } return o; });
    for (const h of P.hinges) for (const k of ['a', 'b']) if (h[k] === x.uid) { h[k] = half[side(h.at)].uid; h.A = null; }
    P.broke += 1; P.events.push({ type: 'broke', snap: true, at: add(b.p, mv(b.R, add(x.p, x.slim.u, cut))), of: [x.of, x.of], load: ask }); again(b, base, joints);
  }
  function part(b, k) {
    const j = b.joints[k], at = add(b.p, mv(b.R, j.c)); P.broke += 1; P.events.push({ type: 'broke', at, of: [b.parts[j.a].of, b.parts[j.b].of], load: j.load }); b.joints.splice(k, 1); b.K = null;
    const parts = b.parts.map((x) => ({ ...x, p: x.p0 })), joints = b.joints.map((x) => ({ ...x, c: x.c0 })); if (bodiesOf(parts, joints).length > 1) again(b, parts, joints);
  }
  /** the same thing, of other pieces or held otherwise: as many bodies as it now is */
  function again(b, parts, joints, quiet = false) {
    const made = bodiesOf(parts, joints, originOf(b), b.q, b.v, b.w);
    for (const m of made) { m.v = speedAt(b, m.p); m.thing = b.thing; }
    P.bodies.splice(P.bodies.indexOf(b), 1, ...made); P.stamp += 1; P.lap(made); P.events.push({ type: quiet ? 'less' : 'parted', from: b, into: made });
  }
  // ---- fire (fire.js), and what it leaves: lighter, thinner, weaker, and then nothing
  let fireT = 0; P.near = []; P.fire = { kw: 0, lit: 0 }; P.heat = (p, r, kw) => { if (P.near.length < 40) P.near.push({ p: [...p], r, kw }); };
  function thinner(b) {
    for (const x of b.parts) if (x.eaten > x.burnt + 0.005) { wane(x, x.eaten); x.p0 ||= [0, 0, 0]; const R = quatM(x.q); x.J = mm(mm(R, x.I), tr(R)); }
    let m = 0, c = [0, 0, 0]; for (const x of b.parts) { m += x.m; c = add(c, x.p, x.m); } c = mul(c, 1 / m); let I = new Array(9).fill(0);
    for (const x of b.parts) { x.p = sub(x.p, c); const o = outer(x.p, x.m); I = I.map((k, i) => k + x.J[i] + o[i]); } for (const j of b.joints) { j.c = sub(j.c, c); j.A0 ||= j.A; j.A = j.A0 * (1 - Math.max(b.parts[j.a].burnt, b.parts[j.b].burnt)) ** 2; }
    Object.assign(b, { m, im: 1 / m, I, iI: inv(I), p: add(b.p, mv(b.R, c)), came: add(b.came, c), K: null, f: [], t: [], n: 0, vol: b.parts.reduce((n, x) => n + x.v, 0) }); b.side = b.vol ** (2 / 3); for (const x of b.parts) if (x.slim) { for (const l of [x.slim.F, x.slim.M]) for (const v of l) v[0] = v[1] = v[2] = 0; x.slim.on = []; }
    for (const h of P.hinges) if (h.A === b || h.B === b) h.A = null; put(b); wake(b); for (const k of P.bodies) if (k.asleep && len(sub(k.p, b.p)) < k.r + b.r + 0.1) wake(k);
  }
  function without(b, gone) {
    const at = b.parts.map((_, i) => i).filter((i) => !gone.has(i)), to = new Map(at.map((i, k) => [i, k])); for (const i of gone) { const u = b.parts[i].uid; P.hinges = P.hinges.filter((h) => h.a !== u && h.b !== u); }
    for (const k of P.bodies) if (len(sub(k.p, b.p)) < k.r + b.r + 0.1) wake(k); if (!at.length) { P.bodies.splice(P.bodies.indexOf(b), 1); P.stamp += 1; return; }
    again(b, at.map((i) => ({ ...b.parts[i], p: b.parts[i].p0 })), b.joints.filter((j) => to.has(j.a) && to.has(j.b)).map((j) => ({ ...j, a: to.get(j.a), b: to.get(j.b), c: j.c0 })), true);
  }
  function fires(dt) {
    fireT += dt; if (fireT < TICK) return; fireT -= TICK; const o = burnt(P.bodies, P.near.splice(0), TICK, P.events, burns); P.fire = { kw: o.kw, lit: o.lit };
    for (const b of o.less) thinner(b); const by = new Map(); for (const g of o.gone) { if (!by.has(g.b)) by.set(g.b, new Set()); by.get(g.b).add(g.i); P.events.push({ type: 'ash', at: [...g.b.at[g.i].p], of: [g.x.of, null], thing: g.b.thing }); } for (const [b, g] of by) without(b, g);
  }
  /** time passes; `each(h)` is asked before every step (a person's weight is put on there) */
  P.here = { g: G, air: AIR, brine: SEA, burns };
  P.step = (dt, each = null) => { fires(dt); left = Math.min(left + dt, 0.05); while (left >= STEP) { left -= STEP; ticks += 1; each?.(STEP); if (P.bodies.some((b) => !b.asleep)) once(STEP); } for (const b of P.bodies) if (b.slim && (!b.asleep || b.swings)) { b.swings = false; if (b.gone) for (const x of b.parts) if (x.go) { const o = x.off ||= [0, 0, 0]; for (let k = 0; k < 3; k++) { const e = (x.go[k] - o[k]) * Math.min(1, dt * 14); o[k] += e; if (Math.abs(e) > 1e-5) b.swings = true; } } for (const x of b.parts) if (x.slim && (x.slim.most > 0.0005 || x.slim.big > 0.0003) && swing(x.slim, Math.min(dt, 0.05), G || 1)) b.swings = true; } };
  P.shift = (dx, dy, dz) => { for (const b of P.bodies) { b.p = [b.p[0] - dx, b.p[1] - dy, b.p[2] - dz]; put(b); } for (const k of P.cords) if (k.g) k.g = [k.g[0] - dx, k.g[1] - dy, k.g[2] - dz]; if (P.hand) P.hand = [P.hand[0] - dx, P.hand[1] - dy, P.hand[2] - dz]; kept = new Map(); };
  return P;
}
