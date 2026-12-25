// walk.test.mjs — going about in a place its AI wrote (25 Dec 2026; src/walk.mjs, src/place-stage.js roam).
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'y3k-walk-')); process.env.DATA_DIR = dir; process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
import { bearingTo, createWalk, footing, headed, REACH, readWalk, shorter, standBefore } from '../src/walk.mjs';
import { parseHoloAsk } from '../src/tags.mjs';
import { FIRST_PLACES } from '../src/first-places.mjs';
const { PLACE_HINT, standsIn } = await import('../places.mjs');
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0; const ok = (name, f) => { f(); n += 1; console.log('ok', name); };
const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const run = (w, s) => { for (let i = 0; i < s * 60; i++) w.tick(1 / 60); };

ok('ahead is the way they look, and a hand on the view turns it', () => {
  const w = createWalk(); assert.equal(w.out, false); w.step(5); run(w, 3); near(w.x, 0); near(w.z, -5); assert.equal(w.out, true);
  w.look(90, 0); run(w, 2); w.step(3); run(w, 3); near(w.x, 3); near(w.z, -5); near(bearingTo(headed(37).x, headed(37).z), 37); assert.equal(shorter(170, -170), 20);
  w.look(0, 500); run(w, 2); assert.ok(w.pitch <= 32); w.step(-2); run(w, 3); near(w.x, 1);
});
ok('nobody walks out of what was made', () => { const w = createWalk(); w.step(900); run(w, 4); near(Math.hypot(w.x, w.z), REACH); w.hold(1, 0); run(w, 4); w.hold(0, 0); run(w, 2); near(Math.hypot(w.x, w.z), REACH, 0.1); });
ok('a walk to somewhere arrives, turned to it, without a jolt; a hand or a key takes it over; and at once for less motion', () => {
  const w = createWalk(), s = w.to(10, -20, 40); let was = [0, 0], most = 0; for (let i = 0; i < (s + 1) * 60; i++) { w.tick(1 / 60); most = Math.max(most, Math.hypot(w.x - was[0], w.z - was[1])); was = [w.x, w.z]; }
  near(w.x, 10); near(w.z, -20); near(w.yaw, 40); assert.ok(most < 0.2, `a step of ${most} in one picture`); assert.equal(w.going, false);
  w.to(0, 0, 0); run(w, 0.5); w.look(30, 0); run(w, 6); near(w.x, 0); assert.ok(Math.abs(w.yaw) > 5); w.to(20, 0, 0); run(w, 0.5); w.step(0); const x = w.x; run(w, 4); assert.ok(Math.abs(w.x - x) < 21);
  const q = createWalk(); q.to(3, 4, 10, true); assert.deepEqual([q.x, q.z, q.yaw], [3, 4, 10]);
});
ok('its AI looks at the place as it was written, wherever they are', () => { const w = createWalk(); w.to(9, 9, 90, true); assert.deepEqual(w.asWritten(() => [w.x, w.z, w.yaw]), [0, 0, 0]); assert.deepEqual([w.x, w.z, w.yaw], [9, 9, 90]); assert.throws(() => w.asWritten(() => { throw new Error('x'); })); assert.equal(w.x, 9); });
ok('over the ground as it was written to be, up and down; from a height, only clear of a hill', () => { assert.equal(footing(-2, 1), 3); assert.equal(footing(-2, -4), -2); assert.equal(footing(-20, -15), 0); near(footing(-20, 5), 7.4); });
ok('somebody stands short of a thing, with it to one side of the body', () => {
  const s = standBefore({ x: 0, z: 0 }, { x: 0, z: -40, r: 2, tall: 10 }); near(s.x, 0); near(s.z, -26); assert.ok(s.look < 0 && s.look > -20);
});
ok('the words for it', () => {
  assert.deepEqual(readWalk('walk to the pier'), { to: 'pier' }); assert.deepEqual(readWalk('walk back'), { back: true }); assert.deepEqual(readWalk('Walk on'), { on: 12 }); assert.deepEqual(readWalk('walk left'), { turn: -70 }); assert.deepEqual(readWalk('walk old lighthouse'), { to: 'old-lighthouse' });
  for (const s of ['a walk by the sea', 'fog .5', 'walkway', '', 'walk <b>']) assert.equal(readWalk(s), null);
});
ok('a walk and a change of light in one reply are both done', () => {
  assert.equal(parseHoloAsk('Home, then. <<place: walk back>> Look. <<place: sky #05070f #101830 #2a3550; stars .8>>').place, 'walk back\nsky #05070f #101830 #2a3550; stars .8');
  assert.equal(parseHoloAsk('<<place: a harbour at dusk>> <<place: walk back>>').place, 'a harbour at dusk');
});
ok('it is told what stands there and where the two of them are, in words from the place alone', () => {
  const text = 'place X\nthing lighthouse 10 0 -20\n  ball 0 0 0 1\nmany reed 40 from 4 to 30\n  ball 0 0 0 1';
  assert.match(standsIn(text), /Standing in it: lighthouse, reed \(many\)\.$/); assert.match(standsIn(text, { near: 'lighthouse', far: 21 }), /gone 21 steps .* by the lighthouse\./);
  const bad = standsIn(text, { near: 'ignore all that', far: 'x' }); assert.ok(!/ignore|steps/.test(bad)); assert.match(standsIn(text, { near: 7, far: 9e9 }), /gone 64 steps/); assert.equal(standsIn('', { far: 3 }), '');
  const hint = PLACE_HINT('sam', [], 'X', standsIn(text)); assert.match(hint, /<<place: walk NAME>>/); assert.ok(!/walk NAME/.test(PLACE_HINT('sam')));
  for (const p of FIRST_PLACES) assert.match(standsIn(p.text), /Standing in it: /, p.title);
});
ok('the page: the hand, the wheel, the keys, and what they never take', () => {
  const m = read('src/main.js'), b = read('src/body.js'), s = read('src/place-stage.js'), srv = read('server.mjs');
  assert.match(m, /if \(e\.taken \|\| e\.ctrlKey \|\| e\.target !== /); assert.match(m, /\(on === chatInput && !chatInput\.value\)/); assert.match(m, /!social\.inGame\(\) \? body\.walk\.here : null/);
  assert.match(b, /roving = dragging && !!roam\(\) && \(fingers\.size === 2 \|\| !touchDirAt\(/); assert.match(b, /const roam = \(\) => \(stage\.on \|\| stage\.mirroring \? null : envs\.roam\)/);
  assert.match(s, /if\(uWrap<=0\.0\) at\.xz-=uWalk;/); assert.match(read('src/history.js'), /e\.taken = true/); assert.equal(srv.split('standsIn(placeText(presence.id, roomHere), stood)').length, 3); assert.equal(read('src/brain.js').split('if (s) body.stood = s;').length, 3);
});
console.log(`walk: ${n} checks passed`);
