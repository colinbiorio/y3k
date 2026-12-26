// KODE, MORE OF WHAT THE PROVIDERS OFFER (slice 4, y3kode 0.3.25). Run: node test/kode-more.test.mjs
//
// Colin, 29 Nov 2026: "there's a couple other options that are available from the big ai providers that aren't
// available in y3k ... like you can't reset your limit in y3k, you can't select ultracode or rapid mode". And on
// 1 Dec: "let's just remind the coder about the orb, because at the end of the day, that's one of the biggest
// parts of y3k". The engine's half, against the stand-in `claude` (test/fakes/claude.mjs), which answers as
// Claude Code 2.1.332 does: rapid (fast mode) is the person's switch, its state as Claude Code reports it and a
// turn out of usage credits not counted as fast; ultracode read back; both held off before keep going's own
// lines; the person's lines stamped as typed by a person; usage credits in the limits; a workflow its own kind;
// 100 pictures a message; the orb remembered.
import { rowsOf } from './fakes/rows.mjs';
import assert from 'node:assert';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../y3k-code/store.mjs';
import { validateCommand } from '../y3k-code/protocol.mjs';
import { createEngine, ORB_REMINDER, VERSION } from '../y3k-code/engine.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';
import { claudeEnv, workflowAgents, WORKFLOW_AGENTS_ENV, creditsOf, taskKind, CAPS } from '../y3k-code/adapters/claude.mjs';
import { TOOL } from '../y3k-code/orb.mjs';
import { FREE_REIGN } from '../y3k-code/keep.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const base = mkdtempSync(join(tmpdir(), 'y3k-kode-more-'));
const none = join(base, 'not-installed');
const bins = { claude: FAKE, codex: none, gemini: none, opencode: none };
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// One conversation with the stand-in, its events, and every line the stand-in was sent.
async function room(name, extraEnv = {}, opts = {}) {
  const repo = realpathSync(mkdtempSync(join(base, name + '-')));
  writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
  const LOG = join(base, name + '.log');
  // a room set where this run was started is not the person's own: kode gives every conversation it starts one (0.3.28),
  // so these tests, run from inside one, would otherwise read it as set outside y3k
  const { CLAUDE_CODE_AUTO_COMPACT_WINDOW: _room, ...outer } = process.env;
  const env = { ...outer, CLAUDE_CONFIG_DIR: join(base, name + '-claude'), FAKE_CLAUDE_LOG: LOG, ...extraEnv };
  const engine = createEngine({ store: createStore(join(base, 'cfg-' + name)), consent: fixedConsent(true), env, bins, ...opts });
  const live = [];
  engine.subscribe((e) => { live.push(e); if (e.type === 'permission.request') engine.handle({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow' }); });
  assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
  const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto' });
  assert.equal(st.ok, true, st.error);
  const sent = () => rowsOf(LOG).filter((r) => r.kind === 'in').map((r) => r.msg);
  const until = async (fn, ms = 8000) => { for (let i = 0; i < ms / 20 && !fn(); i++) await tick(20); assert.ok(fn(), 'timed out waiting; last: ' + live.slice(-6).map((e) => e.type).join(', ')); };
  const mine = (type) => live.filter((e) => e.type === type && e.sid === st.sid);
  const cmd = (c) => engine.handle(c);
  const say = async (text, n) => { await cmd({ cmd: 'session.send', sid: st.sid, text }); await until(() => mine('turn.ended').length >= n); };
  const flagsSent = () => sent().filter((m) => m.type === 'control_request' && m.request?.subtype === 'apply_flag_settings').map((m) => m.request.settings);
  const users = () => sent().filter((m) => m.type === 'user');
  const textOf = (m) => (Array.isArray(m.message.content) ? m.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('') : String(m.message.content));
  return { engine, st, live, sent, until, mine, cmd, say, flagsSent, users, textOf, done: () => engine.shutdown() };
}
const state = (e) => [e.asked, e.state, e.why];

console.log('rapid (Claude Code\'s fast mode), the person\'s switch:');

await ok('off until the person asks; asked, Claude Code takes it from the next turn and says so; a turn that ran fast is marked; off again is said', async () => {
  const r = await room('rapid');
  await r.until(() => r.mine('fast.changed').length >= 1);
  assert.deepEqual(state(r.mine('fast.changed')[0]), [false, 'off', 'sdk_opt_in_required'], 'Claude Code\'s own word at the start: off until a session opts in');
  assert.deepEqual(r.flagsSent(), [], 'rapid was asked for by nobody');
  const a = await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true });
  assert.deepEqual([a.ok, a.asked], [true, true], JSON.stringify(a));
  assert.deepEqual(r.flagsSent(), [{ fastMode: true }]);
  await r.say('hello', 1);
  assert.deepEqual(state(r.mine('fast.changed').at(-1)), [true, 'on', null], 'what Claude Code said at the turn\'s end');
  assert.equal(r.mine('usage.turn').at(-1).fast, true, 'the turn that ran fast is not marked (the cost chip says billed from it)');
  const off = await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: false });
  assert.equal(off.ok, true);
  assert.deepEqual(r.flagsSent().at(-1), { fastMode: false });
  await r.say('plain again', 2);
  assert.deepEqual(state(r.mine('fast.changed').at(-1)), [false, 'off', 'sdk_opt_in_required']);
  assert.ok(!r.mine('usage.turn').at(-1).fast, 'a standard turn marked fast');
  const tail = await r.cmd({ cmd: 'audit.tail', n: 100 });
  assert.deepEqual(tail.entries.filter((x) => x.kind === 'fast.set').map((x) => x.on), [true, false], 'the switch is not in the audit');
  r.done();
});

await ok('usage credits off: asked, it does not take, and Claude Code says why; no turn is counted fast', async () => {
  const r = await room('rapid-refused', { FAKE_CLAUDE_FAST: 'refused' });
  await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true });
  await r.say('hello', 1);
  assert.deepEqual(state(r.mine('fast.changed').at(-1)), [true, 'off', 'extra_usage_disabled']);
  assert.ok(!r.mine('usage.turn').some((e) => e.fast), 'a turn that ran at standard speed counted as fast');
  r.done();
});

await ok('usage credits spent mid-way: the turn goes on at standard speed, its notice is said, and it is not counted fast though Claude Code still says on', async () => {
  const r = await room('rapid-spent', { FAKE_CLAUDE_FAST: 'nocredits' });
  await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true });
  await r.say('hello', 1);
  assert.ok(r.mine('notice').some((e) => e.code === 'fast' && /Out of usage credits/.test(e.text)), 'Claude Code\'s notice was not said');
  assert.deepEqual(state(r.mine('fast.changed').at(-1)), [true, 'off', 'out_of_credits']);
  assert.ok(!r.mine('usage.turn').some((e) => e.fast));
  r.done();
});

console.log('\nultracode:');

await ok('read back: off and available at the start; on when asked; unavailable and absent said as such', async () => {
  const r = await room('ultra');
  await r.until(() => r.mine('ultracode.changed').length >= 1);
  assert.deepEqual(r.mine('ultracode.changed')[0], { ...r.mine('ultracode.changed')[0], on: false, requested: false, available: true });
  const on = await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true });
  assert.deepEqual([on.ok, on.on, on.requested, on.available], [true, true, true, true], JSON.stringify(on));
  assert.deepEqual(r.flagsSent(), [{ ultracode: true }]);
  assert.equal(r.mine('ultracode.changed').at(-1).on, true);
  r.done();
  const u = await room('ultra-unavailable', { FAKE_CLAUDE_ULTRA: 'unavailable' });
  const no = await u.cmd({ cmd: 'session.setUltracode', sid: u.st.sid, on: true });
  assert.deepEqual([no.ok, no.on, no.requested, no.available], [true, false, true, false], 'asked for and not in effect is not said as on');
  u.done();
  const x = await room('ultra-absent', { FAKE_CLAUDE_ULTRA: 'absent' });
  const old = await x.cmd({ cmd: 'session.setUltracode', sid: x.st.sid, on: true });
  assert.deepEqual([old.ok, old.code], [false, 'no-ultracode']);
  assert.match(old.error, /claude update/);
  x.done();
});

await ok('the person\'s own lines are stamped as typed by a person, so "ultracode" in a prompt is their opt-in', async () => {
  const r = await room('origin');
  await r.say('ultracode: tidy the tests', 1);
  assert.deepEqual(r.users()[0].origin, { kind: 'human' });
  r.done();
});

await ok('a workflow is its own kind of card, and runs at most half the computer\'s gigabytes of agents at once', async () => {
  assert.equal(taskKind('local_workflow'), 'workflow');
  assert.deepEqual([4, 8, 16, 16, 2, 16].map((g, i) => workflowAgents([8, 16, 32, 64, 2, 0][i] * 2 ** 30)), [4, 8, 16, 16, 2, 16]);
  assert.equal(claudeEnv({}, { auth: 'subscription', totalMem: 8 * 2 ** 30 })[WORKFLOW_AGENTS_ENV], '4', 'this 8 GB Mac');
  assert.equal(claudeEnv({ [WORKFLOW_AGENTS_ENV]: '9' }, { auth: 'subscription', totalMem: 8 * 2 ** 30 })[WORKFLOW_AGENTS_ENV], '9', 'the person\'s own number');
  assert.ok(!(WORKFLOW_AGENTS_ENV in claudeEnv({}, { auth: 'subscription', totalMem: 64 * 2 ** 30 })), 'Claude Code\'s own sixteen');
  assert.deepEqual([CAPS.fast, CAPS.ultracode], [true, true]);
  const r = await room('workflow', {}, { totalMem: 8 * 2 ** 30 });
  await r.say('hello', 1);
  await r.say('run the workflow', 2);
  await r.until(() => r.mine('subagent.started').some((e) => e.kind === 'workflow'));
  const spawn = readFileSync(join(base, 'workflow.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.kind === 'spawn');
  assert.ok(spawn.envNames.includes(WORKFLOW_AGENTS_ENV), 'the cap did not reach Claude Code');
  r.done();
});

console.log('\nunder keep going:');

await ok('before keep going\'s own line, rapid goes off for good and ultracode is held off, each said; its line is not stamped; the person\'s next line gives ultracode back, and only ultracode', async () => {
  const clocks = { graceMs: 100, idleMs: 300, retryMs: 500, restartMs: 200, busyMs: 150 };
  const r = await room('keep', {}, { keep: clocks });
  await r.say('hello', 1);
  assert.equal((await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true })).ok, true);
  const before = r.flagsSent().length;
  assert.equal((await r.cmd({ cmd: 'keep.set', on: true, sid: r.st.sid })).ok, true);
  const autos = () => r.mine('message.user').filter((e) => e.auto === 'keep');
  await r.until(() => autos().length >= 1);
  assert.equal(autos()[0].text, FREE_REIGN);
  assert.deepEqual(r.flagsSent().slice(before), [{ fastMode: false }, { ultracode: false }], 'rapid and ultracode were not both switched off first');
  const lineSent = () => r.users().find((m) => r.textOf(m).startsWith(FREE_REIGN));
  await r.until(lineSent);   // (the page hears of it before Claude Code has read it)
  const keepLine = lineSent();
  assert.ok(keepLine && !keepLine.origin, 'keep going\'s line is stamped as typed by a person');
  const order = r.sent();
  const lineAt = order.findIndex((m) => m.type === 'user' && r.textOf(m).startsWith(FREE_REIGN));
  assert.ok(lineAt > order.findIndex((m) => m.request?.settings?.ultracode === false) && lineAt > order.findIndex((m) => m.request?.settings?.fastMode === false), 'the line went before the switches were off');
  assert.ok(r.mine('notice').some((e) => e.code === 'fast-off') && r.mine('notice').some((e) => e.code === 'ultracode-held'), 'the room is not told');
  await r.until(() => r.mine('turn.ended').length >= 2);
  await r.cmd({ cmd: 'keep.set', on: false });
  const mark = r.flagsSent().length;
  await r.say('I am back', 3);
  assert.deepEqual(r.flagsSent().slice(mark), [{ ultracode: true }], 'the person\'s line gave back something else, or not ultracode');
  const back = r.users().at(-1);
  assert.deepEqual(back.origin, { kind: 'human' });
  const tail = await r.cmd({ cmd: 'audit.tail', n: 200 });
  assert.ok(tail.entries.some((x) => x.kind === 'fast.set' && x.on === false && x.by === 'keep'));
  r.done();
});

// THE SAME HOLD BEFORE THE LINE THAT GOES ON AFTER A LIMIT (wake.mjs), said in its own words (9 Dec 2026: the room
// was told "keep going runs at standard speed" and "while keep going speaks for you" with keep going off).
await ok('before the line that goes on after a limit, rapid and ultracode are put down the same, and the room is told who is speaking', async () => {
  const r = await room('wake', { FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: '400' }, { wake: { graceMs: 100, retryMs: 500, busyMs: 150 } });
  await r.say('hello', 1);
  assert.equal((await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'wake.set', always: true })).ok, true);
  const before = r.flagsSent().length;
  await r.say('go on', 2);   // refused by the plan's limit: armed by itself, for the reset
  await r.until(() => r.mine('message.user').some((e) => e.auto === 'wake'));
  assert.deepEqual(r.flagsSent().slice(before), [{ fastMode: false }, { ultracode: false }], 'rapid and ultracode were not both switched off first');
  const said = (code) => r.mine('notice').find((e) => e.code === code)?.text || '';
  assert.match(said('fast-off'), /^Rapid is off: going on after the limit runs at standard speed, so nothing it does is billed/);
  assert.match(said('ultracode-held'), /^Ultracode is off while it goes on by itself after the limit, so no workflow runs/);
  assert.ok(!/keep going/.test(said('fast-off') + said('ultracode-held')), 'keep going is not on: it is not the one speaking');
  const tail = (await r.cmd({ cmd: 'audit.tail', n: 80 })).entries;
  assert.ok(tail.some((a) => a.kind === 'fast.set' && a.on === false && a.by === 'wake') && tail.some((a) => a.kind === 'ultracode.set' && a.on === false && a.by === 'wake'), 'written down as the wake\'s');
  r.done();
});

// THE PERSON'S LINE COMES FIRST (9 Dec 2026). Putting rapid and ultracode down takes a moment (here the fake takes
// 300 ms to answer a switch), and a line of the person's can land in it. It is the one answered: the line said for
// them does not go, ultracode is given back for their very line, and no more is put down for a line that is off.
await ok('the person speaks while ultracode is being put down for the wake: their line alone goes, with ultracode given back, and nothing is said of a hold already over', async () => {
  const r = await room('wake-spoke', { FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: '400', FAKE_CLAUDE_FLAG_MS: '300' }, { wake: { graceMs: 100, retryMs: 500, busyMs: 150 } });
  await r.say('hello', 1);
  assert.equal((await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'wake.set', always: true })).ok, true);
  const before = r.flagsSent().length;
  await r.say('go on', 2);   // refused by the plan's limit: armed for the reset
  await r.until(() => r.flagsSent().slice(before).some((f) => f.ultracode === false));   // the hold, on its way
  await r.say('I am back', 3);
  await tick(500);
  assert.deepEqual(r.flagsSent().slice(before), [{ ultracode: false }, { ultracode: true }], 'ultracode was not given back for the person\'s own line, or was put down again');
  assert.deepEqual(r.mine('message.user').map((e) => e.auto || 'person'), ['person', 'person', 'person'], 'the wake\'s line went as well as the person\'s');
  assert.ok(!r.mine('notice').some((e) => e.code === 'ultracode-held'), 'said of a hold that was already over');
  r.done();
});

await ok('the person speaks while rapid is being put down for the wake: nothing more is put down, and the wake\'s line does not go', async () => {
  const r = await room('wake-spoke-rapid', { FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: '400', FAKE_CLAUDE_FLAG_MS: '300' }, { wake: { graceMs: 100, retryMs: 500, busyMs: 150 } });
  await r.say('hello', 1);
  assert.equal((await r.cmd({ cmd: 'session.setFast', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true })).ok, true);
  assert.equal((await r.cmd({ cmd: 'wake.set', always: true })).ok, true);
  const before = r.flagsSent().length;
  await r.say('go on', 2);
  await r.until(() => r.flagsSent().slice(before).some((f) => f.fastMode === false));   // rapid, on its way down
  await r.say('I am back', 3);
  await tick(500);
  assert.deepEqual(r.flagsSent().slice(before), [{ fastMode: false }], 'ultracode was put down for a line that was already called off');
  assert.deepEqual(r.mine('message.user').map((e) => e.auto || 'person'), ['person', 'person', 'person']);
  r.done();
});

await ok('the person speaks while ultracode is being put down for keep going: keep going\'s line does not go, theirs does', async () => {
  const r = await room('keep-spoke', { FAKE_CLAUDE_FLAG_MS: '300' }, { keep: { graceMs: 100, idleMs: 300, retryMs: 500, restartMs: 200, busyMs: 150 } });
  await r.say('hello', 1);
  assert.equal((await r.cmd({ cmd: 'session.setUltracode', sid: r.st.sid, on: true })).ok, true);
  const before = r.flagsSent().length;
  assert.equal((await r.cmd({ cmd: 'keep.set', on: true, sid: r.st.sid })).ok, true);
  await r.until(() => r.flagsSent().slice(before).some((f) => f.ultracode === false));   // its hold, on its way
  await r.say('I am back', 2);
  assert.deepEqual(r.mine('message.user').map((e) => e.auto || 'person'), ['person', 'person'], 'keep going\'s line went as well, ahead of the person\'s');
  assert.deepEqual(r.flagsSent().slice(before), [{ ultracode: false }, { ultracode: true }]);
  await r.cmd({ cmd: 'keep.set', on: false });
  r.done();
});

console.log('\nthe plan\'s limits, and usage credits:');

await ok('usage credits as get_usage says them: on or off, why off, spent and cap, read only', async () => {
  const off = { extra_usage: { is_enabled: false, monthly_limit: 4000, used_credits: 0, currency: 'USD', disabled_reason: 'out_of_credits' },
    spend: { used: { amount_minor: 0, currency: 'USD', exponent: 2 }, limit: { amount_minor: 4000, currency: 'USD', exponent: 2 }, enabled: false, disabled_reason: 'out_of_credits' } };
  assert.deepEqual(creditsOf(off), { on: false, why: 'out_of_credits', used: 0, cap: 40, currency: 'USD' });
  assert.deepEqual(creditsOf({ extra_usage: { is_enabled: true, monthly_limit: 2500, used_credits: 1234 } }), { on: true, why: null, used: 12.34, cap: 25, currency: 'USD' });
  assert.equal(creditsOf({}), null);
  assert.equal(creditsOf(null), null);
  assert.deepEqual(creditsOf({ spend: { enabled: false, disabled_reason: '<b>x</b>' } }).why, 'bxb', 'a reason is a word, nothing else');
  const r = await room('credits', { FAKE_CLAUDE_CREDITS: 'off' });
  await r.until(() => r.mine('usage.limits').some((e) => e.credits));
  assert.deepEqual(r.mine('usage.limits').find((e) => e.credits).credits, { on: false, why: 'out_of_credits', used: 0, cap: 40, currency: 'USD' });
  assert.ok(!r.sent().some((m) => m.type === 'control_request' && !['initialize', 'get_usage', 'get_context_usage', 'get_settings'].includes(m.request?.subtype)), 'something was asked that changes the account');
  r.done();
});

await ok('refused by a plan whose included usage is spent: the refusal says usage credits would carry it', async () => {
  const r = await room('credits-required', { FAKE_CLAUDE_CREDITS: 'off', FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: '60000' });
  await r.say('hello', 1);
  await r.say('again', 2);
  const refusal = r.mine('usage.limits').find((e) => e.status === 'rejected');
  assert.ok(refusal, 'no refusal');
  assert.deepEqual(refusal.credits, { on: false, why: 'credits_required', required: true });
  assert.ok(refusal.windows.some((w) => w.kind === 'five_hour' && w.resetsAt > Date.now()), 'the refusal names no reset');
  r.done();
});

console.log('\npictures, and the orb:');

await ok('100 pictures a message: five go where four did, a hundred and one is refused in words', async () => {
  const r = await room('pictures');
  const pics = (n) => Array.from({ length: n }, () => ({ type: 'image', mediaType: 'image/png', data: PNG }));
  const five = await r.cmd({ cmd: 'session.send', sid: r.st.sid, text: 'five', attachments: pics(5) });
  assert.equal(five.ok, true, five.error);
  await r.until(() => r.mine('turn.ended').length >= 1);
  assert.equal(r.users().at(-1).message.content.filter((b) => b.type === 'image').length, 5);
  const many = await r.cmd({ cmd: 'session.send', sid: r.st.sid, text: 'many', attachments: pics(101) });
  assert.deepEqual([many.ok, many.error], [false, 'At most 100 images per message.']);
  r.done();
});

await ok('the orb remembered: its server says it is the coder\'s body; the first line carries a reminder, unseen in the room; a turn that moved the orb carries none after it; one that did not, again', async () => {
  assert.match(TOOL.description, /your body in y3k/);
  assert.match(TOOL.description, /colour, form and size/);
  assert.match(ORB_REMINDER, /^\n\n\(y3k: the orb beside this chat is your body here/);
  assert.ok(ORB_REMINDER.length < 260, 'the reminder is not short');
  // (the orb's tool goes to a coder only where the engine has a door for it, so only then the reminder)
  const r = await room('orb', {}, { door: () => 'http://127.0.0.1:9' });
  await r.say('hello', 1);
  assert.ok(r.textOf(r.users()[0]).endsWith(ORB_REMINDER), 'the first line went without it');
  assert.equal(r.mine('message.user')[0].text, 'hello', 'the room shows the reminder as the person\'s words');
  r.engine.orb.move(r.st.sid, 'color/gold/form/heart');
  await r.say('and now', 2);
  assert.ok(!r.textOf(r.users()[1]).includes('(y3k:'), 'reminded after a turn in which it moved');
  await r.say('and then', 3);
  assert.ok(r.textOf(r.users()[2]).endsWith(ORB_REMINDER), 'not reminded after a turn in which it did not move');
  // a slash command goes bare (8 Dec 2026): Claude Code sees no command with words after it; the reminder waits for the next line
  await r.say('/context', 4);
  assert.equal(r.textOf(r.users()[3]), '/context', 'a slash command carried the reminder');
  await r.say('and after', 5);
  assert.ok(r.textOf(r.users()[4]).endsWith(ORB_REMINDER), 'the reminder that waited is lost');
  r.done();
  const bare = await room('orb-none');
  await bare.say('hello', 1);
  assert.equal(bare.textOf(bare.users()[0]), 'hello', 'reminded of a tool it was never handed');
  bare.done();
});

await ok('the engine is 0.3.43 (rapid and ultracode came with 0.3.25)', () => {
  assert.equal(VERSION, '0.3.68');
});

console.log('\nthe terms, and the sheets:');

await ok('each sheet has its field in the terms, saying the same: rapid billed to usage credits and never the plan, ultracode spending the plan faster, both off under keep going', () => {
  const legal = readFileSync(join(ROOT, 'legal.html'), 'utf8');
  // (the sheets' words as one: the source writes each note as strings joined across lines)
  const view = readFileSync(join(ROOT, 'src', 'code', 'code-view.js'), 'utf8').replace(/[`']\s*\n\s*\+\s*[`']/g, '').replace(/\\'/g, "'");
  const field = (id) => (new RegExp(`<li id="${id}">([\\s\\S]*?)</li>`).exec(legal) || [])[1] || '';
  const rapid = field('terms-rapid'), ultra = field('terms-ultracode');
  assert.ok(rapid && ultra, 'a sheet with no field in the terms');
  for (const said of ['billed to your usage credits, never to the plan, even while the plan has usage left', 'claude.ai/settings/usage', 'the first rapid turn', 'keep going switches it off']) {
    assert.ok(rapid.toLowerCase().includes(said.toLowerCase()), 'the terms do not say: ' + said);
    assert.ok(view.toLowerCase().includes(said.toLowerCase()), 'the sheet does not say: ' + said);
  }
  for (const said of ['several times faster', 'keep going holds it off', 'your next message turns it back on']) {
    assert.ok(ultra.includes(said), 'the terms do not say: ' + said);
    assert.ok(view.includes(said), 'the sheet does not say: ' + said);
  }
  assert.match(rapid, /every time/, 'the terms let rapid be allowed always');
  assert.match(view, /kind: 'kode-rapid', title: `Switch rapid on for \$\{m\.name\}\?`, note: rapidNote\(m\), always: false/, 'rapid can be allowed always');
});

// THE ROOM (y3kode 0.3.28): how full a conversation gets before Claude Code makes room. Every step re-reads the whole
// conversation, and left alone Claude Code waits until a million-token window is nearly full.
console.log('\nthe room (how full a conversation gets before it makes room):');

await ok('a conversation is started with a room of 250,000 tokens unless the person chose another; 0 leaves it to Claude Code; one set outside y3k is left alone', async () => {
  // (what the fake Claude was started with, once it has written it down)
  const spawned = (name) => { const f = join(base, name + '.log'); return existsSync(f) ? rowsOf(f).find((x) => x.kind === 'spawn' && x.argv.includes('--permission-prompt-tool')) || null : null; };
  const spawnOf = async (r, name) => { await r.until(() => spawned(name)); return spawned(name); };
  // until the person chooses
  const a = await room('room-default');
  assert.equal((await spawnOf(a, 'room-default')).compactWindow, '250000');
  assert.deepEqual(a.engine.hello().compact, { window: 250000, own: null, choices: [200000, 250000, 300000, 500000], default: 250000 });
  // chosen in kode: refused when it is not a size Claude Code takes; kept, and said to every page, when it is
  for (const window of [50000, 99999, 1000001, 200000.5, -1]) assert.equal((await a.cmd({ cmd: 'compact.set', window })).code, 'invalid', String(window));
  assert.equal(validateCommand({ cmd: 'compact.set' }).ok, false, 'the size is said');
  assert.equal(validateCommand({ cmd: 'compact.set', window: '500000' }).ok, false, 'as a number');
  const set = await a.cmd({ cmd: 'compact.set', window: 500000 });
  assert.deepEqual([set.ok, set.window, set.own], [true, 500000, null]);
  assert.ok(a.live.some((e) => e.type === 'compact.changed' && e.window === 500000 && e.sid == null), 'said to every page, as no one conversation\'s');
  assert.equal(JSON.parse(readFileSync(join(base, 'cfg-room-default', 'config.json'), 'utf8')).compact.window, 500000);
  assert.equal(a.engine.hello().compact.window, 500000);
  assert.ok((await a.cmd({ cmd: 'audit.tail', n: 30 })).entries.some((x) => x.kind === 'compact.set' && x.window === 500000));
  a.done();
  // the next conversation is given what was chosen
  createStore(join(base, 'cfg-room-chosen')).setConfig({ compact: { window: 150000 } });   // (offered no more, 0.3.51, and still held)
  const b = await room('room-chosen');
  assert.equal((await spawnOf(b, 'room-chosen')).compactWindow, '150000');
  b.done();
  // 0: left to Claude Code, which is told nothing
  createStore(join(base, 'cfg-room-whole')).setConfig({ compact: { window: 0 } });
  const c = await room('room-whole');
  assert.equal((await spawnOf(c, 'room-whole')).compactWindow, null);
  assert.equal(c.engine.hello().compact.window, 0);
  c.done();
  // a size written into the file by hand that Claude Code would not take is not one: the room is the usual one, and said so
  for (const [i, bad] of [50000, -5, 1e21, '300000', null, 250000.5].entries()) {
    createStore(join(base, `cfg-room-bad${i}`)).setConfig({ compact: { window: bad } });
    const e = await room(`room-bad${i}`);
    assert.equal(e.engine.hello().compact.window, 250000, String(bad));
    assert.equal((await spawnOf(e, `room-bad${i}`)).compactWindow, '250000', String(bad));
    e.done();
  }
  // set outside y3k (the engine's own environment): left as it is, and said so
  const d = await room('room-theirs', { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '500000' });
  assert.equal((await spawnOf(d, 'room-theirs')).compactWindow, '500000');
  assert.equal(d.engine.hello().compact.own, '500000');
  // (what this Claude Code says of its models is kept in the room's own config when it comes. Wait for it: this is the
  // last room, and its folder is removed two lines down. Met once on a busy machine, 13 Dec 2026: the write landed after.
  // Met again 15 Dec: the engine's own provider.status (its catalog, no models) came first, so the wait was over before
  // the one that writes. Wait for that one: Claude Code's models.)
  await d.until(() => d.live.some((e) => e.type === 'provider.status' && e.provider === 'claude' && Array.isArray(e.models)));
  d.done();
});

// LIGHTER HELPERS, BY CHOICE (2026-12-10): the model a helper runs on when it names none. Setting it at all turns off
// Claude Code's own lighter moves for its built-in helpers, so nothing is set until the person chooses.
await ok('helpers: nothing set until the person chooses; a choice is kept, said to every page and given to the next conversation; one set outside y3k is left alone', async () => {
  const spawned = (name) => { const f = join(base, name + '.log'); return existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.kind === 'spawn' && x.argv.includes('--permission-prompt-tool')) || null : null; };
  const spawnOf = async (r, name) => { await r.until(() => spawned(name)); return spawned(name); };
  const a = await room('helpers-default');
  assert.equal((await spawnOf(a, 'helpers-default')).helperModel, null, 'left to Claude Code');
  assert.deepEqual(a.engine.hello().helpers, { model: null, own: null, choices: ['sonnet', 'haiku', 'opus', 'inherit'] });
  for (const model of ['claude-sonnet-5-5', 'SONNET', '', 'fast']) assert.equal((await a.cmd({ cmd: 'helpers.set', model })).code, 'invalid', model);
  assert.equal(validateCommand({ cmd: 'helpers.set', model: 3 }).ok, false, 'a name');
  const set = await a.cmd({ cmd: 'helpers.set', model: 'sonnet' });
  assert.deepEqual([set.ok, set.model, set.own], [true, 'sonnet', null]);
  assert.ok(a.live.some((e) => e.type === 'helpers.changed' && e.model === 'sonnet' && e.sid == null), 'said to every page');
  assert.equal(JSON.parse(readFileSync(join(base, 'cfg-helpers-default', 'config.json'), 'utf8')).helpers.model, 'sonnet');
  assert.ok((await a.cmd({ cmd: 'audit.tail', n: 30 })).entries.some((x) => x.kind === 'helpers.set' && x.model === 'sonnet'));
  const back = await a.cmd({ cmd: 'helpers.set' });
  assert.deepEqual([back.ok, back.model], [true, null], 'none: back to Claude Code');
  a.done();
  createStore(join(base, 'cfg-helpers-chosen')).setConfig({ helpers: { model: 'haiku' } });
  const b = await room('helpers-chosen');
  assert.equal((await spawnOf(b, 'helpers-chosen')).helperModel, 'haiku');
  b.done();
  createStore(join(base, 'cfg-helpers-bad')).setConfig({ helpers: { model: '--force' } });
  const c = await room('helpers-bad');
  assert.equal((await spawnOf(c, 'helpers-bad')).helperModel, null, 'a value written by hand that is not a choice is none');
  assert.equal(c.engine.hello().helpers.model, null);
  c.done();
  const d = await room('helpers-theirs', { CLAUDE_CODE_SUBAGENT_MODEL: 'opus' });
  assert.equal((await spawnOf(d, 'helpers-theirs')).helperModel, 'opus');
  assert.equal(d.engine.hello().helpers.own, 'opus');
  // (the last room of the file: its coder's first answer is kept in its folder, so wait for it before the folder goes)
  await d.until(() => d.live.some((e) => e.type === 'provider.status' && Array.isArray(e.models)));
  d.done();
});

rmSync(base, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
