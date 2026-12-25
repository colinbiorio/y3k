// The game's sound as numbers (src/game/sound.js): run with node test/game-sound.test.mjs. The page's half is looked at in a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shoreAt, weatherOf, heardFrom, SOUNDS, FIGHT, MOVES, createGameSound } from '../src/game/sound.js';
let passed = 0; const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

ok('the sea is louder the nearer it is, and lower from above', () => {
  const at = (shore, high = 0) => weatherOf({ place: 'island', shore, high }).sea;
  assert.ok(at(0) > at(20) && at(20) > at(90) && at(90) > 0.05); assert.ok(at(0, 60) < at(0) / 1.5);
  assert.ok(weatherOf({ place: 'void' }).sea < 0.3, 'the void is still water');
  const wet = (x) => x > 30; assert.equal(shoreAt(wet, 40, 0), 0); assert.equal(shoreAt(wet, 0, 0), 45); assert.equal(shoreAt(() => false, 0, 0), 140);
});
ok('the wind rises with height and speed; crickets at night, on land; no air, no sound', () => {
  const w = (o) => weatherOf({ place: 'island', shore: 60, ...o });
  assert.ok(w({ high: 40 }).wind > w({}).wind && w({ speed: 40 }).wind > w({ speed: 10 }).wind);
  assert.equal(w({}).night, 0); assert.ok(w({ night: true }).night > 0.5); assert.equal(weatherOf({ place: 'void', night: true }).night, 0);
  assert.ok(w({ high: 60000 }).all < 0.01); assert.ok(w({ talking: true }).all < 0.35, 'low while either of them speaks');
  for (const o of [{}, { high: 1e9, speed: 1e9 }, { high: -50, speed: -3, shore: 1e9 }]) for (const [k, v] of Object.entries(w(o))) assert.ok(v >= 0 && v <= 1, `${k} ${v}`);
});
ok('a shot is heard from where it was fired: its side, and duller from behind', () => {
  const p = [5, 0, 5], from = (dx, dz, yaw = 0) => heardFrom([5 + dx, 0, 5 + dz], p, yaw);          // yaw 0 looks along +z; the right hand is -x
  assert.ok(from(-8, 0).pan > 0.8 && from(8, 0).pan < -0.8); assert.ok(Math.abs(from(0, 8).pan) < 0.01);
  assert.equal(from(0, 8).dull, 0); assert.ok(from(0, -8).dull > 0.99); assert.ok(from(0, 8, Math.PI).dull > 0.99);
  assert.ok(from(0, 3).near > from(0, 30).near); assert.deepEqual(heardFrom(p, p, 1), { pan: 0, dull: 0, near: 1 });
});
ok('everything that happens in a fight has its sound, or is silent on purpose', () => {
  const src = read('src/game/combat.js'), types = new Set([...src.matchAll(/type: '([a-z-]+)'/g)].map((m) => m[1])); assert.ok(types.size > 40);
  for (const t of types) assert.ok(t in FIGHT, `${t} is not told of in sound.js FIGHT`);
  for (const n of [...Object.values(FIGHT), ...Object.values(MOVES)]) assert.ok(n === null || SOUNDS[n], n);
  for (const [n, parts] of Object.entries(SOUNDS)) for (const [wave, a, b, secs, v, after = 0] of parts) assert.ok(['hiss', 'sine', 'triangle'].includes(wave) && a >= 30 && b >= 30 && a < 8000 && b < 8000 && secs > 0 && secs < (/^(lamp|wake|chord|thunder)/.test(n) ? 8 : 2) && v > 0 && v <= 0.45 && after < (n === 'chord' ? 1.5 : 0.4), n);     // the journey's lights ring on
});
// a context that only counts
function fake() {
  const made = { osc: 0, buf: 0, running: true }, param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, linearRampToValueAtTime() {} });
  const node = (o = {}) => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), attack: param(), release: param(), ...o });
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', destination: {}, createGain: () => node(), createBiquadFilter: () => node(), createDynamicsCompressor: () => node(), createStereoPanner: () => node(),
    createOscillator: () => { made.osc++; return node(); }, createBufferSource: () => { made.buf++; return node(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), resume: () => { ctx.state = 'running'; }, suspend: () => { ctx.state = 'suspended'; } };
  return { ctx, made };
}
ok('played: many at once are bounded, one name is one sound at a time, off is off, and nothing sounds before the press', () => {
  const { ctx, made } = fake(), s = createGameSound({ make: () => ctx });
  assert.equal(s.play('hit'), false, 'before the press'); s.step(weatherOf({})); assert.equal(s.read().open, false);
  s.start(); const base = made.osc; assert.equal(s.play('hit'), true); assert.equal(s.play('hit'), false, 'the same moment'); ctx.currentTime = 1; assert.equal(s.play('hit'), true); assert.ok(made.osc > base);
  for (let i = 0; i < 400; i++) { ctx.currentTime += 0.05; s.play('broken'); } assert.ok(s.read().alive <= 24, 'never more than it may');
  s.step(weatherOf({ place: 'island' })); assert.equal(s.read().level, 1); s.step(weatherOf({ talking: true })); assert.ok(s.read().level < 0.35); s.step(weatherOf({}), true); assert.equal(s.read().level, 0, 'the game waits');
  s.on = false; ctx.currentTime += 1; assert.equal(s.play('tick'), false); assert.equal(s.play('nothing such'), false);
  clearTimeout(0); s.stop();
  const bad = createGameSound({ make: () => { throw new Error('none here'); } }), w = console.warn; console.warn = () => {}; bad.start(); console.warn = w; assert.equal(bad.play('hit'), false); bad.step(weatherOf({})); bad.stop();
});
ok('the view tells it what happened, stops it when closed or out of sight, and the menu can turn it off', () => {
  const v = read('src/game/view.js'), m = read('src/game/menu.js');
  assert.ok(v.includes('K.fight.events(evs); sound.fight(evs, body.p, eye.yaw + Math.PI);')); assert.ok(v.includes("if (document.hidden) sound.stop(); else sound.start();")); assert.ok(/if \(!root\) return;\n\s+sound\.stop\(\);/.test(v));
  assert.ok(v.includes('sound.on = worldHeard();') && v.includes('setHeard(v); sound.on = v;') && !read('src/game/state.js').includes('sound'), 'one switch with the places (src/heard.mjs), kept in one record');
  assert.ok(m.includes('data-sound') || m.includes("seg('sound'")); assert.ok(m.includes('setSound(t.dataset.sound'));
});
console.log(`game-sound: ${passed} checks passed`);
