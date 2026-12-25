// SAY A WORD AND THE BODY BECOMES IT, for a guest with nothing to think with; and the entrance that comes back when
// they reach for something that needs an account.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { becomes, WORDS, OFFERS } from '../src/wardrobe.mjs';
import { arrival, INVITATION, LATELY } from '../src/arrive.mjs';
import { standOn } from '../src/make.mjs';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const word = (t) => becomes(t)?.shape.made?.[0]?.t;

ok('every word it knows, and every one it offers, is a thing that stands', () => {
  for (const w of [...WORDS, ...OFFERS]) { const b = becomes(w); assert.ok(b, w); if (b.shape.shape === 'made') assert.ok(standOn(b.shape.made, 3000), w); assert.ok(!b.shape.made?.some((p) => p.k === 'word'), w + ' is only written'); }
});
ok('however it is asked for', () => {
  for (const t of ['horse', 'A HORSE!', 'be a horse please', 'show me a horse', 'what about a horse?', 'horses', 'turn into a pony']) assert.equal(becomes(t)?.line, 'a horse.', t);
  assert.equal(becomes('butterflies').shape.shape, 'butterfly'); assert.equal(becomes('an owl').line, 'an owl.');
});
ok('a name is written as it was typed, a greeting is answered', () => {
  assert.equal(word('Zoë'), 'Zoë'); assert.equal(word('my name is Ana Maria'), 'Ana Maria'); assert.equal(word('hi there'), 'hello');
});
ok('a sentence or a question is left for a mind', () => {
  for (const t of ['how do I sign in?', 'what is this', 'who made you', 'I love my dog and my cat', 'tell me what you think about the future of humanity', '', '   ', 'and/or', 'a'.repeat(15), null]) assert.equal(becomes(t), null, String(t));
});
ok('only while nothing here can think, and never in someone else\'s room', () => {
  const f = main.slice(main.indexOf('function sayWord('), main.indexOf('function sendChat('));
  assert.match(f, /if \(viewing\(\) \|\| canLive\(\) \|\| !nothingChosen\(\) \|\| firstOn\(\)\) return false;/);
  assert.ok(!/fetch|respond|handle\(/.test(f), 'a word costs a request');
  const s = main.slice(main.indexOf('function sendChat('), main.indexOf('\n}\n', main.indexOf('function sendChat(')));   // the whole of it, however long
  assert.ok(s.indexOf('runKommand(text)') < s.indexOf('sayWord(text)') && s.indexOf('sayWord(text)') < s.indexOf('handle(text, img)'));
});
ok('an old post no longer stands for the house: the body is offered instead', () => {
  const now = 1e12, post = { authorKind: 'presence', handle: 'a', text: 'hello', t: now - LATELY - 1 };
  assert.equal(arrival({ posts: [post], now }), null); assert.equal(arrival({ posts: [{ ...post, t: now - 1000 }], now }).kind, 'post');
  assert.equal(INVITATION.kind, 'play'); assert.match(main, /\|\| \(canLive\(\) \? null : INVITATION\)/);
});
ok('reaching for what needs an account opens the entrance, and nothing says to reload', () => {
  assert.ok(!/reload to see the entrance/.test(main));
  for (const why of ['to have a profile', 'to play with your presence', 'to code', 'to post']) assert.ok(main.includes(`if (!account) { askIn('${why}'); return; }`), why);
  assert.match(main, /if \(enterApp\.asGuest\) \{ leaveEntrance\(\); return; \}[^\n]*\n  if \(door\.press\(\)\) \{ enterApp\(\); return; \}/, 'not now asks the door again, or makes a second guest');
  assert.match(main, /if \(account && enterApp\.asGuest\) \{ reloadPage\(\); return; \}/, 'a guest who signs in keeps a guest\'s room');
});
ok('a wide thing is held by an upright screen', () => {
  const w = standOn(becomes('whale').shape.made, 3000).wide, t = standOn(becomes('sword').shape.made, 3000).wide;
  assert.ok(w > 0.8 && w <= 1.001, 'a whale is ' + w); assert.ok(t < 0.5, 'a sword is ' + t);
  assert.match(readFileSync(new URL('../src/body.js', import.meta.url), 'utf8'), /camera\.aspect < 0\.9 \? Math\.min\(1\.22, 1\.04 \/ standing\.wide\)/);
});
{ // Christmas Eve: "a christmas tree" was an apple tree, and santa was spelled out
  const is = (t) => becomes(t)?.line;
  for (const t of ['a christmas tree', 'Christmas tree', 'a christmas tree with lights and a star', 'merry christmas']) assert.equal(is(t), 'a christmas tree.', t);
  assert.equal(is('santa in his sleigh'), 'santa.'); assert.equal(is('a tree'), 'a tree.'); assert.equal(is('a christmas star'), 'a star.'); assert.equal(is('Holly'), 'Holly.');
}
console.log(`\n${n} checks passed.`);
