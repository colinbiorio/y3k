// water on the ground (things/field.js), and what is sown there: ditches, plants that wait for water, a farm that goes on
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, changed, cleanBuild, readBuild, readChange, writeBuild } from '../src/build.mjs';
import { GROW_HINT, LIFE_HOWS } from '../src/live.mjs';
import { createField, dig, DRIES } from '../src/game/things/field.js';
import { createThings } from '../src/game/things/things.js';
import { createRain } from '../src/game/things/rain.js';
import { createLiving } from '../src/game/living/living.js';
import { grown, rate } from '../src/game/living/plant.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const here = { g: 9.81, air: 1.225, burns: true }, down = (x, z) => 6 + 0.04 * z, dry = () => ({ is: 'soil', warm: 22, wet: 0.12 });
const TROUGH = 'a trough\npine box 0 1.2 0 .5 .05 3\npine box -.27 1.3 0 .04 .2 3\npine box .27 1.3 0 .04 .2 3\noak post -.2 0 -1.2 -.2 1.18 -1.2 .1 .1 times 2 .4 0 0\noak post -.2 0 1.2 -.2 1.18 1.2 .1 .1 times 2 .4 0 0\nstream 0 1.6 1.4 0 1.5 -1.8 5\n';
const BARLEY = { kind: 'plant', name: 'barley', stem: { tall: 0.8, r: 0.004 }, leaves: { long: 0.4, wide: 0.02, many: 5 }, many: 24, over: 2, years: 1 };
// (higher ground behind, for a stream to come from)
const land = (x, z) => down(x, z) + Math.max(0, z - 20) * 0.3;
const farm = ({ things = null, living = null, ditch = 'ditch 0 -2.2 to the barley' } = {}) => {
  const T = createThings({ site: 'farm', here, floor: land, sea: 0, kept: things }), R = createRain(T, { floor: land }), L = createLiving({ site: 'farm', here, floor: land, sea: 0, ground: dry, things: () => T, kept: living });
  if (!things) { L.grow(BARLEY, { p: [0, 6, -8], yaw: Math.PI }); L.grow({ ...BARLEY, name: 'far wheat' }, { p: [60, 6, 0], yaw: 0 }); T.build(readBuild(TROUGH + ditch), { p: [0, 6, -1], yaw: 0 }); }
  return { T, R, L, go: (n, rain = 0) => { for (let i = 0; i < n * 30; i++) { T.step(1 / 30); R.step(1 / 30, { rain }); L.step(1 / 30); } } };
};

ok('a ditch is read, cleaned, written and changed: from place to place, or to a name', () => {
  const d = cleanBuild(readBuild('a mill\noak box 0 1 0 1 1 1\nditch 0 -1.5 to the barley\nchannel from 0 0 to 3 -4 to 9 0 -4\nditch 4')); assert.deepEqual(d.ditches, [{ pts: [[0, -1.5]], to: 'barley' }, { pts: [[0, 0], [3, -4], [9, -4]] }]); assert.deepEqual(readBuild(writeBuild(d)).ditches, d.ditches);
  const c = readChange('a mill\nditch 1 1 to the wheat'); assert.deepEqual(changed(d, c).design.ditches, [{ pts: [[1, 1]], to: 'wheat' }]); assert.equal(cleanBuild({ ...d, ditches: [{ pts: [[NaN, 1]], to: 'x' }] }).ditches, undefined);
});
ok('a ditch goes round what is high, and its bed never rises; where the land only rises it stops, and says so', () => {
  const hill = (x, z) => 5 - 0.05 * x + 2 * Math.exp(-((x - 10) ** 2 + z ** 2) / 9), D = dig(hill, [[0, 0], [22, 0]]); assert.equal(D.stuck, 0); assert.ok(Math.max(...D.pts.map((p) => Math.abs(p[2]))) > 1.5); assert.ok(D.pts.every((p, i) => !i || p[1] <= D.pts[i - 1][1])); assert.ok(Math.hypot(D.pts.at(-1)[0] - 22, D.pts.at(-1)[2]) < 0.8);
  const up = dig((x) => 5 + 0.1 * x, [[0, 0], [25, 0]]); assert.ok(up.stuck > 0.5 && up.pts.length < 20);
});
ok('the ground drinks no more than there is, more water goes further, and without water it dries', () => {
  const D = dig(down, [[0, 0], [0, -20]]), far = (q) => { const F = createField({ floor: down }); let sum = 0; for (let i = 0; i < 600; i++) F.step(1, [{ x: 0, z: 0, q }], [D]); for (const m of F.cells.values()) sum += m * 6; assert.ok(sum <= q * 600 + 1e-6, `${sum} of ${q * 600}`); return [F, F.cells.size]; };
  const [, a] = far(0.2), [F, b] = far(2); assert.ok(b > a * 2, `${a} ${b}`); assert.ok(F.at(0.5, -5) > 0.3); for (let i = 0; i < DRIES * 1.1; i++) F.step(1); assert.equal(F.cells.size, 0);
});
ok('rain wets all of it', () => { const F = createField({ floor: down }); for (let i = 0; i < 60; i++) F.step(1, [], [], 15); assert.ok(F.at(70, 3) > 0.9); });
ok('in dry land a seed waits; water led to it brings it up, and quicker than the rest; without water it droops, and does not die of that', () => {
  const o = farm(); o.go(3); const [a, b] = o.L.list; assert.equal(o.L.how(a), 'dry'); o.go(240); assert.ok(o.T.list[0].dug[0].pts.length > 6); assert.ok(grown(a) > 0.95, String(grown(a))); assert.ok(rate(a) > 1.1, String(rate(a))); assert.ok(grown(b) < 0.1); assert.equal(o.L.how(b), 'dry');
  o.T.remove(o.T.list[0]); o.go(1800); assert.equal(o.L.how(a), 'dry'); assert.ok(a.wilt > 0.4 && a.wilt < 0.7); assert.ok(o.L.list.includes(a)); o.go(90, 20); assert.ok(o.L.how(a) !== 'dry' && a.wilt < 0.1); assert.ok(grown(b) > 0.2);
});
ok('it goes on while nobody looks: what was watered has grown, the ground is still wet, and what was dry has only waited', () => {
  const o = farm(); o.go(60); const t = JSON.parse(JSON.stringify(o.T.keep())), l = JSON.parse(JSON.stringify(o.L.keep())); for (const k of [...t, ...l]) if (k.when) k.when -= 3600e3; l[0].grow = 2; l[0].dry = 0; l[0].did = 1; const c = farm({ things: t, living: l });
  assert.ok(grown(c.L.list[0]) > 0.99); assert.deepEqual(c.L.came, ['barley']); assert.ok(grown(c.L.list[1]) < 0.1); assert.ok(c.T.field.cells.size > 10); c.go(3); assert.ok(c.T.list[0].dug[0].pts.length > 6); assert.ok(!c.T.events.some((e) => e.type === 'dug'));
});
ok('what a tank cannot hold runs over and on', () => { const T = createThings({ site: 'farm', here, floor: land, sea: 0 }), R = createRain(T, { floor: land }); T.build(readBuild('a tank\npine box 0 .03 0 1 .06 1\npine box -.48 .28 0 .04 .5 1 times 2 .96 0 0\npine box 0 .28 -.48 1 .5 .04 times 2 0 0 .96\noak post .55 0 0 .55 1 0 .1 .1\noak box .5 1.02 0 .5 .05 .2\nstream .7 1.2 0 .3 1.1 0 5'), { p: [0, 6, 0], yaw: 0 }); let early = null; for (let i = 0; i < 60 * 130; i++) { T.step(1 / 60); R.step(1 / 60, {}); if (i === 60 * 20) early = T.field.cells.size; } assert.equal(early, 0); assert.ok(R.holds(T.list[0]) > 200, String(R.holds(T.list[0]))); assert.ok(T.field.cells.size > 5); });
ok('what stands here has a middle, by its name, and a thing can be put round it', () => { const T = createThings({ site: 'farm', here, floor: () => 2 }); T.build(readBuild('a well\nstone box 0 .5 0 1 1 1'), { p: [0, 2, 0], yaw: 0 }); const m = T.middle('the well'); assert.ok(m && m.every(Number.isFinite)); assert.equal(T.middle('a castle'), null); assert.equal(T.middle('well', T.list[0]), null); });
ok('its AI is told of ditches and of dry ground', () => { assert.match(BUILD_HINT('Ann'), /a line "ditch 0 -1\.5 to the barley"/i); assert.match(GROW_HINT('Ann'), /a seed that does not like it dry waits/); assert.ok(LIFE_HOWS.dry); assert.match(readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), /e\.type === 'dug'/); });
console.log(`farm: ${passed} passed`);
