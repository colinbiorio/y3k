// the buttons under the thumb (src/game/thumbs.mjs): there is always the next thing to press, and it says what it is
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { climbBy, deedIn, settleAt, settleTime, takesOver, thumbs, CLIMBS, LOW } from '../src/game/thumbs.mjs';
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const S = (o) => deedIn({ by: 'the Moon', high: Infinity, stand: 100, target: '', ...o })?.id || '';
ok('among the worlds: go, stop, land, home, and nothing where there is nothing to do', () => {
  assert.equal(S({}), ''); assert.equal(S({ target: 'Mars' }), 'go'); assert.equal(S({ journey: true, target: 'Mars' }), 'stop'); assert.equal(S({ guide: true }), 'stop');
  assert.equal(S({ high: 50, ground: true }), 'land'); assert.equal(S({ high: 500, ground: true }), ''); assert.equal(S({ high: 50, ground: true, home: true }), 'home');
  assert.equal(S({ high: 5000, stand: 9e5, deep: true }), 'down'); assert.equal(S({ high: 50, deep: true }), ''); assert.equal(S({ cross: true }), 'back'); assert.equal(S({ cross: true, turned: true }), '');
  for (const k of ['wait', 'busy', 'dawn']) assert.equal(S({ [k]: true, target: 'Mars' }), '');
  assert.equal(deedIn({ target: 'the Moon' }).text, 'go to the Moon');
});
ok('in a ship: the way up when it is low, the way down when it is high, and it can always be stopped', () => {
  const A = (o) => thumbs({ aboard: true, sky: true, high: 0, ...o });
  assert.deepEqual([A({}).deed.id, A({}).off.id], ['climb', 'off']); assert.deepEqual([A({ high: LOW + 1 }).deed.id, A({ high: LOW + 1 }).off.id], ['settle', 'climb']);
  for (const k of ['climbing', 'settling']) { assert.equal(A({ [k]: true, high: 900 }).deed.id, 'level'); assert.equal(A({ [k]: true }).off, null); }
  assert.equal(A({ sky: false }).deed, null); assert.equal(A({ light: true }).deed, null);
  for (const o of [{}, { high: 900 }, { climbing: true }]) assert.deepEqual([A(o).up, A(o).down, A(o).dash], ['rise', 'sink', false]);
});
ok('on foot: jump and dash as they were, and the ship that stands near', () => {
  const T = thumbs({}); assert.deepEqual([T.up, T.down, T.dash, T.deed], ['jump', '', true, null]); assert.equal(thumbs({ flying: true }).down, 'sink'); assert.equal(thumbs({ near: 'ark' }).deed.text, 'board the ark'); assert.equal(thumbs({ ours: 'ark' }).deed.id, 'call');
  assert.equal(thumbs({ inSpace: true, still: true }).up, '');
});
ok('down by itself: over the place first, never through a hill, and it comes to rest there', () => {
  const from = [0, 2400, 0], to = [7000, 3, 500], hill = (x) => (x > 2500 && x < 4500 ? 875 : 0); let was = from, most = 0; const T = settleTime(from, to); assert.ok(T > 5 && T <= 16);
  for (let i = 1; i <= 600; i++) { const p = settleAt(from, to, i / 600, hill); assert.ok(p[1] > hill(p[0])); most = Math.max(most, Math.hypot(p[0] - was[0], p[2] - was[2]) / (T / 600)); was = p; }
  assert.deepEqual(was.map(Math.round), to); assert.ok(most < 1500, String(most)); assert.deepEqual(settleAt(from, to, 0), from);
});
ok('up by itself: gently at first; and a hand takes the ship back', () => {
  assert.equal(climbBy(1), 0); assert.ok(climbBy(4) < 60); assert.equal(climbBy(60), CLIMBS.most);
  assert.ok(takesOver({ move: [0, 1] }) && takesOver({ down: true }) && !takesOver({ move: [0.1, 0.1] }) && !takesOver(null));
});
ok('what a finger presses is a finger\'s size', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8'), at = css.indexOf('UNDER THE THUMB (src/game/thumbs.mjs)'), part = css.slice(at, css.indexOf("the blueprint's panel: its rim", at));
  assert.match(part, /\.space-row, \.space-row\.moon \{ min-height: 44px/); assert.match(part, /\.game-build \.login-alt \{ min-height: 44px/); assert.match(part, /\.game-deed \{[^}]*min-height: 48px/);
});
console.log(`${n} checks passed.`);
