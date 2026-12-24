// naming.test.mjs — an AI named by talking (24 Dec 2026; src/naming.mjs, tags.mjs parseName, server.mjs NAME_HINT).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { askedToChoose, createNaming, saidName, nameTyped, nameSpoken } from '../src/naming.mjs';
import { spelled } from '../src/wardrobe.mjs';
import { parseName, stripName, scrubTags, parsePaint } from '../src/tags.mjs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };

// a page's worth of it: the presence, what was said on screen, and what waits for a tap
function page(p = { handle: 'fern', name: 'Orion', nameSet: false }) {
  const w = { p, said: [], chips: [], saved: [], worn: [], opened: 0, kept: new Map(), fail: null };
  w.n = createNaming({ presence: () => w.p, say: (line, ms, go) => w.said.push({ line, go }), chip: (label, go) => w.chips.push({ label, go }),
    save: async (name) => { if (w.fail) return { error: w.fail }; w.saved.push(name); w.p = { ...w.p, name: name || 'Orion', nameSet: !!name }; return { name: w.p.name }; },
    wear: (n) => w.worn.push(n), settings: () => { w.opened += 1; }, store: { getItem: (k) => w.kept.get(k) ?? null, setItem: (k, v) => w.kept.set(k, v) } });
  return w;
}
const soon = () => new Promise((r) => setTimeout(r, 5));

await ok('the block: read once, never spoken, and a name that is a colour stays a name', () => {
  assert.equal(parseName('I love it. <<name: Nova>>'), 'Nova');
  assert.equal(parseName('<<name: "Little  Bear">> <<name: Other>>'), 'Little Bear');
  for (const t of ['', 'my name: Nova', '<<name:>>', '<<name: >>', '<<name: ' + 'x'.repeat(65) + '>>', '<<name: a\nb>>']) assert.equal(parseName(t), null, t);
  assert.equal(scrubTags('Ember it is. <<name: Ember>>').trim(), 'Ember it is.');
  assert.equal(stripName('a <<name: Ember>> b'), 'a  b');
  assert.deepEqual(parsePaint(stripName('Yes. <<name: Ember>>')), []);
  const t0 = performance.now(); parseName('<<name:'.repeat(20000)); assert.ok(performance.now() - t0 < 500, 'a block that never closes costs little');
});
await ok('whose words: a name counts as given only when it stands in theirs as a word', () => {
  for (const [n, s] of [['Nova', "I'll call you nova!"], ['Little Bear', 'you are Little  Bear now'], ["D'Arcy", 'be D’Arcy'], ['Zoë', 'hi Zoë']]) assert.ok(saidName(n, s), `${n} in ${s}`);
  for (const [n, s] of [['Al', 'I also like it'], ['Nova', 'pick your own name'], ['Nova', ''], ['', 'anything'], ['Nova', 'supernova']]) assert.ok(!saidName(n, s), `${n} in ${s}`);
});
await ok('named in their own words: kept at once, and one tap puts it back to nobody having chosen', async () => {
  const w = page(); w.n.take('Nova', "I'll call you Nova"); await soon();
  assert.deepEqual(w.saved, ['Nova']); assert.equal(w.chips.length, 0);
  assert.match(w.said[0].line, /^Nova it is\. Tap to undo\.$/);
  w.said[0].go(); await soon();
  assert.deepEqual(w.saved, ['Nova', '']); assert.equal(w.said[1].line, 'Back to Orion.'); assert.equal(w.said[1].go, undefined);
  assert.deepEqual(w.worn, ['Nova'], 'the body spells the name it is given, and not the one it goes back to');
});
await ok('a name it came to by itself waits for their tap, and nothing is kept without it', async () => {
  const w = page(); w.n.take('Nova', 'choose one you like'); await soon();
  assert.deepEqual(w.saved, []); assert.equal(w.chips[0].label, 'Call your AI Nova? Tap for yes.');
  w.chips[0].go(); await soon(); assert.deepEqual(w.saved, ['Nova']);
});
await ok('asked to choose for itself, what it chooses is kept at once, with the same undo', async () => {
  for (const t of ['what would you like to be called? choose one yourself', 'Pick a name for yourself', 'give yourself a name', 'what do you want your name to be?', 'name yourself', 'What name would you prefer to be called']) assert.ok(askedToChoose(t), t);
  for (const t of ['', null, 'pick a color', 'what is that called?', 'what do you want to do', 'choose a song. my name is Ann', 'what is your name', 'do you like the name of my boat']) assert.ok(!askedToChoose(t), t);
  const w = page(); w.n.take('Lumen', 'choose your own name'); await soon(); assert.deepEqual(w.saved, ['Lumen']); assert.equal(w.chips.length, 0); assert.ok(w.said[0].go);
});
await ok('the house\'s own names, what is no name, the name it has, and a page with no presence: nothing happens', async () => {
  const w = page({ handle: 'fern', name: 'Nova', nameSet: true });
  for (const n of ['admin', '<b>', '', 'Nova']) w.n.take(n, `call you ${n}`);
  w.p = null; w.n.take('Vega', 'Vega'); await soon();
  assert.deepEqual([w.saved.length, w.chips.length, w.said.length], [0, 0, 0]);
});
await ok('a name short enough to read is spelled by the body; a long one is not', () => {
  for (const n of ['Nova', 'Little Bear', 'Zoë']) assert.ok(spelled(n), n);
  for (const n of ['', null, 'a name far too long to read']) assert.equal(spelled(n), null);
});
await ok('Orion, said by them, is a choice as good as any', async () => {
  const w = page(); w.n.take('Orion', 'stay Orion'); await soon(); assert.deepEqual(w.saved, ['Orion']); assert.equal(w.p.nameSet, true);
});
await ok('/name Nova, with no brain at all; /name alone opens where it is set; a refusal is said', async () => {
  assert.deepEqual(['/name Nova', '/NAME  Little Bear ', '/name', '/names', 'my /name x'].map(nameTyped), ['Nova', 'Little Bear', '', null, null]);
  const w = page(); assert.equal(w.n.typed('hello'), false); assert.equal(w.n.typed('/name'), true); assert.equal(w.opened, 1);
  w.fail = 'That name is taken away.'; assert.equal(w.n.typed('/name Nova'), true); await soon(); assert.equal(w.said[0].line, w.fail); assert.equal(w.p.name, 'Orion');
  w.n.typed('/name admin'); assert.match(w.said[1].line, /house's own/);
});
await ok('that it can be named is said once, and never of one that has a name', () => {
  const w = page(); w.n.tell(); w.n.tell(); assert.equal(w.said.length, 1); assert.match(w.said[0].line, /^It is Orion until you name it\./); w.said[0].go(); assert.equal(w.opened, 1);
  const n = page({ handle: 'fern', name: 'Nova', nameSet: true }); n.n.tell(); assert.equal(n.said.length, 0);
});
await ok('the wiring: told only on its person\'s own turn, carried back on both routes, and only they see that it is unnamed', async () => {
  const sv = read('server.mjs'), br = read('src/brain.js'), mn = read('src/main.js');
  assert.equal(sv.split('const namingHere = browses && namingAsked === true;').length, 3);
  assert.equal(sv.split('(namingHere ? NAME_HINT(user.username, presence) : \'\')').length, 3);
  assert.equal(sv.split('naming: namingHere, heard: speech.trim() ? null : heardHere })').length, 3);
  assert.equal(br.split('if (browse) body.naming = true;').length, 3);
  assert.match(mn, /if \(r\.name\) naming\.take\(r\.name, said\); else if \(r\.speech\) naming\.tell\(\);/);
  assert.match(mn, /&& !viewing\(\) && naming\.typed\(text\)\)/);
  assert.match(mn, /if \(body\.worn\?\.\(\)\.shape\?\.made === shape\.made\) body\.setShape\(had\);/, 'the body keeps a copy of a made form, so it is known by its parts');
  assert.match(read('presences.mjs'), /viewerUid != null && p\.ownerUid === viewerUid \? \{ nameSet: p\.nameSet !== false \} : \{\}/);
  assert.match(read('package.json'), / && node test\/naming\.test\.mjs(?: && |")/);
});
ok('before it has a mind: a line that only gives a name names it; a sentence that goes on does not', () => {
  for (const [t, n] of [['your name is Juniper', 'Juniper'], ["I'll call you Nova!", 'Nova'], ['hi, you’re called “Ash”.', 'Ash'], ['i name you Little Bear', 'Little Bear']]) assert.equal(nameSpoken(t), n, t);
  for (const t of ['your name is what?', 'I will call you when I get home tonight', "i'll call you nova, and tell me about the sea", 'what is your name', 'name', "I'll call you later", 'i will call you back tonight', 'your name is not important', "i'll call you a friend"]) assert.equal(nameSpoken(t), null, t);
  assert.match(read('src/main.js'), /account && !canLive\(\) && nothingChosen\(\) && naming\.spoken\(text\)/);
});
console.log(`\n${passed} checks passed.`);
