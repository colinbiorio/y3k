// left.mjs — A THING LEFT FOR OTHERS, as it goes to the server and comes back (../../../common.mjs keeps it; COMMON.md the rules).
// Pure: the server, the page and the suite read it. What is kept of it is only what our own code makes of it when it is stood up
// here: lists, whole numbers and places, held to a size. No word its maker wrote is in it; its name is kept beside it, read first.
import { cleanBuild } from '../../build.mjs';
import { ISLAND, VOID, cleanSite, readSite } from '../space/site.mjs';
import { frameOf } from '../earth/lay.mjs';
import { OWN } from '../earth/door.js';
import { createThings } from './things.js';

export const WIDE = 46, TALL = 64, FAR = 60000, HIGH = 45000;   // m: how far it may spread, and stand up; and a place on a country's map
const EDGE = 0.06, r3 = (v) => Math.round(v * 1e3) / 1e3, int = (v, most) => (Number.isInteger(v) ? Math.min(most, Math.max(0, v)) : 0);

/** the box about bodies: { lo, hi }, m */
export function boxOf(bodies) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const b of bodies) for (const o of b.at) for (const v of o.v?.length > 1 ? o.v : [o.p]) for (let k = 0; k < 3; k++) { const e = o.v?.length > 1 ? 0 : (o.hi - o.lo) / 2; lo[k] = Math.min(lo[k], v[k] - e); hi[k] = Math.max(hi[k], v[k] + e); }
  return { lo, hi };
}
const footOf = ({ lo, hi }) => [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
/** things.js keep()'s entry, and its bodies, as it is sent: { at, data }: where it stands, and the rest measured from there */
export function leaveForm(k, bodies) {
  const at = footOf(boxOf(bodies)).map(r3);
  return { at, data: { design: { ...k.design, name: '' }, q0: k.q0, broke: k.broke, n: k.n, ...(k.snaps ? { snaps: k.snaps } : {}), bodies: k.bodies.map((b) => ({ ...b, at: b.at.map((v, i) => r3(v - at[i])), ...(b.fire ? { fire: b.fire.map(([e]) => [e, 0]) } : {}) })) } };
}
/** a row of the server's as things.js reads what was kept */
export const keptForm = (row) => ({ v: 1, ...row.data, site: row.site, name: row.name, design: { ...row.data.design, name: row.name }, bodies: row.data.bodies.map((b) => ({ ...b, at: b.at.map((v, i) => v + row.at[i]) })) });

/** THE READER (common.kinds.thing): what is kept of what a page sent, or null */
export function cleanLeft(raw) {
  const design = cleanBuild(raw?.design); if (!design || design.pieces.length !== raw.design.pieces.length || !Array.isArray(raw.bodies) || raw.bodies.length > design.pieces.length) return null;
  // (every body whole: a list of pieces, none twice, and each where a number says)
  const seen = new Set(); for (const b of raw.bodies) { if (!Array.isArray(b?.of) || !b.of.length || !Array.isArray(b.joints) || b.joints.length > 2000) return null; for (const i of b.of) { if (!Number.isInteger(i) || i < 0 || i >= design.pieces.length || seen.has(i)) return null; seen.add(i); } }
  design.pieces = design.pieces.map(({ lit, ...p }) => p); design.name = '';
  const T = createThings({ site: 'left', floor: () => -1e6, kept: [{ site: 'left', design, q0: raw.q0, broke: int(raw.broke, 999), n: int(raw.n, 99) || 1, snaps: int(raw.snaps, 99), bodies: raw.bodies.map((b) => ({ of: b.of, joints: b.joints, at: b.at, q: b.q, ...(Array.isArray(b.fire) ? { fire: b.fire.map((f) => [Number.isFinite(f?.[0]) ? f[0] : 0, 0]) } : {}) })) }] });
  const t = T.list[0]; if (!t || T.bodies(t).length !== raw.bodies.length) return null;
  const { lo, hi } = boxOf(T.bodies(t)), foot = footOf({ lo, hi }); if (![...lo, ...hi].every(Number.isFinite) || foot.some((v) => Math.abs(v) > EDGE) || hi[0] - lo[0] > WIDE || hi[2] - lo[2] > WIDE || hi[1] - lo[1] > TALL) return null;
  const [{ v, site, name, ...k }] = T.keep(); return { ...k, design: { ...k.design, name: '' }, r: Math.ceil(Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) * 5) / 10 };          // r: from its middle to its farthest corner
}

const spread = ({ lo, hi }) => [[(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2], [lo[0], lo[2]], [hi[0], lo[2]], [lo[0], hi[2]], [hi[0], hi[2]]], by = (a, b, gap) => [0, 1, 2].every((k) => a.lo[k] <= b.hi[k] + gap && b.lo[k] <= a.hi[k] + gap);
/** does every body of it rest: on the ground, the sea, one of `on` (boxes of what stands there already), or on another of its own that does */
export function rests(bodies, { floor, sea = null, on = [], gap = 1 }) {
  const all = bodies.map((b) => boxOf([b])), held = all.map((o) => { let top = sea ?? -Infinity; for (const [x, z] of spread(o)) top = Math.max(top, floor(x, z)); return o.lo[1] - top < gap || on.some((k) => o.lo[1] >= k.lo[1] && by(o, k, 0.3)); });
  for (let more = true; more;) { more = false; all.forEach((o, i) => { if (!held[i] && all.some((k, j) => held[j] && by(o, k, 0.15))) held[i] = more = true; }); }
  return held.every(Boolean);
}
/** is all of it under the ground */
export const buried = ({ lo, hi }, floor) => spread({ lo, hi }).every(([x, z]) => hi[1] < floor(x, z) - 0.3);
/** is a place near enough the ground (or the sea) for something to be left there: no further over it than what it might stand on is tall */
export const nearGround = ([x, y, z], { height, sea }) => { const h = [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]].map(([a, b]) => height(x + a, z + b)); return h.every(Number.isFinite) && y - Math.max(...h, sea ?? -Infinity) < TALL && Math.min(...h) - y < TALL / 2; };

// is it the ground of a place made by hand (earth/door.js OWN), which has its own map: Lord Howe, Karnak
const handMade = (site, at) => { const p = readSite(site); if (site === ISLAND || p.star !== 'sol' || p.body !== 'earth') return false; const [lat, lon] = frameOf(p.lat, p.lon).from(at[0], at[2]); return OWN.some((o) => Math.hypot(...frameOf(o.lat, o.lon).to(lat, lon)) < (o.by || o.near)); };
// where a person arrives, and what everybody comes to use, is kept free: { site: [{ at, r }] }. A place made by hand has its line here. Everywhere
// else people come down where they choose, so what stands there lets whoever arrives walk out of it (left.js)
const CLEAR = { [ISLAND]: [{ at: [-224, 0, -1296], r: 40 }, { at: [-218, 0, -1264], r: 60 }, { at: [-212, 0, -1184], r: 60 }, { at: [-197, 0, -1146], r: 45 }, { at: [-171, 0, -1025], r: 60 }] };
export const clearAt = (site) => (Object.hasOwn(CLEAR, site) ? CLEAR[site] : []);
/** may a thing be left there: a real place, written the one way, that somebody has come to (`lit`); never the void, which is each person's own */
export const mayLeaveAt = (site, at, lit) => typeof site === 'string' && site !== VOID && cleanSite(site) === site && (site === ISLAND || lit(site)) && Array.isArray(at) && Math.abs(at[0]) <= FAR && Math.abs(at[2]) <= FAR && Math.abs(at[1]) <= HIGH && !handMade(site, at);
