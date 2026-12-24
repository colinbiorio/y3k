// THE SOUND KEPT ON THIS DEVICE (src/voice.js). Run: node test/here.test.mjs
// When a person has asked for the sound to stay here, no listen may go out to a browser maker's servers: it is asked for
// every time, and where it cannot be had the microphone stays shut and says why.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const recs = [];
class Old { constructor() { recs.push(this); } start() { this.started = true; } stop() { setTimeout(() => this.onend?.(), 0); } }
class New extends Old { get processLocally() { return this.local ?? false; } set processLocally(v) { this.local = v; } }
let state = 'downloadable', installs = 0, install = async () => { state = 'available'; return true; };
const asked = [];
New.available = async (o) => { asked.push(o); return state; };
New.install = (o) => { asked.push(o); installs += 1; return install(); };
globalThis.window = { SpeechRecognition: New };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
globalThis.requestAnimationFrame ??= () => 1; globalThis.cancelAnimationFrame ??= () => {};
const V = await import('../src/voice.js');

await ok('it is offered only where the browser really knows it', () => {
  assert.equal(V.canHearHere(New), true);
  assert.equal(V.canHearHere(Old), false);
  assert.equal(V.canHearHere(null), false);
  class Half extends Old {} Half.available = New.available; Half.install = New.install;
  assert.equal(V.canHearHere(Half), false, 'a browser that would ignore processLocally was trusted with it');
});
await ok('off: a listen is as it always was', async () => {
  await V.createVoice({}).startListening();
  assert.equal(recs.at(-1).local, undefined); assert.equal(recs.at(-1).started, true);
});
await ok('turned on only once the pack is here; refused, missing, thrown or never answered leaves it off', async () => {
  const good = install;
  for (const bad of [async () => false, async () => true, async () => { throw new Error('no'); }, () => new Promise(() => {})]) {
    install = bad;
    assert.equal(await V.setHearsHere(true, { waitMs: 30 }), false); assert.equal(V.hearsHere(), false);
  }
  assert.equal(await V.setHearsHere(true, { R: Old }), false);
  install = good;
  assert.equal(await V.setHearsHere(true), true); assert.equal(V.hearsHere(), true);
  assert.ok(asked.every((o) => o.processLocally === true && o.langs[0] === 'en-US'));
  const n = installs; await V.setHearsHere(true); assert.equal(installs, n, 'a pack already here was fetched again');
});
await ok('on: every listen asks for it', async () => {
  for (let i = 0; i < 2; i++) { const v = V.createVoice({}); await v.startListening(); assert.equal(recs.at(-1).local, true); v.stopListening(); }
});
await ok('on, and it cannot be done: the microphone stays shut, says why, and never listens the other way', async () => {
  const said = [], on = [];
  const v = V.createVoice({ onListeningChange: (x) => on.push(x), onMicError: (c, why) => said.push(why) });
  await v.startListening(); const n = recs.length;
  recs.at(-1).onerror({ error: 'language-not-supported' });
  assert.deepEqual(said, [V.HERE_WHY['language-not-supported']]); assert.equal(v.isListening(), false); assert.equal(recs.length, n);
  globalThis.window = { SpeechRecognition: Old };
  const W = await import('../src/voice.js?old');
  const o = W.createVoice({ onListeningChange: (x) => on.push(x), onMicError: (c, why) => said.push(why) });
  on.length = 0; await o.startListening();
  assert.equal(recs.length, n, 'a recogniser was opened that would have sent the sound out');
  assert.equal(said.at(-1), W.HERE_WHY.cannot); assert.equal(o.isListening(), false); assert.deepEqual(on, []);
});
await ok('speech heard three times running and no words: said once; words clear the count', async () => {
  const notes = [], v = V.createVoice({ onNotice: (n) => notes.push(n) });
  const listen = async (words) => { await v.startListening(); const r = recs.at(-1); r.onspeechstart(); if (words) r.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: words }], { isFinal: true })] }); r.onend(); };
  await listen(); await listen(); await listen('hello'); await listen(); await listen(); assert.equal(notes.length, 0);
  await listen(); await listen(); assert.deepEqual(notes, [V.HERE_WHY.wordless]);
});
await ok('off again: a listen is as it was', async () => {
  assert.equal(await V.setHearsHere(false), true); await V.createVoice({}).startListening(); assert.equal(recs.at(-1).local, undefined);
});
await ok('the sheet says which way the sound goes, and the terms say both', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), legal = readFileSync(new URL('../legal.html', import.meta.url), 'utf8');
  assert.match(main, /hearsHere\(\) \? 'Your browser turns the sound into words on this device, as you asked\.'/);
  assert.match(legal.slice(legal.indexOf('id="terms-hearing"')), /if it then cannot be done on your device the microphone stays off/);
});
console.log(`\n${passed} checks passed`);
process.exit(0);
