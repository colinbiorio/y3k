// plant.js — HOW PLANTS LIVE (../../live.mjs): where their roots can take, what light falls on them, how well they do for it, and
// their life from seed to seed. Numbers only. `W`, the place, answers: floor(x, z), sea (or null), g, air, ground(x, z) → { is, warm,
// wet }, sky(x, y, z) → how much of the sky is open over a point (0..1, less through glass) and how high it is open to, shut(x, y, z)
// → is it under glass or a roof on every side.
import { growsIn, lifeOf, stemNeeds, waterLifts } from '../../live.mjs';
import { seeded } from './plant-shape.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), band = (v, lo, hi, soft) => clamp(Math.min((v - lo) / soft + 1, (hi - v) / soft + 1), 0, 1);
/** how well this kind of plant does on this ground, 0..1: its soil, its water, its warmth */
export function suits(d, at) {
  const L = d.likes || [], has = (x) => L.includes(x), fungus = !!d.cap && !d.leaves; if (at.is === 'lava' || at.is === 'none') return 0;
  const soil = at.is === 'sea' ? (has('water') || has('salt') ? (at.deep > Math.max(0.4, d.stem.tall * 0.7) ? 0 : 0.95) : 0) : at.is === 'shore' ? (has('sand') || has('salt') ? 1 : has('dry') ? 0.75 : 0.18) : at.is === 'rock' ? (has('rock') ? 1 : 0.22) : at.is === 'snow' ? (has('cold') ? 0.9 : 0.12) : has('water') ? (at.wet > 0.6 ? 0.75 : 0.35) : 1;
  const warm = has('cold') ? band(at.warm, -18, 22, 9) : has('hot') ? band(at.warm, 16, 44, 8) : band(at.warm, 5, 32, 7), wet = has('dry') ? 1 : has('water') || fungus ? band(at.wet, 0.45, 2, 0.4) : band(at.wet, 0.25, 2, 0.3);
  return soil * warm * wet;
}
export function lit(d, open) { const fungus = !!d.cap && !d.leaves; return fungus ? 1 : (d.likes || []).includes('shade') ? clamp(open / 0.25, 0, 1) : clamp((open - 0.06) / 0.5, 0, 1); }
/** the plant as it can be here: no taller than water can be lifted or the roof lets it, its stem thick enough to stand */
export function fitted(d, W, roof = Infinity) {
  const tall = Math.min(d.stem.tall, waterLifts(W.g), Math.max(0.05, roof * 0.92)), k = tall / d.stem.tall, o = structuredClone(d); if (k < 1) { o.stem.tall = tall; o.stem.r *= k; if (o.branches) o.branches.long *= k; if (o.leaves && !o.branches) { o.leaves.long *= k; o.leaves.wide *= k; } }
  const need = stemNeeds(tall, W.g); if (o.stem.r < need && !(o.leaves && !o.branches && tall < o.leaves.long * 1.2)) { o.stem.r = need; o.stouter = true; } return o;
}

/** set them down round a place: { list: [{ x, y, z, turn, size, v (how well), open }] } or { why } */
export function sow(d, W, { x, z, seed = 1, spread = d.over, free = () => true, any = false }) {
  const R = seeded(seed), list = [], gap = d.many > 1 ? spread / Math.sqrt(d.many) * 0.95 : 0;
  for (let i = 0, tries = 0; list.length < d.many && tries < d.many * 14; tries++) {
    const r = d.many === 1 ? tries * 0.35 : spread * Math.sqrt(R()), a = R() * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (d.many > 1 && tries < d.many * 9 && list.some((q) => Math.hypot(q.x - px, q.z - pz) < gap * 0.55)) continue;
    const y = W.floor(px, pz); if (!free(px, pz)) continue; const at = W.ground(px, pz), s = suits(d, at); if (s < 0.1 && !any) continue;
    list.push({ x: px, y, z: pz, turn: d.flowers && !d.branches ? 0.7 + (R() - 0.5) * 1.1 : R() * Math.PI * 2, size: d.many > 1 ? 0.72 + 0.5 * R() : 1, soil: s, v: s, open: 1, lag: d.many > 1 ? R() * 0.12 : 0 }); i++;
  }
  return list;
}

/** a stand of them, a moment later. `L`: { d, list, t (s it has lived), grow (s of good growing), gen } */
export function age(L, dt, W) {
  const d = L.d, all = lifeOf(d.years); L.t += dt; L.look = (L.look || 0) - dt;
  if (L.look <= 0) { L.look = 2.5 + (L.id % 5) * 0.3; look(L, W); }
  // well placed it grows; ill placed, slowly; in no air it dies, frozen and dry, before their eyes
  const good = L.good ?? 1, dying = L.noair || good < 0.08;
  if (!dying && L.ends === undefined) L.grow = Math.min(growsIn(d), (L.grow || 0) + dt * (0.25 + 0.75 * good));
  if (dying && L.ends === undefined && L.t > 3) L.ends = 0; if (dying === false && L.ends !== undefined && L.t < all && L.ends < 20) L.ends = undefined;
  for (const q of L.list) if (q.cut > 0) q.cut = Math.max(0, q.cut - dt * (0.2 + 0.8 * good) / Math.max(300, growsIn(d) * 2));          // what was grazed comes up again from the root
  if (L.t > all && L.ends === undefined) L.ends = 0;
  if (L.ends !== undefined) { L.ends += dt; const long = L.noair ? 24 : d.stem.tall > 2 ? 180 : 60; L.wilt = clamp(L.ends / long, 0, 1); if (L.wilt >= 1 && L.ends > long * 1.5) { if (!L.noair && good > 0.3) again(L, W); else return false; } } else L.wilt = 0;
  return true;
}
/** what is over each of them now, and how well they do for it */
export function look(L, W) {
  const d = L.d, h = d.stem.tall * grown(L); let sum = 0, light = 0, soil = 0; const n = Math.min(L.list.length, 6);
  for (let i = 0; i < n; i++) { const p = L.list[(L.round = ((L.round || 0) + 1) % L.list.length)], s = W.sky(p.x, p.y + Math.max(0.08, h * p.size * 0.9), p.z, L); p.open = s; p.v = p.soil * (0.12 + 0.88 * lit(d, s)); p.v0 = p.v; sum += p.v; light += lit(d, s); soil += p.soil; }
  const p = L.list[0]; L.noair = !W.breath && !W.shut(p.x, p.y + 0.3, p.z); L.good = L.list.reduce((a, q) => a + q.v, 0) / L.list.length; L.light = light / n; L.soil = soil / n;
}
/** its seeds come up where it stood: the next of its line */
function again(L, W) { const c = L.list.reduce((a, p) => [a[0] + p.x / L.list.length, a[1] + p.z / L.list.length], [0, 0]); L.gen = (L.gen || 0) + 1; const l = sow(L.d, W, { x: c[0], z: c[1], seed: L.id * 31 + L.gen, free: W.free }); if (l.length) L.list = l; L.t = 0; L.grow = 0; L.ends = undefined; L.wilt = 0; L.fresh = true; }
/** 0..1 of its full size: quick at first, as they are */
export const grown = (L) => { const u = clamp((L.grow || 0) / growsIn(L.d), 0, 1); return clamp(0.03 + 0.97 * (1 - (1 - u) ** 1.8), 0, 1); };
export function howPlant(L) { const g = grown(L), all = lifeOf(L.d.years); return L.noair ? 'noair' : L.wilt >= 1 ? 'dead' : L.wilt > 0 ? 'withering' : L.soil < 0.3 ? 'thirsty' : L.light < 0.3 ? 'dark' : g < 0.06 ? 'seed' : g < 0.97 ? 'growing' : L.t > all * 0.8 ? 'old' : L.d.flowers ? 'flower' : 'grown'; }
