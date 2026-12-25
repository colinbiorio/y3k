// beast.js — HOW ANIMALS LIVE (../../live.mjs): numbers only. Each one is young and grows, is hungry and eats, tires and lies down,
// sleeps at night, keeps away from whoever frightens it or comes to look, and grows old. It goes as fast as the length of its
// legs and the pull of the place let it; it flies if its wings can lift it in the air there is; it swims where there is water.
import { bodyLaws, lifeOf, paces } from '../../live.mjs';
import { beastBones } from './beast-shape.js';
import { grown } from './plant.js';
import { seeded } from './plant-shape.js';

import { among, brood, crop, green, hunts, roam, spared } from './together.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, turnTo = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); };
export const GROWS = 150, FED = 14;                     // s from young to full size; s of eating that fills it
/** what it is, worked out once: its weight, its legs, its paces, whether it stands, flies, swims */
export function natureOf(d, W) {
  const laws = bodyLaws(d, W.g, W.air), rig = beastBones(d), legs = rig.legs.filter((l) => l.is === 'leg'), leg = legs.length ? legs.reduce((n, l) => n + l.a[1], 0) / legs.length : 0, girth = Math.max(...rig.cones.filter((c) => rig.bones[c.bone].is === 'body').map((c) => Math.max(c.ra, c.rb))), stands = legs.length >= 2 && laws.needs < girth * 0.85;
  const z = rig.cones.flatMap((c) => [c.a[2], c.b[2]]), y = rig.cones.map((c) => Math.min(c.a[1] - c.ra, c.b[1] - c.rb)), p = paces(leg || girth * 1.5, W.g);
  return { laws: { kg: laws.kg < 1 ? Math.round(laws.kg * 1000) / 1000 : Math.round(laws.kg * 10) / 10, stands }, thin: stands ? Math.max(1, laws.thin) : 1, leg, girth, long: Math.max(...z) - Math.min(...z), low: Math.min(...y), walk: legs.length ? p.walk : Math.min(0.6, girth * 2 + 0.05), run: legs.length ? p.run : Math.min(1.6, girth * 5 + 0.15), flies: !!laws.wing?.lifts, wing: laws.wing, swims: d.swims === true || (!legs.length && rig.fins.length > 0 && !laws.wing), legs: legs.length };
}
export function born(q, L, R) { return { p: q, yaw: R() * TAU, v: 0, mode: 'look', left: 1 + R() * 3, to: null, home: [q[0], q[2]], fed: 0.55 + 0.3 * R(), rest: 0.8, step: R(), alt: 0, vy: 0, head: 0, size: 0.93 + 0.14 * R(), flap: R(), lag: R() * 0.1, seed: R() * 100, down: 0, turn: 0 }; }
export const big = (L, q) => { const u = clamp((L.t - q.lag * GROWS - (q.at || 0)) / GROWS, 0, 1); return q.size * (0.38 + 0.62 * (1 - (1 - u) ** 1.7)); };

/** one herd of them, a moment later. false when the last of them has gone */
export function live(L, dt, T, person, hour) {
  const W = T.W, d = L.d, N = L, all = lifeOf(d.years); L.t += dt; L.look = (L.look ?? 0) - dt; if (L.look <= 0) { L.look = 2; const q = L.list[0]; L.noair = !W.breath && !W.shut(q.p[0], q.p[1] + 0.3, q.p[2]); }
  // where there are two of a kind and they are fed, there are young
  if (L.t > GROWS * 1.5) { const s = brood(L, T); if (s === null || L.noair) L.brood = null; else if ((L.brood = Math.min(L.brood ?? s, s) - dt) < 0) { L.brood = s; const m = L.list.find((q) => q.fed > 0.4 && !q.dying && L.t - (q.at || 0) > GROWS); if (m) { const R = seeded(L.id * 77 + Math.round(L.t)), y = born([...m.p], L, R); y.at = L.t; y.lag = 0; y.home = [...m.home]; L.list.push(y); } } }
  if ((L.denT = (L.denT ?? 0) - dt) <= 0) { L.denT = 15; const q = L.list[0]; L.dens = L.nature.swims && !L.nature.legs ? [] : W.built.dens(q.p[0], q.p[2], L.nature); }
  if (!L.noair) roam(L, T, dt, (x, z, q) => goes(x, z, { p: [x, 0, z] }, W, L.nature, T) && (L.nature.flies || W.built.way(q.p, [x, 0, z], L.nature) === Infinity));
  for (const q of L.list) one(q, L, dt, T, person, hour, all);
  L.list = L.list.filter((q) => !(q.dying > (L.noair ? 45 : 75))); return L.list.length > 0;
}
function one(q, L, dt, T, person, hour, all) {
  const W = T.W, d = L.d, N = L.nature, R = Math.random, age = L.t - (q.at || 0), old = age / all, k = big(L, q), span = 0.92 + (q.seed % 1) * 0.3, spry = old > 0.8 ? 0.6 : 1, water = N.swims && !N.legs;
  if (q.taken) q.dying = Math.max(1.1, q.dying || 0) + dt * 1.6; else if (old > span || L.noair) q.dying = (q.dying || 0) + dt; else if (q.dying && !L.noair) q.dying = 0;
  if (q.dying > (L.noair ? 5 : 1)) { q.mode = 'lie'; q.v *= 1 - Math.min(1, dt * 3); q.alt = Math.max(0, q.alt - dt * 3); q.down = Math.min(1, q.down + dt * 0.8); q.head += (0.9 - q.head) * dt; settle(q, W, N, k, dt); return; }
  // (its fire: the bigger, the longer a meal lasts it)
  q.spent = Math.max(0, (q.spent || 0) - dt); q.hush = Math.max(0, (q.hush || 0) - dt); q.fed = clamp(q.fed - dt / ((110 * L.laws.kg ** 0.25 + 30) * (d.eats === 'meat' || d.eats === 'fish' ? 2.5 : 1)) * (q.v > N.walk * 1.5 ? 2 : 1) * (q.alt > 0.3 ? 1.3 : 1) * (q.mode === 'sleep' ? 0.35 : q.mode === 'lie' ? 0.7 : 1), 0, 1); q.left -= dt;
  if (q.leap) return leap(q, L, dt, T);
  if (q.perch?.on) { const p = W.built.held(q.perch); if (p && q.mode !== 'fly') { q.p[0] = p[0]; q.p[2] = p[2]; q.up = p[1] - W.floor(p[0], p[2]); W.built.weigh(q.perch, p, L.laws.kg * k ** 3, dt); } else { off(q); q.mode = 'fly'; q.left = 6 + R() * 6; q.to = null; } }
  const dx = person ? q.p[0] - person.p[0] : 99, dz = person ? q.p[2] - person.p[2] : 99, near = Math.hypot(dx, dz), fast = person ? Math.hypot(person.v?.[0] || 0, person.v?.[2] || 0) : 0;
  // it gets used to somebody who keeps still near it, and forgets that at once when they run at it
  q.used = near > 14 ? Math.max(0, (q.used || 0) - dt / 300) : Math.max(0, Math.min(1, (q.used || 0) + (fast > 3 ? -dt * 0.6 : fast < 1.6 ? dt / 45 : 0)));
  const wary = { shy: 7, calm: 1.6, bold: 0 }[d.temper] * (1 - 0.8 * q.used) + (fast > 4 ? 4 : 0) * (d.temper === 'bold' ? 0 : 1);
  if (near < wary && q.mode !== 'flee' && N.laws !== undefined) { q.mode = 'flee'; q.left = 2.5 + R() * 2; q.to = null; q.then = q.via = null; if (N.flies && T.W.roof(q.p[0], q.p[1] + N.girth, q.p[2]) > 6) { q.mode = 'fly'; q.left = 9 + R() * 8; q.to = null; aloft(L); } }
  // a fire is kept away from, the shy the furthest; the bold and the calm may lie down where it is only warm
  q.heed = { shy: 3, calm: 1.5, bold: 1.15 }[d.temper]; if (T.fires?.length && !water) for (const f of T.fires) { const m = Math.hypot(f.p[0] - q.p[0], f.p[1] - q.p[1], f.p[2] - q.p[2]); if (m < f.r * q.heed && q.mode !== 'flee' && q.mode !== 'fly') { q.mode = N.flies && W.roof(q.p[0], q.p[1] + N.girth, q.p[2]) > 6 ? 'fly' : 'flee'; q.left = 1.5 + R() * 2; q.to = null; q.scare = { p: f.p, fire: true }; if (q.mode === 'fly') { q.left = 9; aloft(L); } } }
  // what hunts it, seen: it looks up, and if that comes on, it goes, and the others with it
  const S = q.sees || {}, foe = S.threat; if (foe && (N.laws.stands || N.flies || water)) { const scared = q.mode === 'flee' || (q.mode === 'fly' && q.left > 3); if (!scared) { q.mode = 'flee'; call(q, L, T, 'alarm'); if (N.flies && W.roof(q.p[0], q.p[1] + N.girth, q.p[2]) > 6) { q.mode = 'fly'; q.to = null; aloft(L); } } q.scare = foe.q; q.left = Math.max(q.left, q.mode === 'fly' ? 7 : 1.6); }
  else if (q.mode !== 'flee') { if (!(q.scare?.fire && q.mode === 'fly' && q.left > 0)) q.scare = null; const up = d.many > 1 && q.mode !== 'sleep' && !(q.ran > L.t) && S.mates?.find((o) => o.m < 6 + N.long * 4 && o.q.scare && o.q.left > 1 && (o.q.mode === 'flee' || o.q.mode === 'fly')); if (up && !(q.mode === 'fly')) { q.mode = up.q.mode; if (q.mode === 'fly') aloft(L); q.left = up.q.left; q.to = null; q.scare = up.q.scare; q.ran = L.t + 12; } }
  if (q.perch?.on && ['flee', 'go', 'eat', 'stalk', 'chase'].includes(q.mode)) { q.mode = 'fly'; q.left = Math.max(q.left, 5); q.to = null; aloft(L); }
  if (q.mode === 'fly' && q.perch) off(q);
  if (q.mode === 'flee' || q.mode === 'fly') q.then = q.via = null;
  if (q.mode === 'stalk' || q.mode === 'chase') hunt(q, L, dt, T, R);
  // (what is in the air comes down first: a bird lands)
  if ((q.left <= 0 && q.mode !== 'fly' && (q.mode !== 'land' || q.left < -25)) || (q.to && Math.hypot(q.to[0] - q.p[0], q.to[2] - q.p[2]) < Math.max(0.25, N.long * 0.4) && q.mode === 'go')) next(q, L, T, person, near, hour, R);
  let want = 0, face = null; const run = N.run * spry * Math.sqrt(k), walk = N.walk * spry * Math.sqrt(k);
  // it stands off from what it has caught, its head to it
  if (q.mode === 'eat' && q.catch && q.meat) { const mx = q.meat.p[0] - q.p[0], mz = q.meat.p[2] - q.p[2], m = Math.hypot(mx, mz); face = Math.atan2(mx, mz); if (m < q.reach) { const s = Math.min(dt * 0.6, q.reach - m), ux = m > 0.05 ? mx / m : Math.sin(q.yaw), uz = m > 0.05 ? mz / m : Math.cos(q.yaw); if (goes(q.p[0] - ux * s, q.p[2] - uz * s, q, W, N, T)) { q.p[0] -= ux * s; q.p[2] -= uz * s; } } }
  else if (q.mode !== 'eat' && !q.shares) q.meat = null;
  if (q.mode === 'go' && q.to) { want = walk * (q.hurry ? 2 : 1); face = Math.atan2(q.to[0] - q.p[0], q.to[2] - q.p[2]); }
  else if (q.mode === 'stalk') { want = walk * 0.7; face = Math.atan2(q.prey.q.p[0] - q.p[0], q.prey.q.p[2] - q.p[2]); }
  else if (q.mode === 'chase') { want = run * 1.22; const o = q.prey.q, u = clamp(q.gap / Math.max(1, run), 0, 1) * o.v; face = Math.atan2(o.p[0] + Math.sin(o.yaw) * u - q.p[0], o.p[2] + Math.cos(o.yaw) * u - q.p[2]); q.rest -= dt * 0.05; }
  else if (q.mode === 'flee') { want = run; const den = haven(q, L); face = den ? Math.atan2(den[0] - q.p[0], den[2] - q.p[2]) : q.scare ? Math.atan2(q.p[0] - q.scare.p[0], q.p[2] - q.scare.p[2]) + Math.sin(q.seed + L.t * 1.7) * 0.5 : Math.atan2(dx, dz) + Math.sin(q.seed + L.t) * 0.4; q.rest -= dt * 0.12; }
  else if (q.mode === 'look' && person && near < 14) face = Math.atan2(-dx, -dz);
  if (face !== null && (q.mode === 'go' || q.mode === 'flee')) { face = among(q, L, face, q.mode === 'flee' ? 1.6 : 1); if (q.mode === 'go' && d.many > 1 && q.to && S.mates?.length) { const v = S.mates.reduce((a, o) => a + (o.q.mode === 'go' ? o.q.v : 0), 0) / S.mates.length; if (v > 0.1) want = want * 0.7 + v * 0.3; } }
  if (!N.laws?.stands && N.legs && !N.flies) want *= 0;
  // ---- in the air: up while there is somewhere to go, a circle round, and down to stand again
  if (q.mode === 'fly' && N.flies) {
    const v = clamp(N.wing.v * 1.15, 1.2, 15); const flock = d.many > 1, K = flock ? (L.sky ||= {}) : q; if (!K.to || Math.hypot(K.to[0] - q.p[0], K.to[2] - q.p[2]) < v * 0.8) { const a = R() * TAU, r = 5 + R() * Math.min(38, v * 3.5), h = flock && L.herd ? L.herd : q.home; K.to = [h[0] + Math.cos(a) * r, 0, h[1] + Math.sin(a) * r]; K.high = 2.6 + R() * Math.min(14, v * 1.3); } if (flock && !(K.left > L.t - 25)) K.left = L.t + 14 + R() * 24; if (flock) { q.to = [...K.to]; q.high = Math.max(1.5, K.high + ((q.seed % 5) - 2.5) * N.long * 0.7); if (!q.scare) q.left = Math.max(-1, K.left - L.t + (q.seed % 3)); }
    if (q.left < 0) { q.mode = 'land'; if (L.sky) L.sky.to = null; const P = R() < 0.8 && q.fed > 0.3 ? sit(q, L, W, R) : null; if (P) { q.perch = P; q.to = [P.p[0], 0, P.p[2]]; } else q.to = spotBy(q, T, N, R, 14); } want = v; face = Math.atan2(q.to[0] - q.p[0], q.to[2] - q.p[2]); if (flock) face = among(q, L, face, 1.8); q.vy += clamp(((q.high || 3) - q.alt) * 0.8 - q.vy, -3, 3) * dt * 2; q.rest -= dt * 0.012;
  } else if (q.mode === 'land') { const l = q.to ? Math.hypot(q.to[0] - q.p[0], q.to[2] - q.p[2]) : 0, v = clamp(N.wing.v, 1, 12); want = clamp(l * 0.9, 0.4, v); face = q.to ? Math.atan2(q.to[0] - q.p[0], q.to[2] - q.p[2]) : null; const sit = q.perch ? q.perch.p[1] - W.floor(q.p[0], q.p[2]) : 0, high = sit + clamp(l * 0.35 - (sit ? 0.12 : 0.4), 0, 9); q.vy += (clamp((high - q.alt) * (sit ? 2 : 1), -2.4, sit ? 2.4 : 1.5) - q.vy) * Math.min(1, dt * (sit ? 5 : 3));
    // down on what is built: its feet close on it, and its weight comes on
    if (sit && l < 0.35 + N.long * 0.3 && Math.abs(q.alt - sit) < 0.16) { const p = W.built.held(q.perch); if (p) { q.perch.on = true; q.p = p; q.up = p[1] - W.floor(p[0], p[2]); q.alt = 0; q.vy = 0; q.v = 0; q.mode = 'look'; q.left = 6 + R() * 14; W.built.weigh(q.perch, p, L.laws.kg, dt, true); } else q.perch = null; }
    else if (!sit && q.alt <= 0.02 && l < 2.5) { q.mode = 'look'; q.left = 2 + R() * 3; q.alt = 0; q.vy = 0; q.home = [q.p[0], q.p[2]]; } }
  else if (q.alt > 0) q.vy -= W.g * dt * 0.4; else q.vy = 0;
  q.alt = Math.max(0, q.alt + q.vy * dt); if (q.alt === 0 && q.vy < 0) q.vy = 0;
  if (water) { want = q.mode === 'flee' ? N.run * 2 : Math.max(want, N.walk * 0.7 + N.long * 0.25); if (!face && q.to) face = Math.atan2(q.to[0] - q.p[0], q.to[2] - q.p[2]); if (!q.to || q.mode === 'look') next(q, L, T, person, near, hour, R); }
  const agile = q.alt > 0.1 ? 1.1 + 2.5 / (1 + N.wing.v * 0.4) : water ? 1.6 : 3.2 / (0.6 + N.long * 0.5), was = q.yaw; if (face !== null) q.yaw = turnTo(q.yaw, face, dt * agile); q.turn += ((q.yaw - was) / Math.max(1e-4, dt) - q.turn) * Math.min(1, dt * 5);
  q.v += (want - q.v) * Math.min(1, dt * (q.alt > 0.1 ? 1.4 : 4)); const s = q.v * dt, nx = q.p[0] + Math.sin(q.yaw) * s, nz = q.p[2] + Math.cos(q.yaw) * s;
  if (q.perch?.on) q.v = 0; else if (q.alt > 1 || goes(nx, nz, q, W, N, T)) { q.p[0] = nx; q.p[2] = nz; } else if (over(q, L, T)) return; else { q.v *= 0.3; if (q.mode === 'flee') q.yaw += dt * 5; else { q.to = null; q.left = Math.min(q.left, 0.4); } }
  q.step = (q.step + (q.v * dt) / Math.max(0.03, strideOf(N, q.v, k, W.g))) % 1e4; q.flap += dt * (N.wing ? N.wing.beat * (q.vy > 0.3 || q.alt < 2 ? 1 : 0.75) : 1);
  const lying = q.mode === 'lie' || q.mode === 'sleep' || (N.legs && !N.laws.stands && !N.flies); q.down += clamp((lying ? 1 : 0) - q.down, -dt * 1.4, dt * 0.9); const low = q.mode === 'eat' ? 1 : q.mode === 'stalk' ? 0.45 : q.mode === 'sleep' ? 0.8 : 0; q.head += clamp(low - q.head, -dt * 1.6, dt * 1.6);
  if (q.mode === 'eat') { const grass = !q.meal && !q.catch && (d.eats === 'plants' || d.eats === 'seeds'); q.fed = Math.min(1, q.fed + dt / (grass ? 30 * L.laws.kg ** 0.25 + 10 : FED) * (grass ? 0.25 + 0.75 * green(T, q.p[0], q.p[2]) : 1)); if (grass) crop(T, q.p[0], q.p[2], dt, L.laws.kg); if (q.meal) { q.meal.cut = Math.min(1, (q.meal.cut || 0) + dt * clamp(L.laws.kg ** 0.6 * 0.02, 0.01, 0.3) / Math.max(0.3, q.meal.big)); if (q.meal.cut >= 0.95) q.left = 0; } }
  if (q.answer > 0 && (q.answer -= dt) <= 0) call(q, L, T, 'call');
  if (q.mode === 'lie' || q.mode === 'sleep') q.rest = Math.min(1, q.rest + dt / 40); else q.rest = Math.max(0, q.rest - dt / 600);
  settle(q, W, N, k, dt);
}
/** the length of a stride at a speed: longer as it goes faster, by the pull (Alexander) */
export const strideOf = (N, v, k, g) => { const h = Math.max(0.02, (N.leg || N.girth * 1.5) * k); return 2.3 * h * Math.max(0.12, (v * v) / (g * h)) ** 0.3; };
/** up from what it sat on */
/** somewhere to settle: what is built, or a tree when it is light enough for a bough. A flock keeps to the tree one of it sits in */
function sit(q, L, W, R) {
  const N = L.nature, wide = Math.max(0.12, N.long * 0.8), taken = L.list.filter((o) => o !== q && o.perch).map((o) => ({ p: o.perch.p })), bough = () => { if (L.laws.kg > 6) return null; const m = L.d.many > 1 && R() < 0.6 && L.list.find((o) => o !== q && o.perch?.tree); return (m && W.built.bough(m.perch.p[0], m.perch.p[2], wide, 1.5, taken, R)) || W.built.bough(q.home[0], q.home[1], wide, 30, taken, R); };
  const roof = () => W.built.perch(q.home[0], q.home[1], L.laws.kg, wide, 26, taken, R); return R() < 0.5 ? bough() || roof() : roof() || bough();
}
function off(q) { if (q.perch?.on) { q.alt = q.up; q.vy = 0.8; } q.perch = null; q.up = 0; }
/** what is in its way is leapt, when it wants the other side enough: after what it hunts, away from what hunts it, or hungry for what grows there */
function over(q, L, T) {
  const W = T.W; if (q.alt > 0 || !['chase', 'stalk', 'flee', 'go'].includes(q.mode) || (q.mode === 'go' && !q.wants) || q.tried > L.t) return false; q.tried = L.t + 1.5;
  const u = q.yaw, o = W.built.over(q.p, [q.p[0] + Math.sin(u) * 3, 0, q.p[2] + Math.cos(u) * 3], L.nature); if (!o) return false; q.leap = { a: [...q.p], b: [o.to[0], W.floor(o.to[0], o.to[2]), o.to[2]], high: o.high, t: 0, T: 2 * Math.sqrt(2 * o.high / W.g) }; return true;
}
function leap(q, L, dt, T) { const J = q.leap; J.t += dt; const u = Math.min(1, J.t / J.T); q.p[0] = J.a[0] + (J.b[0] - J.a[0]) * u; q.p[2] = J.a[2] + (J.b[2] - J.a[2]) * u; q.p[1] = J.a[1] + (J.b[1] - J.a[1]) * u + 4 * J.high * u * (1 - u); q.v = Math.hypot(J.b[0] - J.a[0], J.b[2] - J.a[2]) / J.T; if (u >= 1) q.leap = null; }
/** somewhere under a roof to run to, when that is not toward what frightens it */
function haven(q, L) {
  if (!L.dens?.length || q.scare?.fire || L.nature.flies) return null; let best = null; for (const d of L.dens) { const dx = d[0] - q.p[0], dz = d[2] - q.p[2], m = Math.hypot(dx, dz); if (m > 22 || m < 0.3) { if (m < 0.3) return d; continue; } if (q.scare) { const fx = q.scare.p[0] - q.p[0], fz = q.scare.p[2] - q.p[2]; if ((dx * fx + dz * fz) / (m * (Math.hypot(fx, fz) || 1)) > 0.4) continue; } if (!best || m < best.m) best = { d, m }; }
  return best && best.d;
}
/** a flock that was put up stays up for a while */
function aloft(L) { if (L.d.many > 1) { L.sky ||= {}; L.sky.left = Math.max(L.sky.left || 0, L.t + 12); } }
/** after what it means to eat: slowly and low, then a short rush; it is soon out of breath */
function hunt(q, L, dt, T, R) {
  const N = L.nature, P = q.prey, o = P?.q, stop = () => { q.prey = null; q.mode = 'look'; q.left = 3 + R() * 3; q.to = null; }; if (!o || !P.L.list.includes(o) || o.dying || P.L.list.filter((x) => !x.dying).length <= spared(P.L)) return stop();
  q.gap = Math.hypot(o.p[0] - q.p[0], o.p[2] - q.p[2]); q.left = 5; q.at0 = (q.at0 || 0) + dt; const near = clamp(N.run * 1.4, 1.2, 9), touch = (N.long + P.L.nature.long) * 0.42;
  if (q.mode === 'stalk') { if (q.gap < near || (o.mode === 'flee' && q.gap < near * 2)) { q.mode = 'chase'; q.at0 = 0; } else if (q.at0 > 40 || q.gap > 60) { q.spent = 25; stop(); } return; }
  if (q.gap < touch && !o.leap && o.alt + (o.up || 0) < 0.4 + (N.flies ? 9 : 0)) { o.taken = true; q.prey = null; q.meat = o; q.reach = N.long * 0.5 + P.L.nature.long * 0.3; q.mode = 'eat'; q.catch = true; q.left = 16 + R() * 6; q.fed = Math.max(q.fed, 0.4); q.spent = 900; for (const m of L.list) if (m !== q && Math.hypot(m.p[0] - q.p[0], m.p[2] - q.p[2]) < 25 && !m.dying) { m.prey = null; m.mode = 'go'; m.to = [o.p[0] + Math.sin(m.seed) * touch, 0, o.p[2] + Math.cos(m.seed) * touch]; m.left = 9; m.shares = 12; m.meat = o; m.reach = q.reach; } return; }
  if (q.at0 > 6.5 || q.gap > 45) { q.spent = 45 + R() * 45; q.rest = Math.min(q.rest, 0.3); stop(); }
}
/** it calls: view.js hears T.events (voice.js has the sound). No more often than its breath lets it */
export function call(q, L, T, why) { if (q.hush > 0 || q.dying || (why === 'alarm' && T.now < (L.cried || 0))) return; if (why === 'alarm') L.cried = T.now + 9; q.hush = why === 'alarm' ? 2.5 : 5; T.events.push({ type: 'call', at: [q.p[0], q.p[1] + L.nature.girth, q.p[2]], L, q, why, young: Math.max(0, 1 - (L.t - (q.at || 0)) / GROWS) }); if (T.events.length > 24) T.events.shift(); }
function settle(q, W, N, k, dt) { if (q.perch?.on) { q.p[1] = W.floor(q.p[0], q.p[2]) + q.up; return; } const g = W.floor(q.p[0], q.p[2]), y0 = N.swims && !N.legs ? g : W.built.tread(q.p[0], q.p[2], N, Math.max(g, q.p[1] - q.alt)); q.up2 = y0 > g + 0.004; const sea = W.sea, y = N.swims && sea !== null && y0 < sea ? Math.max(y0 + N.girth * k - N.low * k, sea - Math.max(0.12, Math.min(1.2, (sea - y0) * 0.45)) - N.girth * k) : sea !== null && !N.swims && y0 < sea - 0.4 ? sea - 0.4 : y0, to = y + q.alt; q.p[1] += q.alt > 0.05 ? to - q.p[1] : (to - q.p[1]) * Math.min(1, dt * 12); }
/** whether it can go to (x, z) from where it is: over ground, or up on what is built and along it, a bridge over water too */
export function goes(x, z, q, W, N, T) {
  const g = W.floor(x, z), wet0 = W.sea !== null && g < W.sea - 0.05; if (N.swims && !N.legs) return wet0 && g < W.sea - N.girth * 1.6;
  const y0 = q.yaw === undefined ? W.floor(q.p[0], q.p[2]) : q.p[1] - (q.alt || 0), y = W.built.tread(x, z, N, Math.max(y0, q.yaw === undefined ? -Infinity : Math.min(g, y0 + 0.5))), up = y > g + 0.004;
  if (!up && wet0 && !N.swims && g < W.sea - Math.max(0.08, N.leg * 0.5)) return false;
  const rise = y - y0, step = Math.hypot(x - q.p[0], z - q.p[2]) * 1.6; if (Math.abs(rise) > Math.max(0.12, step, up || q.up2 ? W.built.knee(N) + 0.03 : 0)) return false;
  if (T?.fires) for (const f of T.fires) { const m = Math.hypot(f.p[0] - x, f.p[2] - z); if (m < f.r * (q.heed || 1.3) && m < Math.hypot(f.p[0] - q.p[0], f.p[2] - q.p[2])) return false; }
  const room = W.built.room(x, z, N, y); if (room < 0 && room <= W.built.room(q.p[0], q.p[2], N, y0)) return false;          // its own width off a wall, but it may always back away from one
  return W.wood(x, z) || !W.wood(q.p[0], q.p[2]);
}
function spotBy(q, T, N, R, far) { for (let i = 0; i < 12; i++) { const a = R() * TAU, r = (0.25 + 0.75 * R()) * far * (1 - i / 13), x = q.home[0] + Math.cos(a) * r, z = q.home[1] + Math.sin(a) * r; if (goes(x, z, { p: [x, 0, z] }, T.W, N, T) && (!q.p || N.flies || T.W.built.way(q.p, [x, 0, z], N) === Infinity)) return [x, 0, z]; } return [q.home[0], 0, q.home[1]]; }
const roofed = (q, W, N) => W.roof(q.p[0], W.floor(q.p[0], q.p[2]) + N.leg + N.girth * 2, q.p[2]) < 5;
/** where it lies down: under something built, near a fire that is only warm if it is a bold or a calm one, else where it is (null) */
function abed(q, L, T, hour, R) {
  const N = L.nature, W = T.W, taken = (s) => L.list.some((o) => o !== q && (Math.hypot(o.p[0] - s[0], o.p[2] - s[2]) < N.long * 0.6 || (o.then && Math.hypot((o.via || o.to || o.p)[0] - s[0], (o.via || o.to || o.p)[2] - s[2]) < N.long * 0.6))), may = (s) => !taken(s) && W.built.way(q.p, s, N) === Infinity;
  if (L.d.temper !== 'shy' && hour?.night) for (const f of T.fires || []) { const r = f.r * q.heed * 1.15 + N.long * 0.5, m = Math.hypot(f.p[0] - q.p[0], f.p[2] - q.p[2]); if (f.kw < 2 || m > 25) continue; if (m < r + 1.2) return null; const a = Math.atan2(q.p[0] - f.p[0], q.p[2] - f.p[2]) + (R() - 0.5) * 1.6, s = [f.p[0] + Math.sin(a) * r, 0, f.p[2] + Math.cos(a) * r]; if (may(s)) return s; }
  const under = (s) => Math.hypot(s[0] - q.p[0], s[2] - q.p[2]) < 20;
  if (N.flies || roofed(q, W, N)) return null; const all = (L.dens || []).filter(under), s = all.find(may); if (s) return s;
  for (const s of all) { if (taken(s)) continue; const d = (s.doors ||= W.built.doors(s, N)).find((d) => W.built.way(q.p, d, N) === Infinity); if (d) return Object.assign([...s], { via: d }); } return null;
}
/** what it does next, by what it lacks most */
function next(q, L, T, person, near, hour, R) {
  const N = L.nature, d = L.d, go = (to, left = 14, hurry = false) => { q.mode = 'go'; q.to = to; q.left = left; q.hurry = hurry; }; q.meal = null; q.catch = false; q.hurry = false; q.wants = false;
  // in the rain: what has somewhere dry to go goes there, and stays till it is over; what sits, sits it out
  const pours = (hour?.rain || 0) > 5; if (pours && q.perch?.on) { q.mode = q.rest < 0.5 ? 'sleep' : 'look'; q.left = 14 + R() * 20; return; }
  // on a roof or a rail: it looks about, sleeps there, and goes down when it is hungry
  if (q.perch?.on) { if (hour?.night || q.rest < 0.3) { q.mode = 'sleep'; q.left = 20 + R() * 20; } else if (q.fed < 0.35 || R() < 0.3) { q.mode = 'fly'; q.left = 6 + R() * 10; q.to = null; } else { if (R() < 0.3) call(q, L, T, 'call'); q.mode = 'look'; q.left = 6 + R() * 12; } return; }
  // (round to the way in first)
  if (q.via) { const s = q.via; q.via = null; if (q.then && Math.hypot(q.to?.[0] - q.p[0], q.to?.[2] - q.p[2]) < 1.5) { const m = q.then; go([s[0], 0, s[2]], 16); q.then = m; return; } }
  if (q.then) { const m = q.then; q.then = null; q.mode = m; q.left = m === 'sleep' ? 20 + R() * 20 : 18 + R() * 14; return; }
  const down = (m, left) => { const s = abed(q, L, T, hour, R); if (s) { go(s, 16); q.then = m; if (s.via) { q.to = s.via; q.via = s; } } else { q.mode = m; q.left = left; } };
  if (q.shares > 0) { q.shares = 0; q.mode = 'eat'; q.catch = true; q.left = 9 + R() * 4; return; }
  const S = q.sees || {}; if (S.prey && (N.laws.stands || N.flies || (N.swims && !N.legs))) { q.prey = S.prey; q.mode = 'stalk'; q.at0 = 0; q.left = 5; return; }
  // one calls now and then; one of its kind that hears it may answer
  if (R() < (hour?.night ? 0.02 : 0.08)) { call(q, L, T, 'call'); const m = S.mates?.[0]; if (m && m.m < 30) m.q.answer = 0.7 + R() * 0.9; }
  if (N.swims && !N.legs) return go(spotBy(q, T, N, R, 12), 6 + R() * 6);
  if (N.legs && !N.laws.stands && !N.flies) { q.mode = R() < 0.5 ? 'look' : 'lie'; q.left = 5; return; }
  if (pours && !N.swims && !N.flies && N.legs && L.laws.kg < 900 && q.fed > 0.12) { if (roofed(q, T.W, N)) { q.mode = q.rest < 0.6 ? 'lie' : 'look'; q.left = 12 + R() * 14; return; } const s = abed(q, L, T, { night: false }, R); if (s) { go(s, 16, true); q.then = 'lie'; if (s.via) { q.to = s.via; q.via = s; } return; } }
  if (hour?.night && R() < 0.8) { down('sleep', 20 + R() * 20); return; }
  if (q.rest < 0.25) { down('lie', 18 + R() * 14); return; }
  if (q.fed < (d.eats === 'plants' ? 0.88 : 0.6) && d.eats !== 'light' && !(['meat', 'fish'].includes(d.eats) && q.fed > 0.2 && T.list.some((M) => M.kind === 'animal' && M.list.length > spared(M) && hunts(L, M)))) {
    // there is a plant that somebody grew: it goes to that; else it crops, pecks or roots about where it stands
    if (d.eats === 'plants' || d.eats === 'seeds') { let best = null; for (const P of T.list) if (P.kind === 'plant' && !(P.wilt > 0.6) && (P.d.stem.tall < 1.5 || !P.d.branches)) for (const s of P.list) { const m = Math.hypot(s.x - q.p[0], s.z - q.p[2]); if (m < 25 && !(s.cut > 0.6) && (!best || m < best.m) && !(q.no?.has(s) && q.no.get(s) > L.t)) best = { m, P, s }; }
      // what is fenced in is left, unless it can leap that
      if (best && !T.W.built.reach(q.p, [best.s.x, 0, best.s.z], N)) { (q.no ||= new Map()).set(best.s, L.t + 60); if (q.no.size > 200) q.no.clear(); best = null; } if (best) { if (best.m < N.long * 0.7 + 0.4) { q.mode = 'eat'; q.left = 6 + R() * 6; q.meal = best.s; best.s.big = best.P.d.stem.tall * grown(best.P); q.yaw = Math.atan2(best.s.x - q.p[0], best.s.z - q.p[2]); return; } const u = (best.m - N.long * 0.5 - 0.1) / best.m; q.wants = true; return go([q.p[0] + (best.s.x - q.p[0]) * u, 0, q.p[2] + (best.s.z - q.p[2]) * u], 20); } }
    const g = T.W.ground(q.p[0], q.p[2]).is; if (g !== 'lava' && !(T.bed && d.eats !== 'insects') && (g !== 'shore' || d.eats !== 'plants') && R() < (q.fed < 0.5 ? 0.95 : 0.75) * (d.eats === 'plants' ? 0.2 + 0.8 * green(T, q.p[0], q.p[2]) : 1)) { q.mode = 'eat'; q.left = (5 + R() * 7) * (1 + 2 * (1 - q.fed)); return; }
  }
  if (person && d.temper === 'bold' && near > 2.5 && near < 25 && R() < 0.6) { const u = (near - 1.3 - N.long * 0.5) / near; return go([q.p[0] + (person.p[0] - q.p[0]) * u, 0, q.p[2] + (person.p[2] - q.p[2]) * u], 10); }
  const r = R(), up = N.flies && T.W.roof(q.p[0], q.p[1] + N.girth, q.p[2]) > 6; if (up && r < 0.4 && d.many > 1 && S.mates?.length) { if (L.sky) { L.sky.left = 0; L.sky.to = null; } for (const m of [{ q, m: 0 }, ...S.mates]) if (m.m < 14 && ['look', 'go', 'eat'].includes(m.q.mode)) { m.q.mode = 'fly'; m.q.left = 12; m.q.to = null; } return; } if (up && r < 0.4) { q.mode = 'fly'; q.left = 10 + R() * 16; q.to = null; return; } if (r < 0.7) return go(spotBy(q, T, N, R, 9), 14); q.mode = r < 0.92 ? 'look' : 'lie'; q.left = q.mode === 'lie' ? 14 + R() * 16 : 3 + R() * 5;
}
export function howBeast(L) { const q = L.list[0], N = L.nature; if (!q) return 'dead'; if (L.noair) return 'noair'; if (q.dying) return 'dead'; if (N.legs && !N.laws.stands && !N.flies) return 'lying'; if (q.alt > 0.2) return 'flying'; if (N.swims && !N.legs) return 'swimming'; if (q.mode === 'eat') return 'eating'; if (q.mode === 'flee') return 'fleeing'; if (q.mode === 'stalk' || q.mode === 'chase') return 'hunting'; if (q.mode === 'sleep') return 'asleep'; if (q.mode === 'lie') return 'resting'; if (q.fed < 0.12) return 'hungry'; if (L.t < GROWS * 0.8) return 'young'; if (L.t > lifeOf(L.d.years) * 0.8) return 'old'; return q.mode === 'look' ? 'looking' : 'wandering'; }
/** they come to life near (x, z): { list } or null where they could not be */
export function bring(L, W, T, p, yaw, R) {
  const N = L.nature, free = (x, z) => goes(x, z, { p: [x, 0, z] }, W, N, T) && W.free(x, z), airless = !W.breath; let at = airless ? W.indoors(p, free) : null;
  for (let r = 1.4 + Math.min(6, N.long); r < (N.swims ? 1200 : 26) && !at; r += N.swims ? 3 + r * 0.05 : 0.9) for (let k = 0; k < 14 && !at; k++) { const a = yaw + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * TAU / 14, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r; if (free(x, z) && (!airless || W.shut(x, W.floor(x, z) + 0.3, z))) at = [x, z]; }
  if (!at && airless) for (let r = 0.8; r < 9 && !at; r += 0.8) { const x = p[0] + Math.sin(yaw) * r, z = p[2] + Math.cos(yaw) * r; if (free(x, z)) at = [x, z]; } if (!at) return null; L.list = []; for (let i = 0; i < L.d.many; i++) { const a = R() * TAU, r = i ? Math.min(3, 0.4 + N.long * 1.4) * (0.5 + R()) : 0; let x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r; if (!free(x, z)) [x, z] = at; const q = born([x, W.floor(x, z), z], L, R); if (!i) q.yaw = Math.atan2(p[0] - x, p[2] - z); L.list.push(q); settle(q, W, N, big(L, q), 1); } return at;
}
