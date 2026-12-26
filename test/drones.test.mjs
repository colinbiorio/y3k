// ITS PERFORMANCE IN THE GAME'S SKY (src/game/drones.js, drones-art.js, flow.mjs). Run: node test/drones.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { GONE, HIGH, LEFT, NEAR, OUT, UNIT, UP_S, createDrones, standAt } from '../src/game/drones.js';
import { asksForSky } from '../src/holo-flow.js'; import { flowSystem } from '../flow.mjs'; import { flashes } from '../src/holo.mjs';
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok ' + name); };
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), DT = 1 / 60;
const run = (d, s, o) => { for (let t = 0; t < s; t += DT) d.step(DT, o); };

ok('over flat water it stands where the person looks, all of it over the horizon', () => {
  const p = standAt([10, 0, 20], 0.5); assert.ok(Math.abs(far(p, [10, 0, 20]) - OUT) < 1e-6); assert.ok(Math.abs(p[0] - (10 - Math.sin(0.5) * OUT)) < 1e-6 && Math.abs(p[2] - (20 - Math.cos(0.5) * OUT)) < 1e-6);
  assert.equal(p[1], HIGH); assert.ok(HIGH - 9 * UNIT > 20); });
ok('with a hill in the way it stands to one side of it, and with hills all round, higher', () => {
  const hill = (x, z) => (z < -60 && Math.abs(x) < 60 ? 200 : 0), p = standAt([0, 0, 0], 0, hill); assert.ok(Math.abs(p[0]) > 60, String(p)); assert.equal(p[1], HIGH);
  const bowl = (x, z) => (Math.hypot(x, z) > 100 ? 90 : 0), q = standAt([0, 0, 0], 0, bowl); assert.ok(q[1] > HIGH + 60 && q[1] <= 420, String(q[1])); });
ok('it goes up, stays in one place in the world, and comes down before it is gone', () => {
  const d = createDrones(); d.step(DT, { on: false, at: [0, 0, 0] }); assert.equal(d.p, null);
  run(d, UP_S + 0.1, { on: true, at: [0, 0, 0] }); assert.equal(d.up, 1); const was = [...d.p]; run(d, 3, { on: true, at: [60, 0, -60] }); assert.ok(far(d.p, was) < 1e-9);
  run(d, UP_S / 2, { on: false, at: [60, 0, -60] }); assert.ok(d.p && d.up > 0.4 && d.up < 0.6); run(d, UP_S, { on: false, at: [60, 0, -60] }); assert.equal(d.p, null); });
ok('left behind it comes along, and left very far behind it is simply there', () => {
  const d = createDrones(); run(d, 5, { on: true, at: [0, 0, 0] }); run(d, 20, { on: true, at: [0, 0, 900] }); const f = far(d.p, [0, 0, 900]); assert.ok(f <= LEFT + 1 && f > NEAR - 1, String(f));
  d.step(DT, { on: true, at: [0, 0, 900 + GONE * 3] }); assert.ok(Math.abs(far(d.p, [0, 0, 900 + GONE * 3]) - OUT) < 1); });
ok('the world\'s numbers may begin again under it', () => { const d = createDrones(); run(d, 1, { on: true, at: [5000, 0, 0] }); const a = d.p[0] - 5000; d.shift(4096, 0, 0); assert.ok(Math.abs(d.p[0] - 904 - a) < 1e-9); });
ok('a press reaches it where they aim, in its own numbers', () => {
  const d = createDrones(); run(d, 6, { on: true, at: [0, 0, 0] }); const eye = [0, 2, 0], to = (x, y) => { const s = Math.sin(d.yaw), c = Math.cos(d.yaw), v = [d.p[0] + x * UNIT * c, d.p[1] + y * UNIT - 2, d.p[2] - x * UNIT * s], n = Math.hypot(...v); return v.map((q) => q / n); };
  for (const [x, y] of [[0, 0], [5, -3], [-7, 6]]) { const t = d.touch(eye, to(x, y)); assert.ok(Math.abs(t[0] - x) < 1e-6 && Math.abs(t[1] - y) < 1e-6, `${t}`); }
  assert.equal(d.touch(eye, [0, 0, 1]), null); assert.equal(d.touch(eye, to(20, 0)), null); });
ok('WHAT IT SHINES ON CANNOT FLASH, however fast its own light changes', () => {
  for (const hz of [1, 2, 4, 8, 15]) { const d = createDrones(), l = []; run(d, 6, { on: true, at: [0, 0, 0] }); for (let t = 0; t < 10; t += DT) l.push(d.light((t * hz) % 1 < 0.5 ? [1.5, 1.5, 1.5] : [0, 0, 0], DT)[0]); assert.ok(flashes(l, DT) <= 3, `${hz}: ${flashes(l, DT)}`); } });
ok('asked in words, in the game', () => { for (const t of ['dance in the sky for me', 'put on a drone show', 'fly up into the sky', 'light show!']) assert.ok(asksForSky(t), t); for (const t of ['the sky is so blue', 'show me the stars', 'what is in the sky', 'dance']) assert.ok(!asksForSky(t), t); });
ok('its mind is told where it is, from the game\'s own words, and to write no eye and no world', () => {
  const s = flowSystem({ name: 'Orion', handle: 'orion', host: 'wren', sky: { where: 'the island', light: 'night, with stars' } }); assert.match(s, /AND IN THE SKY.*the island; night, with stars/); assert.match(s, /NO eye, NO around, NO room/); assert.ok(!/WHERE IT IS SEEN FROM\. Give/.test(s));
  assert.ok(!/IN THE SKY\. You/.test(flowSystem({ name: 'Orion', handle: 'orion', host: 'wren' })));
  assert.match(src('server.mjs'), /own_\(GAME_PLACES, b\.sky\.place\)/); });
ok('it is agreed to first there too, and it adds no light to the scene (that would make every material again)', () => {
  const main = src('src/main.js'); assert.match(main, /createHoloFlow\(\{ \.\.\.flowGive, stage, sky:/); assert.match(main, /const flowGive = \{[\s\S]*?consent: \(kept\) => consent\([\s\S]*?\{ kind: 'flow', terms: 'terms-flow'/); assert.ok(!/Light\(/.test(src('src/game/drones-art.js').replace(/isHemisphereLight|isDirectionalLight/g, ''))); });
ok('the page steps back while it is watched, and the game does not: its picture hangs on the page itself', () => {
  assert.match(src('src/game/view.js'), /document\.body\.appendChild\(root\)/);
  assert.match(src('styles.css'), /body\.flowing-still > \*:not\(#stage, \.game-root,/); });
console.log(`\n${passed} checks passed.`);
