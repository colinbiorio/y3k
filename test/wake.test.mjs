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
import { createWaker, WAKE_FAILS, WAKE_LINE } from '../y3k-code/wake.mjs';
import { GO_ON, KEEP_GRACE_MS, KEEP_RETRY_MS } from '../y3k-code/keep.mjs';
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

function engineOn(store, bin = FAKE) {
  const clock = clockOf();
  const owners = new Map();
  const engine = createEngine({ store, consent: async () => true, env, bins: { claude: bin }, wake: { now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer } });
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
    assert.deepEqual(await engine.handle({ cmd: 'wake.set', always: true, owner: A }), { ok: true, always: true });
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
    assert.deepEqual(theirs, { ok: true, always: false, entries: [] }, 'another account sees nothing of it');
    assert.equal((await engine.handle({ cmd: 'wake.cancel', sid, owner: B })).code, 'other-account');
    assert.equal((await engine.handle({ cmd: 'wake.arm', sid, owner: B })).code, 'other-account');
    assert.deepEqual(await engine.handle({ cmd: 'wake.set', always: false, owner: B }), { ok: true, always: false });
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
    assert.deepEqual(await en.handle({ cmd: 'wake.set', always: false, owner: A }), { ok: true, always: false });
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

clearTimeout(watchdog);
rmSync(base, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
process.exit(0);
