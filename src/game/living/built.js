// built.js — WHAT PEOPLE BUILD, AS AN ANIMAL FINDS IT (../things/): numbers only. Nothing here knows what a fence, a roof or a bridge
// is. A body as wide as it is either goes through a gap or does not; it steps over what is lower than its knees and leaps what its
// legs could lift it over by the pull of the place; what is flat and high is somewhere to settle; what has a roof over it is
// shelter; and what burns is as hot as its flames make it, a way off.
import { mv, nearest, ray, sub, tmv } from '../things/hull.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
/** how high it can leap (m): longer legs push for longer, less pull lets it rise further, and the very heavy do not leave the ground */
export const leapOf = (N, g) => (N.laws.stands && N.leg ? Math.min(12, 1.5 * Math.sqrt(N.leg) * (9.81 / g)) * clamp((3000 - N.laws.kg) / 2600, 0, 1) : 0);
/** how near a fire (kW) the skin can bear: where it falls to half a kW a square metre */
export const hotTo = (kw) => Math.sqrt(0.3 * kw / (4 * Math.PI * 0.5));

export function builtIn({ things, floor, g, met, free, seats = null }) {
  const bodies = () => things()?.physics.bodies || [], B = {};
  const by = (x, z, r) => bodies().filter((b) => Math.hypot(b.p[0] - x, b.p[2] - z) < b.r + r);
  // a leg's width at the knee, the body's width at the height it is carried
  const balls = (N) => { const r = Math.max(0.03, N.girth * 1.08), leg = N.leg || 0, s = Math.max(0.025, Math.min(r, leg * 0.3)); return leg > r * 1.5 ? [[leg * 0.35 + s, s], [Math.max(leg, leg * 0.35 + r), r]] : [[leg * 0.35 + r, r]]; };
  // a face of it with all of the ball beyond it: they are apart, and that is most of them
  const clear = (o, c, r) => { if (c[1] - r > o.hi || c[1] + r < o.lo) return true; for (let i = 0; i < o.n.length; i++) { const n = o.n[i]; if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] - o.at[i] > r) return true; } const x = o.p[0] - c[0], y = o.p[1] - c[1], z = o.p[2] - c[2], k = o.r + r; return x * x + y * y + z * z > k * k; };
  function deep(x, y, z, N, near, up = 0) { let d = Infinity; for (const [h, r] of balls(N)) { const c = [x, y + up + h, z]; for (const b of near) { if (Math.hypot(...sub(b.p, c)) > b.r + r) continue; for (const o of b.at) if (!clear(o, c, r)) d = Math.min(d, nearest(o, c).d - r); } } return d; }
  /** what it stands on at (x, z), coming from the height `y`: the ground, or a floor, a step, a plank or a bed of straw no higher than its knees can lift it */
  const knee = (N) => Math.max(0.03, (N.leg || 0) * 0.45);
  function on(x, z, N, y, near) { const g = floor(x, z); let top = g; for (const b of near) for (const o of b.at) { if (o.hi <= top + 0.004 || o.lo > y + knee(N) + 0.01 || Math.hypot(o.p[0] - x, o.p[2] - z) > o.r) continue; const from = o.hi + 0.5, h = ray(o, [x, from, z], [0, -1, 0], from - o.lo + 0.1), t = h && from - h.t; if (h && h.n[1] > 0.6 && t > top && t <= y + knee(N)) top = t; } return top; }
  B.tread = (x, z, N, y) => { const near = by(x, z, 0.1); return near.length ? on(x, z, N, y, near) : floor(x, z); };
  B.knee = knee;
  /** how much room it has where it would stand: less than nothing where something built is in its way */
  B.room = (x, z, N, y = null) => { const near = by(x, z, N.girth * 1.2 + 0.05); return near.length ? deep(x, y ?? on(x, z, N, floor(x, z), near), z, N, near) : Infinity; };
  // of all that is near, only the pieces that the line could touch: not those with both its ends beyond one of their upright faces
  const aside = (o, a, b, r) => { for (let i = 0; i < o.n.length; i++) { const n = o.n[i]; if (n[1] > 0.02 || n[1] < -0.02) continue; const e = o.at[i] + r; if (n[0] * a[0] + n[2] * a[2] > e + 0.02 * Math.abs(o.p[1]) && n[0] * b[0] + n[2] * b[2] > e + 0.02 * Math.abs(o.p[1])) return true; } return false; };
  const line = (a, b, w = 1.2) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return { l, ux: dx / (l || 1), uz: dz / (l || 1), near: bodies().filter((o) => { const t = clamp(((o.p[0] - a[0]) * dx + (o.p[2] - a[2]) * dz) / (l * l || 1), 0, 1); return Math.hypot(a[0] + dx * t - o.p[0], a[2] + dz * t - o.p[2]) < o.r + w; }).map((o) => ({ p: o.p, r: o.r, at: o.at.filter((x) => { const t = clamp(((x.p[0] - a[0]) * dx + (x.p[2] - a[2]) * dz) / (l * l || 1), 0, 1); return Math.hypot(a[0] + dx * t - x.p[0], a[2] + dz * t - x.p[2]) < x.r + w && !aside(x, a, b, w); }) })).filter((o) => o.at.length) }; };
  /** how far it gets from a toward b in a straight line, at its own width. Infinity: all the way */
  B.way = (a, b, N) => { const { l, ux, uz, near } = line(a, b, N.girth * 1.1 + 0.05); if (!near.length) return Infinity; const s = Math.max(0.05, Math.min(0.4, N.girth * 0.8)); let y = on(a[0], a[2], N, Math.max(a[1] || 0, floor(a[0], a[2])), near), was = deep(a[0], y, a[2], N, near); for (let t = s; t < l; t += s) { const x = a[0] + ux * t, z = a[2] + uz * t; y = on(x, z, N, Math.max(y, floor(x, z)), near); const d = deep(x, y, z, N, near); if (d < 0 && d <= was) return t; was = d; } return Infinity; };
  /** what stops it on the way from a toward b, leapt: { to, high } or null where it is too high, too deep, or there is nowhere to come down */
  B.over = (a, b, N, most = leapOf(N, g)) => {
    if (most < 0.1) return null; const at = B.way(a, b, N); if (at === Infinity || at > 1.6 + N.long) return null; const { l, ux, uz, near } = line(a, b), s = Math.max(0.04, N.girth * 0.6), far = at + 0.5 + most * 1.6; let end = null;
    for (let t = at + s; t <= Math.max(far, 0); t += s) { const x = a[0] + ux * t, z = a[2] + uz * t; if (deep(x, floor(x, z), z, N, near) > 0.02 && free(x, z)) { end = t + Math.max(0.08, N.long * 0.25); break; } } if (end === null || !l) return null;
    const to = [a[0] + ux * end, 0, a[2] + uz * end], y0 = floor(a[0], a[2]), y1 = floor(to[0], to[2]); if (Math.abs(y1 - y0) > most || !free(to[0], to[2]) || deep(to[0], y1, to[2], N, near) < 0) return null;
    for (let high = 0.1; high <= most; high += 0.08) { let ok = true; for (let t = 0; t <= end && ok; t += s) { const u = t / end; if (deep(a[0] + ux * t, y0 + (y1 - y0) * u + 4 * high * u * (1 - u), a[2] + uz * t, N, near) < -0.01) ok = false; } if (ok) return { to, high }; }
    return null;
  };
  /** whether it could come from a to b as straight as that, or over what is between */
  B.reach = (a, b, N) => (N.flies ? met([a[0], a[1] + N.girth + 0.05, a[2]], dirOf(a, b, N), Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) === Infinity : (() => { const t = B.way(a, b, N); if (t === Infinity) return true; const l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = Math.max(0, t - 0.5) / (l || 1); return !!B.over([a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u], b, N); })());
  const dirOf = (a, b, N) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); };
  /** somewhere high and level for one that flies to settle, near (x, z): { b, i, at: in the piece's own measure, p } */
  B.perch = (x, z, kg, wide, far, taken, R = Math.random) => {
    const all = by(x, z, far).filter((b) => b.m > kg * 4 && !b.parts.some((p) => p.lit) && Math.hypot(...b.v) < 0.3 && b.at.some((o) => o.hi - floor(o.p[0], o.p[2]) > 0.7)); if (!all.length) return null;
    for (let k = 0; k < 12; k++) {
      const b = all[Math.floor(R() * all.length)], o = b.at[Math.floor(R() * b.at.length)], v = o.v[Math.floor(R() * o.v.length)], w = o.v[Math.floor(R() * o.v.length)], u = R(), px = o.p[0] + ((v[0] + w[0]) / 2 - o.p[0]) * u * 0.92, pz = o.p[2] + ((v[2] + w[2]) / 2 - o.p[2]) * u * 0.92; let top = null;
      for (const c of by(px, pz, 0.1)) c.at.forEach((q, i) => { if (Math.hypot(q.p[0] - px, q.p[2] - pz) > q.r) return; const h = ray(q, [px, q.hi + 0.5, pz], [0, -1, 0], q.hi - q.lo + 1); if (h && (!top || q.hi + 0.5 - h.t > top.y)) top = { b: c, i, y: q.hi + 0.5 - h.t, n: h.n }; });
      if (!top || top.n[1] < 0.72 || top.b.m < kg * 4 || top.y - floor(px, pz) < 0.6 || taken.some((q) => Math.hypot(q.p[0] - px, q.p[2] - pz) < wide)) continue; const q = top.b.at[top.i], p = [px, top.y, pz]; return { b: top.b, i: top.i, at: tmv(q.m, sub(p, q.p)), p };
    }
    return null;
  };
  /** or a place in the crown of a tree, not the nearest one always: { tree, p } */
  B.bough = (x, z, wide, far, taken, R = Math.random) => { const all = (seats?.(x, z, far) || []).filter((t) => t.y - floor(t.x, t.z) > 1.5); for (let k = 0; k < 6 && all.length; k++) { const t = all[Math.floor(R() * all.length)], a = R() * TAU, r = t.r * Math.sqrt(R()), p = [t.x + Math.sin(a) * r, t.y - r * 0.25, t.z + Math.cos(a) * r]; if (!taken.some((q) => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < wide)) return { tree: true, p }; } return null; };
  /** where that is now, or null when it has gone, tipped or caught fire */
  B.held = (P) => { if (P.tree) return P.p; const o = P.b.at[P.i]; if (!o || !P.b.parts[P.i] || P.b.parts[P.i].lit || !bodies().includes(P.b) || Math.hypot(...P.b.v) > 1.2) return null; const w = mv(o.m, P.at); return [o.p[0] + w[0], o.p[1] + w[1], o.p[2] + w[2]]; };
  /** what settles on something weighs on it */
  B.weigh = (P, p, kg, dt, landing = false) => { if (P.tree) return; const phys = things()?.physics; if (!phys) return; if (landing && P.b.m < kg * 60) { P.b.asleep = false; P.b.still = 0; } if (!P.b.asleep) phys.press(P.b, P.i, p, [0, -kg * (landing ? 0.6 : g * Math.min(dt, 0.05)), 0]); };
  /** the places under something built that it fits, near (x, z), the nearest first */
  B.dens = (x, z, N, far = 18) => {
    const out = [], tall = Math.max(0.12, (N.leg + N.girth * 2) * 1.05); for (const b of by(x, z, far).filter((b) => b.r > N.girth * 1.5 && !b.parts.some((p) => p.lit)).slice(0, 24)) { const n = Math.min(3, Math.ceil(b.r / Math.max(0.4, N.long))); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const px = b.p[0] + i / (n + 0.5) * b.r, pz = b.p[2] + j / (n + 0.5) * b.r; if (Math.hypot(px - x, pz - z) > far || out.some((o) => Math.hypot(o[0] - px, o[2] - pz) < N.long * 0.8)) continue; const y = on(px, pz, N, floor(px, pz), by(px, pz, 0.1)), h = met([px, y + tall * 0.5, pz], [0, 1, 0], 6); if (h > 5 || h < tall * 0.5 || (y - floor(px, pz) < 0.004 && !free(px, pz)) || B.room(px, pz, N) < 0) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([u, v]) => met([px + u * N.long * 0.4, y + tall * 0.8, pz + v * N.long * 0.4], [0, 1, 0], 6) > 5).length) continue; out.push([px, 0, pz]); if (out.length > 40) break; } }
    return out.sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z)).slice(0, 14);
  };
  /** the ways in to such a place: points outside from which it is walked to straight */
  B.doors = (s, N) => { const far = 2.2 + N.long, out = []; for (let k = 0; k < 12; k++) { const a = k * TAU / 12, d = [s[0] + Math.sin(a) * far, 0, s[2] + Math.cos(a) * far]; if (free(d[0], d[2]) && B.room(d[0], d[2], N) > 0 && met([d[0], floor(d[0], d[2]) + 0.3, d[2]], [0, 1, 0], 6) > 5 && B.way(d, s, N) === Infinity) out.push(d); } return out; };
  /** what burns: { p, r: how near it can be borne }, one for each thing alight */
  B.fires = () => { const T = things(); if (!T?.flames || !T.physics.fire?.lit) return []; const all = new Map(); for (const f of T.flames()) { const k = f.b.thing ?? f.b, o = all.get(k) || { kw: 0, p: [0, 0, 0] }; o.kw += f.kw; for (let i = 0; i < 3; i++) o.p[i] += f.o.p[i] * f.kw; all.set(k, o); } return [...all.values()].filter((o) => o.kw > 0).map((o) => ({ p: o.p.map((v) => v / o.kw), kw: o.kw, r: hotTo(o.kw) })); };
  return B;
}
