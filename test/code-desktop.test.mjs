// y3k CODE IN THE DESKTOP APP. Run:  node test/code-desktop.test.mjs
//
// Drives y3k-code/ipc-host.mjs exactly as Electron's utility process would —
// through a parent port — with the fake `claude`. The page's commands arrive,
// the engine's questions go out to be asked natively and nothing is trusted
// without the answer, events flow back, and a shutdown stops every tool
// before saying goodbye.
import assert from 'node:assert';
import { EventEmitter } from 'node:events';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startHost } from '../y3k-code/ipc-host.mjs';
import { createStore } from '../y3k-code/store.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

const base = mkdtempSync(join(tmpdir(), 'y3k-code-desktop-'));
const repo = join(base, 'repo');
mkdirSync(repo);
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');

// Electron's parentPort: messages in as { data }, out through postMessage.
const toMain = [];
const port = new EventEmitter();
port.postMessage = (m) => { toMain.push(m); port.emit('out', m); };
let exited = null;
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
const { engine } = startHost(port, { env: { ...process.env, FAKE_CLAUDE_LOG: join(base, 'log') }, store, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') }, exit: (c) => { exited = c; } });

let id = 0;
const send = (m) => port.emit('message', { data: m });
const call = (cmd) => new Promise((resolve) => {
  const mine = ++id;
  const on = (m) => { if (m.type === 'reply' && m.id === mine) { port.off('out', on); resolve(m.result); } };
  port.on('out', on);
  send({ type: 'cmd', id: mine, cmd });
});
const next = (pred, ms = 8000) => new Promise((resolve, reject) => {
  const hit = toMain.find(pred);
  if (hit) return resolve(hit);
  const t = setTimeout(() => { port.off('out', on); reject(new Error('timed out')); }, ms);
  const on = (m) => { if (pred(m)) { clearTimeout(t); port.off('out', on); resolve(m); } };
  port.on('out', on);
});

console.log('the desktop engine host:');

await ok('commands in, answers out', async () => {
  const r = await call({ cmd: 'engine.hello' });
  assert.equal(r.ok, true);
  assert.equal(r.name, 'y3k-code');
  await next((m) => m.type === 'event' && m.event.type === 'provider.status');
});

await ok('a folder is trusted only on a yes from the native dialog', async () => {
  const pending = call({ cmd: 'workspace.open', path: repo });
  const q = await next((m) => m.type === 'consent');
  assert.equal(q.kind, 'folder.trust');
  assert.match(q.text, /^Trust /);
  send({ type: 'consent', id: q.id, allowed: false });
  const no = await pending;
  assert.equal(no.ok, false);
  assert.equal(no.code, 'declined');
  const again = call({ cmd: 'workspace.open', path: repo });
  const q2 = await next((m) => m.type === 'consent' && m.id !== q.id);
  send({ type: 'consent', id: q2.id, allowed: true });
  assert.equal((await again).ok, true);
});

await ok('an answer counts only for the question it names', async () => {
  // A stray yes (no question by that id, or one already answered) must not
  // land on the question that is open. The page cannot send a consent
  // message at all (desktop/code-host.cjs); this guards the host behind it.
  const repo2 = join(base, 'repo2');
  mkdirSync(repo2);
  const asked = new Set(toMain.filter((m) => m.type === 'consent').map((m) => m.id));
  const pending = call({ cmd: 'workspace.open', path: repo2 });
  const q = await next((m) => m.type === 'consent' && !asked.has(m.id));
  send({ type: 'consent', id: q.id + 1, allowed: true });
  send({ type: 'consent', id: Math.max(...asked), allowed: true });
  send({ type: 'consent', id: 999, allowed: true });
  const still = await Promise.race([pending.then(() => 'settled'), new Promise((r) => setTimeout(() => r('pending'), 150))]);
  assert.equal(still, 'pending', 'a yes to another question was taken as this one');
  send({ type: 'consent', id: q.id, allowed: false });
  const no = await pending;
  assert.deepEqual([no.ok, no.code], [false, 'declined']);
  assert.ok(!store.folders()[realpathSync(repo2)]?.trusted, 'not trusted');
  assert.equal((await call({ cmd: 'provider.list' })).ok, true, 'and the host carries on');
});

await ok('a stop takes back the computer\'s question: the app is asked to close its dialog, and the run ends as stopped', async () => {
  // (0.3.38; never a click: the dialog is answered no, there is no picture, and nothing looks)
  const asked = new Set(toMain.filter((m) => m.type === 'consent').map((m) => m.id));
  const pending = call({ cmd: 'computer.act', action: 'click', x: 1, y: 1 });
  if (process.platform !== 'darwin') { assert.equal((await pending).code, 'unsupported'); return; }
  const q = await next((m) => m.type === 'consent' && !asked.has(m.id));
  assert.equal(q.kind, 'computer.control');
  assert.equal((await call({ cmd: 'computer.stop' })).ok, true);
  await next((m) => m.type === 'consent.withdraw' && m.id === q.id);
  // open until the app lets it go (one from before 0.3.38 leaves its dialog open: it holds komputer until answered)
  let ended = false;
  pending.then(() => { ended = true; });
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(ended, false, 'the run waits for the app');
  assert.ok(!toMain.some((m) => m.type === 'event' && m.event.type === 'consent.resolved' && m.event.takenBack), 'not ended yet');
  send({ type: 'consent', id: q.id, allowed: false });   // what the app answers for the dialog it closed
  assert.equal((await pending).code, 'stopped');
  const told = await next((m) => m.type === 'event' && m.event.type === 'consent.resolved' && m.event.takenBack === true);
  assert.equal(told.event.allowed, false);
  assert.ok(!toMain.some((m) => m.type === 'event' && m.event.type === 'computer.action'), 'nothing shown, nothing done');
  // only a question still open is taken back: the stop of a run with none sends nothing more
  assert.equal((await call({ cmd: 'computer.stop' })).ok, true);
  assert.equal(toMain.filter((m) => m.type === 'consent.withdraw').length, 1);
});

await ok('a restarted engine numbers its questions anew: an answer meant for the one before never lands on its own', async () => {
  // (0.3.38) an app from before 0.3.38 sends a dialog's answer to whichever engine runs when it is answered
  const port2 = new EventEmitter();
  const out2 = [];
  port2.postMessage = (m) => { out2.push(m); port2.emit('out', m); };
  const store2 = createStore(join(base, 'config2'));
  store2.setConfig({ signIn: true });
  const h2 = startHost(port2, { env: { ...process.env, FAKE_CLAUDE_LOG: join(base, 'log2') }, store: store2, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') }, exit: () => {} });
  const seen = (pred) => new Promise((resolve) => { const hit = out2.find(pred); if (hit) return resolve(hit); const on = (m) => { if (pred(m)) { port2.off('out', on); resolve(m); } }; port2.on('out', on); });
  const repo3 = join(base, 'repo3');
  mkdirSync(repo3);
  const reply = seen((m) => m.type === 'reply' && m.id === 1).then((m) => m.result);
  port2.emit('message', { data: { type: 'cmd', id: 1, cmd: { cmd: 'workspace.open', path: repo3 } } });
  const q = await seen((m) => m.type === 'consent');
  const before = toMain.filter((m) => m.type === 'consent').map((m) => m.id);
  assert.ok(before.length >= 3, 'the engine before it asked');
  assert.ok(!before.includes(q.id), 'its question has a number the engine before it used');
  for (const old of before) port2.emit('message', { data: { type: 'consent', id: old, allowed: true } });
  const still = await Promise.race([reply.then(() => 'settled'), new Promise((r) => setTimeout(() => r('pending'), 150))]);
  assert.equal(still, 'pending', 'an Allow meant for the engine before answered this one');
  port2.emit('message', { data: { type: 'consent', id: q.id, allowed: false } });
  const no = await reply;
  assert.deepEqual([no.ok, no.code], [false, 'declined']);
  assert.ok(!store2.folders()[realpathSync(repo3)]?.trusted, 'not trusted');
  const bye = seen((m) => m.type === 'bye');
  port2.emit('message', { data: { type: 'shutdown' } });
  await bye;
  assert.equal(h2.engine.liveChildren(), 0);
});

await ok('a session runs, and catching up returns what was missed', async () => {
  const s = await call({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'acceptEdits' });
  assert.equal(s.ok, true, s.error);
  await call({ cmd: 'session.send', sid: s.sid, text: 'hi' });
  await next((m) => m.type === 'event' && m.event.type === 'permission.request');
  const mine = ++id;
  send({ type: 'since', id: mine, after: 0 });
  const r = await next((m) => m.type === 'reply' && m.id === mine);
  assert.ok(Array.isArray(r.result) && r.result.some((e) => e.type === 'session.started'));
});

await ok('shutdown stops every tool, then says goodbye', async () => {
  assert.ok(engine.liveChildren() > 0, 'a tool is running');
  send({ type: 'shutdown' });
  await next((m) => m.type === 'bye', 10000);
  assert.equal(engine.liveChildren(), 0);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(exited, 0);
});

await ok('(0.3.42) the person\'s "Stop every coding session" holds: keep going waits for them and a line armed for a reset is called off; a quit or an update\'s stop keeps both', async () => {
  const sid = '00000000-0000-4000-8000-0000000000aa';
  const bins = { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') };
  const host = (dir) => {
    const p = new EventEmitter();
    const out = [];
    p.postMessage = (m) => { out.push(m); p.emit('out', m); };
    const h = startHost(p, { env: { ...process.env, FAKE_CLAUDE_LOG: join(base, 'log-stop') }, store: createStore(dir), bins, exit: () => {} });
    const down = (msg) => new Promise((resolve) => { const on = (m) => { if (m.type === 'bye') { p.off('out', on); resolve(); } }; p.on('out', on); p.emit('message', { data: msg }); });
    return { h, down };
  };
  const run = async (person, then = null) => {
    const dir = join(base, then ? 'config-stop-then' : person ? 'config-stop-person' : 'config-stop-plain');
    const st = createStore(dir);
    st.setConfig({ signIn: true, keep: { on: true, sid, cwd: repo, provider: 'claude', since: Date.now(), waiting: null, paused: null, fails: 0 },
      wake: { always: { '': true }, armed: { [sid]: { until: Date.now() + 3_600_000, resetsAt: null, by: 'once', cwd: repo, provider: 'claude' } } } });
    const one = host(dir);
    assert.equal(one.h.engine.hello().keep.waiting?.reason, 'restart', 'a switch left on goes on soon, as before');
    await one.down(person ? { type: 'shutdown', person: true } : { type: 'shutdown' });
    if (then) await one.down(then);   // a second stop, to an engine already going down
    const cfg = createStore(dir).config();
    const two = host(dir);   // the engine after it
    const keep = two.h.engine.hello().keep;
    const tail = (await two.h.engine.handle({ cmd: 'audit.tail', n: 50 })).entries || [];
    await two.down({ type: 'shutdown' });
    return { cfg, keep, tail };
  };
  const mine = await run(true);
  assert.deepEqual([mine.cfg.keep.on, mine.cfg.keep.paused], [true, 'stopped'], 'keep going paused on disk, not off');
  assert.deepEqual(mine.cfg.wake.armed, {}, 'the armed line called off on disk');
  assert.deepEqual(mine.cfg.wake.always, { '': true }, '"always" stays');
  assert.deepEqual([mine.keep.on, mine.keep.paused, mine.keep.waiting], [true, 'stopped', null], 'the engine after it waits for the person');
  assert.ok(mine.tail.some((a) => a.kind === 'engine.stop' && a.by === 'person'), 'the stop is in the audit');
  assert.ok(mine.tail.some((a) => a.kind === 'wake.cancel' && a.sid === sid && a.why === 'stopped'));
  const plain = await run(false);
  assert.equal(plain.cfg.keep.paused, null, 'a quit or an update leaves keep going to go on');
  assert.deepEqual(Object.keys(plain.cfg.wake.armed || {}), [sid], 'and the armed line');
  assert.equal(plain.keep.waiting?.reason, 'restart');
  assert.ok(!plain.tail.some((a) => a.kind === 'engine.stop'));
  // the menu's stop after a quit's (a second reader, 15 Dec 2026): the engine is already going down, the stop is the
  // quit's, and nothing is written as the person's
  const late = await run(false, { type: 'shutdown', person: true });
  assert.equal(late.cfg.keep.paused, null);
  assert.deepEqual(Object.keys(late.cfg.wake.armed || {}), [sid]);
  assert.ok(!late.tail.some((a) => a.kind === 'engine.stop'), "a stop after the engine went down was written as the person's");
});

// The page's side of the bridge (src/code/transport.js): the preload's
// window.y3kCode, stood in for here, hands it every event the engine sends.
console.log('\nthe page\'s side of the bridge:');

await ok('an engine started again numbers from 1, and the page hears it from its first event', async () => {
  let push = null;
  globalThis.window = { y3kCode: { cmd: async () => ({ ok: true }), onEvent: (fn) => { push = fn; return () => {}; }, since: async () => [] } };
  const { createDesktop } = await import('../src/code/transport.js');
  const got = [];
  let resets = 0;
  createDesktop({ onEvent: (e) => got.push(`${e.epoch}:${e.seq}`), onReset: () => { resets += 1; } });
  for (let n = 1; n <= 50; n++) push({ epoch: 'a', seq: n });
  assert.equal(resets, 0, 'the first engine the page meets is not a reset');
  for (let n = 1; n <= 5; n++) push({ epoch: 'b', seq: n });
  push({ epoch: 'b', seq: 3 });
  assert.equal(resets, 1, 'one reset, for the new engine');
  assert.deepEqual(got.slice(50), ['b:1', 'b:2', 'b:3', 'b:4', 'b:5'], 'every event of the new engine, and one seen twice still once');
  delete globalThis.window;
});

rmSync(base, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
process.exit(0);
