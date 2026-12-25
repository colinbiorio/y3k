// rings.js: THE GROUND ROUND THE EYE, WORKED OUT OFF THE PAGE (a module worker; land.js draws what it sends). Ten rings of ground, the
// inmost's points 4 m apart, each further one's twice as far, out to two hundred kilometres. A ring moves by whole steps of its own
// points, so a point's height never changes as the eye passes; toward a ring's edge its heights ease into the next one's, so they meet.
import { createEarthGround } from './ground.js';
import { RINGS, clamp01, countryAt, depthOf, forestAt, pxOf, pyOf, SIDE, warmth } from './lay.mjs';

export function createRings({ lat, lon, tint, lite = false, get, open, onCome = () => {}, ground = null }) {
  const N = lite ? RINGS.lite : RINGS.n, M = N + 3, H2 = N / 2, G = ground || createEarthGround({ lat, lon, get, open, onCome });          // (another world's own: ../worlds/ground.js)
  const rings = Array.from({ length: RINGS.count }, (_, k) => ({ k, S: RINGS.first * 2 ** k, depth: depthOf(k, G.frame.lat), ci: NaN, cj: NaN, on: false, h: new Float32Array(M * M), got: new Float32Array(M * M).fill(NaN), lake: new Uint8Array(M * M), hole: '' })), ll = [0, 0], col = [0, 0, 0];
  // the squares a ring needs, asked for; how many have not come
  function ask(r, ci, cj) {
    if (!G.square) return 0;
    const e = (H2 + 2) * r.S, x0 = ci * r.S, z0 = cj * r.S; let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const [x, z] of [[-e, -e], [0, -e], [e, -e], [-e, 0], [e, 0], [-e, e], [0, e], [e, e]]) { G.frame.from(x0 + x, z0 + z, ll); let X = pxOf(r.depth, ll[1]); const Y = pyOf(r.depth, ll[0]), w = SIDE * 2 ** r.depth, X0 = pxOf(r.depth, lon); if (X - X0 > w / 2) X -= w; else if (X0 - X > w / 2) X += w; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); }
    let n = 0, miss = 0; for (let y = Math.floor(c / SIDE); y <= Math.floor(d / SIDE); y++) for (let x = Math.floor(a / SIDE); x <= Math.floor(b / SIDE) && n < 60; x++) { n++; if (y >= 0 && y < 2 ** r.depth && !G.square(r.depth, x, y) && !G.lost(r.depth, x, y)) miss++; }
    return miss;
  }
  function fill(r, ci, cj) {
    const { S, got, lake } = r, keep = Number.isFinite(r.ci), di = keep ? ci - r.ci : M, dj = keep ? cj - r.cj : M;
    if (Math.abs(di) < M && Math.abs(dj) < M) {
      const g2 = new Float32Array(M * M).fill(NaN), l2 = new Uint8Array(M * M);
      for (let j = Math.max(0, -dj); j < Math.min(M, M - dj); j++) { const a = Math.max(0, -di), n = Math.min(M, M - di) - a, from = (j + dj) * M + a + di; g2.set(got.subarray(from, from + n), j * M + a); l2.set(lake.subarray(from, from + n), j * M + a); }
      got.set(g2); lake.set(l2);
    } else got.fill(NaN);
    r.ci = ci; r.cj = cj;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const q = j * M + i; if (got[q] === got[q]) continue; const o = G.corner((ci - H2 - 1 + i) * S, (cj - H2 - 1 + j) * S, S, r.depth); got[q] = o[0]; lake[q] = G.paint ? o[1] * 255 : o[1]; }
  }
  // the shown heights: a ring's own, eased into the ring outside it over its last cells
  function ease(r) {
    const up = rings[r.k + 1], { h, got } = r; h.set(got); if (!up || !up.on) return; const B = RINGS.blend;
    const read = (i, j) => { const gi = (r.ci - H2 - 1 + i) / 2 - (up.ci - H2 - 1), gj = (r.cj - H2 - 1 + j) / 2 - (up.cj - H2 - 1), a = Math.floor(gi), b = Math.floor(gj), f = gi - a, g = gj - b, q = b * M + a, H = up.h; if (a < 0 || b < 0 || a > M - 2 || b > M - 2) return got[j * M + i];
      return f + g <= 1 ? H[q] + (H[q + 1] - H[q]) * f + (H[q + M] - H[q]) * g : H[q + M + 1] + (H[q + M] - H[q + M + 1]) * (1 - f) + (H[q + 1] - H[q + M + 1]) * (1 - g); };
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const d = Math.min(i - 1, j - 1, N + 1 - i, N + 1 - j); if (d >= B) continue; const t = clamp01(1 - d / B), q = j * M + i; h[q] = got[q] + (read(i, j) - got[q]) * t; }
  }
  function holeOf(r) { const d = rings[r.k - 1]; if (!d || !d.on) return null; const a = (d.ci - H2) / 2 - (r.ci - H2), b = (d.cj - H2) / 2 - (r.cj - H2); return [a, b, a + H2, b + H2]; }
  function index(r) {
    const o = holeOf(r), V = N + 1, land = new Uint32Array(N * N * 6), sea = new Uint32Array(G.dry ? 0 : N * N * 6); let n = 0, m = 0; r.hole = String(o);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (o && i >= o[0] && i < o[2] && j >= o[1] && j < o[3]) continue;
      const a = j * V + i, q = (j + 1) * M + i + 1, H = r.h, h0 = H[q], h1 = H[q + 1], h2 = H[q + M], h3 = H[q + M + 1], top = Math.max(h0, h1, h2, h3), low = Math.min(h0, h1, h2, h3);
      if (G.dry || top > (r.k < 3 ? -26 : 0)) { land[n] = a; land[n + 1] = a + V; land[n + 2] = a + 1; land[n + 3] = a + 1; land[n + 4] = a + V; land[n + 5] = a + V + 1; n += 6; }
      if (!G.dry && low < 0.6) { sea[m] = a; sea[m + 1] = a + V; sea[m + 2] = a + 1; sea[m + 3] = a + 1; sea[m + 4] = a + V; sea[m + 5] = a + V + 1; m += 6; }
    }
    return { land: land.slice(0, n), sea: sea.slice(0, m) };
  }
  // what a ring is drawn from: its points about its middle, their normals, what covers each (green, bare, forest, still water) and the picture's own colour there
  function sheet(r) {
    const V = N + 1, S = r.S, pos = new Float32Array(V * V * 3), nor = new Int8Array(V * V * 4), cover = new Uint8Array(V * V * 4), hue = new Uint8Array(V * V * 4); let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const k = j * V + i, q = (j + 1) * M + i + 1, h = r.h[q], sx = (r.h[q + 1] - r.h[q - 1]) / (2 * S), sz = (r.h[q + M] - r.h[q - M]) / (2 * S), l = 127 / Math.hypot(sx, sz, 1), x = (r.ci - H2 + i) * S, z = (r.cj - H2 + j) * S; lo = Math.min(lo, h); hi = Math.max(hi, h);
      pos[3 * k] = (i - H2) * S; pos[3 * k + 1] = h; pos[3 * k + 2] = (j - H2) * S; nor[4 * k] = -sx * l; nor[4 * k + 1] = l; nor[4 * k + 2] = -sz * l;
      if (G.paint) { G.paint(x, z, r.lake[q], 4 * k, cover, hue, col, h, Math.hypot(sx, sz)); continue; }
      G.frame.from(x, z, ll); const high = h - G.lift, c = countryAt(tint, ll[0], ll[1], high, col);
      cover[4 * k] = c.green * 255; cover[4 * k + 1] = c.bare * 255; cover[4 * k + 2] = r.lake[q] ? 0 : forestAt(x, z, c.wood, warmth(ll[0], high), G.dry ? Math.max(high, 9) : high, Math.hypot(sx, sz)) * 255; cover[4 * k + 3] = r.lake[q] ? 255 : 0;
      for (let n = 0; n < 3; n++) hue[4 * k + n] = Math.min(255, Math.sqrt(col[n]) * 255);
    }
    return { pos, nor, cover, hue, lo, hi };
  }
  /** one round of work for an eye at (x, z), `high` over the ground: at most a few rings; null where all is as it should be */
  // A ring is drawn only from its own squares: until they have come the ring outside it stands in its place, so the ground sharpens
  // as it is lit and no point of it is ever moved after.
  function step(x, z, high) {
    const low = Math.max(0, Math.min(RINGS.count - 3, Math.ceil(Math.log2(Math.max(high, 1) * 0.55 / (H2 * RINGS.first))))), changed = new Set(), t = Date.now(); let news = false;
    for (let k = RINGS.count - 1; k >= 0; k--) {
      const r = rings[k], q = RINGS.move * r.S, ci = Math.round(x / q) * RINGS.move, cj = Math.round(z / q) * RINGS.move, up = rings[k + 1], was = r.on;
      if (k < low || (up && !up.on)) { if (k >= low) ask(r, ci, cj); r.on = false; }
      else if (!was || ci !== r.ci || cj !== r.cj) {
        if (ask(r, ci, cj)) { if (was && Math.hypot(x - r.ci * r.S, z - r.cj * r.S) > H2 * r.S * 0.5) r.on = false; }
        else if (changed.size && Date.now() - t > 60) news = true;
        else { fill(r, ci, cj); r.on = true; changed.add(k); if (k > low && rings[k - 1].on) changed.add(k - 1); }
      }
      if (r.on !== was) { changed.add(k); if (k && rings[k - 1].on) changed.add(k - 1); }
    }
    if (!changed.size) return null;
    const list = [];
    for (let k = RINGS.count - 1; k >= 0; k--) {
      const r = rings[k]; if (!r.on) { if (changed.has(k)) list.push({ k, on: false }); continue; }
      if (changed.has(k)) { ease(r); list.push({ k, on: true, ci: r.ci, cj: r.cj, S: r.S, ...sheet(r), ...index(r) }); } else if (r.hole !== String(holeOf(r))) list.push({ k, on: true, ...index(r) });
    }
    return { list, more: news };
  }
  return { step, rings, ground: G, N };
}

// ---- in a worker: { lat, lon, tint, lite } begins it, { x, z, high } says where the eye is
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let R = null, eye = null, due = null;
  const go = () => {
    due = null; if (!R || !eye) return; let o = null;
    try { o = R.step(eye.x, eye.z, eye.high); } catch (e) { self.postMessage({ failed: String(e?.stack || e) }); return; }
    if (o) { const give = []; for (const r of o.list) for (const v of Object.values(r)) if (ArrayBuffer.isView(v)) give.push(v.buffer); self.postMessage({ list: o.list, waiting: R.ground.waiting() }, give); due = setTimeout(go, 0); }
  };
  self.onmessage = ({ data }) => {
    if (data.world) { Promise.all([import('../worlds/ground.js'), data.made && import('../stars/ground.mjs'), import('../worlds/recipe.mjs')]).then(([{ createWorldGround }, stars, { addWorld }]) => { if (stars) { addWorld(data.world, data.made); data.recipe = stars.madeRecipe(data.made); } R = createRings({ ...data, ground: createWorldGround(data) }); due ??= setTimeout(go, 0); }).catch((e) => self.postMessage({ failed: String(e?.stack || e) })); return; }
    if (data.lat !== undefined) { R = createRings({ ...data, onCome: () => { due ??= setTimeout(go, 160); } }); return; }
    eye = data; due ??= setTimeout(go, 0);
  };
}
