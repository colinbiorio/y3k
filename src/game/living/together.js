// together.js — HOW ANIMALS LIVE WITH EACH OTHER. Numbers only. A few times a second each one learns who is near it: its own kind, who
// would hunt it, what it could hunt. All the rest follows from that: they keep together, graze over fresh ground, start up when one
// does, run from what hunts them, and call. A hunt is short, and most are lost; what is caught lies down as if asleep and goes back
// to the earth. The last few of a kind always get away, and young come sooner where there are few and not at all where it is full.
import { lifeOf } from '../../live.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
export const FULL = 40, CELL = 3, REGROWS = 420;          // animals in a place before no more are born; m of ground that is grazed as one; s for it to grow back
const alive = (q) => !(q.dying > 1), inSea = (N) => N.swims && !N.legs;

/** whether one kind hunts another: by what it eats, by their weights, by whether it could ever come to it */
export function hunts(L, M) {
  const a = L.d, m = M.laws.kg, k = L.laws.kg, N = L.nature, O = M.nature; if (L === M || a.name === M.d.name || !['meat', 'fish', 'insects'].includes(a.eats)) return false;
  if (a.eats === 'fish' ? !inSea(O) : a.eats === 'insects' ? m > 0.05 || inSea(O) : inSea(O) && !N.swims) return false; if (inSea(N) && !O.swims) return false;
  if (N.legs && !N.laws.stands && !N.flies) return false;
  const pack = L.list.filter(alive).length; return m < k * (pack > 2 ? 3 : 1.1) && m > k * 0.002;
}
const full = (L) => clamp(L.d.many + 2, 4, 8);
/** so few of them are left that they are too wary to be caught */
export const spared = (L) => Math.max(2, Math.floor(full(L) / 2));
/** each one's senses: q.sees = { mates: the nearest of its kind, threat, prey } */
const KNOWS = 1.2;          // s for which it remembers whether there is a way
function reaches(T, a, b, N) { const m = (a.ways ||= new Map()), k = m.get(b); if (k && T.now - k.t < KNOWS) return k.ok; if (m.size > 60) m.clear(); const ok = T.W.built.reach(a.p, b.p, N); m.set(b, { t: T.now - Math.random() * 0.4, ok }); return ok; }
export function sense(T, dt) {
  if ((T.sensed = (T.sensed ?? 0) - dt) <= 0) { T.sensed = 0.3; T.fires = T.W.built.fires(); }
  // herd by herd, never all of them in one moment
  if (!T.list.some((L) => L.kind === 'animal' && !(T.now - L.sensed < 0.3))) return; let turns = 0;
  const kinds = T.list.filter((L) => L.kind === 'animal' && !L.noair), who = new Map(kinds.map((L) => [L, kinds.filter((M) => hunts(L, M))]));
  for (const L of kinds) if (!(T.now - L.sensed < 0.3) && turns++ < Math.max(1, Math.ceil(kinds.length * dt / 0.25))) for (const q of (L.sensed = T.now, L.list)) {
    const range = clamp(9 + L.nature.long * 5, 9, 45), s = q.sees = { mates: [], threat: null, prey: null }; if (!alive(q)) continue;
    s.mates = L.list.filter((o) => o !== q && alive(o)).map((o) => ({ q: o, m: far(o, q) })).sort((a, b) => a.m - b.m).slice(0, 5);
    // one that hunts is seen from far; one that has eaten, or lies down, may come quite near, as it is on any plain
    for (const M of kinds) if (who.get(M).includes(L) && !((q.alt + (q.up || 0)) > 1.5 && !M.nature.flies)) for (const o of M.list) { if (!alive(o)) continue; const m = far(o, q), on = o.mode === 'chase' || (o.mode === 'stalk' && m < range * 0.45) || m < range * (o.fed < 0.35 ? 0.4 : 0.15) + M.nature.long; if (on && m < range && (!s.threat || m < s.threat.m) && reaches(T, o, q, M.nature)) s.threat = { q: o, m, L: M }; }
    if (L.d.eats !== 'plants' && q.fed < 0.5 && !(q.spent > 0)) for (const M of who.get(L)) { if (M.list.filter(alive).length <= spared(M)) continue; for (const o of M.list) { const m = far(o, q); if (!alive(o) || o.alt + (o.up || 0) > 0.4 && !L.nature.flies || L.t < 60 || M.t - (o.at || 0) < 150 || m > range * 2.5) continue; if ((!s.prey || m < s.prey.m) && reaches(T, q, o, L.nature)) s.prey = { q: o, m, L: M }; } }
  }
}
/** which way it goes among the others: toward `face`, but not into them, not far from them, and as they go */
export function among(q, L, face, tight = 1) {
  const M = q.sees?.mates; if (!M?.length || L.d.many < 2) return face; let x = Math.sin(face), z = Math.cos(face); const own = Math.max(0.35, L.nature.long * (q.alt > 0.3 ? 1.6 : 0.95));
  for (const { q: o } of M) { const dx = o.p[0] - q.p[0], dz = o.p[2] - q.p[2], m = Math.hypot(dx, dz) || 0.01, near = clamp(1 - m / (own * 1.5), 0, 1), out = clamp((m - own * 3.5) / (own * 8), 0, 0.35) * tight; x += (dx / m) * (out - near * 0.9); z += (dz / m) * (out - near * 0.9); if (o.v > 0.2) { x += Math.sin(o.yaw) * 0.12 * tight; z += Math.cos(o.yaw) * 0.12 * tight; } }
  return Math.atan2(x, z);
}
/** two bodies are never in one place: what is lighter gives way */
export function apart(T, may) {
  const all = []; for (const L of T.list) if (L.kind === 'animal') for (const q of L.list) if (q.alt < 0.3 && !q.leap && !q.perch?.on) all.push([q, L]);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const [a, A] = all[i], [b, B] = all[j], dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], room = (A.nature.girth + B.nature.girth) * 1.15; if (Math.abs(dx) > room || Math.abs(dz) > room || Math.abs(a.p[1] - b.p[1]) > room * 2) continue; const m = Math.hypot(dx, dz); if (m >= room) continue; const ux = m > 1e-3 ? dx / m : 1, uz = m > 1e-3 ? dz / m : 0, push = Math.min(0.03, (room - m) * 0.12), w = B.laws.kg / (A.laws.kg + B.laws.kg); for (const [q, L, s] of [[a, A, -push * w], [b, B, push * (1 - w)]]) if (may(q.p[0] + ux * s, q.p[2] + uz * s, q, L)) { q.p[0] += ux * s; q.p[2] += uz * s; } }
}
// ---- the ground they crop: bare where they have been, green again in some minutes
const cell = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
export const green = (T, x, z) => { const g = T.cropped?.get(cell(x, z)); return g ? clamp(g.v + (T.now - g.t) / REGROWS, 0, 1) : 1; };
export function crop(T, x, z, dt, kg) { const C = (T.cropped ||= new Map()), k = cell(x, z); C.set(k, { v: Math.max(0, green(T, x, z) - dt * clamp(kg ** 0.6 * 0.004, 0.002, 0.05)), t: T.now }); if (C.size > 600) for (const [c, g] of C) if (g.v + (T.now - g.t) / REGROWS >= 1) C.delete(c); }
/** where a herd goes on to: greener ground, never far from where it was first set down. `ok(x, z)`: whether it can stand there */
export function roam(L, T, dt, ok, R = Math.random) {
  const all = L.list.filter(alive); if (!all.length) return; if (!L.range) L.range = [all[0].home[0], all[0].home[1]]; L.herd ||= [...L.range]; L.move = (L.move ?? 40) - dt; if (L.move > 0) return; L.move = 45 + R() * 60;
  const eats = ['plants', 'seeds'].includes(L.d.eats), reach = clamp(6 + L.nature.long * 5, 7, 30); let best = null;
  for (let i = 0; i < 10; i++) { const a = R() * TAU, r = reach * Math.sqrt(R()), x = L.herd[0] + Math.cos(a) * r, z = L.herd[1] + Math.sin(a) * r, off = Math.hypot(x - L.range[0], z - L.range[1]); if (off > reach * 2.5 || !ok(x, z, all[0])) continue; const s = (eats ? green(T, x, z) : R()) - off / (reach * 5); if (!best || s > best.s) best = { x, z, s }; }
  if (best) L.herd = [best.x, best.z]; const gap = L.d.many > 1 ? Math.max(0.8, L.nature.long * 1.4) * Math.sqrt(all.length) : 0; for (const q of all) { const a = q.seed * 2.4, r = gap * (0.3 + (q.seed % 7) / 10); q.home = [L.herd[0] + Math.cos(a) * r, L.herd[1] + Math.sin(a) * r]; }
}
/** seconds until the next young, for a herd that is fed; null when there is no room. Few of them: soon; many: late */
export function brood(L, T) {
  // those past their prime are not counted: the next ones are there before they go
  const all = lifeOf(L.d.years), here = L.list.filter(alive), young = here.filter((q) => L.t - (q.at || 0) < all * 0.65).length; if (here.length > 1 && young < 2) return 45;
  const n = young, fare = T.list.filter((M) => M.kind === 'animal' && hunts(L, M)).reduce((s, M) => s + M.list.filter(alive).length, 0), most = fare ? Math.min(full(L), Math.max(2, Math.floor(fare / 4))) : full(L), total = T.list.reduce((s, M) => s + (M.kind === 'animal' ? M.list.length : 0), 0); if (n < 2 || n >= most || here.length >= most + 3 || total >= FULL) return null;
  return clamp(all / 7, 60, 480) * (0.4 + 1.2 * n / most) * clamp(0.5 * L.laws.kg ** 0.2, 0.4, 1.6);
}
