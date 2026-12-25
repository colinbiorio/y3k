// maps.js — THE PAINTED SHEETS, FETCHED: two arrays of pictures (colour, and how deep it is cut) as KTX2, unpacked in a
// worker into whatever the GPU keeps small. The same loader as the island's ground (island/terrain.js loadArrays, whose
// worker file this uses), said again here so the city does not bring the whole island's shaders with it.
import * as THREE from 'three';
const at = (f) => new URL('./art/' + f, import.meta.url).href;
export async function loadSheets(renderer, lite = false) {
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js');
  class SheetLoader extends KTX2Loader {
    init() {
      if (!this.transcoderPending) {
        const wasm = new URL('../../vendor/three@0.187.0/examples/jsm/libs/basis/basis_transcoder.wasm', import.meta.url).href, file = new URL('../island/basis-worker.js', import.meta.url).href;
        this.transcoderPending = fetch(wasm).then((r) => { if (!r.ok) throw new Error(`the transcoder did not arrive (${r.status})`); return r.arrayBuffer(); }).then((bin) => {
          this.transcoderBinary = bin;
          this.workerPool.setWorkerCreator(() => { const w = new Worker(file), b = this.transcoderBinary.slice(0); w.postMessage({ type: 'init', config: this.workerConfig, transcoderBinary: b }, [b]); return w; });
        });
      }
      return this.transcoderPending;
    }
  }
  const loader = new SheetLoader().detectSupport(renderer);
  try {
    const maps = await Promise.all((lite ? ['colour-lite.ktx2', 'relief-lite.ktx2'] : ['colour.ktx2', 'relief.ktx2']).map((f) => loader.loadAsync(at(f)))), aniso = Math.min(lite ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
    for (const t of maps) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
    maps[1].anisotropy = Math.min(4, aniso);
    return maps;
  } finally { loader.dispose(); }
}
// one plain texel for each until they come (the walls stand unpainted a moment)
export function blankSheets(n) {
  const one = (rgb) => { const d = new Uint8Array(4 * n); for (let i = 0; i < n; i++) d.set([...rgb, 255], 4 * i); const t = new THREE.DataArrayTexture(d, 1, 1, n); t.needsUpdate = true; return t; };
  const c = one([226, 212, 184]); c.colorSpace = THREE.SRGBColorSpace; return [c, one([204, 204, 204])];
}
// the light inside and out, reckoned beforehand (scripts/city/light.mjs): how much of the open sky's light, of the Sun's
// light come back off the stone, and of the fires', reaches each place, and from which way
export async function loadLight() { const r = await fetch(at('light.bin')); if (!r.ok) throw new Error('the light did not arrive (' + r.status + ')'); return readLight(await r.arrayBuffer()); }
export function readLight(buf) {
  const v = new DataView(buf), n = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let p = 4 + n;
  for (const g of head.grids) { const cells = g.n[0] * g.n[1] * g.n[2]; g.parts = {}; for (const name of head.parts) { g.parts[name] = { e: new Uint8Array(buf, p, cells * 3), d: new Int8Array(buf, p + cells * 3, cells * 3) }; p += cells * 6; } }
  return head;
}
export { LOG, unlog, enlog } from './light-code.js';
