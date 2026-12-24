// A TURN ON A KEY STOPS WHEN ITS PAGE GOES AWAY (7 Dec 2026, the review of the
// hands). Since 6 Dec a beat of the komputer is let go when the person speaks
// over it (src/tend.js heard) or runs past its limit, and the page stops
// waiting for it. /api/brain's key branch never noticed: the provider's call
// ran on to its end, the beat was drawn from the presence's budget as if it
// had been heard, and it kept the one-beat-at-a-time lock, so the beats after
// it came back 'busy'. Only the own-plan branch let go. Now both do: on a key
// the provider's call stops (server.mjs callSignal), the beat draws only the
// floor a beat on a key always draws, and the lock is let go at once.
// A server is booted on the scripted brain (test/fakes/brain-scripted.mjs),
// which holds each answer a moment and lets go when its caller does.
//
// …AND A CALL THAT HAD ALREADY COME BACK IS STILL COUNTED (the same review's
// second look). A first call that comes back whole and wordless is asked
// again with thinking off (the wordless rescue). On a key that second call
// stops when the page goes, by throwing, and the throw took the first call
// with it: nothing on their ledger for a call that was paid for, and on the
// stream what the first reply kept was dropped. Now the first call is
// recorded on both routes, and the stream keeps what it kept.
// Run: node test/beat-gone.test.mjs
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { THOUGHT_AWAY, WORDLESS } from './fakes/brain-scripted.mjs';   // a turn answered without a word the first time

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(20); } };

const DATA = mkdtempSync(join(tmpdir(), 'y3k-beat-gone-'));
const LOG = join(DATA, 'brain.log');
const HOLD_MS = 1500;   // how long the scripted brain thinks before it answers
const port = await freePort();
const BASE = `http://127.0.0.1:${port}`;
let errs = '';
const child = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
  cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'],
  env: { ...process.env, PORT: String(port), DATA_DIR: DATA, FAKE_BRAIN_SCRIPT: 'speak', FAKE_BRAIN_DELAY_MS: String(HOLD_MS), FAKE_BRAIN_LOG: LOG,
    RENDER: '', CODE_ROLLOUT: '', MODEL: '', FOUNDER_PASSWORD: 'gone-' + Math.random().toString(36).slice(2), RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' },
});
child.stderr.on('data', (d) => { errs += d; });
// the server dies with this script, however it ends
const watchdog = setTimeout(() => { child.kill('SIGKILL'); console.error('beat-gone: timed out'); process.exit(1); }, 90000);
process.on('exit', () => { try { child.kill('SIGKILL'); } catch { /* gone */ } });
for (let i = 0; i < 100; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await sleep(120); }

const post = (path, body, cookie, signal) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body), signal });
const get = (path, cookie) => fetch(BASE + path, { headers: cookie ? { cookie } : {} });
const calls = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean) : []);

try {
  const r = await post('/api/auth/signup', { email: 'wren@example.com', username: 'wren', password: 'a-long-password-1', age17: true, terms: true });
  assert.ok(r.ok, 'signup ' + r.status);
  const wren = (r.headers.get('set-cookie') || '').split(';')[0];
  await post('/api/presences/wren/budget', { set: 5 }, wren);
  const spent = async () => Math.round((await get('/api/presences/wren/budget', wren).then((x) => x.json())).budget.spent * 1e6);
  const requests = async () => (await get('/api/usage', wren).then((x) => x.json())).usage.byModel.reduce((n, m) => n + (m.requests || 0), 0);
  const KEY = { key: 'sk-ant-gone-test', provider: 'anthropic' };
  const beat = { messages: [{ role: 'user', content: '(An autonomous moment, your own time.)' }], presence: 'wren', tend: 'auto', ...KEY };

  console.log('a beat on a key, let go by its page:');

  await ok('the provider stops, the beat draws only the floor, and the next beat is not refused as busy', async () => {
    const ac = new AbortController();
    const pending = post('/api/brain', beat, wren, ac.signal).catch((e) => e);
    assert.ok(await until(() => calls().length === 1), 'the beat never reached the provider');
    ac.abort();   // the person spoke over it (tend.js heard), or it ran past its limit
    await pending;
    assert.ok(await until(async () => (await spent()) === 200, HOLD_MS - 300), `the beat let go was not drawn just the floor (spent ${await spent()} millionths)`);
    const next = await post('/api/brain', beat, wren).then((x) => x.json());
    assert.equal(next.available, true, 'the next beat was refused: ' + JSON.stringify(next));
    // the one let go never finished: it is not on their ledger, and drew nothing more
    assert.equal(await requests(), 1, 'the beat let go ran on to its end and was put on their ledger');
    assert.ok((await spent()) > 200);
    assert.equal(calls().length, 2);
  });

  await ok('a conversation turn on a key stops the same way when its page goes away', async () => {
    const before = { spent: await spent(), requests: await requests(), calls: calls().length };
    const ac = new AbortController();
    const pending = post('/api/brain', { messages: [{ role: 'user', content: 'hello there' }], presence: 'wren', ...KEY }, wren, ac.signal).catch((e) => e);
    assert.ok(await until(() => calls().length === before.calls + 1), 'the turn never reached the provider');
    ac.abort();   // the tab closed mid-turn
    await pending;
    await sleep(HOLD_MS + 300);   // past when it would have answered
    assert.equal(await requests(), before.requests, 'a turn nobody waited for ran on to its end');
    assert.equal(await spent(), before.spent, 'a conversation turn drew the presence\'s budget');
    assert.equal(calls().length, before.calls + 1, 'it was asked again (the wordless rescue) after its page went away');
  });

  console.log('\na first call that came back wordless, and its rescue let go:');

  const ledger = async () => (await get('/api/usage', wren).then((x) => x.json())).usage.lifetime;
  const journalLines = async () => (await get('/api/memorygraph/wren', wren).then((x) => x.json())).nodes.map((n) => n.text);
  const asked = () => calls().map((l) => JSON.parse(l)).map((c) => `${c.kind}${c.stream ? ' (stream)' : ''}`);
  const KEPT = { short: 'the tide table is pinned by the door', line: 'I kept the tide table, and said nothing.' };   // what WORDLESS.reply keeps

  await ok('on the stream: the first call is on their ledger with its own tokens, and what it kept is kept', async () => {
    const before = { ledger: await ledger(), calls: calls().length };
    assert.ok(!(await journalLines()).includes(KEPT.line));
    const ac = new AbortController();
    const res = await post('/api/brain/stream', { messages: [{ role: 'user', content: `What do the tides do tonight? ${THOUGHT_AWAY}` }], presence: 'wren', ...KEY }, wren, ac.signal);
    assert.equal(res.status, 200);
    const stream = res.text().catch(() => '');   // read until the page goes
    assert.ok(await until(() => calls().length === before.calls + 2), 'the rescue never reached the provider');
    assert.deepEqual(asked().slice(-2), ['wordless (stream)', 'chat']);
    ac.abort();   // the tab closed while the rescue was thinking
    await stream;
    // before the rescue could have answered: it was let go, and the first call was recorded all the same
    assert.ok(await until(async () => (await ledger()).requests === before.ledger.requests + 1, HOLD_MS - 300), 'the first call, paid for, never reached their ledger');
    const after = await ledger();
    assert.deepEqual([after.in - before.ledger.in, after.out - before.ledger.out], [WORDLESS.usage.in, WORDLESS.usage.out], 'not the first call\'s own tokens');
    // nobody is left to ask the turn again, so what the first reply kept is kept here
    assert.ok((await journalLines()).includes(KEPT.line), 'the journal line the first reply kept was lost');
    const b = await post('/api/brain', beat, wren).then((x) => x.json());
    assert.equal(b.memory?.short, KEPT.short, 'the memory the first reply kept was lost');
  });

  await ok('not streaming: let go during the retry, the first call is on their ledger all the same', async () => {
    const before = { ledger: await ledger(), calls: calls().length };
    const ac = new AbortController();
    const pending = post('/api/brain', { messages: [{ role: 'user', content: `And tomorrow? ${THOUGHT_AWAY}` }], presence: 'wren', ...KEY }, wren, ac.signal).catch((e) => e);
    assert.ok(await until(() => calls().length === before.calls + 2), 'the retry never reached the provider');
    assert.deepEqual(asked().slice(-2), ['wordless', 'chat']);
    ac.abort();   // the tab closed while the retry was thinking
    await pending;
    assert.ok(await until(async () => (await ledger()).requests === before.ledger.requests + 1, HOLD_MS - 300), 'the first call, paid for, never reached their ledger');
    const after = await ledger();
    assert.deepEqual([after.in - before.ledger.in, after.out - before.ledger.out], [WORDLESS.usage.in, WORDLESS.usage.out], 'not the first call\'s own tokens');
    await sleep(HOLD_MS + 300);   // past when the retry would have answered
    assert.deepEqual([(await ledger()).requests, calls().length], [before.ledger.requests + 1, before.calls + 2], 'the retry ran on to its end, or the turn was asked again');
  });

  await ok('a retry that runs out of time keeps the first call on their ledger too (chatWithRescue, the key branch)', async () => {
    // (8 Dec 2026, the review of the hands: only a retry let go by its page kept it; one past the call's
    // own limit threw a TimeoutError, the route said 'timeout', and the paid first call was lost)
    const src = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
    const fn = (name) => { const a = src.indexOf(name); assert.ok(a >= 0, name); let i = src.indexOf('{', src.indexOf(')', a)), d = 0; for (let j = i; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) return src.slice(a, j + 1); } return ''; };
    const thrownOut = new Function(`return ${fn('const thrownOut = (err) =>').replace(/^const thrownOut = /, '')}`)();
    const waitStands = new Function(`return ${/\nconst waitStands = (.+);\n/.exec(src)[1]}`)();
    const chatWithRescue = new Function('thrownOut', 'waitStands', 'saysNotMe', `return ${fn('async function chatWithRescue(')}`)(thrownOut, waitStands, () => false);
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });
    let n = 0;
    const p = { chat: async () => { n += 1; if (n === 1) return { ok: true, speech: '', usage: { in: 7, out: 900 } }; throw timeout; } };
    const out = await chatWithRescue(p, 'k', 'm', [], null, false, {});
    assert.deepEqual([out.ok, out.status, out.usage], [false, 'timeout', { in: 7, out: 900 }]);
    // anything else is still thrown on
    n = 0;
    const odd = { chat: async () => { n += 1; if (n === 1) return { ok: true, speech: '', usage: { in: 1, out: 1 } }; throw new RangeError('odd'); } };
    await assert.rejects(chatWithRescue(odd, 'k', 'm', [], null, false, {}), RangeError);
    // and the route puts a failed call's usage on the ledger
    assert.match(src, /if \(!out\.ok\) \{\n\s+\/\/ a first call that came back before its retry ran out of time was paid for \(chatWithRescue\)\n\s+if \(user && out\.usage\) apiUsage\.record\(user\.id,/);
  });

  await ok('nothing was taken for a failure: no 500, no stack', () => {
    assert.ok(!/AbortError|internal error|\n\s+at /.test(errs), errs.slice(0, 600));
  });
} finally {
  clearTimeout(watchdog);
  if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); }
  rmSync(DATA, { recursive: true, force: true });
}

console.log(`\n${passed} passed`);
