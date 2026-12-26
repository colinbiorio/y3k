// A PERFORMANCE ONCE MORE: what is written down of it (src/holo-tape.mjs). Run: node test/holo-again.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createTape, roundAt, sceneAt, touchAt } from '../src/holo-tape.mjs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
{ const t = createTape(); t.scene({ seconds: 9 }, 1); t.round(1, null, []); t.felt(3, 1, 2, 3); t.felt(3.01, 1, 9, 9); t.felt(3.1, 1, 3, 3); t.scene({ seconds: 9 }, 5); t.round(5, 'own:dark', ['stars 1']); const k = t.end(16);
  assert.equal(k.seconds, 15); assert.deepEqual(k.scenes.map((e) => [e.at, e.s.until, e.s.n]), [[0, 4, 0], [4, 11, 1]], 'each is on for as long as it was');
  assert.equal(sceneAt(k, 3.9), 0); assert.equal(sceneAt(k, 4), 1); assert.equal(roundAt(k, 1).room, null); assert.equal(roundAt(k, 9).room, 'own:dark');
  assert.equal(k.touches.length, 2); assert.ok(Math.abs(touchAt(k, 2.05).nx - 2.5) < 0.01); assert.equal(touchAt(k, 3), null); }
{ const t = createTape(); t.scene({}, 0); assert.equal(t.end(60), null); }
{ // the button for a video begins one, and the button for seeing it does not (25 Dec 2026: a comment put in the middle of a line had switched it off)
  const { createAgain } = await import('../src/holo-again.js'), presses = {}, notes = []; let asked = 0;
  const node = (cls = '') => { const n = { dataset: {}, style: { setProperty() {} }, append() {}, setAttribute() {}, addEventListener(t, f) { if (t === 'click') presses[n.className.split(' ').pop()] = f; }, className: cls }; return n; };
  const doc = { hidden: false, createElement: () => node(), addEventListener() {}, body: { append() {}, classList: { add() {}, remove() {}, toggle() {} } } };
  const t = createTape(); t.scene({ seconds: 9 }, 0); t.scene({ seconds: 9 }, 9); const shelf = { tape: t.end(18), of: '' };
  const stage = { film: null, time: 0, from: 0, playing: true, able: () => true, load: async (holo) => ({ holo, free() {} }), show(k) { this.film = k; }, play() {}, leave() { this.film = null; }, carryOne: () => null };
  globalThis.MediaRecorder = class { static isTypeSupported() { asked += 1; return false; } };
  const sound = { start() {}, stop() {}, at() {}, away() {}, take: () => null }, again = createAgain({ stage, sound, shelf, note: (s) => notes.push(s), here: () => true, canvas: () => ({}), doc });
  const settle = () => new Promise((r) => setTimeout(r, 15));
  again.offer(); presses['holo-go'](); await settle(); assert.ok(stage.film, 'it plays'); assert.deepEqual(notes, []);
  again.stop?.(); presses['holo-save'](); await settle(); assert.ok(stage.film); assert.match(notes.join(), /cannot save it as a video/, 'it set about making one, and this make-believe browser cannot'); again.hide(); }
assert.doesNotMatch(src('src/holo-again.js') + src('src/holo-tape.mjs'), /fetch\(|localStorage|indexedDB/, 'it is held in the page, and sent nowhere');
assert.doesNotMatch(src('src/repertoire.js'), /fetch\(|XMLHttp|sendBeacon|WebSocket|^import/m, '…and what is kept is kept in this browser, and sent nowhere either');
assert.match(src('src/holo-stage.js'), /if \(film\?\.holo\.again && !own\) \{ shared\.uSongOn\.value = 0/, 'nothing that is heard is in it');
assert.match(src('src/holo-stage.js'), /film\?\.holo\.again \|\| !film\?\.holo\.flows \? null : hears\(\)/, 'not even while its own written music is shown (holo-told.mjs)');
console.log('holo-again: ok'); process.exit(0);
