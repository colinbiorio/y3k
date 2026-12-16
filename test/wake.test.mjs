// AFTER A LIMIT, GO ON BY ITSELF (y3kode 0.3.27, y3k-code/wake.mjs). Run:  node test/wake.test.mjs
//
// Colin, 7 Dec 2026: "we need a way to automatically keep u going when the rate resets lmao, keep going and add that
// when you can". Keep going was off, a background build hit the plan's 5-hour limit, and nothing resumed at the reset
// until he wrote. Now, where the person said so (always, or just this time), y3kode says keep going's "go on" once
// when the limit resets, as an automatic line, picking the conversation up first if it has ended.
// The real engine, with the fake Claude Code (test/fakes/claude.mjs: its second turn is refused by the plan, the reset
// an HOUR away) and a clock of the test's own for the waker: nothing here waits for a reset in real time.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine, ownerHash } from '../y3k-code/engine.mjs';
import { createWaker, WAKE_FAILS, WAKE_LINE, wakeStepLine, wholeStep } from '../y3k-code/wake.mjs';
import { GO_ON, KEEP_GRACE_MS, KEEP_RETRY_MS, STEP_MS, KEEP_BUSY_MS, KEEP_RESTART_MS } from '../y3k-code/keep.mjs';
import { validateCommand, COMMANDS, EVENTS } from '../y3k-code/protocol.mjs';
import { COMMANDS as PAGE_COMMANDS, EVENTS as PAGE_EVENTS } from '../src/code/protocol.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, what, ms = 8000) => { for (let i = 0; i < ms / 20; i++) { const v = fn(); if (v) return v; await tick(); } throw new Error('never: ' + what); };
const A = 'A'.repeat(32), B = 'B'.repeat(32);   // two accounts' tags, as the site gives them
const HOUR = 3_600_000;

const base = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-wake-')));
const repo = join(base, 'repo');
mkdirSync(repo);
const LOG = join(base, 'fake.log');
const env = { ...process.env, FAKE_CLAUDE_LOG: LOG, CLAUDE_CONFIG_DIR: join(base, 'claude-home'), FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: String(HOUR) };
const logged = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const watchdog = setTimeout(() => { console.error('watchdog'); process.exit(3); }, 150000);

// THE TEST'S OWN CLOCK for the waker: time moves only when the test says, and what is due then runs
function clockOf(start = Date.now()) {
  let t = start;
  const due = new Set();
  return {
    now: () => t,
    setTimer: (fn, ms) => { const x = { at: t + Math.max(0, ms), fn }; due.add(x); return x; },
    clearTimer: (x) => due.delete(x),
    pending: () => [...due].map((x) => x.at).sort((a, b) => a - b),
    async to(at) {
      t = Math.max(t, at);
      for (;;) {
        const next = [...due].filter((x) => x.at <= t).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        due.delete(next);
        next.fn();
        await tick(30);
      }
    },
  };
}

function engineOn(store, bin = FAKE, envOf = env, more = {}) {
  const clock = clockOf();
  const owners = new Map();
  const engine = createEngine({ store, consent: async () => true, env: envOf, bins: { claude: bin }, wake: { now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, ...more } });
  const live = [];
  engine.subscribe((e) => {
    live.push(e);
    // (a conversation the engine picked up itself is the same account's: every one here is A's)
    if (e.type === 'permission.request') engine.handle({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow', owner: owners.get(e.sid) || A });
  });
  const ended = (sid) => live.filter((e) => e.type === 'turn.ended' && e.sid === sid);
  const wakes = (sid) => live.filter((e) => e.type === 'wake.changed' && e.sid === sid);
  const autos = () => live.filter((e) => e.type === 'message.user' && e.auto === 'wake');
  // a conversation of the account's own: its first turn answered, its second refused by the plan's limit
  async function refusedOne(owner = A, cwd = repo) {
    writeFileSync(join(cwd, 'hello.txt'), 'hello\nworld\n');
    const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd, mode: 'auto', owner });
    assert.equal(st.ok, true, st.error);
    owners.set(st.sid, owner);
    await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'hello', owner });
    await until(() => ended(st.sid).length >= 1, 'the first turn');
    assert.equal(ended(st.sid)[0].status, 'success');
    await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'build it in the background', owner });
    await until(() => ended(st.sid).length >= 2, 'the refused turn');
    assert.equal(ended(st.sid)[1].status, 'error');
    return st.sid;
  }
  return { engine, clock, live, ended, wakes, autos, refusedOne, owners };
}

const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
store.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: 'repo', mode: 'auto' });

console.log('the words between the page and the engine:');

await ok('wake.changed, and wake.status, wake.set, wake.arm and wake.cancel, in both lists alike', () => {
  assert.ok(EVENTS.includes('wake.changed'));
  for (const c of ['wake.status', 'wake.set', 'wake.arm', 'wake.cancel']) assert.ok(Object.hasOwn(COMMANDS, c), c);
  assert.deepEqual(PAGE_COMMANDS, Object.keys(COMMANDS));
  assert.deepEqual(PAGE_EVENTS, EVENTS);
  assert.deepEqual(validateCommand({ cmd: 'wake.set', always: true, owner: A }), { ok: true });
  assert.equal(validateCommand({ cmd: 'wake.set', always: 'yes' }).ok, false);
  assert.equal(validateCommand({ cmd: 'wake.set' }).ok, false, 'always is said, on or off');
  assert.equal(validateCommand({ cmd: 'wake.arm' }).ok, false, 'arming names the conversation');
  assert.deepEqual(validateCommand({ cmd: 'wake.cancel', sid: 'a'.repeat(16) }), { ok: true });
});

let E = null;
try {
  console.log('\nwith "always" (the account\'s own choice, kept in the engine):');
  E = engineOn(store);
  const { engine, clock } = E;

  let sid1 = null, armed = null;
  await ok('a turn refused by the plan, keep going off: armed for the reset plus the grace, by itself, with no page asked', async () => {
    assert.deepEqual(await engine.handle({ cmd: 'wake.set', always: true, owner: A }), { ok: true, always: true, steps: false });
    sid1 = await E.refusedOne(A);
    armed = await until(() => E.wakes(sid1).find((e) => e.state === 'armed'), 'armed');
    assert.equal(armed.by, 'always');
    const rate = E.live.filter((e) => e.type === 'usage.limits' && e.sid === sid1 && e.status === 'rejected').pop();
    const resetsAt = rate.windows.find((w) => w.kind === 'five_hour').resetsAt;
    assert.equal(armed.resetsAt, resetsAt, 'the plan\'s own reset');
    assert.equal(armed.until, resetsAt + KEEP_GRACE_MS, 'at the reset, plus the grace');
    assert.ok(armed.until > Date.now() + HOUR - 60_000, 'an hour away, as the plan said');
    assert.equal(E.wakes(sid1).filter((e) => e.state === 'offered').length, 0, 'never offered: "always" was said');
    assert.equal(E.engine.hello().keep.on, false);
    const tail = (await engine.handle({ cmd: 'audit.tail', n: 100 })).entries;
    assert.ok(tail.some((a) => a.kind === 'wake.arm' && a.sid === sid1 && a.by === 'always' && a.until === armed.until));
    assert.ok(tail.some((a) => a.kind === 'wake.set' && a.always === true && a.account === true));
  });

  await ok('it goes on once, at reset plus grace: its own line (never keep going\'s), as an automatic line, never stamped as the person\'s', async () => {
    const spawn = logged().filter((x) => x.kind === 'spawn' && x.argv.includes('--permission-prompt-tool')).pop();
    await clock.to(armed.until - 1);
    await tick(100);
    assert.equal(E.autos().length, 0, 'not before its time');
    await clock.to(armed.until);
    const line = await until(() => E.autos()[0], 'the line');
    assert.equal(line.sid, sid1);
    assert.equal(line.text, WAKE_LINE);
    const sent = await until(() => logged().filter((x) => x.kind === 'in' && x.pid === spawn.pid && x.msg?.type === 'user').pop(), 'sent to Claude Code');
    assert.ok(JSON.stringify(sent.msg).includes('[after the limit] The plan'), 'the line itself');
    assert.equal(sent.msg.origin, undefined, 'an automatic line is not the person\'s');
    await until(() => E.ended(sid1).length >= 3, 'its turn');
    assert.equal(E.ended(sid1)[2].status, 'success');
    await clock.to(armed.until + 10 * HOUR);
    await tick(100);
    assert.equal(E.autos().length, 1, 'one line for the refusal, and no more');
    assert.ok((await engine.handle({ cmd: 'audit.tail', n: 100 })).entries.some((a) => a.kind === 'wake.send' && a.sid === sid1 && a.by === 'always'));
    assert.deepEqual((await engine.handle({ cmd: 'wake.status', owner: A })).entries, [], 'nothing left waiting');
  });

  await ok('a line of the person\'s before the reset calls it off: they are back', async () => {
    const sid = await E.refusedOne(A);
    const w = await until(() => E.wakes(sid).find((e) => e.state === 'armed'), 'armed');
    await engine.handle({ cmd: 'session.send', sid, text: 'I am here now', owner: A });
    const off = await until(() => E.wakes(sid).find((e) => e.state === 'none'), 'called off');
    assert.equal(off.why, 'back');
    await clock.to(w.until + 1000);
    await tick(100);
    assert.ok(!E.autos().some((e) => e.sid === sid), 'it spoke after the person came back');
    await engine.handle({ cmd: 'session.stop', sid, owner: A });
  });

  // GOING BACK IS THE PERSON BEING BACK (9 Dec 2026). The engine stops the conversation left by itself, so nothing
  // told the wake; and the one gone back to is a fork, which nothing follows. At the reset the conversation left was
  // picked up again and sent the line: a second coder in the same folder, on the branch the person went back from.
  await ok('going back calls it off: the conversation left is not picked up at the reset, and nothing waits on the one gone back to', async () => {
    const begun = () => E.live.filter((e) => e.type === 'session.started').length;
    const waiting = async (...sids) => (await engine.handle({ cmd: 'wake.status', owner: A })).entries.filter((x) => sids.includes(x.sid));
    // to before the second message (a fork, cut where it stood)
    const a = await E.refusedOne(A);
    const w = await until(() => E.wakes(a).find((e) => e.state === 'armed'), 'armed');
    const at = E.ended(a)[0].lastUuid;
    assert.ok(at, 'where the first turn ended, which the second message stood on');
    const back = await engine.handle({ cmd: 'session.rewind', sid: a, at, cut: 1, owner: A });
    assert.equal(back.ok, true, back.error);
    E.owners.set(back.sid, A);
    assert.equal((await until(() => E.wakes(a).find((e) => e.state === 'none'), 'called off')).why, 'back');
    await until(() => E.live.some((e) => e.type === 'session.ended' && e.sid === a), 'the one left, let go');
    assert.deepEqual(await waiting(a, back.sid), []);
    assert.ok((await engine.handle({ cmd: 'audit.tail', n: 100 })).entries.some((x) => x.kind === 'wake.cancel' && x.sid === a && x.why === 'back'));
    // to before the very first message (a new conversation, which what waited had followed into)
    const b = await E.refusedOne(A);
    const w2 = await until(() => E.wakes(b).find((e) => e.state === 'armed'), 'armed');
    const first = await engine.handle({ cmd: 'session.rewind', sid: b, cut: 0, owner: A });
    assert.equal(first.ok, true, first.error);
    E.owners.set(first.sid, A);
    await until(() => E.live.some((e) => e.type === 'session.ended' && e.sid === b), 'the one left, let go');
    assert.deepEqual(await waiting(b, first.sid), [], 'nothing to go on from in a conversation with nothing in it');
    assert.equal(E.wakes(b).at(-1).why, 'back');
    assert.equal(E.wakes(first.sid).length, 0, 'nothing followed into it');
    // the reset comes: nobody is picked up, and no line goes out
    const n = begun(), lines = E.autos().length;
    await clock.to(Math.max(w.until, w2.until) + 1000);
    await tick(300);
    assert.equal(begun(), n, 'the conversation left was picked up again');
    assert.equal(E.autos().length, lines, 'a line went out after the person went back');
    for (const sid of [back.sid, first.sid]) await engine.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('stopping the conversation calls it off; so does "cancel" (wake.cancel)', async () => {
    const a = await E.refusedOne(A);
    await until(() => E.wakes(a).find((e) => e.state === 'armed'), 'armed');
    await engine.handle({ cmd: 'session.stop', sid: a, owner: A });
    assert.equal((await until(() => E.wakes(a).find((e) => e.state === 'none'), 'off')).why, 'stopped');
    const b = await E.refusedOne(A);
    const w = await until(() => E.wakes(b).find((e) => e.state === 'armed'), 'armed');
    assert.deepEqual(await engine.handle({ cmd: 'wake.cancel', sid: b, owner: A }), { ok: true, cancelled: true });
    assert.equal(E.wakes(b).at(-1).why, 'no');
    await clock.to(w.until + 1000);
    await tick(100);
    assert.ok(!E.autos().some((e) => e.sid === a || e.sid === b));
    await engine.handle({ cmd: 'session.stop', sid: b, owner: A });
  });

  await ok('"always" is the account\'s own: another account neither sees it, nor its conversations\' lines, nor can set or call them off', async () => {
    const sid = await E.refusedOne(A);
    await until(() => E.wakes(sid).find((e) => e.state === 'armed'), 'armed');
    const mine = await engine.handle({ cmd: 'wake.status', owner: A });
    assert.equal(mine.always, true);
    assert.ok(mine.entries.some((x) => x.sid === sid && x.state === 'armed'));
    const theirs = await engine.handle({ cmd: 'wake.status', owner: B });
    assert.deepEqual(theirs, { ok: true, always: false, steps: false, entries: [] }, 'another account sees nothing of it');
    assert.equal((await engine.handle({ cmd: 'wake.cancel', sid, owner: B })).code, 'other-account');
    assert.equal((await engine.handle({ cmd: 'wake.arm', sid, owner: B })).code, 'other-account');
    assert.deepEqual(await engine.handle({ cmd: 'wake.set', always: false, owner: B }), { ok: true, always: false, steps: false });
    assert.equal((await engine.handle({ cmd: 'wake.status', owner: A })).always, true, 'their "no" is not this account\'s');
    assert.equal((await engine.handle({ cmd: 'wake.status' })).always, false, 'nor a page that names no account');
    const kept = JSON.parse(readFileSync(join(store.dir, 'config.json'), 'utf8')).wake;
    assert.deepEqual(kept.always, { [ownerHash(A)]: true }, 'kept by the account\'s hash, never its tag');
    assert.ok(!JSON.stringify(kept).includes(A));
    assert.ok(kept.armed[sid], 'what is armed is kept too, for an engine that restarts');
    await engine.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('armed when the engine went down: the next one picks the ended conversation up first, then says it', async () => {
    const sid = await E.refusedOne(A);
    const w = await until(() => E.wakes(sid).find((e) => e.state === 'armed'), 'armed');
    engine.shutdown();
    await until(() => E.live.some((e) => e.type === 'session.ended' && e.sid === sid), 'ended with the engine');
    await tick(200);
    const F = engineOn(store);
    E = F;
    assert.deepEqual(F.clock.pending(), [w.until], 'armed again, for the same time');
    await F.clock.to(w.until);
    const line = await until(() => F.autos()[0], 'the line, after the pick-up');
    assert.notEqual(line.sid, sid, 'a new session for the conversation');
    const started = F.live.find((e) => e.type === 'session.started' && e.sid === line.sid);
    assert.equal(started.prior, sid, 'picked up as the same conversation, not a new one');
    assert.equal(line.text, WAKE_LINE);
    assert.ok(F.live.findIndex((e) => e.type === 'session.started' && e.sid === line.sid) < F.live.indexOf(line), 'picked up first, then said');
    const tail = (await F.engine.handle({ cmd: 'audit.tail', n: 100 })).entries;
    assert.ok(tail.some((a) => a.kind === 'wake.send' && a.sid === line.sid && a.of === sid));
    await until(() => F.ended(line.sid).length >= 1, 'its turn');
    await F.engine.handle({ cmd: 'session.stop', sid: line.sid, owner: A });
  });

  console.log('\nwithout "always" (asked where the refusal is shown):');
  // (a fresh engine, its clock at the real time again: the last one's was moved an hour on)
  E.engine.shutdown();
  await tick(300);
  E = engineOn(store);

  await ok('offered, not armed: nothing goes at the reset unless asked, and the offer is gone then', async () => {
    const { engine: en, clock: c } = E;
    assert.deepEqual(await en.handle({ cmd: 'wake.set', always: false, owner: A }), { ok: true, always: false, steps: false });
    const sid = await E.refusedOne(A);
    const offer = await until(() => E.wakes(sid).find((e) => e.state === 'offered'), 'offered');
    assert.equal(offer.by, null);
    assert.ok(offer.resetsAt > Date.now() + HOUR - 60_000, 'the reset, for the page to say');
    assert.deepEqual((await en.handle({ cmd: 'wake.status', owner: A })).entries.map((x) => [x.sid, x.state]), [[sid, 'offered']]);
    await c.to(offer.until);
    assert.equal((await until(() => E.wakes(sid).find((e) => e.state === 'none'), 'gone')).why, 'reset');
    await tick(100);
    assert.ok(!E.autos().some((e) => e.sid === sid), 'it went on without being asked');
    assert.equal((await en.handle({ cmd: 'wake.arm', sid, owner: A })).code, 'nothing', 'too late: the offer is gone');
    await en.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('"just this time": that refusal is armed and goes once; the account\'s "always" stays as it was', async () => {
    const { engine: en, clock: c } = E;
    const sid = await E.refusedOne(A);
    await until(() => E.wakes(sid).find((e) => e.state === 'offered'), 'offered');
    const r = await en.handle({ cmd: 'wake.arm', sid, owner: A });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.state, 'armed');
    assert.equal(r.by, 'once');
    await c.to(r.until);
    const line = await until(() => E.autos().find((e) => e.sid === sid), 'the line');
    assert.equal(line.text, WAKE_LINE);
    assert.ok((await en.handle({ cmd: 'audit.tail', n: 50 })).entries.some((a) => a.kind === 'wake.arm' && a.sid === sid && a.by === 'once'));
    assert.equal((await en.handle({ cmd: 'wake.status', owner: A })).always, false, 'once is not always');
    await en.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('Esc (session.interrupt) calls off what waited for the reset: the person is there', async () => {
    const { engine: en } = E;
    const sid = await E.refusedOne(A);
    await until(() => E.wakes(sid).find((e) => e.state === 'offered'), 'offered');
    assert.equal((await en.handle({ cmd: 'wake.arm', sid, owner: A })).ok, true);
    await en.handle({ cmd: 'session.interrupt', sid, owner: A });
    assert.equal((await until(() => E.wakes(sid).find((e) => e.state === 'none'), 'called off')).why, 'stopped');
    assert.deepEqual((await en.handle({ cmd: 'wake.status', owner: A })).entries.filter((x) => x.sid === sid), []);
    await en.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('"always" said where a refusal is offered arms that refusal too', async () => {
    const { engine: en } = E;
    const sid = await E.refusedOne(A);
    await until(() => E.wakes(sid).find((e) => e.state === 'offered'), 'offered');
    await en.handle({ cmd: 'wake.set', always: true, owner: A });
    assert.equal((await until(() => E.wakes(sid).find((e) => e.state === 'armed'), 'armed')).by, 'always');
    await en.handle({ cmd: 'wake.set', always: false, owner: A });
    await en.handle({ cmd: 'session.stop', sid, owner: A });
  });

  console.log('\nkeep going, when it is on, as before:');

  await ok('keep going on for the conversation: it waits for the limit as it always did, and nothing here is offered or armed', async () => {
    const { engine: en } = E;
    await en.handle({ cmd: 'wake.set', always: true, owner: A });
    writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
    const st = await en.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto', owner: A });
    E.owners.set(st.sid, A);
    await en.handle({ cmd: 'session.send', sid: st.sid, text: 'hello', owner: A });
    await until(() => E.ended(st.sid).length >= 1, 'first turn');
    assert.equal((await en.handle({ cmd: 'keep.set', on: true, sid: st.sid, owner: A })).ok, true);
    await en.handle({ cmd: 'session.send', sid: st.sid, text: 'go', owner: A });
    await until(() => E.ended(st.sid).length >= 2, 'refused');
    const kept = await until(() => E.live.find((e) => e.type === 'keep.changed' && e.sid === st.sid && e.waiting?.reason === 'limit'), 'keep going waits for the limit');
    assert.ok(kept.waiting.until > Date.now() + HOUR - 60_000, 'until the plan\'s reset, as before');
    await tick(150);
    assert.deepEqual(E.wakes(st.sid).filter((e) => e.state !== 'none'), [], 'offered or armed beside keep going');
    await en.handle({ cmd: 'keep.set', on: false, owner: A });
    await en.handle({ cmd: 'wake.set', always: false, owner: A });
    await en.handle({ cmd: 'session.stop', sid: st.sid, owner: A });
  });
} finally {
  E?.engine.shutdown();
  await tick(300);
}

// A Claude Code that starts one conversation and then will not start another (whatever keeps a second from coming up)
console.log('\ngoing back that does not start:');
{
  const ONCE = join(base, 'once-claude.mjs'), MARK = join(base, 'once.mark');
  writeFileSync(ONCE, `#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
if (process.argv.includes('--permission-prompt-tool')) {
  if (existsSync(${JSON.stringify(MARK)})) { process.stderr.write('error: it would not start\\n'); process.exit(1); }
  writeFileSync(${JSON.stringify(MARK)}, '1');
}
await import(${JSON.stringify(pathToFileURL(FAKE).href)});
`);
  chmodSync(ONCE, 0o755);
  const G = engineOn(store, ONCE);
  try {
    await ok('the person is left where they were, and so are what waited for the reset and keep going\'s switch', async () => {
      const { engine: en } = G;
      const sid = await G.refusedOne(A);
      await until(() => G.wakes(sid).find((e) => e.state === 'offered'), 'offered');
      const armed = await en.handle({ cmd: 'wake.arm', sid, owner: A });
      assert.equal(armed.ok, true, armed.error);
      // to before the first message: a new conversation, which does not come up
      const r = await en.handle({ cmd: 'session.rewind', sid, cut: 0, owner: A });
      assert.equal(r.ok, false);
      assert.equal(r.code, 'not-started');
      assert.ok(!G.live.some((e) => e.type === 'session.ended' && e.sid === sid), 'the conversation it was asked of is not let go');
      assert.deepEqual((await en.handle({ cmd: 'wake.status', owner: A })).entries.map((x) => [x.sid, x.state, x.until]), [[sid, 'armed', armed.until]], 'still armed, where it was');
      // and with keep going on for it (which takes the reset over from the wake)
      const k = await en.handle({ cmd: 'keep.set', on: true, sid, owner: A });
      assert.equal(k.ok, true, k.error);
      const r2 = await en.handle({ cmd: 'session.rewind', sid, cut: 0, owner: A });
      assert.equal(r2.code, 'not-started');
      await tick(200);
      const kept = en.hello().keep;
      assert.deepEqual([kept.on, kept.sid, kept.paused, kept.waiting], [true, sid, null, k.waiting], 'the switch is where the person is, waiting as it was');
      await en.handle({ cmd: 'keep.set', on: false, owner: A });
      await en.handle({ cmd: 'session.stop', sid, owner: A });
    });
  } finally {
    G.engine.shutdown();
    await tick(300);
  }
}

console.log('\nthe waker on its own (no engine):');

await ok('never the presence\'s hands or a second opinion; with no reset known, a quarter of an hour on', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [];
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({ wake: { always: { '': true } } }), setConfig: () => {} });
  const s = (sid, extra = {}) => { const x = { sid, cwd: '/x', provider: 'claude', adapter: { state: 'running' }, ...extra }; sessions.set(sid, x); return x; };
  const refuse = (x) => { w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" }); };
  refuse(s('h'.repeat(16), { hands: true }));
  refuse(s('s'.repeat(16), { aside: true }));
  assert.deepEqual(said, [], 'the hands and a second opinion are passed over');
  refuse(s('a'.repeat(16)));
  assert.equal(said.at(-1).state, 'armed');
  assert.equal(said.at(-1).until, 1_000_000 + KEEP_RETRY_MS, 'no reset known: a quarter of an hour on');
  w.dispose();
});

await ok('a wake armed on a conversation that turns out to be the presence\'s hands sends nothing, live or picked up', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [], sent = [];
  const live = { sid: 'i'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  const gone = { sid: 'j'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'ended' } };
  const hands = { sid: 'k'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' }, hands: true };
  for (const x of [live, gone]) sessions.set(x.sid, x);
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    revive: async () => { sessions.set(hands.sid, hands); return { ok: true, sid: hands.sid }; }, send: async (s) => { sent.push(s.sid); } });
  for (const x of [live, gone]) w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
  assert.equal(said.filter((e) => e.state === 'armed').length, 2);
  // (as a resume paired with a hands conversation once made it: the conversation is the hands by the time it fires)
  live.hands = true;
  await c.to(1_000_000 + KEEP_RETRY_MS + 1);
  assert.deepEqual(sent, [], 'a line went into the hands');
  assert.ok(said.some((e) => e.sid === live.sid && e.why === 'hands'), 'the live one called off as the hands');
  assert.ok(said.some((e) => e.sid === gone.sid && e.why === 'hands'), 'the picked-up one called off as the hands');
  w.dispose();
});

await ok('on its way: a cancel, a stop or the person\'s line while the conversation is picked up calls it off; nothing is sent', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [], sent = [];
  let w = null, release = null, during = null;
  const make = (id) => ({ sid: id.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'ended' } });
  // a revive that takes a while: the conversation comes back under a new id (and what was armed follows it, as the engine does)
  const revive = async (sid) => {
    await new Promise((r) => { release = r; });
    const next = { sid: 'n'.repeat(15) + sid[0], cwd: '/x', provider: 'claude', adapter: { state: during === 'busy' ? 'running' : 'idle' } };
    sessions.set(next.sid, next);
    w.follow(sid, next.sid);
    if (during === 'line') w.onEvent(next, { type: 'message.user', text: 'I am back' });
    return { ok: true, sid: next.sid };
  };
  w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    revive, send: async (x) => { sent.push(x.sid); } });
  const go = async (id, what) => {
    const x = make(id);
    sessions.set(x.sid, x);
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
    during = what;
    const fired = c.to(c.now() + KEEP_RETRY_MS + 1);
    await until(() => release, 'the revive under way');
    if (what === 'cancel') assert.equal(w.cancel(x.sid), true, 'cancel answered nothing to call off');
    if (what === 'stop') w.stopped(x.sid);
    const r = release; release = null; r();
    await fired; await tick(30);
    return x.sid;
  };
  for (const what of ['cancel', 'stop', 'line', 'busy']) {
    await go({ cancel: 'p', stop: 'q', line: 'r', busy: 's' }[what], what);
    assert.deepEqual(sent, [], `a line went on after ${what}`);
  }
  // and with nothing in the way, it goes
  await go('t', null);
  assert.equal(sent.length, 1);
  w.dispose();
});

// A LIVE CONVERSATION: what the person chose for their own lines (rapid, ultracode) is put down before the line
// goes, which takes a moment. Their line, a stop or a cancel in that moment calls it off too (9 Dec 2026: the entry
// was gone by then, and their line was followed by this one).
await ok('on its way in a live conversation: the person\'s line, a stop or a cancel while the hold is put down calls it off; nothing is sent', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const sent = [], held = [];
  let release = null;
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: () => {}, config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    hold: async (x) => { held.push(x.sid); await new Promise((r) => { release = r; }); }, send: async (x) => { sent.push(x.sid); } });
  const go = async (id, what) => {
    const x = { sid: id.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
    sessions.set(x.sid, x);
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
    const fired = c.to(c.now() + KEEP_RETRY_MS + 1);
    await until(() => release, 'the hold under way');
    if (what === 'line') w.onEvent(x, { type: 'message.user', text: 'I am back' });
    if (what === 'stop') w.stopped(x.sid);
    if (what === 'cancel') assert.equal(w.cancel(x.sid), true, 'cancel answered nothing to call off');
    const r = release; release = null; r();
    await fired; await tick(30);
    return x.sid;
  };
  for (const what of ['line', 'stop', 'cancel']) {
    await go({ line: 'u', stop: 'v', cancel: 'w' }[what], what);
    assert.deepEqual(sent, [], `a line went on after ${what}`);
  }
  const last = await go('y', null);
  assert.deepEqual(sent, [last], 'with nothing in the way it goes, once');
  assert.equal(held.length, 4, 'the hold each time, before the line');
  w.dispose();
});

await ok('the hold is told whether the line is still to go; one that moved while the hold was put down is let go, never left on its way', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const sent = [], stood = [], said = [];
  let release = null, ask = null;
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    hold: async (x, still) => { ask = still; stood.push(still()); await new Promise((r) => { release = r; }); stood.push(still()); }, send: async (x) => { sent.push(x.sid); } });
  const x = { sid: 'm'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  sessions.set(x.sid, x);
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
  const fired = c.to(c.now() + KEEP_RETRY_MS + 1);
  await until(() => release, 'the hold under way');
  // the conversation goes on under a new id while the hold is put down (nothing in the engine does this today)
  const next = { sid: 'n'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  sessions.set(next.sid, next);
  w.follow(x.sid, next.sid);
  release();
  await fired; await tick(30);
  assert.deepEqual(stood, [true, false], 'still to go when the hold began; not once it had moved');
  assert.equal(typeof ask, 'function');
  assert.deepEqual(sent, [], 'no line: it is not sent to a conversation it did not pick up itself');
  assert.deepEqual(w.status().entries, [], 'and nothing is left on its way');
  assert.equal(said.at(-1).why, 'moved');
  w.dispose();
});

await ok('a conversation the person is going back in is left alone: it looks again, and goes when that is done', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const sent = [];
  let going = true;
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: () => {}, config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    held: (sid) => going, send: async (x) => { sent.push(x.sid); } });
  const x = { sid: 'g'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  sessions.set(x.sid, x);
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
  await c.to(c.now() + KEEP_RETRY_MS + 1);
  await tick(30);
  assert.deepEqual(sent, [], 'it spoke to a conversation the person was going back in');
  assert.deepEqual(w.status().entries.map((e) => e.state), ['armed'], 'still armed, to look again');
  going = false;
  await c.to(c.now() + 10 * 60_000);
  await tick(30);
  assert.deepEqual(sent, [x.sid]);
  w.dispose();
});

await ok('its notices name the account whose conversation it was, so only that account\'s pages hear them', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const notices = [];
  const x = { sid: 'u'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'ended' } };
  sessions.set(x.sid, x);
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, config: () => ({ wake: { always: { HA: true } } }), setConfig: () => {},
    ownerOf: () => 'HA', notice: (...a) => notices.push(a), revive: async () => ({ ok: false, error: 'it is gone' }) });
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" });
  await c.to(1_000_000 + KEEP_RETRY_MS + 1);
  await until(() => notices.length, 'the notice');
  assert.match(notices[0][0], /^It did not go on by itself/);
  assert.deepEqual(notices[0][3], { ownerH: 'HA' });
  w.dispose();
});

await ok('three of its own lines refused in a row: it stops arming by itself and offers again', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [], sent = [];
  const x = { sid: 'b'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  sessions.set(x.sid, x);
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({ wake: { always: { '': true } } }), setConfig: () => {},
    send: async (s, text, a, h, auto) => { sent.push(auto); } });
  for (let n = 0; n < WAKE_FAILS; n++) {
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: 'API Error: 429 rate_limit_error' });
    assert.equal(said.at(-1).state, 'armed', `refusal ${n + 1}`);
    await c.to(said.at(-1).until);
    assert.equal(sent.length, n + 1);
  }
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: 'API Error: 429 rate_limit_error' });
  assert.equal(said.at(-1).state, 'offered', 'it asks again rather than going on and on');
  assert.deepEqual(sent, ['wake', 'wake', 'wake'], 'each line marked as its own');
  w.dispose();
});

await ok('a full window while a background task runs is a refusal; while a turn runs, its end decides (a model\'s limit with the next model going on is none); usage credits carry it', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [];
  const w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => ({}), setConfig: () => {} });
  const full = { type: 'usage.limits', status: 'allowed', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: 2_000_000 }] };
  const bg = { sid: 'c'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  sessions.set(bg.sid, bg);
  w.onEvent(bg, full);
  assert.deepEqual(said, [], 'nothing running: nothing refused');
  w.onEvent(bg, { type: 'subagent.started', taskId: 't1', background: true });
  w.onEvent(bg, { ...full, credits: { on: true } });
  assert.deepEqual(said, [], 'usage credits on carry a full window');
  w.onEvent(bg, full);
  assert.deepEqual([said.at(-1).sid, said.at(-1).state, said.at(-1).resetsAt, said.at(-1).until], [bg.sid, 'offered', 2_000_000, 2_000_000 + KEEP_GRACE_MS]);
  const run = { sid: 'd'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'running' } };
  sessions.set(run.sid, run);
  w.onEvent(run, full);
  assert.ok(!said.some((e) => e.sid === run.sid), 'a turn that may yet finish is not taken for refused');
  w.onEvent(run, { type: 'turn.ended', status: 'success' });
  assert.ok(!said.some((e) => e.sid === run.sid), 'it finished: nothing to go on from');
  w.onEvent(run, full);
  w.onEvent(run, { type: 'turn.ended', status: 'error', error: 'overloaded' });
  assert.equal(said.at(-1).sid, run.sid, 'full, and the turn failed: refused');
  // the plan refusing one model mid-turn, and the turn going on to its end on the next (0.3.15): nothing to go on from
  const fb = { sid: 'e'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'running' } };
  sessions.set(fb.sid, fb);
  w.onEvent(fb, { type: 'usage.limits', status: 'rejected', windows: [{ kind: 'seven_day_model', utilization: 1, resetsAt: 3_000_000 }] });
  w.onEvent(fb, { type: 'turn.ended', status: 'success' });
  assert.ok(!said.some((e) => e.sid === fb.sid), 'a turn that finished on the next model was taken for refused');
  w.dispose();
});

console.log('\none model\'s own limit (0.3.37):');

// (as Claude Code 2.1.31x says it, test/fakes/claude.mjs FAKE_CLAUDE_MODEL_LIMIT)
const OWN = (m) => `You've hit your ${m} limit · resets Dec 3 at 3pm (America/New_York). Switch to another model, or manage usage credits at https://claude.ai/settings/usage`;
// a waker on the test's clock, with a model to move and a conversation on it
// (more: the waker's other parts, given the conversations and the waker: a hold, a revive)
function stepper({ conf = { wake: {} }, model = 'fable', setModel, provider = 'claude', withMoves = true, more = null } = {}) {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [], sent = [], moves = [], notices = [];
  const box = { conf, model };
  const x = { sid: 'f'.repeat(16), cwd: '/x', provider, adapter: { state: 'idle' } };
  sessions.set(x.sid, x);
  let w = null;
  const move = setModel || (async (s, m) => { moves.push(m); box.model = m; w.onEvent(s, { type: 'model.changed', model: m }); return { ok: true }; });
  w = createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => box.conf, setConfig: (k) => { box.conf = { ...box.conf, wake: k }; },
    notice: (text) => notices.push(text), send: async (s, text, a, h, auto) => { sent.push({ sid: s.sid, text, auto }); return { ok: true }; },
    ...(withMoves ? { setModel: (s, m) => move(s, m, { moves, box }), modelOf: () => box.model } : {}), ...(more ? more({ sessions, w: () => w }) : {}) });
  const one = (id, p = provider) => { const s = { sid: id.repeat(16), cwd: '/x', provider: p, adapter: { state: 'idle' } }; sessions.set(s.sid, s); return s; };
  const last = (sid) => said.filter((e) => e.sid === sid).at(-1);
  return { c, w, x, said, sent, moves, notices, box, one, last, sessions };
}

await ok('one model\'s own limit is offered as a step one rung down; just this time moves it a few seconds on, then its own line names both', async () => {
  const { c, w, x, sent, moves, last } = stepper();
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  assert.equal(last(x.sid).state, 'offered');
  assert.deepEqual(last(x.sid).step, { from: 'fable', to: 'opus' });
  assert.equal(w.status(null).steps, false);
  // (a yes names the step its sheet showed: none, or another, arms nothing)
  assert.deepEqual([w.arm(x.sid, 'once').code, w.arm(x.sid, 'once', 'sonnet').code, last(x.sid).state], ['changed', 'changed', 'offered']);
  const r = w.arm(x.sid, 'once', 'opus');
  assert.equal(r.ok, true);
  assert.equal(r.until, c.now() + STEP_MS, 'a step armed for the reset, not a few seconds on');
  await c.to(c.now() + STEP_MS - 1);
  assert.deepEqual([moves, sent], [[], []], 'moved before its time');
  await c.to(c.now() + 1);
  await until(() => sent.length, 'its line');
  assert.deepEqual(moves, ['opus']);
  assert.deepEqual(sent, [{ sid: x.sid, text: wakeStepLine('fable', 'opus'), auto: 'wake' }]);
  assert.equal(wakeStepLine('fable', 'opus'), '[after the limit] Fable\'s own limit was reached, so y3kode moved this conversation to Opus. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop.');
  assert.equal(last(x.sid).why, 'sent');
  assert.deepEqual(w.status(null).entries, []);
  w.dispose();
});

await ok('its own yes: the reset\'s "always" does not cover a change of model; the step\'s "always" arms steps only; "ask me each time" takes back both', async () => {
  const { c, w, x, box, one, last, sent } = stepper({ conf: { wake: { always: { '': true } } } });
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  assert.equal(last(x.sid).state, 'offered', 'the reset\'s always moved the model');
  // a plain refusal, beside it, under the reset's always: armed as before
  const y = one('g');
  w.onEvent(y, { type: 'turn.ended', status: 'error', error: 'You\'ve hit your limit · resets 4pm' });
  assert.equal(last(y.sid).state, 'armed');
  // the step's always: this offer armed, a few seconds on; kept apart from the other
  const r = w.setAlways(null, true, true);
  assert.deepEqual([r.always, r.steps], [true, true]);
  assert.equal(last(x.sid).state, 'armed');
  assert.equal(last(x.sid).until, c.now() + STEP_MS);
  assert.deepEqual([box.conf.wake.always, box.conf.wake.steps], [{ '': true }, { '': true }]);
  assert.deepEqual(box.conf.wake.armed[x.sid].step, { from: 'fable', to: 'opus' }, 'a step armed is not kept as one');
  // "ask me each time": both taken back (what is armed still goes)
  const off = w.setAlways(null, false);
  assert.deepEqual([off.always, off.steps], [false, false]);
  assert.deepEqual([box.conf.wake.always, box.conf.wake.steps], [{}, {}]);
  // the step's always does not arm a plain line, nor the reset's a step
  const z = one('h');
  w.onEvent(z, { type: 'turn.ended', status: 'error', error: 'You\'ve hit your limit · resets 4pm' });
  const v = one('i');
  w.onEvent(v, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  w.setAlways(null, true, true);
  assert.equal(last(z.sid).state, 'offered', 'the step\'s always armed the reset\'s line');
  assert.equal(last(v.sid).state, 'armed');
  w.setAlways(null, false);
  w.setAlways(null, true);
  assert.equal(last(z.sid).state, 'armed');
  // with the step's always on, the next step arms by itself
  w.setAlways(null, true, true);
  const u = one('j');
  w.onEvent(u, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  assert.equal(last(u.sid).state, 'armed');
  assert.equal(last(u.sid).by, 'always');
  await c.to(c.now() + KEEP_RETRY_MS + 60_000);
  await until(() => sent.length >= 5, 'every line');
  assert.equal(sent.filter((m) => m.text === WAKE_LINE).length, 2);
  assert.equal(sent.filter((m) => m.text === wakeStepLine('fable', 'opus')).length, 3);
  w.dispose();
});

await ok('a model the person chooses: before the move the step is called off; during it, theirs is put back over it and no line goes', async () => {
  // before: nothing moved, nothing sent
  const a = stepper({ conf: { wake: { steps: { '': true } } } });
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  assert.equal(a.last(a.x.sid).state, 'armed');
  a.w.onEvent(a.x, { type: 'model.changed', model: 'sonnet' });
  assert.equal(a.last(a.x.sid).why, 'picked');
  await a.c.to(a.c.now() + STEP_MS + 1);
  assert.deepEqual([a.moves, a.sent], [[], []]);
  a.w.dispose();
  // during: theirs lands while it moves, either before or after the picker answers it
  for (const when of ['before', 'after']) {
    const moves = [];
    const b = stepper({ conf: { wake: { steps: { '': true } } }, setModel: async (s, m, { box }) => {
      moves.push(m);
      if (m === 'opus' && when === 'before') b.w.onEvent(s, { type: 'model.changed', model: 'haiku' });
      box.model = m; b.w.onEvent(s, { type: 'model.changed', model: m });
      if (m === 'opus' && when === 'after') b.w.onEvent(s, { type: 'model.changed', model: 'haiku' });
      return { ok: true };
    } });
    b.w.onEvent(b.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    await b.c.to(b.c.now() + STEP_MS);
    await until(() => b.last(b.x.sid).why, 'its end');
    assert.equal(b.last(b.x.sid).why, 'picked', when);
    assert.deepEqual(moves, ['opus', 'haiku'], `theirs was not put back over its move (${when})`);
    assert.equal(b.box.model, 'haiku');
    assert.deepEqual(b.sent, [], `a line went on over their choice (${when})`);
    assert.deepEqual(b.w.status(null).entries, []);
    b.w.dispose();
  }
});

await ok('a model the person chooses while it is on its way (put down, picked up) calls it off; one asked of the picker while it moves is heard then, whenever its word comes back', async () => {
  const STEPS = { wake: { steps: { '': true } } };
  // put down first (what the person chose for their own lines): theirs, chosen meanwhile, calls it off
  {
    let release = null;
    const a = stepper({ conf: STEPS, more: () => ({ hold: async () => { await new Promise((r) => { release = r; }); } }) });
    a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    const fired = a.c.to(a.c.now() + STEP_MS);
    await until(() => release, 'put down');
    a.w.onEvent(a.x, { type: 'model.changed', model: 'sonnet' });
    release();
    await fired; await tick(30);
    assert.deepEqual([a.last(a.x.sid).why, a.moves, a.sent], ['picked', [], []], 'moved over a model they chose while it was put down');
    a.w.dispose();
  }
  // picked up under a new id: theirs, chosen there meanwhile, calls it off; else its end is said there: sent, or back
  // (a turn Claude Code began by itself as it came up), or hands (the engine never picks the hands up, nor follows
  // them: the waker's own word still goes where the entry is)
  for (const end of ['picked', 'sent', 'back', 'hands']) {
    const pick = end === 'picked';
    let release = null, y = null;
    const b = stepper({ conf: STEPS, more: ({ sessions, w }) => ({ revive: async (sid) => {
      y = { sid: 'y'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
      sessions.set(y.sid, y); w().follow(sid, y.sid);
      await new Promise((r) => { release = r; });
      return { ok: true, sid: y.sid };
    } }) });
    b.w.onEvent(b.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    b.x.adapter.state = 'ended';
    const fired = b.c.to(b.c.now() + STEP_MS);
    await until(() => release, 'picked up');
    assert.equal(b.last(y.sid).state, 'armed');
    if (pick) b.w.onEvent(y, { type: 'model.changed', model: 'sonnet' });
    if (end === 'back') y.adapter.state = 'running';
    if (end === 'hands') y.hands = true;
    release();
    await fired; await until(() => b.last(y.sid).why, `its end (${end}), said where it was picked up`);
    if (end !== 'sent') assert.deepEqual([b.last(y.sid).why, b.moves, b.sent], [end, [], []], `${end}: moved or sent where it was picked up`);
    else {
      assert.deepEqual([b.last(y.sid).why, b.last(y.sid).state, b.moves], ['sent', 'none', ['opus']]);
      assert.deepEqual(b.sent, [{ sid: y.sid, text: wakeStepLine('fable', 'opus'), auto: 'wake' }]);
    }
    b.w.dispose();
  }
  // asked of the picker while it moves, its word back after the move: heard as it was asked, put back, no line
  {
    const d = stepper({ conf: STEPS, setModel: async (s, m, { moves, box }) => {
      moves.push(m);
      if (moves.length === 1) d.w.picking(s.sid, 'haiku');   // the engine tells it as the person asks
      box.model = m; d.w.onEvent(s, { type: 'model.changed', model: m });
      return { ok: true };
    } });
    d.w.onEvent(d.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    await d.c.to(d.c.now() + STEP_MS);
    await until(() => d.last(d.x.sid).why, 'its end');
    d.w.onEvent(d.x, { type: 'model.changed', model: 'haiku' });   // theirs, come back late
    await tick(30);
    assert.deepEqual([d.last(d.x.sid).why, d.moves, d.box.model, d.sent], ['picked', ['opus', 'haiku'], 'haiku', []]);
    d.w.dispose();
  }
  // asked while the step waits its few seconds: called off then
  {
    const e = stepper({ conf: STEPS });
    e.w.onEvent(e.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    e.w.picking(e.x.sid, 'sonnet');
    assert.equal(e.last(e.x.sid).why, 'picked');
    await e.c.to(e.c.now() + STEP_MS + 1);
    assert.deepEqual([e.moves, e.sent], [[], []]);
    e.w.dispose();
  }
});

await ok('a turn Claude Code began by itself while it moved: looked at again in a minute, then moved again (where it already is) and its line goes', async () => {
  const a = stepper({ conf: { wake: { steps: { '': true } } }, setModel: async (s, m, { moves, box }) => {
    moves.push(m); box.model = m; a.w.onEvent(s, { type: 'model.changed', model: m });
    if (moves.length === 1) s.adapter.state = 'running';   // a background task's word began a turn
    return { ok: true };
  } });
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  await a.c.to(a.c.now() + STEP_MS);
  await until(() => a.moves.length, 'the move');
  await tick(30);
  assert.deepEqual([a.last(a.x.sid).state, a.last(a.x.sid).until, a.sent], ['armed', a.c.now() + KEEP_BUSY_MS, []], 'its line given up, or sent over the turn');
  a.x.adapter.state = 'idle';
  await a.c.to(a.c.now() + KEEP_BUSY_MS);
  await until(() => a.sent.length, 'its line');
  assert.deepEqual([a.moves, a.sent.map((m) => m.text), a.last(a.x.sid).why], [['opus', 'opus'], [wakeStepLine('fable', 'opus')], 'sent']);
  a.w.dispose();
});

await ok('a yes arms only what its sheet showed: the reset\'s sheet never a step (an offer that became one while it was open; a page from before steps), nor a step\'s sheet the reset\'s line', async () => {
  const PLAN = { type: 'usage.limits', status: 'rejected', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: 2_000_000 }] };
  const { w, x, one, last } = stepper();
  w.onEvent(x, { type: 'subagent.started', taskId: 't1', background: true });
  w.onEvent(x, PLAN);   // the reset's offer, its sheet opened ...
  w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });   // ... and a step meanwhile
  const r = w.arm(x.sid, 'once');
  assert.deepEqual([r.ok, r.code, last(x.sid).state], [false, 'changed', 'offered'], 'the reset\'s yes moved the model');
  assert.match(r.error, /changed while you were answering it, so nothing was armed/);
  assert.equal(w.arm(x.sid, 'once', 'opus').ok, true);
  const y = one('g');
  w.onEvent(y, { type: 'turn.ended', status: 'error', error: 'You\'ve hit your limit · resets 4pm' });
  assert.deepEqual([w.arm(y.sid, 'once', 'opus').code, last(y.sid).state], ['changed', 'offered'], 'the step\'s yes armed the reset\'s line');
  assert.equal(w.arm(y.sid, 'once').ok, true);
  // the command names it only as a short word
  const sid = 'a'.repeat(16);
  assert.deepEqual([validateCommand({ cmd: 'wake.arm', sid, to: 'opus' }).ok, validateCommand({ cmd: 'wake.arm', sid, to: 'o'.repeat(17) }).ok, validateCommand({ cmd: 'wake.arm', sid, to: 3 }).ok], [true, false, false]);
  w.dispose();
});

await ok('a move refused: no line, and the person is told; the person\'s line or a stop while it moves calls the line off', async () => {
  const a = stepper({ conf: { wake: { steps: { '': true } } }, setModel: async () => ({ ok: false, error: 'that model is not on this plan' }) });
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  await a.c.to(a.c.now() + STEP_MS);
  await until(() => a.last(a.x.sid).why, 'its end');
  assert.equal(a.last(a.x.sid).why, 'step-failed');
  assert.deepEqual(a.sent, []);
  assert.match(a.notices.join('\n'), /could not move this conversation to Opus \(that model is not on this plan\)/);
  a.w.dispose();
  for (const what of ['line', 'stop', 'cancel']) {
    let release = null;
    const b = stepper({ conf: { wake: { steps: { '': true } } }, setModel: async (s, m, { moves }) => { moves.push(m); await new Promise((r) => { release = r; }); return { ok: true }; } });
    b.w.onEvent(b.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    const fired = b.c.to(b.c.now() + STEP_MS);
    await until(() => release, 'the move under way');
    if (what === 'line') b.w.onEvent(b.x, { type: 'message.user', text: 'I am back' });
    if (what === 'stop') b.w.stopped(b.x.sid);
    if (what === 'cancel') assert.equal(b.w.cancel(b.x.sid), true);
    release();
    await fired; await tick(30);
    assert.deepEqual(b.sent, [], `a line went on after ${what}`);
    assert.deepEqual(b.moves, ['opus']);
    assert.deepEqual(b.w.status(null).entries, [], `left on its way after ${what}`);
    b.w.dispose();
  }
});

await ok('no step: a refusal naming a model the conversation is not on, the last rung, another tool, the plan\'s own limit, or no way to move', async () => {
  const cases = [
    { model: 'opus', error: OWN('Fable'), why: 'a model it is not on' },
    { model: 'haiku', error: OWN('Haiku'), why: 'the last rung' },
    { provider: 'codex', error: OWN('Fable'), why: 'another tool' },
    { error: 'You\'ve hit your limit · resets 4pm', why: 'the plan\'s own limit' },
    { withMoves: false, error: OWN('Fable'), why: 'no way to move' },
  ];
  for (const k of cases) {
    const a = stepper({ conf: { wake: { steps: { '': true } } }, ...(k.model ? { model: k.model } : {}), ...(k.provider ? { provider: k.provider } : {}), ...(k.withMoves === false ? { withMoves: false } : {}) });
    a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: k.error });
    const e = a.last(a.x.sid);
    assert.equal(e.state, 'offered', k.why);
    assert.ok(!('step' in e), `a step for ${k.why}`);
    a.w.dispose();
  }
  // the default model (none chosen): the refusal's word is taken
  const d = stepper({ model: null });
  d.w.onEvent(d.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  assert.deepEqual(d.last(d.x.sid).step, { from: 'fable', to: 'opus' });
  d.w.dispose();
});

await ok('its own line refused again counts as one of its own; the ladder goes down a rung each time and ends at Haiku', async () => {
  // (the reset's always on too: only the cap keeps the last offer from arming. A second reader)
  const a = stepper({ conf: { wake: { steps: { '': true }, always: { '': true } } } });
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
  await a.c.to(a.c.now() + STEP_MS);
  await until(() => a.sent.length === 1, 'the first line');
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Opus') });
  assert.deepEqual(a.last(a.x.sid).step, { from: 'opus', to: 'sonnet' });
  assert.equal(a.last(a.x.sid).state, 'armed');
  await a.c.to(a.c.now() + STEP_MS);
  await until(() => a.sent.length === 2, 'the second line');
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Sonnet') });
  await a.c.to(a.c.now() + STEP_MS);
  await until(() => a.sent.length === 3, 'the third line');
  assert.deepEqual(a.moves, ['opus', 'sonnet', 'haiku']);
  assert.deepEqual(a.sent.map((m) => m.text), [wakeStepLine('fable', 'opus'), wakeStepLine('opus', 'sonnet'), wakeStepLine('sonnet', 'haiku')]);
  // Haiku's own: nothing below it, and three of its own refused in a row: offered, not armed, the reset's always on
  a.w.onEvent(a.x, { type: 'turn.ended', status: 'error', error: OWN('Haiku') });
  assert.equal(a.last(a.x.sid).state, 'offered', 'armed past the cap');
  assert.ok(!('step' in a.last(a.x.sid)));
  a.w.dispose();
});

await ok('kept across a restart: a whole step goes on after it; one not whole is let go, never sent as the reset\'s line', async () => {
  const sid = (ch) => ch.repeat(16);
  const armed = {
    [sid('k')]: { until: 1_000_100, resetsAt: null, by: 'once', cwd: '/x', provider: 'claude', step: { from: 'fable', to: 'opus' } },
    [sid('l')]: { until: 1_000_100, resetsAt: null, by: 'once', cwd: '/x', provider: 'claude', step: { from: 'fable', to: 'sonnet' } },
    [sid('m')]: { until: 1_000_100, resetsAt: null, by: 'always', cwd: '/x', provider: 'claude', step: 'opus' },
    [sid('n')]: { until: 1_000_100, resetsAt: null, by: 'once', cwd: '/x', provider: 'claude' },
  };
  const a = stepper({ conf: { wake: { armed } } });
  for (const ch of ['k', 'l', 'm', 'n']) a.one(ch);
  a.w.init();
  const got = Object.fromEntries(a.w.status(null).entries.map((e) => [e.sid, e.step || null]));
  assert.deepEqual(got, { [sid('k')]: { from: 'fable', to: 'opus' }, [sid('n')]: null });
  // (and they go on: the step moved, then its line; the plain one its own. A second reader)
  await a.c.to(a.c.now() + KEEP_RESTART_MS + 1);
  await until(() => a.sent.length >= 2, 'their lines');
  await tick(30);
  assert.deepEqual(a.moves, ['opus']);
  assert.deepEqual(a.sent.map((m) => [m.sid, m.text]).sort(), [[sid('k'), wakeStepLine('fable', 'opus')], [sid('n'), WAKE_LINE]]);
  assert.deepEqual([wholeStep({ from: 'haiku', to: 'fable' }), wholeStep(null), wholeStep({ from: 'opus', to: 'sonnet' })], [null, null, { from: 'opus', to: 'sonnet' }]);
  a.w.dispose();
});

await ok('the plan\'s word first, then the turn\'s end naming one model: the offer becomes a step; a reset said later never moves one armed; one nobody takes lapses, never said as a reset', async () => {
  const PLAN = { type: 'usage.limits', status: 'rejected', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: 2_000_000 }] };
  {
    const { w, x, last } = stepper();
    w.onEvent(x, { type: 'subagent.started', taskId: 't1', background: true });
    w.onEvent(x, PLAN);
    assert.deepEqual([last(x.sid).state, last(x.sid).step], ['offered', undefined], 'the plan\'s word alone is the reset\'s offer');
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    assert.deepEqual([last(x.sid).state, last(x.sid).step], ['offered', { from: 'fable', to: 'opus' }], 'the turn\'s end named Fable\'s own limit, and the offer was not made a step');
    w.dispose();
  }
  {
    const { c, w, x, last } = stepper({ conf: { wake: { steps: { '': true } } } });
    w.onEvent(x, { type: 'subagent.started', taskId: 't1', background: true });
    w.onEvent(x, PLAN);
    assert.equal(last(x.sid).state, 'offered', 'the step\'s always armed the reset\'s offer');
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    assert.deepEqual([last(x.sid).state, last(x.sid).by, last(x.sid).until], ['armed', 'always', c.now() + STEP_MS], 'once a step, the step\'s always arms it');
    w.dispose();
  }
  {
    const { c, w, x, last, moves, sent } = stepper();
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    const r = w.arm(x.sid, 'once', 'opus');
    assert.equal(r.until, c.now() + STEP_MS);
    w.onEvent(x, { type: 'subagent.started', taskId: 't1', background: true });
    w.onEvent(x, PLAN);
    assert.deepEqual([last(x.sid).state, last(x.sid).resetsAt, last(x.sid).until], ['armed', 2_000_000, r.until], 'a reset said later moved the armed step to it');
    await c.to(r.until);
    await until(() => sent.length, 'its line, a few seconds on');
    assert.deepEqual([moves, sent.map((m) => m.text)], [['opus'], [wakeStepLine('fable', 'opus')]]);
    w.dispose();
  }
  {
    const { c, w, x, last, moves, sent } = stepper();
    w.onEvent(x, { type: 'turn.ended', status: 'error', error: OWN('Fable') });
    const at = last(x.sid).until;
    assert.equal(at, c.now() + KEEP_RETRY_MS, 'with no reset known, a quarter of an hour on');
    await c.to(at);
    assert.deepEqual([last(x.sid).state, last(x.sid).why], ['none', 'lapsed'], 'a step nobody took said as the plan\'s reset');
    assert.deepEqual([moves, sent], [[], []]);
    w.dispose();
  }
});

await ok('the real engine: Fable\'s own limit is offered as a step, and just this time moves the conversation to Opus, where its line goes on', async () => {
  const st2 = createStore(join(base, 'config-step'));
  st2.setConfig({ signIn: true });
  st2.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: 'repo', mode: 'auto' });
  const envS = { ...env, FAKE_CLAUDE_MODEL_LIMIT: 'fable' };
  delete envS.FAKE_CLAUDE_LIMIT_TURNS;
  const S2 = engineOn(st2, FAKE, envS);
  const sid = await S2.refusedOne();
  const offer = await until(() => S2.wakes(sid).find((e) => e.state === 'offered'), 'the offer');
  assert.deepEqual(offer.step, { from: 'fable', to: 'opus' });
  assert.match(S2.ended(sid)[1].error, /Fable limit/);
  const st = await S2.engine.handle({ cmd: 'wake.status', owner: A });
  assert.deepEqual([st.always, st.steps], [false, false]);
  assert.deepEqual(st.entries.map((e) => e.step), [{ from: 'fable', to: 'opus' }]);
  // (a page from before steps says yes with no model named: nothing is armed)
  assert.equal((await S2.engine.handle({ cmd: 'wake.arm', sid, owner: A })).code, 'changed');
  const r = await S2.engine.handle({ cmd: 'wake.arm', sid, to: 'opus', owner: A });
  assert.equal(r.ok, true, r.error);
  await S2.clock.to(r.until);
  await until(() => S2.autos().length, 'its line');
  assert.equal(S2.autos()[0].text, wakeStepLine('fable', 'opus'));
  assert.ok(S2.live.some((e) => e.type === 'model.changed' && e.sid === sid && e.model === 'opus'), 'the picker was not moved');
  await until(() => S2.ended(sid).length >= 3, 'its turn');
  assert.equal(S2.ended(sid)[2].status, 'success', 'its line was refused on Opus');
  // the step's own always, through the engine's command, for this account only
  const set = await S2.engine.handle({ cmd: 'wake.set', always: true, step: true, owner: A });
  assert.deepEqual([set.ok, set.always, set.steps], [true, false, true]);
  assert.deepEqual((await S2.engine.handle({ cmd: 'wake.status', owner: B })).steps, false, 'another account\'s always');
  await S2.engine.handle({ cmd: 'wake.set', always: false, owner: A });
  assert.deepEqual(st2.config().wake.steps, {});
  await S2.engine.handle({ cmd: 'session.stop', sid, owner: A });
  S2.engine.shutdown();
});

await ok('the real engine: a model the person picks while the step moves the conversation is heard as they ask for it, before Claude Code says it back: theirs is put back over the move, and no line goes', async () => {
  const st3 = createStore(join(base, 'config-step-pick'));
  st3.setConfig({ signIn: true });
  st3.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: 'repo', mode: 'auto' });
  const envS = { ...env, FAKE_CLAUDE_MODEL_LIMIT: 'fable' };
  delete envS.FAKE_CLAUDE_LIMIT_TURNS;
  const moves = [];
  let answer = null;   // the person's own pick: asked of Claude Code, which answers it only when the test lets it
  const S3 = engineOn(st3, FAKE, envS, {
    // the move: on its way until the person's pick has been asked of Claude Code, which says nothing back meanwhile,
    // so only the asking can tell the waker of it
    setModel: async (s, m) => {
      moves.push(m);
      if (moves.length > 1) return { ok: true };   // theirs, put back over the move
      const real = s.adapter.setModel;
      await new Promise((asked) => { s.adapter.setModel = (mm) => { asked(); return new Promise((r) => { answer = () => real(mm).then(r); }); }; });
      return { ok: true };
    },
  });
  const sid = await S3.refusedOne();
  await until(() => S3.wakes(sid).find((e) => e.state === 'offered'), 'the offer');
  const r = await S3.engine.handle({ cmd: 'wake.arm', sid, to: 'opus', owner: A });
  assert.equal(r.ok, true, r.error);
  await S3.clock.to(r.until);
  await until(() => moves.length, 'the move');
  const pick = S3.engine.handle({ cmd: 'session.setModel', sid, model: 'sonnet', owner: A });
  await until(() => S3.wakes(sid).some((e) => e.state === 'none' && e.why === 'picked'), 'called off by their pick');
  assert.deepEqual(moves, ['opus', 'sonnet'], 'theirs was not put back over the move');
  assert.deepEqual(S3.autos(), [], 'a line went over the model they chose');
  answer();
  assert.equal((await pick).ok, true);
  await S3.engine.handle({ cmd: 'session.stop', sid, owner: A });
  S3.engine.shutdown();
});

console.log('\nthe sheet and the terms:');

await ok('the sheet\'s words and its field in the terms say the same: one line, spending the plan, with the page closed, and how to call it off', () => {
  const legal = readFileSync(join(ROOT, 'legal.html'), 'utf8');
  const field = (/<li id="terms-wake">([\s\S]*?)<\/li>/.exec(legal) || [])[1] || '';
  assert.ok(field, 'no field in the terms for it');
  const view = readFileSync(join(ROOT, 'src', 'code', 'code-view.js'), 'utf8').replace(/'\s*\n\s*\+\s*'/g, '').replace(/\\'/g, "'");
  const plain = (t) => t.replace(/&quot;|"/g, '').toLowerCase();
  // the line itself, word for word, in both (and never keep going's, which goes further than either promises)
  const body = plain(WAKE_LINE.replace(/^\[after the limit\] /, ''));
  assert.ok(plain(field).includes(body), 'the terms do not quote the line it sends');
  assert.ok(plain(view).includes(body), 'the sheet does not quote the line it sends');
  assert.ok(!WAKE_LINE.includes('[keep going]') && WAKE_LINE !== GO_ON, 'labelled as keep going');
  assert.equal(WAKE_LINE, '[after the limit] The plan\'s limit has reset. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop.');
  for (const said of ['one line when the limit resets', 'spends your plan as it would if you wrote it', 'it works with this page closed',
    'until you choose ask me each time', 'a line of yours before the reset, stopping the conversation, or cancel calls it off', 'never turns on usage credits', 'switches rapid off and holds ultracode']) {
    assert.ok(plain(field).includes(said), 'the terms do not say: ' + said);
    assert.ok(plain(view).includes(said), 'the sheet does not say: ' + said);
  }
  assert.match(view, /kind: 'kode-wake', title: 'Go on by itself when the limit resets\?', note: WAKE_NOTE, always: 'always', once: 'just this time', cancel: 'no'/);
});

await ok('the step\'s sheet and its words in the terms: its own line word for word, one step down, never back by itself, how to call it off; the engine takes its own always', () => {
  const legal = readFileSync(join(ROOT, 'legal.html'), 'utf8');
  const field = (/<li id="terms-wake">([\s\S]*?)<\/li>/.exec(legal) || [])[1] || '';
  // (its note joins single-quoted and template parts)
  const view = readFileSync(join(ROOT, 'src', 'code', 'code-view.js'), 'utf8').replace(/[`']\s*\n\s*\+\s*[`']/g, '').replace(/\\'/g, "'");
  const plain = (t) => t.replace(/&quot;|"/g, '').toLowerCase();
  const tag = /^\[after the limit\] /;
  assert.ok(plain(view).includes(plain(wakeStepLine('${F}', '${T}').replace(tag, ''))), 'the sheet does not quote the line it sends');
  assert.ok(plain(field).includes(plain(wakeStepLine('fable', 'opus').replace(tag, ''))), 'the terms do not quote the line it sends');
  for (const said of ['one step down', 'as you would in the model picker (fable, then opus, then sonnet, then haiku)', 'a few seconds after the refusal',
    'it does not move the conversation back by itself', 'the model picker shows the model, and you move it',
    'a line of yours before it goes, choosing a model yourself, stopping the conversation, or cancel calls it off',
    'spends your plan as it would if you wrote it', 'it works with this page closed', 'until you choose ask me each time', 'never turns on usage credits', 'switches rapid off and holds ultracode']) {
    assert.ok(plain(field).includes(said), 'the terms do not say: ' + said);
    assert.ok(plain(view).includes(said), 'the sheet does not say: ' + said);
  }
  assert.ok(plain(field).includes('its always is kept apart from the one above'), 'the terms do not say its always is its own');
  assert.ok(plain(field).includes('ask me each time takes back both always answers'), 'the terms do not say ask me each time takes back both');
  assert.match(view, /kind: 'kode-wake-step', title: `Go on by itself on \$\{MODEL_WORD\[step\.to\]\}\?`, note: wakeStepNote\(step\), always: 'always', once: 'just this time', cancel: 'no'/);
  assert.deepEqual(validateCommand({ cmd: 'wake.set', always: true, step: true, owner: A }), { ok: true });
  assert.equal(validateCommand({ cmd: 'wake.set', always: true, step: 'yes' }).ok, false);
});

// THE PERSON'S STOP OF EVERY CODING SESSION (0.3.42): the y3k app's "Stop every coding session". Every line waiting
// for a reset is called off, armed or only offered, and the disk with it, so the engine that comes up after it sends
// none. "Always" stays the person's word.
await ok('(0.3.42) every coding session stopped by the person: each line waiting for a reset is called off, on disk too, and the next engine sends none; "always" stays', async () => {
  const c = clockOf(1_000_000);
  const sessions = new Map();
  const said = [], sent = [];
  let conf = { wake: { always: { '': true } } };
  const mk = () => createWaker({ now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, sessions, emit: (e) => said.push(e), config: () => conf,
    setConfig: (x) => { conf = { ...conf, wake: x }; }, ownerOf: (sid) => (sid[0] === 'b' ? 'HB' : null), send: async (x) => { sent.push(x.sid); } });
  const last = (sid) => said.filter((e) => e.type === 'wake.changed' && e.sid === sid).at(-1);
  const w = mk();
  const a = { sid: 'a'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  const b = { sid: 'b'.repeat(16), cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  for (const x of [a, b]) { sessions.set(x.sid, x); w.onEvent(x, { type: 'turn.ended', status: 'error', error: "You've hit your limit · resets 4pm" }); }
  assert.deepEqual([last(a.sid).state, last(b.sid).state], ['armed', 'offered'], 'one armed by "always", one only offered');
  assert.deepEqual(Object.keys(conf.wake.armed), [a.sid]);
  const before = JSON.parse(JSON.stringify(conf));   // the disk as a quit or an update leaves it
  assert.equal(w.stoppedAll(), 2);
  assert.deepEqual([last(a.sid).state, last(a.sid).why, last(b.sid).state, last(b.sid).why], ['none', 'stopped', 'none', 'stopped'], 'each said as its own stop says it');
  assert.deepEqual(conf.wake.armed, {}, 'the disk with it');
  assert.deepEqual(conf.wake.always, { '': true }, '"always" stays the person\'s word');
  assert.equal(w.stoppedAll(), 0, 'nothing left to call off');
  await c.to(c.now() + KEEP_RETRY_MS + KEEP_RESTART_MS + 1);
  await tick(30);
  assert.deepEqual(sent, [], 'no line from this engine');
  w.dispose();
  assert.equal(w.stoppedAll(), 0, 'a waker gone down does nothing');
  // the engine after it: nothing armed, nothing sent
  const w2 = mk();
  w2.init();
  await c.to(c.now() + KEEP_RESTART_MS + KEEP_RETRY_MS + 1);
  await tick(30);
  assert.deepEqual(sent, [], 'no line from the engine after it');
  w2.dispose();
  // a waker gone down does nothing, even with a line still armed
  conf = JSON.parse(JSON.stringify(before));
  const w0 = mk();
  w0.init(); w0.dispose();
  assert.equal(w0.stoppedAll(), 0, 'a waker gone down called a line off');
  assert.deepEqual(Object.keys(conf.wake.armed), [a.sid], 'or wrote the disk');
  // where the stop was a quit or an update's: the line armed goes on after it, as before
  conf = before;
  const w3 = mk();
  w3.init();
  await c.to(c.now() + KEEP_RESTART_MS + KEEP_RETRY_MS + 1);
  await until(() => sent.length === 1, 'the armed line after a quit');
  assert.deepEqual(sent, [a.sid]);
  w3.dispose();
});

clearTimeout(watchdog);
rmSync(base, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
process.exit(0);
