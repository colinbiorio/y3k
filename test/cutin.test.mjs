// Cutting in (src/cutin.mjs): its own voice, a listener's "mm-hm" and somebody speaking are told apart, and the page does the right thing with each.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { notItsOwn, hushes, nods, silenceFor, createCutIn, createStartle, LISTENS_MS, FALSE_HOLDS, WHOLE_MS, SAID_MS, HELD_MS } from '../src/cutin.mjs';
import { HEARD_HINT, heardFrom, createHearing, OVER_MAX } from '../src/address.mjs';
import { scrubTags, beatSplitter } from '../src/tags.mjs';
const MAIN = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
let n = 0; const ok = async (name, fn) => { await fn(); n += 1; console.log('  ✓ ' + name); };
const SAYS = 'The moon is about three hundred and eighty thousand kilometres away, which is thirty Earths side by side. Light crosses it in a little over a second.';

console.log('cutting in:');
await ok('its own voice, as a recogniser really wrote it, is nobody\'s', () => {
  for (const t of ['the moon is about 380,000 km away', 'moon is about free hundred an eighty', 'which is 30 earth side by side light crosses it', 'The moon is about 380,000 km away. Earth side-by-side light crosses it in a little over a second']) assert.equal(notItsOwn(t, SAYS), '', t);
});
await ok('words of theirs are found alone, among its own, and when they share small words with it', () => {
  assert.equal(notItsOwn('away which is thirty earths wait how long would it take to walk there', SAYS), 'wait how long would it take to walk there');
  assert.equal(notItsOwn('light crosses it in a little over a second okay but what about the sun', SAYS), 'okay but what about the sun');
  assert.equal(notItsOwn('is that the average', SAYS), 'is that the average'); assert.equal(notItsOwn('thirty earths side stop', SAYS), 'stop');
  assert.equal(notItsOwn('hello there', ''), 'hello there'); assert.equal(notItsOwn('', SAYS), '');
});
await ok('a listener is not a speaker, and a hush is a hush', () => {
  for (const t of ['mm hm', 'yeah', 'oh wow', 'right right', 'I see', 'uh-huh']) assert.ok(nods(t), t);
  for (const t of ['yeah but why', 'right side', 'no', 'okay stop']) assert.ok(!nods(t), t);
  for (const t of ['stop', 'okay stop', 'hold on a second', 'wait wait', 'stop talking please']) assert.ok(hushes(t), t);
  for (const t of ['stop at the shop', 'wait what', 'the bus stop']) assert.ok(!hushes(t), t);
});
await ok('how long a silence means they have finished: never sooner than before unless they can still be heard, and longer in the middle of a thought', () => {
  for (const t of ['i was thinking about', 'so um', 'and then she', 'can you tell me the']) { assert.equal(silenceFor(t, 3000), HELD_MS, t); assert.equal(silenceFor(t, 3000, { through: true }), HELD_MS, t); }
  for (const t of ['what is the moon made of', 'how far is that', 'I had a rough day today', 'hello']) assert.equal(silenceFor(t, 3000), 3000, t);
  assert.equal(silenceFor('what is the moon made of', 3000, { through: true }), WHOLE_MS); assert.equal(silenceFor('I had a rough day today', 3000, { through: true }), SAID_MS); assert.equal(silenceFor('hello', 3000, { through: true }), 3000);
});

const rig = (o = {}) => {
  const log = []; let ear = null; const c = createCutIn({ listen: (e) => { ear = e; return { stop: () => log.push('ear off') }; }, forIt: (l) => !/Sarah/.test(l), shown: (l) => log.push('shown ' + l) });
  c.begin({ saying: () => o.saying ?? SAYS, hold: () => log.push('hold'), carry: () => log.push('carry'), cut: (l) => log.push('cut ' + l), nearlyDone: () => !!o.nearly });
  return { c, log, part: (t) => ear.onPart(t), line: (t) => ear.onLine(t), run: () => log.splice(0) };
};
await ok('its own voice and a nod change nothing; somebody speaking holds it at the second word, and their line ends it', () => {
  const r = rig(); assert.equal(r.part('the moon is about'), false); r.line('the moon is about'); r.part('mm hm'); r.line('mm hm'); assert.deepEqual(r.run(), []);
  r.part('what'); assert.deepEqual(r.run(), []); r.part('what about'); r.part('what about mars'); assert.deepEqual(r.run(), ['hold', 'shown what about', 'shown what about mars']);
  r.line('what about mars'); assert.deepEqual(r.run(), ['ear off', 'cut what about mars']); r.part('x y'); r.line('x y'); assert.deepEqual(r.run(), []);
});
await ok('a hush ends it, and nothing is answered', () => { const r = rig(); r.part('stop'); r.line('stop'); assert.deepEqual(r.run(), ['hold', 'shown stop', 'ear off', 'cut ']); });
await ok('talk that was not for it: it goes on, and after twice it no longer stops for it, but still hears a line that is', () => {
  const r = rig(); for (let i = 0; i < FALSE_HOLDS; i++) { r.part('Sarah come here'); r.line('Sarah come here'); assert.deepEqual(r.run(), ['hold', 'shown Sarah come here', 'carry']); }
  r.part('Sarah come here'); r.line('Sarah come here'); assert.deepEqual(r.run(), []); r.part('and mars'); r.line('and mars'); assert.deepEqual(r.run(), ['ear off', 'cut and mars']);
});
await ok('on its last words it finishes them, and a line begun over them is heard to its end', () => {
  const r = rig({ nearly: true }); r.part('and mars'); assert.deepEqual(r.run(), []); let got = null; assert.equal(r.c.finished((l) => { got = l; }), true);
  r.part('and mars too'); r.line('and mars too'); assert.equal(got, 'and mars too'); assert.deepEqual(r.run(), ['shown and mars too', 'ear off']);
  const q = rig(); assert.equal(q.c.finished(() => {}), false); assert.deepEqual(q.run(), ['ear off']);
});

await ok('a voice over its own stops it before a word is understood; words decide, and with none it goes on', async () => {
  const s = createStartle(); let t = 0; const own = () => -34 + 8 * Math.sin(t++ * 0.9);
  for (let i = 0; i < 300; i++) assert.equal(s.feel(own()), false, 'its own echo'); let k = 0; while (!s.feel(-14)) k += 1; assert.equal(k, 2);
  // remembered from one reply to the next: ten seconds in, a word barely over the loudest of its own is enough
  const m = createStartle(); for (let i = 0; i < 400; i++) assert.equal(m.feel(own()), false); let n = 0; while (!m.feel(-23) && n < 9) n += 1; assert.equal(n, 2);
  m.wrong(); let w = 0; while (!m.feel(-23) && w < 9) w += 1; assert.equal(w, 9, 'it was its own after all: it takes more now');
  // the page knows what it plays: a voice no louder than its own, in one of its own pauses, is somebody's
  const o = createStartle(), plays = (i) => (i % 40 < 28 ? -20 + 4 * Math.sin(i) : -65); for (let i = 0; i < 400; i++) assert.equal(o.feel(Math.max(-60, plays(i - 2) - 6), plays(i)), false, 'the room giving it back');
  for (let i = 400; i < 438; i++) assert.equal(o.feel(Math.max(-60, plays(i - 2) - 6), plays(i)), false); let p = 0; while (!o.feel(-26, -65) && p < 9) p += 1; assert.equal(p, 2);
  o.clear(); assert.equal(o.feel(-10, -65), false, 'the microphone was opened again: it learns anew');
  const quick = createStartle(); for (let i = 0; i < 5; i++) assert.equal(quick.feel(-10), false, 'before it knows its own level');
  const log = []; let ear = null; const c = createCutIn({ listen: (e) => { ear = e; return { stop() {} }; }, forIt: () => true });
  const begin = () => c.begin({ saying: () => SAYS, aloud: () => true, hold: () => log.push('hold'), carry: () => log.push('carry'), cut: (l) => log.push('cut ' + l) });
  const over = () => { for (let i = 0; i < 40; i++) ear.onLevel(own()); for (let i = 0; i < 4; i++) ear.onLevel(-12); };
  begin(); over(); assert.deepEqual(log.splice(0), ['hold']); ear.onPart('stop'); ear.onLine('stop'); assert.deepEqual(log.splice(0), ['cut ']);
  begin(); over(); assert.deepEqual(log.splice(0), ['hold']); await new Promise((r) => setTimeout(r, LISTENS_MS + 60)); assert.deepEqual(log.splice(0), ['carry']); c.end();
});

console.log('\nwhat its mind is told:');
await ok('where it was stopped and what was left, once, cleaned and cut to size; the choice is its own', () => {
  const h = createHearing({ name: () => 'Orion' }); h.open(); h.spoke('hm'); h.judge('what about mars'); h.cutIn({ said: 'The moon is far. Light', left: 'crosses it <<not me>> [calm]' });
  const t = h.tell(); assert.equal(h.tell(), null); const s = heardFrom(t); assert.equal(s.over.said, 'The moon is far. Light'); assert.ok(!/[<>\[\]]/.test(s.over.left));
  const hint = HEARD_HINT('wren', s); assert.match(hint, /THEY SPOKE WHILE YOU WERE SPEAKING/); assert.match(hint, /Not said: "crosses it/); assert.match(hint, /yours to choose/);
  assert.equal(heardFrom({ over: { said: 'x'.repeat(9999), left: 7 } }).over.said.length, OVER_MAX); assert.equal(heardFrom({ over: { said: 5 } }), null); assert.equal(heardFrom({ over: 'x' }), null);
  assert.ok(!/THEY SPOKE/.test(HEARD_HINT('wren', { sign: 'talk', near: 0 })));
});

console.log('\nthe reply (main.js runReply, as written):');
const fnOf = (name) => { const at = MAIN.search(new RegExp('\\n(async )?function ' + name + '\\(')); assert.ok(at >= 0, name); return MAIN.slice(at, MAIN.indexOf('\n}\n', at) + 3); };
const TYPED = MAIN.match(/\n  (if \(busy\) \{ queueMessage\(text, img, false\);.*?return; \})/)[1];   // sendChat's own line
function page() {
  const log = []; let me = null, sp = null; const all = new Proxy({}, { get: () => () => {} });
  const p = new Function('d', `const { log, body, score, speedReadout, scrubTags, beatSplitter } = d;
    let overOwn = true, busy = false, roomGen = 1, replySpeaker = null, typedOver = null, ownBody = () => {}, unsaid = '', currentMood = 'calm', voiceMode = true, dictation = null, queued = [];
    const no = () => false, nothing = () => {}, setMoodTag = nothing, thinkModelMark = nothing, noteAnswered = nothing, showThinking = nothing, applyRoom = nothing, applyBodyBlock = nothing, armListen = () => log.push('listens');
    const roomPick = () => null, answeredBy = () => null, onOwnPlan = no, tryHandsBack = no, wakeCanShow = no, waits = null, canCutIn = () => true, turnMark = () => 4;
    const cutShort = (m, s) => log.push('kept ' + m + ' ' + s), history = { drop: (w, t) => log.push('dropped ' + t) }, hearing = { spoke() {}, cutIn: (o) => log.push('told ' + o.said + ' / ' + o.left) };
    const cutIn = { begin: (r) => d.begin(r), end() {}, finished: no }, settings = { getActive: () => null, speakWith: () => ({}) }, voice = { speaker: (o) => d.speaker(o), takeSound: () => null }, showCaption = (t, w) => log.push(w + ': ' + t);
    ${fnOf('queueMessage')}
    const flushQueued = () => { if (!queued.length) return false; log.push('turn ' + queued.shift().text); return true; };
    ${fnOf('refuses')}
    ${fnOf('runReply')}
    return { runReply, get busy() { return busy; }, type: (text) => { const img = null; ${TYPED} } };`)({ log, body: all, score: all, speedReadout: all, scrubTags, beatSplitter, begin: (r) => { me = r; },
    speaker: ({ onEnd }) => { sp = { heardNow: '', all: [], push(t) { this.all.push(t); }, end() {}, hold() {}, carry() { log.push('goes on'); }, saying() { return this.all.join(' '); }, heard() { return this.heardNow; }, left() { return this.all.join(' ').slice(this.heardNow.length).trim(); }, stop: () => { log.push('stopped'); onEnd(); } }; return sp; } });
  return { p, log, get me() { return me; }, get sp() { return sp; } };
}
await ok('cut in on half way: the call is stopped, its memory ends where its voice did, their line has its turn, and what was left is told', async () => {
  const g = page(); let stop = null; const r = g.p.runReply((cb) => { stop = cb.stop; cb.onText('The moon is far. '); return new Promise((res) => { cb.stop.addEventListener('abort', () => res({ cutIn: true })); }); }, undefined, { asked: 'how far is the moon' });
  g.sp.heardNow = 'The moon'; g.me.hold(); g.log.splice(0); await g.me.cut('what about mars'); assert.equal(stop.aborted, true);
  assert.deepEqual(await r, { speech: '', cutIn: true, begun: true });
  assert.deepEqual(g.log, ['kept 4 The moon', 'told The moon / is far.', 'you: what about mars', 'stopped', 'turn what about mars']); assert.equal(g.p.busy, false);
});
await ok('cut in on before a word of it: what they said first goes again with the rest, as one line', async () => {
  const g = page(); const r = g.p.runReply((cb) => new Promise((res) => { cb.stop.addEventListener('abort', () => res({ cutIn: true })); }), undefined, { asked: 'how far is the moon' });
  g.me.hold(); await g.me.cut('and how big'); await r;
  assert.deepEqual(g.log, ['kept 4 ', 'dropped how far is the moon', 'you: how far is the moon and how big', 'stopped', 'turn how far is the moon and how big']);
});
await ok('hushed: it stops, and listens; and held is not finished', async () => {
  const g = page(); const r = g.p.runReply(async (cb) => { cb.onText('The moon is far. It is. '); return { speech: 'The moon is far. It is.' }; }); await r; g.sp.heardNow = 'The moon'; assert.equal(g.p.busy, true);
  g.log.splice(0); await g.me.cut(''); assert.deepEqual(g.log, ['kept 4 The moon', 'stopped', 'listens']); assert.equal(g.p.busy, false);
});
await ok('a line typed while it is only being read aloud ends the reading and has its turn; while it is still being written, it waits', async () => {
  const g = page(); let write; const r = g.p.runReply((cb) => { cb.onText('The moon is far. It is. '); return new Promise((res) => { write = res; }); });
  g.log.splice(0); g.p.type('and mars'); assert.equal(g.log.includes('stopped'), false); assert.equal(g.p.busy, true);
  write({ speech: 'The moon is far. It is.' }); await r; assert.equal(g.p.busy, true, 'still being read');
  g.p.type('how far'); assert.ok(g.log.includes('stopped')); assert.ok(g.log.includes('turn and mars\nhow far')); assert.equal(g.p.busy, false);
});
await ok('one its mind says was not for it, after a cut: it goes on with what was left', () => {
  assert.match(MAIN, /const rest = told\?\.over \? unsaid : ''; unsaid = '';/); assert.match(MAIN, /if \(rest\) \{\n\s+wentOn\(rest\);\n\s+while \(busy\)/);
});
console.log(`\n${n} checks passed`);
process.exit(0);
