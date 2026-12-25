// down.js: a made world, come down on: what ../worlds/door.js asks for one that has no survey. Its page of numbers is at hand when one
// comes from space; when the page is opened again down there, it is asked of the server.
import * as THREE from 'three';
import { addWorld, worldAt } from '../worlds/recipe.mjs';
import { setOut, turnBack } from './house.js';
import { keyOf, madeRecipe, solid, worldFrom } from './ground.mjs';
import { ringOf } from './look.mjs';
import { star } from './star.mjs';
import { createSystem } from './system.mjs';

/** the worlds of a star that there is ground on, made known by their keys */
export function meet(id, S) { const s = star(id); for (const o of S.list) if (solid(o)) { const B = worldFrom(s, o); B.page = S; addWorld(keyOf(id, o.id), B); } }
export async function recipeOf(key) {
  if (!worldAt(key)) { const id = key.split('/')[0], k = await setOut(id); if (!k.lit) turnBack(id, 'sol', k.ticket).catch(() => {}); if (k.lit) meet(id, k.S); }
  const B = worldAt(key); if (!B) throw new Error('nobody has reached that star'); return madeRecipe(B);
}

const faces = new Map();                 // the faces of a system's worlds as they hang in the sky, painted small, once a visit
function facesOf(S) {
  let F = faces.get(S.star); if (F) return F; const got = new Map(), wants = []; faces.set(S.star, F = { get: (id, f) => { const p = got.get(id); if (p) f(p); else wants.push([id, f]); } });
  const w = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { if (data.all) w.terminate(); if (!data.id) return; got.set(data.id, data); for (const [id, f] of wants) if (id === data.id) f(data); };
  w.onerror = () => w.terminate(); w.postMessage({ run: 1, rest: 8, list: S.list.map((o) => ({ o, w: 256 })) }); return F;
}
/** what hangs over a made world, for ../worlds/land.js: its system, which of it this is, and the faces and rings of the rest */
export function skyOf(key) {
  const B = worldAt(key), F = facesOf(B.page);
  return {
    sys: createSystem(star(B.star), B.page), id: B.o.id,
    face(id, put) { F.get(id, ({ rgba, w, h }) => { const u = new Uint8Array(rgba.length); for (let j = 0; j < h; j++) u.set(rgba.subarray(j * w * 4, (j + 1) * w * 4), (h - 1 - j) * w * 4); for (let k = 3; k < u.length; k += 4) u[k] = 255; const t = new THREE.DataTexture(u, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; put(t); }); },
    ring(o) { const r = ringOf(o), t = new THREE.DataTexture(r.bytes, r.n, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; },
  };
}
