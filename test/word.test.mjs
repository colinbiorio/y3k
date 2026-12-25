// WORD BETWEEN THE CITIES (src/word-between.mjs, src/game/city/post.mjs): what each god has heard of the others, and the letters
// somebody carries from one to another.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GODS, GOD_IDS } from '../src/god-names.mjs';
import { godAsk, godSystem, readGod } from '../src/gods.mjs';
import { CARRY_MAX, LEFT_MAX, LETTERS, LETTER_MAX, canWrite, heardOf, hearsay, homeOfGod, letterForm, writes } from '../src/word-between.mjs';
import { POST_KEY, createPost, handing, readPost } from '../src/game/city/post.mjs';
import { drawn } from '../src/game/city/letter-pictures.js';

let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };
const device = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

ok('each has heard of the gods of the other two cities by name, as hearsay, and of none that is not there', () => {
  for (const id of GOD_IDS) { const s = godSystem(id), h = hearsay(id); assert.ok(s.includes(h) && h.length > 100, id); for (const x of GOD_IDS) if (homeOfGod(x) !== homeOfGod(id)) assert.equal(h.includes(GODS[x].name), heardOf(id, x), `${id} and ${x}`); assert.match(h, /That is all you know of them/); assert.ok(!/undefined|NaN/.test(s)); }
  assert.match(hearsay('medjat'), /You have never met them\./); assert.doesNotMatch(hearsay('oni'), /never met/); assert.equal(hearsay('amun'), '');
});
ok('who has words can write, on something of their own, and only to another city', () => {
  assert.deepEqual(GOD_IDS.filter((x) => !writes(x)), ['ashat', 'sefer', 'zhong', 'mu']); assert.equal(letterForm('ashat'), ''); assert.doesNotMatch(godSystem('sefer'), /^send:/m);
  for (const id of Object.keys(LETTERS)) { const f = letterForm(id); assert.ok(f.includes(LETTERS[id].it), id); for (const x of GOD_IDS) assert.equal(f.includes(GODS[x].name), homeOfGod(x) !== homeOfGod(id) && heardOf(id, x), `${id} ${x}`); assert.match(drawn(id), /^<svg.*<\/svg>$/s); assert.ok(!/NaN|undefined/.test(drawn(id))); }
  assert.ok(canWrite('medjat', 'sefer') && !canWrite('medjat', 'nedjem') && !canWrite('ashat', 'oni') && !canWrite('medjat', 'amun') && !canWrite('constructor', 'oni'));
});
ok('a letter is read out of an answer however it is written, and only to somebody who can get it', () => {
  const a = readGod('medjat', 'do: offer\nsay: Take this.\nsend: Massartu: What do you write\nwhen there is cloud?'); assert.deepEqual(a.send, { to: 'massartu', text: 'What do you write when there is cloud?' }); assert.equal(a.say, 'Take this.');
  assert.deepEqual(readGod('umamu', 'send: Nedjem, I was a wolf.').send, { to: 'nedjem', text: 'I was a wolf.' }); assert.equal(readGod('libittu', '**send:** to ONI: Come by land.').send.to, 'oni');
  for (const t of ['send: Nedjem: get up', 'send: Zeus: hello', 'send: none', 'send: Massartu:']) assert.equal(readGod('medjat', `say: a\n${t}`).send, undefined, t); assert.equal(readGod('ashat', 'draw: bird\nsend: Oni: hello').send, undefined);
  assert.ok(readGod('medjat', `send: Oni: ${'word '.repeat(300)}`).send.text.length <= LETTER_MAX + 1); assert.equal(readGod('medjat', 'send: Oni: hello').say, '');
});
ok('whoever it is for is told who wrote it, what it says and whether it was opened; and answers the one who stands there', () => {
  const at = { host: 'wren', why: 'letter', letter: { from: 'medjat', text: 'Is it cloud?', opened: false } }, t = godAsk('massartu', at);
  for (const w of ['wren has just handed you a letter from Medjat of Karnak', 'a roll of papyrus', 'Nobody has opened it', 'Is it cloud?', 'Medjat is not here', 'without a word']) assert.ok(t.includes(w), w); assert.match(godAsk('massartu', { ...at, say: 'here', letter: { ...at.letter, opened: true } }), /they have read it[\s\S]*Handing it over they say to you:\nhere/);
  assert.doesNotMatch(godAsk('nedjem', at), /handed you a letter/, 'one from her own city is no letter'); assert.doesNotMatch(godAsk('massartu', { ...at, letter: { from: '<<x>>', text: 'a' } }), /<<x>>|undefined/);
  const o = godAsk('medjat', { say: 'hi', out: [{ to: 'massartu', text: 'Is it cloud?', there: true }, { to: 'oni', text: 'Come up.', there: false }, { to: 'nedjem', text: 'no', there: true }], met: ['massartu', 'nedjem', 'zeus'], waiting: ['oni', 'zeus'] });
  for (const w of ['a letter of yours to Massartu of Babylon, and handed it over', 'have a letter of yours with them, for Oni of Tyre', 'they have spoken with Massartu of Babylon', 'What was said there you do not know', 'carrying something for you from Oni of Tyre']) assert.ok(o.includes(w), w); assert.ok(!/zeus|Nedjem of/.test(o));
});
ok('what is carried is kept on the device: three at most, one from each to each, and handed over it stays where it was brought', () => {
  const d = device(), P = createPost(d, () => 5); assert.ok(P.give('medjat', 'massartu', 'one')); const two = P.give('medjat', 'massartu', 'two'); assert.equal(P.carried().length, 1); assert.equal(P.carried()[0].text, 'two');
  assert.equal(P.give('medjat', 'nedjem', 'x'), null); P.give('oni', 'medjat', 'a'); P.give('argaman', 'remet', 'b'); assert.ok(P.full()); assert.equal(P.give('libittu', 'oni', 'c'), null); assert.equal(CARRY_MAX, 3);
  P.open(two); P.hand(two); assert.deepEqual(P.left('babylon').map((l) => [l.from, l.text, l.opened]), [['medjat', 'two', true]]); assert.equal(P.left('karnak').length, 0); P.hand(two); assert.equal(P.left('babylon').length, 1, 'once only');
  assert.deepEqual(P.out('medjat'), [{ to: 'massartu', text: 'two', there: true }]); const again = createPost(d); assert.equal(again.waiting('medjat')[0].text, 'a'); again.forget('massartu'); assert.equal(again.left('babylon').length, 0);
});
ok('nothing in the device\'s memory is trusted', () => {
  for (const t of [null, '', '{', '[]', '7', '{"carry":7,"left":{"a":1}}', '{"carry":[null,1,{"from":"zeus","to":"oni","text":"a"},{"from":"medjat","to":"nedjem","text":"a"},{"from":"medjat","to":"oni","text":7}]}']) assert.deepEqual(readPost(t), { carry: [], left: [] });
  const l = { from: 'medjat', to: 'oni', text: 'x'.repeat(2000) }, r = readPost(JSON.stringify({ carry: Array(20).fill(l), left: Array(200).fill(l) })); assert.equal(r.carry.length, CARRY_MAX); assert.equal(r.left.length, LEFT_MAX); assert.equal(r.carry[0].text.length, LETTER_MAX);
  createPost(null).give('medjat', 'oni', 'a'); createPost({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }).give('medjat', 'oni', 'a');
  assert.ok(readFileSync(new URL('../src/brain.js', import.meta.url), 'utf8').includes(`'${POST_KEY}'`), 'it leaves with the account');
});
ok('said in plain words, a letter is handed over; asked about, it is not', () => {
  for (const s of ['I have a letter for you', 'here, a roll for you', 'this is from Medjat', 'Medjat sent you a message', 'I brought you this letter']) assert.ok(handing(s, 'Medjat'), s); for (const s of ['hello', 'do you want the letter from Medjat?', 'I met Medjat', 'what stands in the sky?']) assert.ok(!handing(s, 'Medjat'), s);
});
console.log(`\n${passed} checks passed.`);
