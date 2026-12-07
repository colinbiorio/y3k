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
import { createEngine, VERSION } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp } from '../y3k-code/http.mjs';
import { modelOf } from '../y3k-code/brain.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const line = (o) => JSON.stringify(o);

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

try {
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
