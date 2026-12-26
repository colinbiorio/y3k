// ground.js: THE EARTH'S GROUND ABOUT AN ANCHOR, as numbers, from the squares the server lit (light.mjs). No three, no page but `fetch`
// and the browser's own inflate: the suite hands it both. land.js draws the very heights a foot stands on.
//
// height(x, z): the finest grid, 4 m apart, cut in the same two triangles it is drawn as; each corner is the survey's height there
// (a smooth reading of the deepest square come so far), and the grain of the ground under it.
import { depthOf, HEAD, LIFT, SIDE, clamp01, dryAt, frameOf, noise, pxOf, pyOf, unpackRaw, warmth } from './lay.mjs';
import { STEEP, SWIM } from '../island/ground.js';
import { levelled } from '../plinth.js';
import { cityBy } from './cities.mjs';          // TYRE: a city that stands on this ground; BABYLON: one by a river far over the sea is let down (`lift`) until its water lies at nought

export const FINE = 4;
const inflate = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

export function createEarthGround({ lat, lon, get = (key) => fetch(`/api/earth/${key}`), open = inflate, onCome = () => {} }) {
  const F = frameOf(lat, lon), deep = depthOf(0, lat), dry = dryAt(lat, lon), town = cityBy(F), lift = dry ? LIFT : town?.lift || 0, squares = new Map(), asked = new Map(), ll = [0, 0]; let failed = 0, version = 0;
  const id = (z, x, y) => z * 1e10 + x * 1e5 + y;
  // a square, or null (it is asked for, and onCome says when it is there)
  function square(z, x, y, ask = true) {
    const n = 2 ** z, xx = ((x % n) + n) % n; if (y < 0 || y >= n) return null; const k = id(z, xx, y), s = squares.get(k);
    if (s) { s.t = version; return s; }
    if (ask && !asked.has(k)) {
      const job = { tries: 0 }; asked.set(k, job);
      const go = async () => {
        try {
          const r = await get(`${z}/${xx}/${y}`); if (!r.ok) throw new Error(String(r.status)); const b = new Uint8Array(await r.arrayBuffer()); if (b[0] !== 89 || b[1] !== 51) throw new Error('not a square');
          const q = unpackRaw(await open(b.subarray(HEAD)), new DataView(b.buffer, b.byteOffset, HEAD).getFloat32(4, true)); q.t = version; squares.set(k, q); asked.delete(k); version++;
          if (squares.size > 160) { const old = [...squares].sort((a, c) => a[1].t - c[1].t).slice(0, 40); for (const [o] of old) squares.delete(o); }
          onCome(z, xx, y);
        } catch (e) { failed++; if (++job.tries < 6) setTimeout(go, 700 * 2 ** job.tries); else setTimeout(() => asked.delete(k), 30000); }
      };
      go();
    }
    return null;
  }
  /** asked for again and again, and it does not come: a shallower one is read there */
  const lost = (z, x, y) => { const n = 2 ** z; return (asked.get(id(z, ((x % n) + n) % n, y))?.tries || 0) > 3; };
  // one height of a depth's great map, by its pixel; NaN where it has not come
  let ls = null, lz = -1, lx = 0, ly = 0;
  const at = (z, i, j) => { const x = Math.floor(i / SIDE), y = Math.floor(j / SIDE); if (z !== lz || x !== lx || y !== ly || !ls) { ls = square(z, x, y, false); lz = z; lx = x; ly = y; } return ls ? ls.h[(j - y * SIDE) * SIDE + i - x * SIDE] : NaN; };
  const lakeIn = (z, i, j) => { at(z, i, j); return ls ? ls.lake[(j - ly * SIDE) * SIDE + i - lx * SIDE] : 0; };
  /** the survey's height at a place, read smoothly (a quadratic B-spline over 3 x 3) at a depth, or a shallower one where that has not come; out[1]: still water there */
  const out = [0, 0, 0];
  function survey(la, lo, z) {
    for (; z >= 0; z--) {
      const X = pxOf(z, lo) - 0.5, Y = pyOf(z, la) - 0.5, i = Math.round(X), j = Math.round(Y), f = X - i, g = Y - j; let s = 0;
      const a0 = 0.5 * (0.5 - f) ** 2, a2 = 0.5 * (0.5 + f) ** 2, a1 = 1 - a0 - a2, b0 = 0.5 * (0.5 - g) ** 2, b2 = 0.5 * (0.5 + g) ** 2, b1 = 1 - b0 - b2;
      s += b0 * (a0 * at(z, i - 1, j - 1) + a1 * at(z, i, j - 1) + a2 * at(z, i + 1, j - 1)); s += b1 * (a0 * at(z, i - 1, j) + a1 * at(z, i, j) + a2 * at(z, i + 1, j)); s += b2 * (a0 * at(z, i - 1, j + 1) + a1 * at(z, i, j + 1) + a2 * at(z, i + 1, j + 1));
      if (s === s) { out[0] = s; out[1] = z >= 9 ? lakeIn(z, i, j) : 0; out[2] = z; return out; }
    }
    out[0] = -30; out[1] = 0; out[2] = -1; return out;
  }
  /** a corner of a grid `S` apart at (x, z): [height, still water, how deep the reading went] */
  function corner(x, z, S, depth) {
    F.from(x, z, ll); survey(ll[0], ll[1], depth); let h = out[0];
    if (!out[1]) {
      // the grain: rises and hollows finer than the survey, as much as the ground is broken there; none under the tide's reach
      let g = 0, a = 1; for (let w = 150; w > S * 2.2; w *= 0.46) { g += a * (noise(x / w + 71.3, z / w - 12.7) - 0.5) * w * 0.042; a *= 0.92; }
      const land = clamp01((Math.abs(h) - 0.4) / 5); h += g * land * (h < 0 ? 0.5 : 1);
    }
    if (town) { const [q, was] = [out[1], h]; h = town.lay(x, z, h); if (h !== was) out[1] = 0; else out[1] = q; }          // TYRE
    out[0] = h + lift; return out;
  }
  // the finest corners, kept (a foot asks for the same few again and again)
  const memo = new Map(); let memoV = -1;
  const fine = (i, j) => { if (memoV !== version || memo.size > 60000) { memo.clear(); memoV = version; } const k = i * 1048576 + j; let h = memo.get(k); if (h === undefined) { h = corner(i * FINE, j * FINE, FINE, deep)[0]; memo.set(k, h); } return h; };
  const g = {
    frame: F, lift, dry, town, flats: [], corner, square, lost, earth: true,
    get version() { return version; }, get failed() { return failed; }, waiting: () => asked.size, squares: () => squares.size,
    base(x, z) {
      const gx = x / FINE, gz = z / FINE, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, h10 = fine(i + 1, j), h01 = fine(i, j + 1);
      return fx + fz <= 1 ? ((h) => h + (h10 - h) * fx + (h01 - h) * fz)(fine(i, j)) : ((h) => h + (h01 - h) * (1 - fx) + (h10 - h) * (1 - fz))(fine(i + 1, j + 1));
    },
    height(x, z) { let h = town?.on(x, z) ? town.height(x, z) : g.base(x, z); for (const f of g.flats) h = levelled(f, x, z, h); return h; },
    slope(x, z, e = 0.5) { return [(g.height(x + e, z) - g.height(x - e, z)) / (2 * e), (g.height(x, z + e) - g.height(x, z - e)) / (2 * e)]; },
    depth(x, z) { return Math.max(0, -g.height(x, z)); },
    floor(x, z) { const h = g.height(x, z); return h < -SWIM ? -SWIM : h; },
    lakeAt(x, z) { F.from(x, z, ll); survey(ll[0], ll[1], deep); return !!out[1]; },
    warm(x, z) { return warmth(F.from(x, z, ll)[0], g.height(x, z) - lift); },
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
    /** everything under a point has come, down to the deepest: it may be stood on */
    async ready(x, z, ms = 25000) {
      F.from(x, z, ll); const [la, lo] = ll, end = Date.now() + ms;
      for (;;) { let miss = 0; for (const d of [deep, deep - 2, deep - 4]) { const X = pxOf(d, lo) - 0.5, Y = pyOf(d, la) - 0.5; for (const a of [-60, 60]) for (const b of [-60, 60]) if (!square(d, Math.floor((X + a) / SIDE), Math.floor((Y + b) / SIDE))) miss++; } if (!miss) return true; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 60)); }
    },
  };
  return g;
}
