// sail.js — A BOAT GOES WHERE IT IS POINTED (physics.js, things.js). Two things make that so, and both are asked of the shape
// that was built, not of its name. A long hull, or a board let down under it, pushes the water aside when it slides sideways and
// slips through it end on. And a sail is a flat thing that is pressed square to its face, by how squarely and how fast the
// wind meets it, so set between the wind and the way ahead it drives a boat across the wind and even toward it. The hull holds
// what the sail would push sideways. Straight into the wind nothing drives it, as it is with any boat. Pure numbers.
import { MATTER } from '../../build.mjs';
import { add, cross, dot, len, mul, mv, placed, touch, unit } from './hull.js';

/** how far a thing has to be let down (or lifted) for the water to bear it: it is set afloat, not dropped. Null: it will not float */
export function afloatAt(bodies, sea) { const m = bodies.reduce((n, b) => n + b.m, 0), bears = (dy) => bodies.reduce((n, b) => n + b.parts.reduce((k, x, i) => { const o = b.at[i], W = x.wet; for (const q of W.at) k += RHO * W.v * Math.min(1, Math.max(0, (sea - dy - add(o.p, mv(o.m, q))[1]) / (2 * W.half) + 0.5)); return k; }, 0), 0); let lo = -12, hi = 3; if (bears(lo) <= m * 1.02) return null; for (let i = 0; i < 24; i++) { const c = (lo + hi) / 2; if (bears(c) > m) lo = c; else hi = c; } return lo; }
const RHO = 1025, CUTS = 8, PLATE = 1.2, LONG = 1.25;             // sea water; a hull is asked in so many cuts; a flat side's push; how much longer than wide has a side worth the name
export const SWING = 85 * Math.PI / 180;                         // as far as a sail is let round, either way
const REEF = 7, CREW = 3500, QUICK = 4;                                   // N·m the ropes that hold it bear; 1/s, how smartly it is hauled round

/** a hull seen from the side: which way is ahead (in the design), and each cut of it: where along, how low, how high */
export function hullOf(b) {
  if (b.hull0?.n === b.parts.length) return b.hull0; const span = (k) => { let lo = Infinity, hi = -Infinity; for (const x of b.parts) for (const v of corners(x)) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } return [lo, hi]; };
  const X = span(0), Z = span(2), w = X[1] - X[0], l = Z[1] - Z[0], k = w > l * 1.02 ? 0 : 2, [lo, hi] = k ? Z : X, L = hi - lo, W = Math.min(w, l), cuts = [];
  for (let i = 0; i < CUTS; i++) { const from = lo + L * i / CUTS, to = lo + L * (i + 1) / CUTS; let a = Infinity, z = -Infinity, c = 0, n = 0; for (const x of b.parts) { const vs = corners(x), e = Math.min(...vs.map((v) => v[k])), f = Math.max(...vs.map((v) => v[k])), g = Math.min(to, f) - Math.max(from, e); if (g < L / CUTS * 0.3) continue; const ys = vs.map((v) => v[1]); a = Math.min(a, ...ys); z = Math.max(z, ...ys); c += x.p[2 - k] * x.m; n += x.m; } if (n) cuts.push({ s: (from + to) / 2, a, z, c: c / n, d: L / CUTS }); }
  return (b.hull0 = { n: b.parts.length, k, L, W, cuts, slim: L > W * LONG, ahead: k ? [0, 0, 1] : [1, 0, 0], beam: k ? [1, 0, 0] : [0, 0, 1] });
}
const corners = (x) => { const o = placed(x.hull, x.p, x.q); return x.hull.ball ? [add(o.p, [x.hull.r, x.hull.r, x.hull.r], -1), add(o.p, [x.hull.r, x.hull.r, x.hull.r])] : x.hull.verts.map((v) => add(o.p, mv(o.m, v))); };
/** how much of a round tub's drag a hull has, end on: a canoe slips where a raft shoves */
export const slips = (b) => { const H = hullOf(b); return H.slim ? Math.max(0.18, Math.min(1, (H.W / H.L) ** 1.5 * 2)) : 1; };
/** the water that a hull would have to push aside to go sideways */
export function abeam(b, sea, h) {
  const H = hullOf(b); if (!H.slim) return; const n = unit(add(mv(b.R, H.beam), [0, 0, 0])); if (Math.abs(n[1]) > 0.8) return; const J = [0, 0, 0], T = [0, 0, 0]; let any = false;
  for (const c of H.cuts) {
    const at = [0, 0, 0]; at[H.k] = c.s; at[2 - H.k] = c.c; const top = add(b.p, mv(b.R, [at[0], c.z, at[2]])), foot = add(b.p, mv(b.R, [at[0], c.a, at[2]])), tall = c.z - c.a, wet = Math.max(0, Math.min(1, (sea - foot[1]) / Math.max(0.02, top[1] - foot[1]))) * tall; if (wet <= 0) continue;
    const p = add(foot, mv(b.R, [0, 1, 0]), wet / 2), r = add(p, b.p, -1), v = add(b.v, cross(b.w, r)), s = dot(v, n), F = mul(n, -Math.sign(s) * Math.min(Math.abs(s) * len(v) * 0.5 * RHO * PLATE * wet * c.d, Math.abs(s) * 0.25 * b.m / h / CUTS)); any = true;
    for (let q = 0; q < 3; q++) J[q] += F[q]; const t = cross(r, F); for (let q = 0; q < 3; q++) T[q] += t[q];
  }
  if (any) { b.v = add(b.v, J, b.im * h); b.w = add(b.w, mv(b.W, T), h); }
}

// ---- the sail, and who holds it
const upright = (p) => p.form === 'box' && ['canvas', 'leather'].includes(p.of) && !p.n[7] && !p.n[8] && p.n[4] > 0.5 && Math.min(p.n[3], p.n[5]) < 0.12 && Math.max(p.n[3], p.n[5]) > 0.4;
const stands = (p) => (p.form === 'pole' || p.form === 'beam') && Math.hypot(p.n[0] - p.n[3], p.n[2] - p.n[5]) < 0.15 * Math.abs(p.n[4] - p.n[1]) && Math.abs(p.n[4] - p.n[1]) > 1;
const lies = (p) => (p.form === 'pole' || p.form === 'beam') && Math.abs(p.n[4] - p.n[1]) < 0.2 * Math.hypot(p.n[0] - p.n[3], p.n[2] - p.n[5]);
/** a boat's sail, drawn fixed to its mast, turns about it, with its yards: that is how a sail is hung. { pieces, turns } */
export function rigged(pieces, turns = [], solids, most = 12) {
  const at = solids.map((x) => placed(x.hull, x.p, x.q)), out = [...pieces], ts = [...(turns || [])], near = (i, j) => !!touch(at[i], at[j], 0.09);
  pieces.forEach((m, i) => {
    if (!stands(m) || m.turn || m.loose || ts.length >= most) return; const top = Math.max(m.n[1], m.n[4]), sails = pieces.map((_, k) => k).filter((k) => upright(pieces[k]) && !out[k].turn && !pieces[k].loose && near(i, k) && at[k].hi <= top + 0.6 && Math.hypot(pieces[k].n[0] - (m.n[0] + m.n[3]) / 2, pieces[k].n[2] - (m.n[2] + m.n[5]) / 2) < Math.max(pieces[k].n[3], pieces[k].n[5]) * 0.75); if (!sails.length) return;
    // a foot of it that would foul what stands on the deck (a rail, a cabin) is cut short
    for (const s of sails) { let foot = at[s].lo; pieces.forEach((q, j) => { if (j !== i && !sails.includes(j) && !lies(q) && !q.loose && near(s, j) && at[j].hi < at[s].lo + (at[s].hi - at[s].lo) * 0.45) foot = Math.max(foot, at[j].hi + 0.12); }); pieces.forEach((q, j) => { if (lies(q) && !near(j, i) && near(s, j) && at[j].hi < at[s].lo + (at[s].hi - at[s].lo) * 0.45) foot = Math.max(foot, at[j].hi + 0.12); }); if (foot > at[s].lo) { const n = [...out[s].n], top = at[s].hi; n[1] = r3((top + foot) / 2); n[4] = r3(top - foot); out[s] = { ...out[s], n }; at[s] = placed({ ...solids[s].hull, verts: solids[s].hull.verts.map((v) => [v[0], v[1] * n[4] / pieces[s].n[4], v[2]]) }, [n[0], n[1], n[2]], solids[s].q); } }
    // only what the mast alone carries: a tent's wall is not a sail
    const team = [...sails, ...pieces.map((_, k) => k).filter((k) => lies(pieces[k]) && !out[k].turn && !pieces[k].loose && near(k, i) && sails.some((s) => near(s, k)))]; if (team.some((k) => pieces.some((_, j) => j !== i && !team.includes(j) && !pieces[j].loose && near(k, j)))) return;
    ts.push({ way: 'y', at: [(m.n[0] + m.n[3]) / 2, r3((at[sails[0]].lo + at[sails[0]].hi) / 2), (m.n[2] + m.n[5]) / 2].map(r3) }); for (const k of team) out[k] = { ...out[k], turn: ts.length };
    // and it is stepped: a block about its foot, without which the first gust, or somebody jumping aboard, has it over
    const foot = m.n[1] < m.n[4] ? m.n.slice(0, 3) : m.n.slice(3, 6), w = r3(Math.max(0.18, Math.min(0.5, at[i].hi - at[i].lo) * 0.7)), under = pieces.some((_, k) => k !== i && !team.includes(k) && near(k, i)); if (under && out.length < 72) out.push({ of: MATTER[m.of].look === 'wood' ? m.of : 'oak', form: 'box', n: [foot[0], r3(foot[1] + w / 2), foot[2], w, w, w, 0, 0, 0] });
  });
  return { pieces: out, turns: ts };
}
const r3 = (v) => Math.round(v * 1e3) / 1e3;
/** a hinge that is a sail's on its mast: its cloth, and which way it faces in the design */
export function sailOf(k, broadOf) {
  if (k.sail !== undefined) return k.sail; const cloth = Math.abs(k.way[1]) > 0.9 && k.B?.parts.filter((x) => MATTER[x.of].look === 'cloth' && (x.broad ??= broadOf(x))); if (!cloth?.length) return (k.sail = null);
  let n = [0, 0, 0], A = 0; for (const x of cloth) { const m = placed(x.hull, x.p, x.q).m, e = [m[x.broad.k], m[3 + x.broad.k], m[6 + x.broad.k]]; if (Math.abs(e[1]) > 0.5) continue; n = add(n, e, x.broad.A * (dot(n, e) < 0 ? -1 : 1)); A += x.broad.A; } return (k.sail = A > 0.2 ? { n: unit(n), A } : null);
}
const round = (a) => Math.atan2(Math.sin(a), Math.cos(a)), yawOf = (v) => Math.atan2(v[0], v[2]);
/** how far round it is set to drive a boat along `d` in a wind `w` (as it is felt aboard), both level: radians from where it was drawn */
export function trim(n0, d, w) { let best = 0, most = 0; for (let i = -17; i <= 17; i++) { const a = yawOf(n0) + i / 17 * SWING, n = [Math.sin(a), 0, Math.cos(a)], s = dot(n, w), f = s * dot(n, d), g = f - 0.12 * Math.abs(s * (n[0] * d[2] - n[2] * d[0])); if (g > most) { most = g; best = i / 17 * SWING; } } return { at: best, drive: most }; }
/** hold a sail where it is wanted: `helm` { b, sign, ease } is whoever sails it. Nobody there, or eased: it flies loose, edge on to the wind */
export function hold(k, helm, wind, h) {
  const { A, B, sail } = k, up = mv(A.R, [0, 1, 0])[1], n = mv(A.R, sail.n), felt = add(wind, A.v, -1), w = [felt[0], 0, felt[2]]; if (!k.kx || up < 0.5) return;
  let to = 0; B.cloth = true;      // (whoever stands there ducks under it: it does not sweep them off)
  B.reef = Math.min(1, (REEF / Math.max(REEF, len(w))) ** 1.6);      // (in a hard wind there is less of it up)
  const manned = helm?.b === A && !helm.ease; if (manned) { const d = mul(mv(A.R, hullOf(A).ahead), helm.sign), t = trim(n, unit([d[0], 0, d[2]]), w); to = t.drive > 0.03 * len(w) ? t.at : loose(n, w); k.drive = t.drive / Math.max(0.5, len(w)); if (up < 0.985) to = to + (loose(n, w) - to) * Math.min(1, (0.985 - up) * 14); } else to = len(w) > 0.3 ? loose(n, w) : 0;
  k.to = k.to === undefined ? to : k.to + Math.max(-1.2 * h, Math.min(1.2 * h, to - k.to));
  const a = round(yawOf(mv(B.R, sail.n)) - yawOf(n)), x = mv(A.R, k.way), s = k.way[1] > 0 ? 1 : -1, rel = dot(add(B.w, A.w, -1), x) * s, J = Math.max(-CREW * h, Math.min(CREW * h, k.kx * (QUICK * round(k.to - a) - rel))) * s; k.at0 = a;
  A.w = add(A.w, mv(A.W, x), -J); B.w = add(B.w, mv(B.W, x), J);
}
// edge on to the wind, whichever way round is nearer
function loose(n, w) { const a = round(yawOf(w) + Math.PI / 2 - yawOf(n)), b = round(a + Math.PI), c = Math.abs(a) < Math.abs(b) ? a : b; return Math.max(-SWING, Math.min(SWING, c)); }
/** which way the wind meets a boat: 0 from behind, 180 from ahead */
export const off = (b, sign, wind) => { const d = mul(mv(b.R, hullOf(b).ahead), sign); return Math.abs(round(yawOf(d) - yawOf(wind))) * 180 / Math.PI; };
export const RUDDER = 0.16;                                     // m² of blade in the hand of whoever steers
