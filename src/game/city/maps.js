// maps.js — THE PAINTED SHEETS AND THE LIGHT, READ: two arrays of pictures (colour, and how deep it is cut) as KTX2, unpacked in a
// worker into whatever the GPU keeps small. The same loader as the island's ground (island/terrain.js loadArrays, whose
// worker file this uses), said again here so the city does not bring the whole island's shaders with it. In what order they
// come is told in arrive.js: the paint of every wall in small first, so that no wall is seen bare.
import * as THREE from 'three';
import { unpackLight } from './pack.js';
import { sizes } from './arrive.js';
/** Where each file of the city's stands ('basis': what unpacks the sheets). */
export const at = (f) => (f === 'basis' ? new URL('../../vendor/three@0.187.0/examples/jsm/libs/basis/basis_transcoder.wasm', import.meta.url).href : new URL('./art/' + f, import.meta.url).href);
export const SHEETS = 9, SMALL = 256;                      // how many sheets there are; and how many dots across each is in first.webp, three by three
const drawn = (t, aniso) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/** The sheets as they come: `put(kind, texture)`, kind 'colour' or 'relief', coarse before fine. */
export async function loadSheets({ renderer, line, lite = false, put }) {
  const seen = {}, aniso = Math.min(lite ? 2 : 8, renderer.capabilities.getMaxAnisotropy()), set = (kind, t, fine) => { if (line.left || (seen[kind] || 0) > fine) { t.dispose(); return; } seen[kind] = fine; put(kind, t); };
  const first = line.ask('first.webp').then(firstSheets).then((t) => set('colour', drawn(t, aniso), 1)).catch((e) => { if (!line.left) console.error('[city] the first of the paint could not be fetched', e); });
  const [wasm, { KTX2Loader }] = await Promise.all([line.ask('basis'), first.then(() => import('three/addons/loaders/KTX2Loader.js'))]);
  class SheetLoader extends KTX2Loader {
    init() {
      if (!this.transcoderPending) {
        const file = new URL('../island/basis-worker.js', import.meta.url).href; this.transcoderBinary = wasm;
        this.workerPool.setWorkerCreator(() => { const w = new Worker(file), b = this.transcoderBinary.slice(0); w.postMessage({ type: 'init', config: this.workerConfig, transcoderBinary: b }, [b]); return w; });
        this.transcoderPending = Promise.resolve();
      }
      return this.transcoderPending;
    }
  }
  // (_createTexture: what its own load() does with a file once it has come; this three has no other way in, and it is kept at r160 here)
  const loader = new SheetLoader().detectSupport(renderer), one = async ([kind, tail]) => { const t = await loader._createTexture(await line.ask(`${kind}${tail}.ktx2`)); set(kind, drawn(t, kind === 'relief' ? Math.min(4, aniso) : aniso), tail ? 2 : 3); };
  try { await Promise.all(sizes({ quick: line.quick(), lite }).map(one)); } finally { loader.dispose(); }
}
// all nine in one small picture, three by three: opened by the browser itself, and laid out as the others are
async function firstSheets(bytes) {
  const pic = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = c.height = 3 * SMALL; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0); pic.close?.();
  const d = new Uint8Array(4 * SMALL * SMALL * SHEETS); for (let i = 0; i < SHEETS; i++) d.set(x.getImageData((i % 3) * SMALL, Math.floor(i / 3) * SMALL, SMALL, SMALL).data, 4 * SMALL * SMALL * i);
  const t = new THREE.DataArrayTexture(d, SMALL, SMALL, SHEETS); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; return t;
}
// one plain texel for each until they come (the walls stand unpainted a moment)
export function blankSheets(n) {
  const one = (rgb) => { const d = new Uint8Array(4 * n); for (let i = 0; i < n; i++) d.set([...rgb, 255], 4 * i); const t = new THREE.DataArrayTexture(d, 1, 1, n); t.needsUpdate = true; return t; };
  const c = one([226, 212, 184]); c.colorSpace = THREE.SRGBColorSpace; return [c, one([204, 204, 204])];
}
// the light inside and out, reckoned beforehand (scripts/city/light.mjs): how much of the open sky's light, of the Sun's
// light come back off the stone, and of the fires', reaches each place, and from which way. A file for the hall and one for outside, for each
export const LIGHTS = ['in', 'out'].flatMap((box) => ['sky', 'pale', 'dusk', 'fire'].map((name) => `light-${box}-${name}.pack`));
export const loadLight = (line, put) => Promise.all(LIGHTS.map((f) => line.ask(f).then((b) => { if (!line.left) for (const box of unpackLight(b)) put(box); })));
export { LOG, unlog, enlog } from './light-code.js';
