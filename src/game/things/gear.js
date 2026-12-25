// gear.js — WHAT DRIVES WHAT (../../build.mjs: "gear", "train", "escapement", "ratchet", "pin"). A cog wheel turns the cog it touches, as many
// times slower as it is wider, and pushes back on it as hard as it is held. A train is a box of such cogs, said as one number. A ratchet lets a part
// turn one way. A pin holds it until it is pulled. An escapement is what makes a clock of a weight and a pendulum: at each swing it lets one
// tooth of a wheel by, and the wheel gives the pendulum the little push that keeps it going. Solved with the bearings (physics.js), a push at a time;
// nothing here moves anything by itself: take the weight away and the clock stops. Pure numbers.
import { add, cross, dot, len, mul, mv, placed, quatM, sub, tmv, unit } from './hull.js';

const SOFT = 0.15, TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), WAYS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
export const teethOf = (p) => (p.cog > 2 ? p.cog : Math.max(8, Math.min(72, Math.round(p.n[6] * 40 + 6))));
const side = (x) => unit(cross(x, Math.abs(x[0]) < 0.6 ? [1, 0, 0] : [0, 0, 1]));

/** two cogs that touch at their rims: where, how much wider the second is, and whether they go round the same way (1) or not (-1); or null */
export function meshed(a, b) {
  const A = a.n, B = b.n, xa = sub(A.slice(3, 6), A.slice(0, 3)), xb = sub(B.slice(3, 6), B.slice(0, 3)), la = len(xa), lb = len(xb), ua = mul(xa, 1 / la), ub = mul(xb, 1 / lb), ca = add(A.slice(0, 3), xa, 0.5), cb = add(B.slice(0, 3), xb, 0.5), ra = A[6], rb = B[6], d = sub(cb, ca), slack = 0.16 * Math.min(ra, rb) + 0.02;
  let p; if (Math.abs(dot(ua, ub)) > 0.97) { const along = dot(d, ua), out = sub(d, mul(ua, along)), l = len(out); if (Math.abs(along) > (la + lb) / 2 + 0.02 || Math.abs(l - ra - rb) > slack) return null; p = add(ca, out, ra / (ra + rb)); }
  else { // set at an angle, as in a mill: where the two rims come nearest
    if (len(d) > ra + rb + la + lb) return null; let best = Infinity; const s = side(ua), t = cross(ua, s), u = side(ub), v = cross(ub, u);
    for (let i = 0; i < 48; i++) { const q = add(add(ca, s, ra * Math.cos(i * TAU / 48)), t, ra * Math.sin(i * TAU / 48)), o = sub(q, cb), f = [dot(o, u), dot(o, v)], l = Math.hypot(...f) || 1, r = add(add(cb, u, f[0] / l * rb), v, f[1] / l * rb), k = len(sub(q, r)); if (k < best) { best = k; p = mul(add(q, r), 0.5); } }
    if (best > slack + (la + lb) * 0.75) return null; }
  const va = cross(ua, sub(p, ca)), vb = cross(ub, sub(p, cb)), way = dot(va, vb); if (Math.abs(way) < 1e-9) return null;
  return { way: Math.sign(way), p, wide: rb / ra };
}

/** what drives what in a design: the parts by one piece of each (uid), the lines they turn about */
export function linksOf(d, list) {
  const turns = d.turns || [], P = d.pieces, out = [], part = (i) => (P[i].turn ? 't' + P[i].turn : P[i].wheel ? 'w' + i : ''), way = (i) => (P[i].turn ? WAYS[turns[P[i].turn - 1]?.way] : mv(quatM(list[i].q), [0, 1, 0])), done = new Set(), cogs = P.map((_, i) => i).filter((i) => P[i].cog && part(i));
  // a wheel's teeth are as wide as those of the one it meets, so their numbers are as their sizes are; and a tooth of one comes where the other has a gap
  const pairs = []; for (const i of cogs) for (const j of cogs) { const m = j > i && part(i) !== part(j) && !done.has(part(i) + part(j)) && meshed(P[i], P[j]); if (m) { done.add(part(i) + part(j)).add(part(j) + part(i)); pairs.push({ i, j, ...m }); } }
  const set = new Map(), face = (i, p) => { const R = quatM(list[i].q), l = tmv(R, sub(p, list[i].p)), a = Math.atan2(l[2], l[0]); return { a, t: mv(R, [-Math.sin(a), 0, Math.cos(a)]) }; };
  for (const i of [...cogs].sort((x, y) => (P[y].cog > 2) - (P[x].cog > 2))) { if (set.has(i)) continue; set.set(i, { teeth: teethOf(P[i]), at: 0 });
    for (const [k, s] of set) for (const m of pairs) { const o = m.i === k ? m.j : m.j === k ? m.i : -1; if (o < 0 || set.has(o)) continue; const fit = s.teeth * P[o].n[6] / P[k].n[6], N = P[o].cog > 2 && Math.abs(P[o].cog / fit - 1) < 0.2 ? P[o].cog : Math.max(5, Math.round(fit)), A = face(k, m.p), B = face(o, m.p), f = (A.a - s.at) * s.teeth / TAU, e = Math.sign(dot(A.t, B.t)) * f + 0.5; set.set(o, { teeth: N, at: B.a - e * TAU / N }); } }
  for (const { i, j, way: w } of pairs) { let n = w * set.get(j).teeth / set.get(i).teeth; for (const k of [i, j]) { const c = unit(sub(P[k].n.slice(3, 6), P[k].n.slice(0, 3))); if (dot(c, way(k)) < 0) n = -n; } out.push({ do: 'mesh', a: list[i].uid, b: list[j].uid, xa: way(i), xb: way(j), n }); }
  const named = (w) => { const s = String(w || '').toLowerCase(), t = turns.findIndex((q) => q.name === s), k = t < 0 ? turns.findIndex((q) => q.name && (q.name.includes(s) || s.includes(q.name))) : t; return k < 0 ? -1 : P.findIndex((p) => p.turn === k + 1); };
  (d.works || []).forEach((w, no) => { const i = named(w.a), j = w.b ? named(w.b) : -1; if (i < 0 || (w.b && (j < 0 || P[i].turn === P[j].turn))) return; out.push({ do: w.do, no, a: list[i].uid, xa: way(i), ...(w.b ? { b: list[j].uid, xb: way(j) } : {}), n: w.n || 1 }); });
  if (out.some((l) => l.do === 'escapement')) { for (const l of out) l.clock = true; turns.forEach((t, k) => { const i = /\bhand\b/.test(t.name || '') ? P.findIndex((p) => p.turn === k + 1) : -1; if (i >= 0) out.push({ do: 'hand', a: list[i].uid, xa: way(i), n: 1, clock: true }); }); }
  out.cogs = new Map([...set].map(([i, s]) => [list[i].uid, s])); out.key = new Map(list.map((x, i) => [x.uid, part(i)])); return out;
}
/** which way a drum is to wind, so that the hands of its clock go round as hands do (seen from the front), and which way each part that it drives goes as it is
 *  wound: { 't1': 1 or -1 }. `drums`: the turning parts a cord winds on */
export function aheads(d, links, drums) {
  const key = (u) => links.key.get(u), go = new Map(); for (const m of drums.length ? drums : links.filter((l) => l.do === 'ratchet').map((l) => key(l.a))) {
    if (go.has(m)) continue; const l = new Map([[m, 1]]); for (const t of l.keys()) for (const k of links) { if (k.do !== 'mesh' && k.do !== 'train') continue; const a = key(k.a), b = key(k.b); if (a === t && !l.has(b)) l.set(b, l.get(t) * Math.sign(k.n)); if (b === t && !l.has(a)) l.set(a, l.get(t) * Math.sign(k.n)); }
    let s = 1; for (const [t, w] of l) { const T = t[0] === 't' && d.turns[+t.slice(1) - 1]; if (T?.way === 'z' && /\bhand\b/.test(T.name || '')) { s = w; break; } } for (const [t, w] of l) if (!go.has(t)) go.set(t, w * s);
  } return go;
}

const about = (b, x) => dot(x, mv(b.W, x)), spin = (b, x, j) => { b.w = add(b.w, mv(b.W, x), j); };
/** how far a part has turned in what holds it, and how fast */
function turned(l, k) { const b = l[k], f = l['f' + k], x = l['x' + k], w = mv(f.R, x); l['w' + k] = w; const s = l['s' + k] ||= side(x), a = tmv(f.R, mv(b.R, s)), now = Math.atan2(dot(a, cross(x, s)), dot(a, s)), t = 't' + k; l[t] = l[t] === undefined ? now : l[t] + wrap(now - l[t]); l['k' + k] = 1 / (about(b, w) + about(f, w)); }
const rate = (l, k) => dot(sub(l[k].w, l['f' + k].w), l['w' + k]);
const drive = (l, k, j) => { const g = l['g' + k]; if (g) { const go = j * g.at.get(l[k]).c / g.k; for (const o of g.at.values()) { spin(o.b, o.w, o.k * o.c * go); spin(o.f, o.w, -o.k * o.c * go); } return; } spin(l[k], l['w' + k], j); spin(l['f' + k], l['w' + k], -j); };
/** the bodies it is between now; false when one of them is gone, or hangs on nothing */
export function geared(l, find, hinges) {
  for (const k of l.ub === undefined && l.b === undefined ? ['a'] : ['a', 'b']) {
    const u = l['u' + k] ??= l[k], p = find(u); if (!p) return false; let f = p.b; for (let i = 0; i < 4; i++) { let h = null; for (const q of hinges) if (q.B === f && q.A && q.A !== p.b && (!i || Math.abs(dot(q.way, l['x' + k])) > 0.9) && (!h || q.A.m > h.A.m)) h = q; if (!h) break; f = h.A; if (l.do !== 'pin' && l.do !== 'stop') h.fine = l.clock ? 100 : 10; if (!i && (k === 'b' || l.do === 'hand')) l.pivot = h.at; } if (f === p.b) return false; l[k] = p.b; l['f' + k] = f;
  } return true;
}
/** a part pushed round from outside, by a rope on it: what is geared to it goes with it. And how much it is moved by a push of 1 */
export function urge(b, w, j) { const g = b.train, o = g?.at.get(b); if (!o) { spin(b, w, j); return; } const s = Math.sign(dot(o.w, w)) * j, go = s * o.c / g.k; for (const p of g.at.values()) { spin(p.b, p.w, p.k * p.c * go); if (p !== o) spin(p.f, p.w, -p.k * p.c * go); } }
export const eased = (b, w) => { const g = b.train, o = g?.at.get(b); return o ? o.c * o.c / g.k : about(b, w); };
const heft = (l) => { const g = l.ga; if (!g) return l.ka; const c = g.at.get(l.a).c; return g.k / (c * c); };
/** before a step. What is geared together goes round as one, each of it as much faster as its wheels say, and is solved as one: a clock's lightest
 *  wheel, sixty times as quick, holds back its heaviest weight. Gives back the trains of it: { at: each part's share, k } */
export function engage(L, h, g = 9.81) {
  const trains = [], by = new Map(); for (const l of L) { turned(l, 'a'); if (l.xb) turned(l, 'b'); l.h = h; l.ga = l.gb = null; if (l.do !== 'mesh' && l.do !== 'train') continue; l.off ??= l.ta - l.n * l.tb; l.e = Math.max(-2, Math.min(2, (l.ta - l.n * l.tb - l.off) * SOFT / h)); for (const k of ['a', 'b']) by.has(l[k]) ? by.get(l[k]).push(l) : by.set(l[k], [l]); }
  const seen = new Set(); for (const [b0, l0] of by) { if (seen.has(b0)) continue; const k0 = l0[0].a === b0 ? 'a' : 'b', node = (l, k, c, d) => { const o = { b: l[k], f: l['f' + k], w: l['w' + k], k: l['k' + k], c, d }; seen.add(o.b); return o; }, at = new Map([[b0, node(l0[0], k0, 1, 0)]]);
    for (const [b, o] of at) for (const l of by.get(b)) { if (l.a === b && !at.has(l.b)) at.set(l.b, node(l, 'b', o.c / l.n, (o.d + l.e) / l.n)); else if (l.b === b && !at.has(l.a)) at.set(l.a, node(l, 'a', o.c * l.n, o.d * l.n - l.e)); }
    let k = 0; for (const o of at.values()) k += o.c * o.c * o.k; const g = { at, k }; trains.push(g); for (const o of at.values()) o.b.train = g; }
  for (const g of trains) for (const l of L) for (const k of ['a', 'b']) if (l[k] && g.at.has(l[k])) l['g' + k] = g;
  for (const l of L) { const J = (l.J || 0) * 0.95; l.J = 0;
    if (l.do === 'ratchet') { l.way ||= 1; l.best = l.free || l.best === undefined ? l.ta : l.way > 0 ? Math.max(l.best, l.ta) : Math.min(l.best, l.ta); if (!l.free) { l.J = J; drive(l, 'a', J * l.way); } }
    // (the hands of a clock are balanced behind its dial, so that it need not lift them)
    if (l.do === 'hand') { const b = l.a, r = add(sub(b.p, l.fa.p), mv(l.fa.R, sub(l.pivot, l.fa.came)), -1); spin(b, l.wa, dot(cross(r, [0, b.m * g * h, 0]), l.wa)); }
    if (l.do === 'pin') l.at ??= l.ta;
    if (l.do === 'escapement') { l.stop ??= l.ta; l.way ??= 0; l.J = J; drive(l, 'a', l.way ? -J * l.way : J); }
    l.m = heft(l); }
  return trains;
}
export function mesh(g, mend) {
  let v = 0; for (const o of g.at.values()) { o.v = dot(sub(o.b.w, o.f.w), o.w); v += o.c * o.k * (o.v - (mend ? o.d : 0)); } v /= g.k;
  for (const o of g.at.values()) { const j = (o.c * v + (mend ? o.d : 0) - o.v) * o.k; spin(o.b, o.w, j); spin(o.f, o.w, -j); }
}
export function bite(l, mend) {
  if (l.do === 'mesh' || l.do === 'train' || l.do === 'hand') return;
  if (l.do === 'pin') { if (!l.out) drive(l, 'a', -(rate(l, 'a') + (mend ? (l.ta - l.at) * SOFT / l.h : 0)) * l.m); return; }
  if (l.do === 'ratchet') { if (l.free) { l.J = 0; return; } const J = Math.max(0, l.J - (rate(l, 'a') * l.way + (l.ta - l.best) * l.way * (mend ? SOFT : 0) / l.h) * l.m); drive(l, 'a', (J - l.J) * l.way); l.J = J; return; }
  // (a padded beam that a catapult's arm comes up against)
  if (l.do === 'stop') { const s = Math.sign(l.ta) || 1, over = l.ta * s - l.n * Math.PI / 180, J = Math.max(0, l.J + (rate(l, 'a') * s + (over < 0 ? over / l.h : mend ? Math.min(2, over * SOFT / l.h) : 0)) * l.m); drive(l, 'a', (l.J - J) * s); l.J = J; return; }
  // the wheel leans on its stop, from the side it is driven from; until that is known it is held both ways
  const w = l.way, gone = l.stop - l.ta; if (!w) { const j = -(rate(l, 'a') - gone * SOFT / l.h) * l.m; l.J += j; drive(l, 'a', j); return; }
  const J = Math.max(0, l.J + (rate(l, 'a') * w - Math.max(gone * w, 0) / l.h * 0.6 - Math.min(gone * w, 0) * SOFT / l.h) * l.m); drive(l, 'a', (l.J - J) * w); l.J = J;
}
/** after the step: the escapement ticks. `tick`: told of it; `g`: the pull here */
export function after(l, g, tick) {
  if (l.do !== 'escapement') return; const b = l.b, f = l.fb, x = l.wb, step = Math.PI / l.n, r = add(sub(b.p, f.p), mul(x, dot(sub(b.p, f.p), x)), -1), at = l.pivot && add(f.p, mv(f.R, sub(l.pivot, f.came))), arm = at ? sub(b.p, at) : r, out = sub(arm, mul(x, dot(arm, x))), I = l.kb + b.m * dot(out, out), slow = Math.sqrt(b.m * g * Math.max(0.01, len(out)) / I);
  if (l.J) { const F = (l.way || -Math.sign(l.J)) * Math.abs(l.J) / l.h; l.pull = (l.pull || 0) + (F - (l.pull || 0)) * 0.02; if (!l.way && Math.abs(l.pull) > 1e-4 && (l.told = (l.told || 0) + l.h) > 0.5) l.way = Math.sign(l.pull); }
  const w = rate(l, 'b'), most = 0.12 * slow; let dw = 0;
  if (!l.begun) { l.begun = true; dw = 0.1 * slow; }      // (whoever builds a clock sets its pendulum going)
  else if (l.was !== undefined && l.way && l.was * l.tb < 0 && Math.abs(l.tb) < 0.5) {
    l.stop += l.way * step; l.beat = (l.beat || 0) + 1; tick?.(l); const E = 0.6 * Math.abs(l.pull || 0) * step; if (Math.abs(w) < most) dw = Math.sign(w) * Math.min(most - Math.abs(w), Math.sqrt(w * w + 2 * E / I) - Math.abs(w)); }
  if (l.tb) l.was = l.tb; if (dw) { b.w = add(b.w, x, dw); b.v = add(b.v, cross(mul(x, dw), out)); }
}
