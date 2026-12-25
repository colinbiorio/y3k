// ground-at.mjs — HOW HIGH THE GROUND IS, for the server: so that nothing is left far over it or under it (left.mjs nearGround). The
// same numbers a foot stands on in the page, made from the same files; only for a place somebody has come to.
import { readFile } from 'node:fs/promises';
import { inflateRawSync, inflateSync } from 'node:zlib';
import { ISLAND, readSite } from '../space/site.mjs';
import { HEAD, createGround, heightsOf, parseHead } from '../island/ground.js';
import { createEarthGround } from '../earth/ground.js';
import { createWorldGround, surveyOf } from '../worlds/ground.js';
import { isMade, landable } from '../worlds/recipe.mjs';
import { madeRecipe } from '../stars/ground.mjs';

const at = (f) => new URL(f, import.meta.url), bytes = (b) => ({ ok: !!b, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) });
let island = null;
/** `square(z, x, y)`: the Earth's (light.mjs); `made(key)`: a star's world, known by then to recipe.mjs, or null (../../universe.mjs).
 *  → (site, x, z) => { height(x, z), sea }, or null where it cannot be read just now */
export const createGroundAt = ({ square, made, ms = 8000 }) => async (site, x, z) => {
  if (site === ISLAND) { island ||= readFile(at('../island/lordhowe.bin')).then((b) => { const u = new Uint8Array(b), head = parseHead(u); return createGround(head, heightsOf(head, new Uint8Array(inflateSync(u.subarray(HEAD))))); }); island.catch(() => { island = null; }); return { height: (await island).height, sea: 0 }; }
  const p = readSite(site), key = p && (p.star === 'sol' ? p.body : `${p.star}/${p.body}`); if (!p) return null;
  if (key === 'earth') { const g = createEarthGround({ lat: p.lat, lon: p.lon, get: async (k) => bytes(await square(...k.split('/').map(Number))), open: async (u) => new Uint8Array(inflateRawSync(u)) }); return (await g.ready(x, z, ms)) ? { height: g.height, sea: 0 } : null; }
  if (landable(key)) return { height: createWorldGround({ world: key, lat: p.lat, lon: p.lon, survey: await surveyOf(key, async (f) => bytes(await readFile(at(`../worlds/heights/${f}.y3w`))), async (u) => new Uint8Array(inflateRawSync(u))) }).height, sea: null };
  const B = isMade(key) && await made(key); return B ? { height: createWorldGround({ world: key, lat: p.lat, lon: p.lon, recipe: madeRecipe(B) }).height, sea: B.sea ? 0 : null } : null;
};
