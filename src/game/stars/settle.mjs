// settle.mjs: WHAT HAS FORMED, ROUND ITS OWN STAR: worlds with sizes, air, seas, moons and rings, as a page of numbers. Pure.
//
// `settle(disc, star)` is asked once, on the server, when a star is given first light, and what it answers is kept: so a world does
// not change if this file does. `readSystem` lets nothing else through. The worlds known by their astronomers (places.js) are put in as
// they were measured, and take the place of whatever formed there.
import { dice, finish } from './making.mjs';
import { giveOwn, isOwn } from './own.mjs';

export const KINDS = ['ember', 'bare', 'dust', 'cloud', 'sea', 'ice', 'haze', 'blue', 'giant'];
export const KIND_WORDS = { ember: 'a molten world', bare: 'bare rock', dust: 'a desert under thin air', cloud: 'rock under heavy cloud', sea: 'seas and land under blue air', ice: 'a world of ice', haze: 'ice under an orange haze', blue: 'an ice giant', giant: 'a gas giant' };
const E_GM = 398600.4418, E_R = 6371, AU = 149597870.7, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r3 = (v) => +(+v).toPrecision(4);
export const LETTERS = 'bcdefghijklmnopqrstuvwxyz';
/** how warm a world is (K) with no air, `a` AU from a star of light L */
export const warmth = (L, a, dark = 0.3) => 278.6 * (L * (1 - dark)) ** 0.25 / Math.sqrt(a);

// how large a body of this make is (the Earth's radii)
const rockR = (m, w) => (m < 0.1 ? 0.5 * Math.cbrt(m / 0.1) * 1.04 : m ** 0.274) * (1 + 0.32 * Math.min(1, w)) * 1.0;
const gasR = (m, puffed) => (m < 20 ? 2.2 * (m / 5) ** 0.42 : m < 130 ? 3.94 * (m / 20) ** 0.56 : 11.2 * (m / 318) ** -0.02) * puffed;
const massOf = (R) => (R < 1.6 ? R ** 3.65 : R < 11 ? 5 * (R / 1.6) ** 1.6 : 300);

/** what it is like there, from its size, its warmth and what it is made of */
function kindOf(d, { m, w, g, T, star, a }) {
  if (g > 0.45 * m && m > 28 || m > 60) return { t: 'giant' }; if (g > 0.03 * m && m > 3.5 || m > 9) return { t: 'blue' };
  if (T > 850) return { t: 'ember' };
  const R = rockR(m, w), esc = 11.2 * Math.sqrt(m / R), hot = 0.157 * Math.sqrt(T / 28 * 3), harsh = star.T < 3900 && a < 0.12 * Math.sqrt(star.L / 0.02) ? 1.5 : 1;      // a red dwarf's flares strip what is close to it
  const holds = esc / (hot * 6.5 * 1.35 * harsh);
  if (holds < 1.25 || m < 0.04) return { t: w > 0.12 && T < 190 ? 'ice' : 'bare' };
  if (T > 290) return { t: d() < 0.75 ? 'cloud' : 'dust' };
  if (w > 0.12 && T < 130) return { t: d() < 0.45 ? 'haze' : 'ice' };
  if (holds < 1.75) return { t: T < 200 && w > 0.12 ? 'ice' : 'dust' };
  if (T > 222) return { t: w > 0.00002 && d() < 0.8 ? 'sea' : 'dust' };
  return { t: w > 0.12 || d() < 0.35 ? 'ice' : 'dust' };
}
function world(d, { id, name, parent = 'sun', a, e, m, w, g, star, au, real = 0, R = 0, hits = 0 }) {
  const T = warmth(star.L, au), k = kindOf(d, { m, w, g, T, star, a: au }), gas = k.t === 'giant' || k.t === 'blue', r = R || (gas ? gasR(m, T > 1000 ? 1.15 + 0.12 * d() : 1) : rockR(m, w));
  const o = { id, name, parent, t: k.t, a: r3(a), e: r3(e), i: r3((d() + d() - 1) * (parent === 'sun' ? 0.05 : 0.02)), W: r3(d() * 6.2832), w: r3(d() * 6.2832), M: r3(d() * 6.2832), r: Math.round(r * E_R), gm: r3(m * E_GM), T: Math.round(T), s: Math.floor(d() * 4294967295) };
  const P = parent === 'sun' ? Math.sqrt(au ** 3 / star.m) * 365.25 : 0, held = parent !== 'sun' || au < 0.42 * Math.cbrt(star.m) * (gas ? 0.6 : 1);
  o.d = held ? 0 : r3(gas ? 0.35 + 0.4 * d() : Math.exp((d() + d() - 1) * 1.6) * (hits ? 0.9 : 1.3)); if (o.d && P && o.d > P * 0.7) o.d = 0;           // the day, in days; 0: it keeps one face to what it goes round
  o.tilt = r3(held ? 0.02 * d() : d() < 0.12 ? 1.2 + 1.2 * d() : Math.abs(d() + d() + d() - 1.5) * 0.62);
  if (k.t === 'sea') { o.sea = r3(clamp(0.25 + 0.7 * d() ** 0.8, 0.2, 0.97)); o.p = r3(0.4 + 1.6 * d() * d()); }
  if (k.t === 'dust') o.p = r3(0.005 + 0.08 * d() * d()); if (k.t === 'cloud') o.p = r3(3 + 80 * d() * d()); if (k.t === 'haze') o.p = r3(0.6 + 1.4 * d()); if (k.t === 'ember' && m > 2) o.p = r3(0.02);
  o.c = Math.floor(d() * 256); if (gas && parent === 'sun' && au > 0.3 && d() < (k.t === 'giant' ? 0.42 : 0.3)) o.ring = [r3(1.25 + 0.35 * d()), r3(1.8 + 0.9 * d()), r3(0.25 + 0.75 * d())];
  if (real) o.real = 1; return o;
}
function moons(d, p, m, au, star, hits) {
  const out = [], gas = p.t === 'giant' || p.t === 'blue', reach = p.a * AU * (1 - p.e) * Math.cbrt(m / (3 * star.m * 332946)) * 0.35, many = gas ? (au > 0.25 ? 1 + Math.floor(d() * (p.t === 'giant' ? 5 : 4)) : 0) : hits && d() < 0.7 ? 1 : d() < 0.16 ? 1 : 0;
  let at = p.r * (gas ? 5 + 3 * d() : 18 + 45 * d()); if (p.ring) at = Math.max(at, p.r * (p.ring[1] + 2));
  for (let i = 0; i < many && at < reach; i++) {
    const mm = gas ? m * 1e-4 * Math.exp((d() - 0.6) * 3.2) : m * (0.002 + 0.016 * d()); if (mm < 5e-6) continue;
    const icy = warmth(star.L, au) < 175; const q = world(d, { id: `${p.id}${i + 1}`, name: `${p.name} ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}`, parent: p.id, a: at, e: 0.02 * d() * d(), m: mm, w: icy ? 0.25 + 0.35 * d() : 0.001 * d(), g: 0, star, au });
    if (i === 0 && gas && icy && mm > 0.004) { q.t = 'ember'; q.T = 130; } out.push(q); at *= 1.5 + 0.5 * d();     // the first of a giant's is kneaded until it melts, as Io is
  }
  return out;
}
/** the system of a star, from a disc: { v, star, list } */
export function settle(D, star) {
  finish(D); const d = dice(D.seed ^ 0x51ab3e5), k = Math.sqrt(star.L), dead = star.kind === 'white dwarf', heavy = clamp(star.m, 0.25, 2.2) ** 0.8, least = Math.max(0.012, star.r / AU * (star.m > 1 && /giant/.test(star.kind) ? 2.2 : 3)), rows = [];
  const far = dead ? 14 : Math.min(k, 40);
  for (const b of D.list) { const a = b.a * far; if (a < least || dead && a < 5 || a > 400) continue; rows.push({ a, e: Math.min(0.4, b.e + 0.05 * d() * d()), m: Math.max(0.01, b.m * heavy), w: b.w, g: b.g * heavy, hits: b.hit || 0 }); }
  const sure = star.known.map(([l, a, m, R, e]) => { m = Math.min(4000, m || massOf(R || 1)); const T = warmth(star.L, a); return { l, a, e, m, R, w: T < 200 ? 0.4 : R && R > 1.25 * m ** 0.274 && m < 9 ? 0.3 : 0.0004, g: m > 60 ? m * 0.8 : R > 2.2 || m > 9 ? m * 0.1 : 0, hits: 0, real: 1 }; });
  const clear = (x, y) => Math.abs(x.a - y.a) > 7 * Math.cbrt((x.m + y.m) / 3 / (star.m * 332946)) * (x.a + y.a) / 2 + (x.a * x.e + y.a * y.e) && Math.max(x.a / y.a, y.a / x.a) > 1.22;
  let kept = rows.filter((x) => sure.every((y) => clear(x, y))).sort((x, y) => y.m - x.m).filter((x, i, l) => l.slice(0, i).every((y) => clear(x, y)));
  kept = kept.slice(0, Math.max(0, 11 - sure.length)); const all = [...sure, ...kept].sort((x, y) => x.a - y.a), used = new Set(sure.map((x) => x.l)), list = []; let next = 0;
  for (const x of all) {
    let l = x.l; if (!l) { while (used.has(LETTERS[next])) next++; l = LETTERS[next]; used.add(l); }
    const p = world(d, { id: l, name: `${star.name} ${l}`, a: x.a, e: x.e, m: x.m, w: x.w, g: x.g, star, au: x.a, real: x.real, R: x.R, hits: x.hits }); list.push(p, ...moons(d, p, x.m, x.a, star, x.hits));
  }
  return { v: 1, star: star.id, seed: D.seed, list: giveOwn(list.slice(0, 48)) };
}
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
/** a system as it was kept, held to what one can be; or null */
export function readSystem(s, star) {
  if (!s || s.v !== 1 || s.star !== star.id || !Array.isArray(s.list) || s.list.length > 48) return null; const ids = new Set(['sun']), list = [];
  for (const o of s.list) {
    const m = o && /^([b-z])(\d?)$/.exec(o.id); if (!m || ids.has(o.id) || !KINDS.includes(o.t) || !ids.has(o.parent) || (m[2] ? o.parent !== m[1] : o.parent !== 'sun')) return null;
    if (!num(o.a, m[2] ? 1000 : 0.002, m[2] ? 1e11 : 5000) || !num(o.e, 0, 0.95) || !num(o.r, 50, 2e5) || !num(o.gm, 0.01, 1e10) || !num(o.T, 0, 8000) || !num(o.s, 0, 4294967295) || ![o.i, o.W, o.w, o.M, o.tilt].every((x) => num(x, -10, 10)) || !num(o.d, 0, 400) || !num(o.c, 0, 255)) return null;
    const q = { id: o.id, name: m[2] ? `${star.name} ${m[1]} ${['I', 'II', 'III', 'IV', 'V', 'VI'][+m[2] - 1] || m[2]}` : `${star.name} ${m[1]}`, parent: o.parent, t: o.t, a: o.a, e: o.e, i: o.i, W: o.W, w: o.w, M: o.M, r: o.r, gm: o.gm, T: o.T, s: o.s, d: o.d, tilt: o.tilt, c: o.c };
    if (o.t === 'sea') q.sea = num(o.sea, 0, 1) ? o.sea : 0.6; if (num(o.p, 0, 200)) q.p = o.p; if (o.real) q.real = 1;
    if (Array.isArray(o.ring) && o.ring.length === 3 && num(o.ring[0], 1.05, 4) && num(o.ring[1], o.ring[0], 5) && num(o.ring[2], 0, 1)) q.ring = o.ring; if (isOwn(o.own)) q.own = o.own; ids.add(o.id); list.push(q);
  }
  return { v: 1, star: star.id, seed: s.seed >>> 0, list };
}
