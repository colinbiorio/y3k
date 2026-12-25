// The first hour (src/ask-it.mjs): the empty box offers what can be asked of it, one thing at a time, and then is plain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ASKS, LINES_EACH, PLAIN, createAsks } from '../src/ask-it.mjs';

let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok  ' + name); };
function rig({ may = true, who = 7, broken = false, at = 'home' } = {}) {
  const s = { may, who, at, kept: {}, line: null };
  const store = () => { if (broken) throw new Error('refused'); return { getItem: (k) => s.kept[k] ?? null, setItem: (k, v) => { s.kept[k] = v; } }; };
  s.a = createAsks({ box: (l) => { s.line = l; }, may: () => s.may, at: () => s.at, who: () => s.who, store });
  return s;
}

ok('each offer is a line that counts as asking for itself, and an everyday line asks for none', () => {
  for (const a of ASKS) { assert.ok(a.asked.test(a.say), a.say); assert.ok(a.hint.length <= PLAIN.length, `${a.hint} does not fit a phone's box`); }
  for (const l of ['hello', 'how are you', 'I had a long day', 'what is the capital of Peru']) assert.ok(!ASKS.some((a) => a.asked.test(l)), l);
});
ok('one at a time; asked for in their own words it goes, whichever is on offer', () => {
  const s = rig(); s.a.show(); assert.equal(s.line, ASKS[0].hint);
  s.a.said('Can you make a hologram of my dog?'); assert.equal(s.line, ASKS[0].hint);
  s.a.said('become a lighthouse'); assert.equal(s.line, ASKS[2].hint, 'the film was asked for already');
});
ok('left alone for a few lines it makes way, and when all are gone the box is plain for good', () => {
  const s = rig(); s.a.show();
  for (let i = 1; i < LINES_EACH; i += 1) s.a.said('hello'); assert.match(s.line, /whale/);
  s.a.said('hello'); assert.ok(!/whale/.test(s.line));
  for (let i = 0; i < ASKS.length * LINES_EACH; i += 1) s.a.said('hello');
  assert.equal(s.line, PLAIN); assert.equal(s.a.offer(), null); assert.equal(rig().a.offer(), ASKS[0].say);
});
ok('in the game it offers to build, and nothing of the home\'s; back home the home\'s are where they were', () => {
  const s = rig({ at: 'world' }); s.a.show(); assert.match(s.line, /build/); assert.match(s.a.offer(), /^build/);
  s.at = 'nowhere'; s.a.show(); assert.equal(s.line, PLAIN, 'where nothing is built it offers nothing'); assert.equal(s.a.offer(), null); s.at = 'world'; s.a.show(); s.a.said('could you build a treehouse?'); assert.equal(s.line, PLAIN); s.at = 'home'; s.a.show(); assert.equal(s.line, ASKS[0].hint);
});
ok('no mind, no account, or nowhere to keep it: the plain box, and nothing is counted', () => {
  for (const o of [{ may: false }, { who: null }, { broken: true }]) { const s = rig(o); s.a.show(); s.a.said('hello'); assert.equal(s.line, PLAIN); assert.equal(s.a.offer(), null); assert.deepEqual(s.kept, {}); }
});
ok('two people on one browser each have their own', () => {
  const s = rig(); s.a.said('be a whale'); s.who = 8; s.a.show(); assert.match(s.line, /whale/);
});
ok('Enter on the empty box writes the offer and returns before anything is sent; the page’s plain words are the same', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(m, /if \(!text && !chatImageB64\) \{ const a = asks\.offer\(\); if \(a\) \{ chatInput\.value = a; autoGrow\(chatInput\); \} return; \}/);
  assert.ok(readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes(`aria-label="say something" placeholder="${PLAIN}"`));
});
console.log(`${passed} passed`);
