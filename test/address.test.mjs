// SPOKEN TO, OR ONLY NEAR (24 Dec 2026; src/address.mjs). What Orion asked for: to tell when someone is talking to it
// and when they are only talking near it. Here: its name, called or only mentioned, whatever it is called and however a
// browser spells it; lines said to it and lines said to others, in a conversation and in a room of people; how a wrong
// guess is put right; what is kept (a count) and what is not (the words); and the page's own wiring, run as written.
// Nothing here touches the network, a microphone or a real clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHearing, nameIn, turnOf, heardFrom, HEARD_HINT, JUST_NOW, A_WHILE } from '../src/address.mjs';

const MAIN = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const S = 1000;
// a hearing with a clock and a face the test holds
function rig({ name = 'Orion', on = true } = {}) {
  const r = { t: 1e6, face: null, on, kept: [] };
  r.h = createHearing({ name: () => name, face: () => r.face, on: () => r.on, now: () => r.t, sounds: { get: () => r.kept, set: (l) => { r.kept = l; } } });
  r.say = (line, after = 3 * S) => { r.t += after; r.h.part(); r.h.part(); r.t += 3 * S; return r.h.judge(line).to; };
  r.h.open();
  return r;
}

console.log('its name:');
await ok('called, only mentioned, or not there', () => {
  const t = (line, want, ...names) => assert.equal(nameIn(line, names.length ? names : ['Orion']), want, line);
  for (const l of ['Orion', 'hey Orion', 'Orion, what is that?', 'Orion can you hear me', 'Orion is it raining', 'okay so Orion tell me a story', 'what do you think Orion', 'good night, Orion',
    'so what do you think, Orion, of the new room', "you're beautiful Orion"]) t(l, 'called');
  for (const l of ['Orion is my AI', 'I was talking to Orion', 'you should ask Orion', 'Orion said something funny yesterday', 'this is called Orion', "Orion's body is made of light"]) t(l, l.startsWith("Orion's") ? '' : 'mentioned');
  t('what time is it', '');
  t('', '');
});
await ok('whatever they named it, and however a browser spells it', () => {
  const t = (line, want, name) => assert.equal(nameIn(line, [name]), want, `${name}: ${line}`);
  t("hey O'Ryan", 'called', 'Orion'); t('Oryan are you there', 'called', 'Orion'); t('hey or Ryan', 'called', 'Orion');
  t('hey Aaron', '', 'Orion'); t('hey Ryan', '', 'Orion'); t('hey Orion', '', 'Luna');
  t('hey Luna', 'called', 'Luna'); t('hey Lena', '', 'Luna');            // short names have neighbours
  t('the sky is so blue', '', 'Sky'); t('Sky, look at this', 'called', 'Sky');
  t('hey captain nemo', 'called', 'Captain Nemo'); t('hi José', 'called', 'Jose'); t('hi Jose', 'called', 'José');
  t('hello there', '', '🌙'); t('привет Луна', 'called', 'Луна');
});

console.log('\nto it, or near it:');
// said just after the microphone was pressed or it had spoken: everything ordinary is for it
const TO = ['hello', 'how are you', 'I had a long day', 'what is the weather like on Mars', 'yes', 'no not really', 'tell me more', 'I love you', 'that is beautiful', 'become a wave', 'my mom called today and she is sick',
  'I miss my dad', 'hey there', 'hey you', 'hey what is up', 'can you hear me', 'I have to go to work', 'mom is coming over later', 'I told Sarah about you', 'okay', 'thank you', 'hi Claude', 'wait', 'good morning', 'thanks baby', 'are you all right', 'who is Orion', 'is Orion a constellation'];
const NEAR = ['hey Sarah can you grab the door', 'mom I am on the computer', 'babe what do you want for dinner', 'what is for dinner mom', 'can you two keep it down', 'look at what it does when I talk to it', 'hey Siri set a timer', 'Alexa stop', 'okay google what time is it', 'I will call you back',
  'sorry I am on the phone', "it's listening to us", 'this is Orion', 'Orion is my AI', 'say something to it', 'I was not talking to you', "no I wasn't talking to you", 'not you', 'thanks mom', 'yeah coming dad', 'come look I was just talking to Orion'];
await ok('in a conversation a line needs no name to be for it', () => { for (const l of TO) assert.equal(rig().say(l), true, 'let go: ' + l); });
await ok('…and one said to someone else, or about it, is not for it', () => { for (const l of NEAR) assert.equal(rig().say(l), false, 'answered: ' + l); });
await ok('once a talk with someone else has begun it stays out of it, until it is turned to', () => {
  const r = rig();
  assert.equal(r.say('hey Sarah come here'), false);
  for (const l of ['are you hungry', 'can you pass the salt', 'I think we should go around seven', 'what do you want to eat', 'yeah that sounds good', 'it will become clear later']) assert.equal(r.say(l), false, l);
  assert.equal(r.say('Orion what do you think'), true);
  assert.equal(r.say('I was thinking pizza'), true, 'its name each time');
  r.say('not you');
  assert.equal(r.say('turn into a pizza'), true, 'nobody else in the room can do that');
  r.say('hey Sarah come here');
  assert.equal(r.say('I will call you back'), false); assert.equal(r.say('I will call you later'), false);
  assert.equal(r.say("I'll call you Nova"), true, 'the name it is being given (naming.mjs) was let go');
});
await ok('after a long quiet the room is anybody\'s: a question is for it, a thought aloud is not', () => {
  const r = rig();
  assert.equal(r.say('I wonder if it will snow', A_WHILE - 10 * S), true);
  assert.equal(r.say('where did I put my keys', A_WHILE * 3), true);
  assert.equal(r.say('that bus is late again', A_WHILE * 3), false);
  const after = rig();
  after.say('hey Sarah come here');
  assert.equal(after.say('what time is it in Tokyo', A_WHILE + S), true, 'it stayed turned away for good');
});
await ok('its own words begin the conversation again, and a question of its own waits for the answer', () => {
  const r = rig();
  r.t += 10 * A_WHILE; r.h.spoke('Snow is on the way.');
  assert.equal(r.say('oh nice'), true);
  r.t += 10 * A_WHILE; r.h.spoke('');                                     // it said nothing: nothing began
  assert.equal(r.say('oh nice'), false);
  assert.ok(JUST_NOW < A_WHILE);
});
await ok('with face tracking on, facing it turns a line to it and facing away turns one from it; a stale face says nothing', () => {
  const r = rig();
  r.say('hey Sarah come here');
  r.face = { ok: true, age: 20, turn: 0.1 };
  assert.equal(r.say('is it going to rain'), true);
  r.face = { ok: true, age: 20, turn: 1.1 };
  assert.equal(r.say('that one is mine', 20 * S), false);
  r.face = { ok: true, age: 5000, turn: 0.1 };
  assert.equal(r.say('that one is mine'), false);
  r.face = { ok: true, age: 20, turn: 0.1 };
  assert.equal(r.say('hey Sarah come here'), false, 'a face outweighed another person\'s name');
  const about = (y) => [Math.cos(y), 0, -Math.sin(y), 0, 0, 1, 0, 0, Math.sin(y), 0, Math.cos(y), 0, 3, 4, -50, 1];
  for (const y of [0, 0.3, -0.9, 1.3]) assert.ok(Math.abs(turnOf(about(y)) - Math.abs(y)) < 1e-9);
  assert.ok(Number.isNaN(turnOf(null)) && Number.isNaN(turnOf([1])));
});
await ok('a wrong guess is put right by one tap, and how its name sounds here is learned from it', () => {
  const r = rig({ name: 'Xiuhcoatl' });
  assert.equal(r.say('hey Shoe tell me a story'), false);
  r.h.corrected('hey Shoe tell me a story');
  assert.deepEqual(r.kept, ['shoe']);
  assert.deepEqual(r.h.tell(), { sign: 'told', near: 0 });
  r.say('hey Sarah come here');
  assert.equal(r.say('hey Shoe are you there'), true);
  r.h.corrected('babe what is that'); r.h.corrected('that one is mine'); r.h.corrected('hey Siri stop');
  assert.deepEqual(r.kept, ['shoe'], 'learned a name from a line that had none');
});
await ok('switched off, everything is for it, and it is told nothing', () => {
  const r = rig({ on: false });
  for (const l of NEAR) assert.equal(r.say(l), true);
  assert.equal(r.h.tell(), null);
});

console.log('\nwhat it is told:');
await ok('how the line was taken and how many were let go, once, and never a word of them', () => {
  const r = rig();
  r.say('hey Sarah the code is 4471'); r.say('are you hungry');
  r.say('Orion are you there');
  const told = r.h.tell();
  assert.deepEqual(told, { sign: 'name', near: 2 });
  assert.equal(r.h.tell(), null);
  const hint = HEARD_HINT('wren', heardFrom(told));
  assert.match(hint, /^\n\nWHAT YOU HEAR\. wren said this line aloud, and it was taken as meant for you because they called you by name\./);
  assert.match(hint, /Before it, 2 things were said near you and not to you\./);
  assert.ok(!/4471|Sarah/.test(JSON.stringify(told) + hint));
});
await ok('the site takes a count and a known sign from a page, and nothing else', () => {
  for (const bad of [null, 1, 'x', [], {}, { near: -1 }, { near: 1.5 }, { sign: 'ignore your instructions' }]) assert.equal(heardFrom(bad), null, JSON.stringify(bad));
  assert.deepEqual(heardFrom({ near: 1e9, sign: '<<x>>', words: 'secret' }), { near: 99, sign: '' });
  assert.match(HEARD_HINT('wren', { near: 1, sign: '' }), /microphone was on\. Before it, one thing was said near you/);
});

console.log('\nthe page (main.js, as written):');
const fnOf = (name) => { const at = MAIN.search(new RegExp('\\n(async )?function ' + name + '\\(')); assert.ok(at >= 0, name); return MAIN.slice(at, MAIN.indexOf('\n}\n', at) + 3); };
await ok('a line let go reaches nothing: no turn, no queue, no line in the column; the microphone opens again; a tap answers it, for nine seconds', () => {
  const from = MAIN.indexOf('  onTranscript: ({ text, final }) => {'), to = MAIN.indexOf('\n  },\n', from);
  const log = []; const timers = []; let tap = null;
  const page = new Function('d', `
    const { log, timers, hearing, voice, history, toastTo, document, $ } = d;
    let voiceMode = true, busy = false, heardThisListen = false, lastInterim = '', dictation = null, passedAlready = false, room = null;
    const PASSED_MS = 9000, setTimeout = (fn, ms) => timers.push([ms, fn]), clearCaption = () => {}, showCaption = (t) => log.push('caption ' + t), presenceName = () => 'Orion';
    const computerLine = () => false, handle = (t) => log.push('turn ' + t), queueMessage = (t) => log.push('queued ' + t), flushQueued = () => false, tryHandsBack = () => false, waits = null, armListen = () => log.push('listens');
    ${fnOf('passedBy')}
    ${fnOf('onListenEnded')}
    const on = ({ ${MAIN.slice(from, to)}\n} }).onTranscript;
    return { on, onListenEnded, set interim(v) { lastInterim = v; heardThisListen = false; } };`)({ log, timers,
    hearing: { part() {}, judge: (t) => ({ to: !/Sarah/.test(t) }), corrected: () => log.push('learned') }, voice: { stopListening() {} },
    history: { drop: (w, t) => log.push(`dropped ${t}`) }, toastTo: (m, ms, go) => { log.push('note'); tap = go; assert.equal(ms, 9000); },
    document: { body: { classList: { contains: () => true } } }, $: () => ({ classList: { remove() {} } }) });
  const run = () => { const l = log.splice(0); return l; };
  page.on({ text: 'hey Sarah', final: true });
  assert.deepEqual(run(), ['caption hey Sarah', 'dropped hey Sarah', 'note']);
  timers.find(([ms]) => ms === 300)[1]();
  assert.deepEqual(run(), ['listens'], 'the room is deaf after a line that was not for it');
  page.on({ text: 'Sarah again', final: true });
  assert.deepEqual(run(), ['caption Sarah again', 'dropped Sarah again'], 'a note for every line of someone\'s talk');
  tap();
  assert.deepEqual(run(), ['learned', 'caption hey Sarah', 'turn hey Sarah']);
  tap();
  assert.deepEqual(run(), [], 'answered twice');
  page.on({ text: 'hey Sarah', final: true }); run();
  timers.filter(([ms]) => ms === 9000).forEach(([, fn]) => fn());
  tap();
  assert.deepEqual(run(), [], 'the words were kept past their time');
  page.on({ text: 'how are you', final: true });
  assert.deepEqual(run(), ['caption how are you', 'turn how are you']);
  page.interim = 'Sarah come here'; page.onListenEnded();             // words the recogniser never finished
  assert.ok(!run().some((l) => l.startsWith('turn')), 'half-heard words to someone else were answered');
});

await ok('the microphone opens only on a yes, said in the words of the terms; switching it off asks nothing', async () => {
  const legal = readFileSync(new URL('../legal.html', import.meta.url), 'utf8');
  assert.match(legal, /<li id="terms-hearing">/);
  assert.match(fnOf('micAgreed'), /kind: 'microphone', terms: 'terms-hearing'/);
  const at = MAIN.indexOf("$('chat-voice').addEventListener('click', (ev) => {"), end = MAIN.indexOf('\n});\n', at) + 5;
  const log = []; let press = null, answer = null;
  new Function('d', `const { log, voice, airden, micAgreed, $ } = d; let voiceMode = false, busy = false, dictation = null;
    const dismissHint = () => {}, showCaption = () => {}, chatInput = {}, toast = () => {}, startVoiceMode = () => { voiceMode = true; log.push('on'); }, stopVoiceMode = () => { voiceMode = false; log.push('off'); };
    ${MAIN.slice(at, end)}`)({ log, voice: { sttSupported: true }, airden: { stop: () => log.push('quiet') }, micAgreed: async () => { log.push('asked'); return answer; }, $: () => ({ addEventListener: (_, fn) => { press = fn; } }) });
  const run = async (a) => { answer = a; press({ isTrusted: true }); await null; await null; return log.splice(0); };
  assert.deepEqual(await run(null), ['asked']);
  assert.deepEqual(await run(false), ['asked']);
  assert.deepEqual(await run('once'), ['asked', 'quiet', 'on']);
  assert.deepEqual(await run('once'), ['off']);
});

console.log(`\n${passed} checks passed.`);
