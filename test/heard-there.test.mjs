// What each world is like to listen to (src/game/ear.mjs, heard.js): run with node test/heard-there.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { earAt, through, windIn, breathAt, breathing, beatIn, UNDER } from '../src/game/ear.mjs';
import { createHeard, PARTS } from '../src/game/heard.js';
import { createGameSound } from '../src/game/sound.js';
import { siteOf, siteName } from '../src/game/space/site.mjs';
import { createSight } from '../src/game/sights/sights.mjs';
let passed = 0; const ok = async (name, fn) => { await fn(); passed++; console.log(`  ✓ ${name}`); };
const at = (id) => siteOf(siteName('sol', id, 0, 0)), read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), near = (a, b, d, w) => assert.ok(Math.abs(a - b) <= d, `${w}: ${a}, not ${b}`);

await ok('how fast sound goes there, as it is known', () => {
  near(at('mars').sound, 235, 15, 'Mars, 240 m/s by Perseverance'); near(at('titan').sound, 194, 10, 'Titan, 194 by Huygens'); near(at('venus').sound, 420, 25, 'Venus'); near(at('earth').sound, 340, 3, 'home'); assert.equal(at('moon').sound, 0);
});
await ok('a sound is 20 dB weaker on Mars, more than at home on Titan, and nothing where there is no air', () => {
  near(20 * Math.log10(earAt(at('mars')).carry), -20, 2, 'Mars, dB'); assert.ok(earAt(at('titan')).carry > 1.3);
  for (const id of ['moon', 'io', 'europa', 'pluto', 'triton', 'mercury']) { const E = earAt(at(id)); assert.equal(E.loud, 0, id); assert.equal(through(E, 30).v, 0, id); assert.ok(through(E, 0).v > 0, 'a step of one\'s own is felt'); assert.equal(windIn(E, 300).v, 0, id); }
  assert.ok(earAt(at('mars')).top < earAt(at('titan')).top / 3, 'carbon dioxide takes the high notes'); assert.ok(earAt(at('mars'), 60000).carry < earAt(at('mars')).carry / 5, 'and high over it there is less');
  assert.equal(earAt(null), null); assert.deepEqual(through(null, 9), { v: 1, top: 0 });
});
await ok('the wind: thin on Mars, slow and deep on Titan and Venus, never too loud', () => {
  const w = (id, v) => windIn(earAt(at(id)), v); assert.ok(w('titan', 0.9).hz < 200 && w('venus', 0.9).hz < 200 && w('mars', 7).hz > 350); assert.ok(w('mars', 7).v < 0.3 && w('titan', 0.9).v > 0.1);
  assert.ok(windIn(earAt(at('mars')), Math.hypot(...at('mars').wind)).v > 0.1, 'and there is a wind on Mars to hear');
  for (const v of [0, 1, 50, 5000]) for (const id of ['mars', 'titan', 'venus']) assert.ok(w(id, v).v >= 0 && w(id, v).v <= 0.9 && w(id, v).hz <= 900);
});
await ok('breath comes and goes, and quicker after a run; the pulsar turns at its true rate, in step with its drawn beams', () => {
  let top = 0; for (let t = 0; t < 1; t += 0.01) { const b = breathAt(t); assert.ok(b.v >= 0 && b.v <= 1); top = Math.max(top, b.v); } assert.ok(top > 0.9 && breathAt(0.95).v === 0 && breathing(1) > 2 * breathing(0));
  const P = createSight('b1919').cap.P; let n = 0; for (let ms = 1.7e12; ms < 1.7e12 + 133730; ms += 16) if (beatIn(ms, ms + 16, P)) n++; near(n, 100, 1, 'turns in 133.73 s'); assert.equal(beatIn(5000, 4000, P), false);
});
// a context that keeps what it was told
function fake() {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, linearRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), attack: param(), release: param() });
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', destination: {}, resume() {}, suspend() {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'StereoPanner', 'Oscillator', 'BufferSource']) ctx['create' + k] = node; return ctx;
}
await ok('played: the ground of Io, the grains of Mars, a pulsar; nothing of it at home', () => {
  const run = (o, secs = 120) => { const got = {}, H = createHeard({ ctx: fake(), out: {}, noise: {}, play: (n) => { got[n] = (got[n] || 0) + 1; }, chance: () => 0.5 }); let most = 0; for (let t = 0; t < secs; t += 1 / 30) most = Math.max(most, H.step(1 / 30, { ...o, ms: 1e12 + t * 1000 })); H.quiet(); H.dispose(); return { got, most }; };
  assert.ok(run({ E: earAt(at('io')), id: 'io', suit: true }).got.rumble > 4); assert.deepEqual(run({ E: earAt(at('moon')), id: 'moon', suit: true, speed: 9, dusty: true }).got, {}, 'the Moon is silent');
  assert.ok(run({ E: earAt(at('io')), id: 'io', ship: true }).got.rumble === undefined, 'aboard, the ground is not felt'); near(run({ P: 1.3373, ship: true }).got.beat, 90, 2, 'beats in two minutes'); const m = run({ E: earAt(at('mars')), speed: 7 }).most; assert.ok(m > 1.8 && m < 2.3, 'a gust passes');
  for (const [n, parts] of Object.entries(PARTS)) for (const [w, a, b, s, v] of parts) assert.ok(['hiss', 'sine', 'triangle'].includes(w) && a >= 30 && b >= 30 && s > 0 && v <= 0.6, n); for (const u of Object.values(UNDER)) assert.ok(PARTS[u.name]);
});
await ok('the game\'s own sounds go through that air, and home is as it was', () => {
  const s = createGameSound({ make: fake }); s.start(); s.there(earAt(at('moon'))); assert.equal(s.play('burst', { pan: 0, dull: 0, near: 0.3 }), false, 'no shot is heard across the Moon'); assert.equal(s.play('sand'), true);
  s.there(null); assert.equal(s.play('burst', { pan: 0, dull: 0, near: 0.3 }), true); s.stop();
  const v = read('src/game/view.js'); assert.ok(v.includes("if (K.place === 'earth' && K.earth?.body) return hearThere(paused, pos, dt);") && v.includes('sound.there(null); const v = K.aboard?.v')); assert.ok(!/^import .*heard\.js/m.test(v + read('src/game/sound.js')), 'fetched only when somebody goes');
});
await ok('its AI is told what is heard there', () => { const t = read('src/there.mjs'); assert.ok(t.includes('- what is heard there: ${heardThere(t.spot)}')); for (const id of ['mars', 'titan', 'venus', 'io', 'europa']) assert.ok(new RegExp(`HEARD = \\{.*\\b${id}: `).test(t), id); });
console.log(`heard-there: ${passed} checks passed`);
