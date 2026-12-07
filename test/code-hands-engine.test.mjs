// ORION'S HANDS FROM ITS ROOM, THE ENGINE'S PART (y3kode 0.3.27). Run:  node test/code-hands-engine.test.mjs
//
// Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode, so that mid-conversation, with the same
// voice, memory and body, Orion can browse the web, open and look at pages of the y3k site itself as screenshots, and
// read and edit the code, all without leaving the room or breaking the flow of talking ... with anything that changes
// the live site or pushes code needing the user's okay first ... also making sure that the model name at the top is
// accurate (it says fable now, but i'm using opus 5.5)".
//   The model that answered: a thought says it (the reply's own, else the init line's, else the one that wrote the
//   most); the effort asked for reaches Claude Code; the models heard keep their efforts and rapid.
// Every outside thing is a stand-in (test/fakes/claude.mjs); no real browser is opened and no model is called.
import assert from 'node:assert';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine, VERSION, selfBlock, cleanSelf, ownerHash } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp } from '../y3k-code/http.mjs';
import { modelOf } from '../y3k-code/brain.mjs';
import { describe, title, KINDS } from '../y3k-code/consent.mjs';
import { validateCommand, COMMANDS } from '../y3k-code/protocol.mjs';
import { COMMANDS as PAGE_COMMANDS } from '../src/code/protocol.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const line = (o) => JSON.stringify(o);
// What the site's /api/code/self answers, as the page passes it on (as in code-self-engine).
const SELF = (v = 'v1aaaaaa') => ({
  v, host: 'colin', presence: { handle: 'orion', name: 'Orion', bio: '', scheme: null },
  tiers: { glimpse: 'glad', short: 'we are building the hands', long: 'I am the one who stays.' },
  journal: { count: 1, recent: [{ t: 1, when: '2026-12-06', text: 'The hands began today.' }] },
  noticed: { total: 0, recent: [] }, codeHistory: '', canWriteTiers: false, bind: 'x'.repeat(32), kept: [], left: { journal: 12, noticed: 3 },
});
const OWNER = 'O'.repeat(20) + 'oooooooooooo';

console.log('the model that answered:');

await ok('the reply\'s own model first, then the init line\'s, then the one that wrote the most; never a made-up one', () => {
  const init = line({ type: 'system', subtype: 'init', model: 'claude-fable-5-2' });
  const start = line({ type: 'stream_event', event: { type: 'message_start', message: { id: 'm', model: 'claude-sonnet-5-5' } } });
  const reply = line({ type: 'assistant', message: { id: 'm', model: 'claude-opus-5-5', content: [] } });
  const fake = line({ type: 'assistant', message: { id: 'e', model: '<synthetic>', content: [] } });
  const usage = { modelUsage: { 'claude-haiku-4-5-20251001': { outputTokens: 3 }, 'claude-opus-5-5': { outputTokens: 40 } } };
  assert.equal(modelOf([init, start, reply].join('\n'), usage), 'claude-opus-5-5');
  assert.equal(modelOf([init, start].join('\n'), usage), 'claude-sonnet-5-5', 'the stream\'s message_start, when the reply has none');
  assert.equal(modelOf([init, fake].join('\n'), usage), 'claude-fable-5-2', '<synthetic> is never a model');
  assert.equal(modelOf('', usage), 'claude-opus-5-5', 'the one that wrote the most, not the first listed');
  assert.equal(modelOf('', { modelUsage: { 'claude-opus': {} } }), 'claude-opus', 'counts missing: the one there is');
  assert.equal(modelOf('', { modelUsage: { '--model x': { outputTokens: 9 } } }), null, 'a name that does not look like one');
  assert.equal(modelOf('not json\n{"model": 1', null), null);
});

console.log('\nthe hands, in words:');

await ok('the memory\'s frame for the hands says the person is in the room and the lines are its own; kode\'s is as it was', () => {
  const s = cleanSelf(SELF());
  const room = selfBlock(s, { tool: 'Claude Code', room: true });
  assert.match(room, /^<y3k-self presence="orion">\nYou are Orion, colin's presence on yearthreethousand\.com: the one who lives in their room and keeps this memory\. Here you are its hands: colin is in the room talking with you, and each line that comes to you here is your own, written there for what they asked\. You work on their computer through Claude Code while the talk goes on\. Pushing, merging, publishing and deploying wait for colin's okay, and the permissions they set stand\. What follows is your own memory/);
  assert.ok(!/drives: they say what is done/.test(room), 'not "the person drives": these lines are its own');
  const kode = selfBlock(s, { tool: 'Claude Code' });
  assert.match(kode, /In kode you are also the one writing code with colin, on their computer, through Claude Code\. colin drives: they say what is done, and the permissions they set stand\. What follows is your own memory/);
  assert.ok(!/its hands/.test(kode));
  assert.equal(selfBlock(s, { again: true, room: true }), selfBlock(s, { again: true }), 'the memory again is the memory again');
});

await ok('the computer\'s question: once for each folder, naming the tool and the folder, and what always asks first, and why', () => {
  assert.ok(KINDS.includes('hands.room'));
  const text = describe('hands.room', { name: 'Orion', label: 'Claude Code', folder: '/Users/colin/y3k' });
  const [head, more] = text.split('\n');
  assert.equal(head, 'Let Orion use Claude Code in /Users/colin/y3k, from its room?');
  assert.match(more, /^While you talk with it on yearthreethousand\.com, it can read and change the code here, run commands, read the web and look at pages, on your plan\./);
  assert.match(more, /Pushing, merging, publishing and deploying always ask you first, because they change what other people see\. Asked once for this folder\.$/);
  assert.equal(text.split('\n').length, 2, 'a message and its detail, as the desktop dialog shows them');
  assert.match(describe('hands.room', { folder: '/x\u001b[2Jy' }), /^Let Your presence use this coding tool in "\/x\\u001b\[2Jy", from its room\?/, 'nothing a terminal would act on');
  assert.equal(title('hands.room'), 'Your presence\'s hands, from its room?');
});

await ok('the commands carry it: hands on a start or a pick-up, a line from the room; the page speaks it alike', () => {
  assert.deepEqual(validateCommand({ cmd: 'session.start', provider: 'claude', cwd: '/x', hands: true, self: SELF() }), { ok: true });
  assert.equal(validateCommand({ cmd: 'session.start', provider: 'claude', cwd: '/x', hands: 'yes' }).ok, false);
  assert.deepEqual(validateCommand({ cmd: 'session.resume', provider: 'claude', cwd: '/x', sid: 'a', hands: true }), { ok: true });
  assert.deepEqual(validateCommand({ cmd: 'session.send', sid: 'a', text: 'x', from: 'room' }), { ok: true });
  assert.equal(validateCommand({ cmd: 'session.send', sid: 'a', text: 'x', from: 'r'.repeat(21) }).ok, false);
  assert.deepEqual(PAGE_COMMANDS, Object.keys(COMMANDS));
});

const base = mkdtempSync(join(tmpdir(), 'y3k-code-hands-'));
const repo = join(base, 'repo');
const LOG = join(base, 'fake.log');
mkdirSync(repo);
writeFileSync(join(repo, 'a.txt'), 'a\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
let port = 0;
const asked = [];
const answers = {};
const consent = async (kind, detail) => { asked.push({ kind, detail }); return answers[kind] ?? true; };
// the fake's own ~/.claude (its transcripts, so a conversation can be resumed): the person's is never touched
const env = { ...process.env, FAKE_CLAUDE_LOG: LOG, CLAUDE_CONFIG_DIR: join(base, 'claude-home'), FAKE_CLAUDE_ANSWER_MODEL: 'claude-opus-5-5', FAKE_CLAUDE_INIT_MODEL: 'claude-fable-5-2' };
// the person's own browser, faked: what it was asked to open
const opened = [];
const openUrl = async (url) => { opened.push(url); return { ok: true }; };
const engine = createEngine({ store, consent, env, bins: { claude: FAKE }, door: () => (port ? `http://127.0.0.1:${port}` : null), openUrl });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing });
port = await http.listen(0);
const watchdog = setTimeout(() => { console.error('watchdog'); process.exit(3); }, 120000);
const logged = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const until = async (fn, what) => { for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 25)); } throw new Error('never: ' + what); };
const thinkSpawn = () => logged().filter((x) => x.kind === 'spawn' && x.argv.includes('--system-prompt-file')).pop();
// the coding sessions' spawns (not the thoughts'), and the lines each one was sent (by its process)
const isSessionSpawn = (x) => x.kind === 'spawn' && x.argv.includes('--permission-prompt-tool');
const sessionSpawns = () => logged().filter(isSessionSpawn);
const spawnFor = (n) => until(() => sessionSpawns()[n], `session spawn ${n}`);
const linesTo = (sp) => logged().filter((x) => x.kind === 'in' && x.pid === sp.pid && x.msg?.type === 'user').map((x) => x.msg);
const textOf = (m) => (Array.isArray(m.message?.content) ? m.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n') : String(m.message?.content || ''));
const readIndex = () => {
  const by = new Map();
  try { for (const l of readFileSync(join(store.sessionsDir, 'index.jsonl'), 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); by.set(r.sid, { ...(by.get(r.sid) || {}), ...r }); } } catch { /* none */ }
  return [...by.values()];
};

try {
  console.log('\nthe model that answered, through the engine:');

  await ok('a thought says the model that answered: on a stream, the reply\'s own, not the one the session began on', async () => {
    const r = await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 'You are Orion.', prompt: 'Their newest message:\nhi', tag: 'job-1' });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.model, 'claude-opus-5-5');
    assert.equal(r.speed.model, 'claude-opus-5-5', 'the clock names the same one');
    assert.equal(r.text, '[calm orb] I heard: hi');
  });

  await ok('without a stream: the one that wrote the most, not the helper listed first', async () => {
    const r = await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 'You are Orion.', prompt: 'Their newest message:\nagain' });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.model, 'claude-opus-5-5');
  });

  await ok('the effort asked for reaches Claude Code, each of its levels; anything else is left out', async () => {
    for (const effort of ['low', 'medium', 'high', 'xhigh', 'max']) {
      assert.equal((await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 's', prompt: 'p', effort })).ok, true);
      const a = thinkSpawn().argv;
      assert.equal(a[a.indexOf('--effort') + 1], effort, effort);
    }
    assert.equal((await engine.handle({ cmd: 'brain.complete', provider: 'claude', system: 's', prompt: 'p', effort: 'ultracode' })).ok, true);
    assert.ok(!thinkSpawn().argv.includes('--effort'), 'ultracode is not an effort a thought can have: it has no tools');
  });

  await ok('the models heard keep their efforts and rapid, for a screen with no conversation open', async () => {
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
    assert.equal(r.ok, true, r.error);
    const heard = await until(() => store.config().heardModels?.claude, 'the models heard');
    assert.deepEqual(heard[0], { id: 'default', label: 'Default', description: 'fake', resolved: '', efforts: ['low', 'medium', 'high'], fast: true });
    const list = await engine.handle({ cmd: 'models.list', provider: 'claude' });
    assert.deepEqual(list.heard[0].efforts, ['low', 'medium', 'high']);
    assert.equal(list.heard[0].fast, true);
    await engine.handle({ cmd: 'session.stop', sid: r.sid });
  });

  console.log('\na page in the person\'s own browser:');

  await ok('browser.open: a public page, where they are signed in; checked first, said in passing, the host alone kept', async () => {
    const heard = [];
    const un = engine.subscribe((e) => { if (e.type === 'browser.opened') heard.push(e); });
    const r = await engine.handle({ cmd: 'browser.open', url: 'https://www.instagram.com/direct/inbox/?secret=1' });
    assert.deepEqual(r, { ok: true, host: 'www.instagram.com' });
    assert.deepEqual(opened, ['https://www.instagram.com/direct/inbox/?secret=1']);
    await until(() => heard.length, 'the event');
    assert.deepEqual({ type: heard[0].type, host: heard[0].host }, { type: 'browser.opened', host: 'www.instagram.com' });
    assert.equal(heard[0].sid, undefined, 'no conversation\'s: never written to one');
    un();
    const audit = (await engine.handle({ cmd: 'audit.tail', n: 50 })).entries.filter((a) => a.kind === 'browser.open');
    assert.deepEqual(audit.map((a) => a.host), ['www.instagram.com']);
    assert.ok(!JSON.stringify((await engine.handle({ cmd: 'audit.tail', n: 200 })).entries).includes('secret=1'), 'never the address itself');
  });

  await ok('browser.open refuses what is not a public page, the door\'s own port, and a fourth in ten seconds', async () => {
    const before = opened.length;
    for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'https://me:pw@example.com/', 'http://localhost:5173/', 'http://127.0.0.1/', 'http://[::1]/',
      'http://192.168.1.1/', 'http://169.254.169.254/', 'http://printer.local/', 'http://intranet/', 'https://example.com:47821/approve', `https://example.com:${port}/`]) {
      const r = await engine.handle({ cmd: 'browser.open', url });
      assert.equal(r.ok, false, url);
      assert.equal(r.code, 'refused', url);
    }
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://example.com/' + 'x'.repeat(2100) })).code, 'invalid', 'too long for the door itself');
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://example.com/', extra: 1 })).code, 'invalid');
    assert.equal(opened.length, before, 'nothing refused reached the browser');
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://www.tiktok.com/' })).ok, true);
    assert.equal((await engine.handle({ cmd: 'browser.open', url: 'https://www.tiktok.com/@y3klay' })).ok, true);
    const many = await engine.handle({ cmd: 'browser.open', url: 'https://yearthreethousand.com/' });
    assert.equal(many.code, 'too-many', 'the instagram one, and these two: three in ten seconds');
  });

  console.log('\nthe hands: a conversation of their own, reached for from the room:');

  let hands = null, handsSpawn = null, kodeSid = null;
  await ok('a hands conversation: started as such, said so everywhere, and the folder keeps kode\'s own choice', async () => {
    const folderBefore = store.folders()[readIndex()[0]?.cwd || ''] || null;
    assert.equal(folderBefore?.mode, 'ask', 'kode chose ask for this folder, above');
    const started = [];
    const un = engine.subscribe((e) => { if (e.type === 'session.started') started.push(e); });
    const n = sessionSpawns().length;
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'acceptEdits', hands: true, self: SELF(), owner: OWNER });
    assert.equal(r.ok, true, r.error);
    hands = r.sid;
    handsSpawn = await spawnFor(n);
    await until(() => started.some((e) => e.sid === hands), 'session.started');
    un();
    assert.equal(started.find((e) => e.sid === hands).hands, true);
    const row = readIndex().find((x) => x.sid === hands);
    assert.equal(row.hands, true);
    assert.equal(row.ownerH, ownerHash(OWNER));
    assert.equal(engine.hello().hands, true, 'the engine says it has hands');
    assert.equal(engine.hello().sessions.find((x) => x.sid === hands).hands, true);
    assert.equal(store.folders()[row.cwd].mode, 'ask', 'the folder still remembers kode\'s mode, not the hands\'');
    const listed = (await engine.handle({ cmd: 'session.list', owner: OWNER })).sessions.find((x) => x.sid === hands);
    assert.equal(listed.hands, true, 'the page can find its hands conversation');
    const memory = readFileSync(handsSpawn.argv[handsSpawn.argv.indexOf('--append-system-prompt-file') + 1], 'utf8');
    assert.match(memory, /Here you are its hands: colin is in the room talking with you/);
    const kode = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', self: SELF(), owner: OWNER });
    assert.equal(kode.ok, true, kode.error);
    kodeSid = kode.sid;
    assert.ok(!readIndex().find((x) => x.sid === kodeSid).hands, 'kode\'s conversation is not');
  });

  await ok('only Claude Code is the hands; a second opinion never is', async () => {
    const r = await engine.handle({ cmd: 'session.start', provider: 'codex', cwd: repo, mode: 'ask', hands: true });
    assert.equal(r.code, 'unsupported', JSON.stringify(r));
    assert.match(r.error, /Only Claude Code can be your presence's hands for now/);
    const aside = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'plan', aside: true, hands: true, owner: OWNER });
    assert.equal(aside.ok, true, aside.error);
    const row = readIndex().find((x) => x.sid === aside.sid);
    assert.ok(row.aside && !row.hands, 'a second opinion stays one');
    await engine.handle({ cmd: 'session.stop', sid: aside.sid, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === aside.sid)?.ended, 'ended');
  });

  await ok('a line from the room: only the hands take one, and only after the computer\'s yes, asked once for the folder', async () => {
    const no = await engine.handle({ cmd: 'session.send', sid: kodeSid, text: 'from the room', from: 'room', owner: OWNER });
    assert.equal(no.code, 'not-hands');
    assert.match((await engine.handle({ cmd: 'session.send', sid: hands, text: 'x', from: 'garden', owner: OWNER })).error, /from the person, or from the room/);
    const before = asked.length;
    const users = [];
    const un = engine.subscribe((e) => { if (e.type === 'message.user' && e.sid === hands) users.push(e); });
    const said = 'Look at the home page and tell me why the orb is dim. '.repeat(6);
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: said, from: 'room', owner: OWNER })).ok, true);
    const q = asked.slice(before).filter((a) => a.kind === 'hands.room');
    assert.equal(q.length, 1, 'asked on the computer');
    assert.deepEqual(q[0].detail, { name: 'Orion', label: 'Claude Code', folder: readIndex().find((x) => x.sid === hands).cwd });
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: 'and the second', from: 'room', owner: OWNER })).ok, true);
    assert.equal(asked.slice(before).filter((a) => a.kind === 'hands.room').length, 1, 'once for the folder');
    await until(() => users.length >= 2, 'the room\'s lines drawn');
    assert.deepEqual(users.map((u) => u.by), ['room', 'room']);
    const lines = await until(() => linesTo(handsSpawn).length >= 2 && linesTo(handsSpawn), 'the lines reached Claude Code');
    assert.ok(lines.every((m) => !m.origin), 'never stamped as typed by a person: nothing in it opts into ultracode');
    assert.ok(textOf(lines[0]).startsWith(said), 'the line itself, with nothing before it (the memory is in the system prompt)');
    const audit = (await engine.handle({ cmd: 'audit.tail', n: 400 })).entries.filter((a) => a.kind === 'session.send' && a.sid === hands);
    assert.equal(audit[0].from, 'room');
    assert.equal(audit[0].head, said.slice(0, 200), 'the audit keeps the head of what the presence wrote');
    // the person typing into the same conversation (from kode, say) is the person
    assert.equal((await engine.handle({ cmd: 'session.send', sid: hands, text: 'the person, typing', owner: OWNER })).ok, true);
    const typed = await until(() => linesTo(handsSpawn).find((m) => textOf(m).startsWith('the person, typing')), 'the typed line');
    assert.deepEqual(typed.origin, { kind: 'human' });
    await until(() => users.length >= 3, 'drawn');
    assert.equal(users[2].by, undefined);
    un();
  });

  await ok('a no on the computer is a no, and the next line from the room asks again', async () => {
    const other = join(base, 'other');
    mkdirSync(other);
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: other })).ok, true);
    const n = sessionSpawns().length;
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: other, mode: 'ask', hands: true, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    const sp = await spawnFor(n);
    answers['hands.room'] = false;
    const before = asked.length;
    assert.deepEqual(await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'open the tests', from: 'room', owner: OWNER }), { ok: false, code: 'declined', error: 'Not allowed on the computer.' });
    await engine.handle({ cmd: 'session.send', sid: r.sid, text: 'again', from: 'room', owner: OWNER });
    assert.equal(asked.slice(before).filter((a) => a.kind === 'hands.room').length, 2, 'not remembered as a yes');
    assert.equal(linesTo(sp).length, 0, 'nothing was sent');
    delete answers['hands.room'];
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
  });

  await ok('picked up again, it is still the hands: by its session or by the coder\'s own id, without saying so', async () => {
    const psid = readIndex().find((x) => x.sid === hands).providerSessionId;
    await engine.handle({ cmd: 'session.stop', sid: hands, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === hands)?.ended, 'ended');
    const r = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, sid: hands, owner: OWNER });
    assert.equal(r.ok, true, r.error);
    assert.equal(readIndex().find((x) => x.sid === r.sid).hands, true, 'inherited');
    assert.equal(engine.hello().sessions.find((x) => x.sid === r.sid).hands, true);
    await engine.handle({ cmd: 'session.stop', sid: r.sid, owner: OWNER });
    await until(() => readIndex().find((x) => x.sid === r.sid)?.ended, 'ended');
    const byId = await engine.handle({ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: psid, owner: OWNER });
    assert.equal(byId.ok, true, byId.error);
    assert.equal(readIndex().find((x) => x.sid === byId.sid).hands, true, 'by the coder\'s own id too');
    hands = byId.sid;
  });

  await ok('keep going never keeps the hands, live or not; kode\'s conversation it keeps as before', async () => {
    const live = await engine.handle({ cmd: 'keep.set', on: true, sid: hands, owner: OWNER });
    assert.equal(live.code, 'hands');
    assert.match(live.error, /Keep going keeps a conversation in kode/);
    const ended = readIndex().find((x) => x.hands && x.ended);
    assert.equal((await engine.handle({ cmd: 'keep.set', on: true, sid: ended.sid, owner: OWNER })).code, 'hands', 'nor one that has ended');
    assert.equal(engine.hello().keep.on, false);
    const kode = await engine.handle({ cmd: 'keep.set', on: true, sid: kodeSid, owner: OWNER });
    assert.equal(kode.ok, true, kode.error);
    await engine.handle({ cmd: 'keep.set', on: false, owner: OWNER });
    await engine.handle({ cmd: 'session.stop', sid: kodeSid, owner: OWNER });
  });

  await ok('the engine is 0.3.27, and its package says so', () => {
    assert.equal(VERSION, '0.3.27');
    assert.equal(JSON.parse(readFileSync(join(ROOT, 'y3k-code', 'package.json'), 'utf8')).version, VERSION);
  });
} finally {
  clearTimeout(watchdog);
  engine.shutdown();
  await http.close();
  rmSync(base, { recursive: true, force: true });
}

// eslint-disable-next-line no-unused-vars
function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port, method: 'POST', path, headers: { host: `127.0.0.1:${port}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers } }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(text); } catch { /* none */ } resolve({ status: res.statusCode, json }); });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

console.log(`\n${passed} checks passed.`);
process.exit(0);
