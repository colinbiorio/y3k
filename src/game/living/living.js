// living.js — WHAT LIVES IN A PLACE (../../live.mjs): the plants somebody's AI has sown here and the creatures it has brought to
// life, each by its own laws (plant.js, beast.js), with the ground, the light, the water and the air of the place. Plain data in,
// plain data out; living-art.js draws it.
import { cleanLive, growsIn, lifeOf, winged } from '../../live.mjs';
import { ray } from '../things/hull.js';
import { big, born, bring, goes, howBeast, live, natureOf } from './beast.js';
import { builtIn, leapOf } from './built.js';
import { apart, sense } from './together.js';
import { seeded } from './plant-shape.js';
import { age, fitted, grown, howPlant, look, rate, roots, sow, suits } from './plant.js';

export const MOST = 24, REACH = 34;            // of them in a place (a field is one); m it looks for ground that suits it
const TAU = Math.PI * 2, CLEAR = { glass: 0.88, ice: 0.7 };
// the ways to look for the sky from a leaf: straight up, and round it
const UPS = [[0, 1, 0], ...Array.from({ length: 5 }, (_, i) => [Math.cos(i * TAU / 5) * 0.5, 0.866, Math.sin(i * TAU / 5) * 0.5]), ...Array.from({ length: 5 }, (_, i) => [Math.cos(i * TAU / 5 + 0.6) * 0.87, 0.5, Math.sin(i * TAU / 5 + 0.6) * 0.87])];
const ROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * TAU / 8 + 0.2) * 0.98, 0.2, Math.sin(i * TAU / 8 + 0.2) * 0.98]);

/** `floor`, `sea`, `here` { g, air }: as things.js has them. `ground(x, z)`: { is, warm, wet, deep }. `things`: () → what is built here. `bed`: no soil of its own (the void): what is sown brings a bed of earth */
export function createLiving({ site = 'void', floor = () => 0, sea = null, here = {}, ground = null, things = () => null, trunks = null, seats = null, bed = false, kept = null } = {}) {
  const T = { site, list: [], bed, events: [] }; let next = 1;
  const bodies = () => things()?.physics.bodies || [], g = here.g ?? 9.81, air = here.air ?? 1.225, breath = air >= 0.3 && here.breath !== false;          // thick air is not always air that can be breathed
  const steep = (x, z) => Math.hypot(floor(x + 0.6, z) - floor(x - 0.6, z), floor(x, z + 0.6) - floor(x, z - 0.6)) / 1.2;
  function soil(x, z, hope = false) { if (bed) return { is: 'soil', warm: 20, wet: 0.8 }; const y = floor(x, z); if (sea !== null && y < sea - 0.03) return { is: 'sea', warm: 18, wet: 1, ...(ground?.(x, z) || {}), is: 'sea', deep: sea - y }; const o = { is: 'soil', warm: 20, wet: 0.7, ...(ground?.(x, z) || {}) }; if (o.is === 'soil' && steep(x, z) > 0.95) o.is = 'rock'; const w = things(); o.water = w?.waters?.(x, z) || 0; if (hope && o.water < 0.9 && w?.willWater?.(x, z)) o.water = 0.9; if (o.wet < 0.95) o.wet += (0.95 - o.wet) * o.water; return o; }          // (water led to it, or rain: things/field.js. `hope`: as it will be)
  // what a line from a point meets of what is built: 0 where something solid stops it, less than 1 through glass
  function through(p, way, far = 40) { let k = 1; for (const b of bodies()) { const dx = b.p[0] - p[0], dy = b.p[1] - p[1], dz = b.p[2] - p[2], t = dx * way[0] + dy * way[1] + dz * way[2]; if (t < -b.r || dx * dx + dy * dy + dz * dz - t * t > b.r * b.r) continue; for (let i = 0; i < b.at.length; i++) if (ray(b.at[i], p, way, far)) { k *= CLEAR[b.parts[i].of] ?? 0; if (!k) return 0; } } return k; }
  const met = (p, way, far = 40) => { let d = Infinity; for (const b of bodies()) { const dx = b.p[0] - p[0], dy = b.p[1] - p[1], dz = b.p[2] - p[2], t = dx * way[0] + dy * way[1] + dz * way[2]; if (t < -b.r || t > far + b.r || dx * dx + dy * dy + dz * dz - t * t > b.r * b.r * 1.1) continue; for (const o of b.at) { const h = ray(o, p, way, far); if (h && h.t < d) d = h.t; } } return d; };
  const W = T.W = {
    floor, sea, g, air, breath, ground: soil,
    // the crowns of the trees over it take their share too
    sky(x, y, z, me = null) { let n = 0; for (const w of UPS) n += through([x, y, z], w); n /= UPS.length; for (const L of T.list) if (L.kind === 'plant' && L !== me && L.d.branches && L.wilt < 0.7) { const h = L.d.stem.tall * grown(L), r = L.d.branches.long * grown(L); if (h > 1) for (const p of L.list) if (p.y + h * p.size * 0.7 > y && Math.hypot(p.x - x, p.z - z) < r * p.size * 0.8) n *= 0.6; } if (trunks) { let near = 0; for (const t of trunks(x, z)) if (Math.hypot(t.x - x, t.z - z) < 3) near++; n *= 0.88 ** Math.min(4, near); } return n; },
    roof: (x, y, z) => met([x, y, z], [0, 1, 0]),
    shut: (x, y, z) => bodies().length > 0 && [...UPS, ...ROUND].every((w) => met([x, y, z], w, 60) < 60),
    // the spot with air nearest the middle of a closed house, the nearest house first: where there is no air outside, life begins indoors
    indoors(p, ok = () => true, far = 40) {
      const near = bodies().map((b) => ({ b, m: Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) })).filter((o) => o.m < far + o.b.r).sort((a, b) => a.m - b.m).slice(0, 12);
      for (const { b } of near) { const n = Math.min(7, Math.ceil(b.r / 0.45)), spots = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) spots.push([i * 0.45, j * 0.45]); spots.sort((a, c) => Math.hypot(...a) - Math.hypot(...c)); for (const [i, j] of spots) { const x = b.p[0] + i, z = b.p[2] + j; if (W.shut(x, floor(x, z) + 0.3, z) && W.free(x, z) && ok(x, z)) return [x, z]; } }
      return null;
    },
    // whether nothing built stands between two places on the ground
    seen(a, b, h) { const up = Math.max(0.05, Math.min(0.6, h * 0.8)), p = [a[0], floor(a[0], a[2]) + up, a[2]], d = [b[0] - a[0], floor(b[0], b[2]) + up - p[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return met(p, d.map((v) => v / l), l) >= l; },
    free: (x, z) => !bodies().some((b) => b.at.some((o) => o.lo < floor(x, z) + 0.05 && Math.hypot(o.p[0] - x, o.p[2] - z) < o.r + 0.05 && ray(o, [x, floor(x, z) + 0.02 - 0.6, z], [0, 1, 0], 0.7))) && W.wood(x, z),
    // no tree of the place in the way
    wood: (x, z) => !(trunks && trunks(x, z).some((t) => Math.hypot(t.x - x, t.z - z) < (t.r || 0.3) + 0.25)),
  };

  // what is built, as one that walks or flies finds it (built.js)
  W.built = builtIn({ things, floor, g, met, free: W.free, seats });

  /** life begins, before a body at `p` looking `yaw`: { did: 'up', t, m } or 'full', 'nowhere' */
  T.grow = (raw, { p, yaw }) => {
    const d = cleanLive(raw); if (!d) return { did: 'nothing' }; if (T.list.length >= MOST) return { did: 'full' };
    return d.kind === 'plant' ? plant(d, p, yaw) : beast(d, p, yaw);
  };
  function plant(d, p, yaw) {
    // ahead of them first, clear of them by as much as it will be wide; then wherever near is the best for it
    // (a ditch that waits for it will lead water to wherever it is: so on open ground, clear of what stands there, and lower than the ditch begins)
    const led = things()?.awaits?.(d.name), wide = Math.max(d.many > 1 ? d.over : 0, d.branches ? d.branches.long * 0.5 : 0, d.leaves && !d.branches ? d.leaves.long * 0.35 : 0), away = 1.4 + Math.min(9, wide + (d.stem.tall > 3 ? 2 : 0)); let best = null;
    const airless = !breath, room = airless ? W.indoors(p, (x, z) => !T.list.some((L) => L.kind === 'plant' && L.list.some((q) => Math.hypot(q.x - x, q.z - z) < 0.35))) || W.indoors(p) : null; if (room) best = { x: room[0], z: room[1], y: floor(...room), s: 1 };
    for (let r = airless ? 0 : away; r < away + (bed ? 6 : REACH) && !(best && best.s > 0.85); r += airless ? 0.8 : 2) for (let k = 0; k < (r === away || r === 0 ? 1 : 14); k++) {
      const a = yaw + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * TAU / 14, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r; if (!W.free(x, z) || Math.hypot(x - p[0], z - p[2]) < 0.6) continue; const y = floor(x, z); const at = soil(x, z, true); if (led && at.is === 'soil') at.wet = Math.max(at.wet, 0.9); let s = suits(d, at) * (led && (y > led[1] - 0.15 || Math.hypot(x - led[0], z - led[2]) < wide + 1.5) ? 0.4 : 1) * (0.3 + 0.7 * Math.min(1, W.sky(x, y + 0.2, z) * 1.6)) * (steep(x, z) > 0.7 ? 0.7 : 1); if (airless) s = W.shut(x, y + 0.3, z) ? 1 : 0.01;
      s -= r * 0.004; if (d.stem.tall > 1 && T.list.some((L) => L.kind === 'plant' && L.list.some((q) => Math.hypot(q.x - x, q.z - z) < Math.min(3, (d.stem.tall + L.d.stem.tall) * 0.12)))) s *= 0.3; if (!best || s > best.s) best = { x, z, y, s };
    }
    if (!best) return { did: 'full' };
    const roof = W.roof(best.x, best.y + 0.05, best.z), f = fitted(d, W, roof), L = { id: next++, kind: 'plant', name: d.name, d: f, t: 0, grow: 0, x: best.x, z: best.z }; const under = airless && best.s > 0.5;
    L.list = sow(f, W, { x: best.x, z: best.z, seed: L.id * 7 + 3, spread: under ? Math.min(f.over, 1) : f.over, free: (x, z) => W.free(x, z) && (!under || W.shut(x, floor(x, z) + 0.3, z)), any: airless }); if (!L.list.length) L.list = [{ x: best.x, y: best.y, z: best.z, turn: 0, size: 1, soil: suits(f, soil(best.x, best.z)), v: 1, open: 1, lag: 0 }];
    if (airless) for (const q of L.list) q.soil = 1; look(L, W); T.list.push(L); return { did: 'up', t: L, m: Math.round(Math.hypot(best.x - p[0], best.z - p[2])), poor: L.good < 0.3, noair: L.noair, dry: L.dry > 0.5, low: roof < d.stem.tall };
  }
  function made(d, t = 0) { const nature = natureOf(d, W); return { id: next++, kind: 'animal', name: d.name, d, t, nature, laws: nature.laws, long: nature.long, adult: 160, list: [] }; }
  function beast(d, p, yaw) {
    const L = made(winged(d, g, air)), N = L.nature, at = bring(L, W, T, p, yaw, seeded(L.id * 19 + 2)); if (!at) return { did: 'nowhere', said: N.swims ? 'there is no water near that is deep enough for it' : 'there is no room for it here' };
    L.noair = !breath && !W.shut(at[0], floor(...at) + 0.3, at[1]); T.list.push(L); const wings = d.parts.some((q) => q.is === 'wing');
    return { did: 'up', t: L, m: Math.round(Math.hypot(at[0] - p[0], at[1] - p[2])), noair: L.noair, said: L.noair ? null : N.legs && !N.laws.stands ? 'its legs could never carry it: it lies where it is' : wings && !N.flies ? (air < 0.05 ? 'there is no air here for its wings' : 'its wings are too small for what it weighs: it stays on the ground') : L.list.length > 1 ? `${L.list.length} of them, young still` : 'it is young still' };
  }
  T.step = (dt, person = null, hour = {}) => { if (dt <= 0) return; T.now = (T.now || 0) + dt; { const w = things(); if (w && !w.aim) w.aim = (name) => { const L = T.named(name), m = L && mid(L); return m ? [...m.at, m.wide / 2 + 0.5] : null; }; } sense(T, dt); T.list = T.list.filter((L) => (L.kind === 'plant' ? age(L, dt, W) : live(L, dt, T, person, hour))); apart(T, (x, z, q, L) => goes(x, z, q, W, L.nature, T)); };
  T.how = (L) => (L.kind === 'plant' ? howPlant(L) : howBeast(L));
  T.remove = (L) => { T.list = T.list.filter((x) => x !== L); };
  T.at = (id) => T.list.find((t) => t.id === id);
  T.named = (name) => { const w = String(name || '').toLowerCase().replace(/^(the|a|an|my|our|your)\s+/, '').trim(); return (w && [...T.list].reverse().find((t) => t.name.toLowerCase().includes(w) || w.split(' ').some((x) => x.length > 3 && t.name.toLowerCase().includes(x)))) || null; };
  const whereOf = (L) => (L.kind === 'plant' ? L.list[0] : { x: L.list[0].p[0], z: L.list[0].p[2] });
  const at2 = (q) => (q.p ? [q.p[0], q.p[2]] : [q.x, q.z]), mid = (L) => { const l = L.list.map(at2), lo = [0, 1].map((k) => Math.min(...l.map((v) => v[k]))), hi = [0, 1].map((k) => Math.max(...l.map((v) => v[k]))); return { at: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], wide: Math.max(hi[0] - lo[0], hi[1] - lo[1]) }; };
  /** the middle of what bears that name: a fence goes round it */
  T.middle = (name) => { const L = T.named(name); return L ? mid(L).at : null; };
  T.tell = (p) => T.list.map((L) => { const a = L.list.reduce((m, q) => Math.min(m, q.p ? Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) : Math.hypot(q.x - p[0], q.z - p[2])), Infinity); return { id: L.id, name: L.name, kind: L.kind, how: T.how(L), many: L.list.length, m: Math.round(a), wide: Math.round(mid(L).wide * 10) / 10, ...(L.kind === 'plant' ? { tall: Math.round(L.d.stem.tall * grown(L) * 100) / 100 } : { kg: L.laws.kg, leaps: Math.round(leapOf(L.nature, g) * 10) / 10 }) }; }).sort((a, b) => a.m - b.m);
  /** a trunk is walked round, not through */
  T.solve = (s) => { for (const L of T.list) if (L.kind === 'plant' && L.d.stem.many === 1 && L.d.stem.tall > 1.2) { const r = L.d.stem.r * grown(L); if (r < 0.02) continue; for (const q of L.list) { const dx = s.p[0] - q.x, dz = s.p[2] - q.z, l = Math.hypot(dx, dz), k = r * q.size + 0.28; if (l < k && s.p[1] < q.y + L.d.stem.tall * grown(L) && s.p[1] > q.y - 1) { const u = l > 1e-4 ? [dx / l, dz / l] : [1, 0]; s.p[0] = q.x + u[0] * k; s.p[2] = q.z + u[1] * k; } } } };
  T.shift = (dx, dz) => { for (const L of T.list) for (const q of L.list) if (q.p) { q.p[0] -= dx; q.p[2] -= dz; if (q.to) { q.to[0] -= dx; q.to[2] -= dz; } q.home[0] -= dx; q.home[1] -= dz; if (q === L.list[0]) { for (const h of [L.herd, L.range]) if (h) { h[0] -= dx; h[1] -= dz; } if (L.sky?.to) { L.sky.to[0] -= dx; L.sky.to[2] -= dz; } } } else { q.x -= dx; q.z -= dz; } };
  const r3 = (v) => Math.round(v * 1e3) / 1e3;
  T.keep = () => T.list.map((L) => ({ when: Date.now(), ...(L.kind === 'plant' ? { did: Math.round(rate(L) * 100) / 100, dry: Math.round((L.dry || 0) * 100) / 100 } : {}), d: { kind: L.kind, name: L.name, ...L.d }, t: Math.round(L.t), at: L.list.map((q) => (q.p ? [r3(q.p[0]), r3(q.p[1]), r3(q.p[2]), r3(q.yaw), Math.round(q.at || 0)] : [r3(q.x), r3(q.z), r3(q.turn), r3(q.size), ...(q.up === undefined ? [] : [r3(q.up)])])), ...(L.kind === 'plant' ? { grow: Math.round(L.grow), gen: L.gen || 0 } : {}) }));
  function back(k) {
    const d = cleanLive(k?.d); if (!d || !Array.isArray(k.at) || !k.at.length || !k.at.every((a) => Array.isArray(a) && (a.length === 4 || a.length === 5) && a.every(Number.isFinite))) return; const t = Number.isFinite(k.t) ? Math.max(0, k.t) : 0;
    if (d.kind === 'animal') { const L = made(d, t), R = seeded(L.id * 19 + 2); L.list = k.at.slice(0, 8).map(([x, y, z, yaw, at = 0]) => ({ ...born([x, y, z], L, R), yaw, at: Math.max(0, Math.min(t, at)) })); if (L.nature.flies) for (const q of L.list) { const up = q.p[1] - floor(q.p[0], q.p[2]); if (up > 0.5) { q.alt = Math.min(up, 60); q.mode = 'fly'; q.left = 1 + R() * 3; } } T.list.push(L); return; }
    const L = { id: next++, kind: 'plant', name: d.name, d, t, grow: Math.max(0, +k.grow || 0), gen: Math.max(0, Math.round(+k.gen) || 0) }; L.list = k.at.slice(0, d.many).map(([x, z, turn, size, up]) => { const s = roots(d, soil(x, z)); return { x, y: floor(x, z), z, turn, size: Math.max(0.3, Math.min(1.5, size)), soil: breath ? s : 1, v: s, open: 1, lag: 0, dry: Math.max(0, Math.min(1, +k.dry || 0)), ...(up >= 0 && up < 1 ? { up } : {}) }; });
    // it went on growing while nobody looked, as well as it was doing then; it does not grow old or die behind anyone's back
    const gone = Number.isFinite(k.when) ? Math.max(0, Math.min(3 * 86400, (Date.now() - k.when) / 1000)) : 0; L.dry = +k.dry || 0; if (gone > 60 && breath && !(L.dry > 0.6)) { const was = grown(L); L.grow = Math.min(growsIn(d), L.grow + gone * Math.max(0, Math.min(2, Number.isFinite(k.did) ? k.did : 1))); L.t = Math.max(L.t, Math.min(lifeOf(d.years) * 0.7, L.t + gone)); if (grown(L) - was > 0.25) (T.came ||= []).push(L.name); }
    T.list.push(L);
  }
  T.restore = (list) => { for (const k of (Array.isArray(list) ? list : []).slice(0, MOST)) back(k); };
  if (kept) T.restore(kept);
  return T;
}
