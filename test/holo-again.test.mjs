// A PERFORMANCE ONCE MORE: what is written down of it (src/holo-tape.mjs). Run: node test/holo-again.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createTape, roundAt, sceneAt, touchAt } from '../src/holo-tape.mjs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
{ const t = createTape(); t.scene({ seconds: 9 }, 1); t.round(1, null, []); t.felt(3, 1, 2, 3); t.felt(3.01, 1, 9, 9); t.felt(3.1, 1, 3, 3); t.scene({ seconds: 9 }, 5); t.round(5, 'own:dark', ['stars 1']); const k = t.end(16);
  assert.equal(k.seconds, 15); assert.deepEqual(k.scenes.map((e) => [e.at, e.s.until, e.s.n]), [[0, 4, 0], [4, 11, 1]], 'each is on for as long as it was');
  assert.equal(sceneAt(k, 3.9), 0); assert.equal(sceneAt(k, 4), 1); assert.equal(roundAt(k, 1).room, null); assert.equal(roundAt(k, 9).room, 'own:dark');
  assert.equal(k.touches.length, 2); assert.ok(Math.abs(touchAt(k, 2.05).nx - 2.5) < 0.01); assert.equal(touchAt(k, 3), null); }
{ const t = createTape(); t.scene({}, 0); assert.equal(t.end(60), null); }
assert.doesNotMatch(src('src/holo-again.js') + src('src/holo-tape.mjs'), /fetch\(|localStorage|indexedDB/, 'it is held in the page, and sent nowhere');
assert.match(src('src/holo-stage.js'), /if \(film\?\.holo\.again\) \{ shared\.uSongOn\.value = 0/, 'nothing that is heard is in it');
console.log('holo-again: ok'); process.exit(0);
