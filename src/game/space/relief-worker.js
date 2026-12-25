// relief-worker.js: the lie of a world (relief.mjs), read off the page's thread, one world after another; its picture is looked at
// first, to know which part of it was ever photographed. A small one is given at once and the full one after it.
import { known, relief } from './relief.mjs';
import { surveyed } from '../worlds/recipe.mjs';
let line = Promise.resolve();
async function seen(url, w) {                                   // how light the picture is (0..255), read for what it knows
  if (!url) return null; const h = w >> 1, r = await fetch(url); if (!r.ok) throw new Error('no picture');
  const pic = await createImageBitmap(await r.blob()), g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(pic, 0, 0, w, h); pic.close(); const d = g.getImageData(0, 0, w, h).data, l = new Float32Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = 0.3 * d[4 * i] + 0.6 * d[4 * i + 1] + 0.1 * d[4 * i + 2];
  return known(l, w, h);
}
async function one({ id, url, w }) {
  const survey = surveyed(id) ? await (await import('../worlds/ground.js')).surveyOf(id) : null;
  for (const n of [w >> 2, w]) {
    const s = await seen(url, n).catch(() => null), g = relief(id, n, { rough: s?.rough, k: s?.b || (url ? new Float32Array(n * n / 2).fill(1) : null), survey }); let r, t = performance.now();
    for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t > 40) { await new Promise((f) => setTimeout(f, 4)); t = performance.now(); } }
    postMessage({ id, w: n, h: n >> 1, data: r.value, last: n === w }, [r.value.buffer]);
  }
}
onmessage = ({ data }) => { line = line.then(() => one(data)).catch((e) => postMessage({ id: data.id, failed: String(e) })); };
