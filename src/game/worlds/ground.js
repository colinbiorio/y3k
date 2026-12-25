// ground.js: THE GROUND OF ANOTHER WORLD ABOUT AN ANCHOR, as numbers (recipe.mjs), asked the same things as the Earth's
// (../earth/ground.js): the foot, the ships and what is built stand on it, and ../earth/rings.js draws it. No three, no page but
// `fetch` and the browser's own inflate.
import { anchorOf, clamp01, frameOf, tintAt } from '../earth/lay.mjs';
import { STEEP, SWIM } from '../island/ground.js';
import { levelled } from '../plinth.js';
import { WORLDS, createRecipe, openSurvey, worldAt } from './recipe.mjs';
import { moonRecipe } from './moons.mjs';
import { topAt } from '../stars/own.mjs';

export const FINE = 4, LIFT = 12000;         // LIFT: the anchor's own height in these numbers, so that no ground is under nought, where the water would be
/** how far apart the anchors of a world are, degrees: some 60 km */
export const cellOf = (body, R = worldAt(body).R) => { const km = R * Math.PI / 180000; return [0.5, 1, 2, 3, 5, 10].find((c) => c * km > 50) || 10; };
export const anchorIn = (body, lat, lon, R) => anchorOf(lat, lon, body, cellOf(body, R));

const surveys = new Map();
const inflate = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
/** a world's survey, fetched once a visit */
export function surveyOf(body, get = (f) => fetch(new URL(`./heights/${f}.y3w`, import.meta.url)), open = inflate) {
  let p = surveys.get(body); if (p) return p;
  p = (async () => { const r = await get(WORLDS[body].file); if (!r.ok) throw new Error(`the survey of ${body} did not arrive (${r.status})`); const b = new Uint8Array(await r.arrayBuffer()); return openSurvey(b.subarray(0, 12), await open(b.subarray(12))); })();
  surveys.set(body, p); p.catch(() => surveys.delete(body)); return p;
}

/** recipe: a made world's (../stars/ground.mjs madeRecipe). One with a sea has it at nought, as the Earth's */
export function createWorldGround({ world, lat, lon, survey, tint = null, rho = 1, recipe = null }) {
  const B = worldAt(world), F = frameOf(lat, lon, B.R), C = recipe || (survey ? createRecipe(world, survey) : moonRecipe(world)), sea = !!B.sea, LIFTED = sea ? 0 : B.lift || LIFT, datum = sea ? 0 : C.survey(lat, lon)[0], ll = [0, 0], out = [0, 0, 14], memo = new Map();
  function corner(x, z, S) { F.from(x, z, ll); const s = C.survey(ll[0], ll[1]), h = s[0], b = s[1], f = C.fine(ll[0], ll[1], S, b, h); out[0] = h + f[0] - datum + LIFTED; out[1] = f[1]; return out; }
  const fine = (i, j) => { if (memo.size > 60000) memo.clear(); const k = i * 1048576 + j; let h = memo.get(k); if (h === undefined) { h = corner(i * FINE, j * FINE, FINE)[0]; memo.set(k, h); } return h; };
  // the stones about a point, in these metres; those of a stride and more are stood on, and walked round
  const placed = new WeakMap(), near = [], cache = { x: Infinity, z: 0, list: [] };
  const put = (q) => { let p = placed.get(q); if (!p) { const [x, z] = F.to(q.lat, q.lon); placed.set(q, p = { x, z, d: q.d, s: q.s, a: q.a, y: g.base(x, z) }); } return p; };
  const stones = (k, x, z, reach) => { near.length = 0; F.from(x, z, ll); return C.stones(k, ll[0], ll[1], reach, near).map(put); };
  // what a made world has of its own (../stars/own.mjs), in these metres: walked among, and round
  const owned = new WeakMap(), some = [], seat = (q) => { let p = owned.get(q); if (p === undefined) { const [x, z] = F.to(q.lat, q.lon), y = g.base(x, z), e = Math.max(1, Math.min(6, q.s * 0.2)); p = Math.hypot(g.base(x + e, z) - y, g.base(x, z + e) - y) / e > 0.75 ? null : { x, z, y, s: q.s, v: q.v, a: q.a, q: q.q }; owned.set(q, p); } return p; };
  const STANDS = C.own && C.own.k !== 'drift' && C.own.k !== 'plume', own = (c, x, z, reach) => { some.length = 0; F.from(x, z, ll); return C.own.near(c, ll[0], ll[1], reach, some).map(seat).filter((q) => q && !(STANDS && cut.some((s) => Math.hypot(q.x - s[0], q.z - s[1]) < 9 + q.s * (C.own.sizes[c].wide || 0)))); }, about = { x: Infinity, z: 0, list: [] };
  // a ship that sets down among them stands in a clearing, and so does whoever steps out of it, for as long as they stay about; one that flies past or through an arch moves nothing
  const cut = [];
  function clearing(body, ships = []) {
    if (!C.own) return; const was = g.cuts; for (let i = cut.length; i--;) if (Math.hypot(body[0] - cut[i][0], body[2] - cut[i][1]) > 250) { cut.splice(i, 1); g.cuts++; }
    for (const { p, v } of ships) if ((!v || Math.hypot(...v) < 14) && Math.hypot(body[0] - p[0], body[2] - p[2]) < 200 && p[1] - g.base(p[0], p[2]) < 40 && !cut.some((s) => Math.hypot(p[0] - s[0], p[2] - s[1]) < 5)) { cut.push([p[0], p[2]]); g.cuts++; }
    if (g.cuts !== was) about.x = Infinity;
  }
  /** is there room to stand here: nothing of the world's own in or right beside it */
  const free = (x, z, wide = 2.8) => { if (!C.own) return true; for (let k = 0; k < 25; k++) { const r = k ? (k < 9 ? 1.2 : k < 17 ? wide * 0.6 : wide) : 0, a = k * Math.PI / 4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (among(px, pz, -Infinity) > -Infinity) return false; } return true; };
  function among(x, z, h) {
    if (Math.hypot(x - about.x, z - about.z) > 6) { about.x = x; about.z = z; about.list = C.own.sizes.flatMap((o, c) => (o.wide ? own(c, x, z, o.size[1] * C.own.like.light * o.wide + 8).map((q) => ((q.solid = C.own.solids[c][q.v]), q)) : [])); }
    for (const q of about.list) { const t = topAt(q.solid, q, x - q.x, z - q.z); if (t > 0) h = Math.max(h, q.y + t); } return h;
  }
  function rock(x, z, h) {
    if (C.own) h = among(x, z, h);
    if (Math.hypot(x - cache.x, z - cache.z) > 6) { cache.x = x; cache.z = z; cache.list = [...stones(1, x, z, 10), ...stones(2, x, z, 14)].filter((q) => q.d > 0.7); }
    for (const q of cache.list) { const r = Math.hypot(x - q.x, z - q.z) / (q.d * 0.46); if (r < 1) h = Math.max(h, q.y + q.d * TALL * Math.sqrt(1 - r * r)); }
    return h;
  }
  const g = {
    frame: F, lift: LIFTED, dry: !sea, flats: [], corner, world, datum, stones, own: C.own ? own : null, clearing, free, cuts: 0, version: 0, failed: 0, waiting: () => 0, squares: () => 0, recipe: C,
    base(x, z) {
      const gx = x / FINE, gz = z / FINE, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, h10 = fine(i + 1, j), h01 = fine(i, j + 1);
      return fx + fz <= 1 ? ((h) => h + (h10 - h) * fx + (h01 - h) * fz)(fine(i, j)) : ((h) => h + (h01 - h) * (1 - fx) + (h10 - h) * (1 - fz))(fine(i + 1, j + 1));
    },
    height(x, z) { let h = rock(x, z, g.base(x, z)); for (const f of g.flats) h = levelled(f, x, z, h); return h; },
    slope(x, z, e = 0.5) { return [(g.height(x + e, z) - g.height(x - e, z)) / (2 * e), (g.height(x, z + e) - g.height(x, z - e)) / (2 * e)]; },
    depth: (x, z) => (sea ? Math.max(0, -g.height(x, z)) : 0), floor(x, z) { const h = g.height(x, z); return sea && h < -SWIM ? -SWIM : h; }, lakeAt: () => false, warm: () => 0,
    wall(p, rad = 0.3, reach = 0.22) {
      const top = p[1] + 1.2; let best = null;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, ux = Math.cos(a), uz = Math.sin(a); for (const d of [rad, rad + reach]) if (g.height(p[0] + ux * d, p[2] + uz * d) > top) { if (!best || d < best.d) best = { d, n: [-ux, -uz] }; break; } }
      return best;
    },
    step(was, to) {
      const [sx, sz] = g.slope(to[0], to[2]), m = Math.hypot(sx, sz); if (m <= STEEP) return to;
      const ux = sx / m, uz = sz / m, up = (to[0] - was[0]) * ux + (to[2] - was[2]) * uz; return up > 0 ? [to[0] - ux * up, to[1], to[2] - uz * up] : to;
    },
    clear(from, to, above = 0.35, n = 24) { for (let i = 1; i <= n; i++) { const t = i / n; if (from[1] + (to[1] - from[1]) * t < g.height(from[0] + (to[0] - from[0]) * t, from[2] + (to[2] - from[2]) * t) + above) return (i - 1) / n; } return 1; },
    ready: async () => true,
    /** what covers a point, for rings.js: how fresh, how broken; and its own colour from the picture of that world */
    paint(x, z, fresh, k, cover, hue, col, y = g.base(x, z), slope = 0) {
      if (C.colour) {
        F.from(x, z, ll); const [glow, white] = C.colour(ll[0], ll[1], y - LIFTED + datum, slope, col); cover[k] = fresh; cover[k + 1] = Math.min(255, slope * 255); cover[k + 2] = glow * 255; cover[k + 3] = white * 255;
        for (let n = 0; n < 3; n++) hue[k + n] = Math.min(255, Math.sqrt(clamp01(col[n])) * 255); return;
      }
      F.from(x, z, ll); if (tint) tintAt(tint, ll[0], ll[1], col); else col.fill(0.3 / rho); for (let n = 0; n < 3; n++) col[n] *= rho;
      cover[k] = fresh; cover[k + 1] = C.survey(ll[0], ll[1])[1] * 255; if (C.tone) cover[k + 2] = 255 * C.tone(ll[0], ll[1], y - LIFTED + datum, slope, col); for (let n = 0; n < 3; n++) hue[k + n] = Math.min(255, Math.sqrt(clamp01(col[n])) * 255);
    },
  };
  return g;
}
/** how much of its width a stone stands out of the ground */
export const TALL = 0.42;
