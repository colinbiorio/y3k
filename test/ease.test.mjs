// A PHONE LEFT ALONE, SAVING POWER, OR SLOW. Run: node test/ease.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createEase, restful, REST_MS } from '../src/ease.js';
import { createGfx } from '../src/gfx.js';
import { stats, _reset } from '../src/pace.js';
let passed = 0; const ok = async (n, fn) => { await fn(); passed += 1; console.log('  ✓ ' + n); };
const rig = (held, mem = {}) => {
  const el = { dataset: {} };
  const g = createGfx({ held, root: el, search: '', storage: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } } });
  g.start(); let t = 1e6; const feed = (ms, times = 2) => { for (let i = 0; i < times; i++) g._feed(Array.from({ length: 120 }, () => ms), t += 5000); };
  return { g, el, mem, feed };
};
const quiet = (fn) => { const l = console.log; console.log = () => {}; try { fn(); } finally { console.log = l; } };

await ok('it rests when nobody has touched it for a while, sooner on a low battery, never while something happens', () => {
  const at = { now: REST_MS + 1000, touchedAt: 0, busy: false, low: false };
  assert.equal(restful(at), true); assert.equal(restful({ ...at, now: 5000 }), false); assert.equal(restful({ ...at, now: 5000, low: true }), true);
  assert.equal(restful({ ...at, busy: true }), false); assert.equal(restful({ ...at, now: 1000, low: true }), false);
});
await ok('a touch wakes it at once; a desk is left alone', async () => {
  const on = {}, said = []; let t = 0, busy = false;
  const win = { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: (k) => { delete on[k]; } }, gfx = { rest: (v) => said.push(v) };
  const e = createEase({ gfx, held: true, win, nav: { getBattery: async () => ({ charging: false, level: 0.1 }) }, now: () => t, busy: () => busy });
  await 0; await 0;
  t = 3000; e.look(); assert.equal(said.at(-1), true, 'a low battery'); on.pointermove(); assert.equal(said.at(-1), false);
  t = 9000; busy = true; e.look(); assert.equal(said.at(-1), false); e.stop(); assert.deepEqual(on, {});
  const n = said.length; createEase({ gfx, held: false, win, nav: {} }); assert.deepEqual(on, {}); assert.equal(said.length, n);
});
await ok('resting changes the pace and nothing else, and a rate somebody picked is kept', () => {
  _reset(); const { g } = rig(true); let heard = 0; g.onChange(() => { heard += 1; });
  g.rest(true); assert.equal(stats().fpsTarget, 30); assert.equal(g.profile().fps, 60); assert.equal(g.tier(), 'mid'); g.rest(false); assert.equal(stats().fpsTarget, 60); assert.equal(heard, 0);
  g.setFine({ fps: 60 }); g.rest(true); assert.equal(stats().fpsTarget, 60); g.setFine(null); assert.equal(stats().fpsTarget, 30); g.set('high'); assert.equal(stats().fpsTarget, 0); g.stop(); _reset();
});
await ok('a phone held to an even thirty lightens, and is not remembered as slow; a slow one is', () => quiet(() => {
  const a = rig(true); a.feed(33.3, 6); assert.equal(a.g.tier(), 'smooth'); assert.equal(a.mem['y3k.gfx'], undefined); a.g.stop();
  const b = rig(true); b.feed(33.3); assert.equal(b.g.tier(), 'low'); b.feed(16.7, 1); assert.equal(b.mem['y3k.gfx'], 'low', 'lighter helped, so it was load'); b.g.stop();
  const c = rig(true); c.feed(38); assert.equal(c.mem['y3k.gfx'], 'low'); c.g.stop();
  const d = rig(false); d.feed(33.3); assert.equal(d.mem['y3k.gfx'], 'low', 'a desk has no such mode'); d.g.stop(); _reset();
}));
await ok('the body goes on moving in Smooth, and stops when the person asked for less motion', () => {
  const { g, el } = rig(true); g.set('smooth'); assert.equal(el.dataset.motion, 'less'); assert.equal(el.dataset.still, undefined);
  g.setFine({ motion: 'less' }); assert.equal(el.dataset.still, 'yes'); g.setFine({ motion: 'full' }); assert.equal(el.dataset.still, undefined); g.stop();
  const body = readFileSync(new URL('../src/body.js', import.meta.url), 'utf8');
  assert.match(body, /away: !!page\.away \|\| askedStill\(\)/); assert.match(body, /return !askedStill\(\) && stage\.move\(n\)/);
});
console.log(`${passed} checks passed.`); process.exit(0);
