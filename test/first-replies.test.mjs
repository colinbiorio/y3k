// A new account's first ten replies on the site (first-replies.mjs): off unless its key is set, ten and no more, and
// never past the month's or the day's limit, whatever happens to a reply, the disk or the server.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFirstReplies, trimmed, REPLIES, MONTH_USD, DAY_USD, PRICE, OUT_MAX, IN_MAX, NEW_FOR_MS } from '../first-replies.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), KEY = 'sk-ant-first-replies-test';
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const dirs = []; const dir = () => { const d = mkdtempSync(join(tmpdir(), 'first-')); dirs.push(d); return d; };
const T = Date.UTC(2026, 11, 30, 12); let t = T; const now = () => t;
const who = (id, age = 0) => ({ id, createdAt: t - age });
const usual = { usage: { in: 4000, out: 60 }, said: true };

await ok('off with no key, a key of another kind, or no lasting disk to count on', () => {
  for (const o of [{ dir: dir() }, { key: 'sk-or-x', dir: dir() }, { key: KEY }]) { const f = createFirstReplies({ ...o, now }); assert.equal(f.on, false); assert.equal(f.left(who('a')), 0); assert.equal(f.take(who('a'), 100), null); }
});
await ok('ten for a new account, one at a time; none for a guest or an account past thirty days', () => {
  t = T; const f = createFirstReplies({ key: KEY, dir: dir(), now });
  assert.equal(f.left(null), 0); assert.equal(f.left(who('old', NEW_FOR_MS)), 0); assert.equal(f.left({ id: 'nodate' }), 0);
  for (let i = 0; i < REPLIES; i++) { assert.equal(f.left(who('a')), REPLIES - i); const r = f.take(who('a'), 15000); assert.ok(r); assert.equal(f.take(who('a'), 100), null, 'a second at once'); r.settle(usual); }
  assert.equal(f.left(who('a')), 0); assert.equal(f.take(who('a'), 100), null); assert.equal(f.left(who('b')), REPLIES);
});
await ok('a reply is paid for at its highest before it is asked, then at what it cost; one that never came is not one of the ten', () => {
  t = T; const f = createFirstReplies({ key: KEY, dir: dir(), now }), high = (15000 * PRICE.in + OUT_MAX * PRICE.out) / 1e6, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  let r = f.take(who('a'), 15000); near(f.spent.month, high); r.settle(usual); r.settle(usual); near(f.spent.month, (4000 * PRICE.in + 60 * PRICE.out) / 1e6);
  const was = f.spent.month; r = f.take(who('a'), 15000); r.settle({ refused: true }); near(f.spent.month, was); assert.equal(f.left(who('a')), REPLIES - 1);
  r = f.take(who('a'), 15000); r.settle({}); near(f.spent.month, was + high); assert.equal(f.left(who('a')), REPLIES - 1, 'cut off: it may have cost, so the highest stands');
  assert.equal(f.take(who('a'), IN_MAX + 1), null);
});
await ok('any number of accounts: never past the day, never past the month; a new month begins again', () => {
  t = Date.UTC(2027, 0, 1, 12); const f = createFirstReplies({ key: KEY, dir: dir(), now }); let n = 0, most = 0;
  for (let d = 0; d < 9; d++, t += 86400000) { for (let i = 0; ; i++) { const r = f.take(who(`d${d}-${i}`), IN_MAX); if (!r) break; n += 1; assert.ok(f.spent.day <= DAY_USD && f.spent.month <= MONTH_USD); r.settle({}); } most = Math.max(most, f.spent.month); }
  assert.ok(n > 500 && most > MONTH_USD * 0.99 && most <= MONTH_USD, `${n} ${most}`); assert.equal(f.left(who('late')), 0);
  t = Date.UTC(2027, 1, 1); assert.equal(f.left(who('feb')), REPLIES); assert.equal(f.spent.month, 0);
});
await ok('it remembers across a restart, a reply under way included; a count it cannot read or write turns it off', () => {
  t = T; const d = dir(); let f = createFirstReplies({ key: KEY, dir: d, now }); f.take(who('a'), 15000); const was = f.spent.month;
  f = createFirstReplies({ key: KEY, dir: d, now }); assert.equal(f.left(who('a')), REPLIES - 1); assert.equal(f.spent.month, was);
  chmodSync(d, 0o500); assert.equal(f.take(who('b'), 100), null); assert.equal(f.spent.month, was); chmodSync(d, 0o700);
  const e = console.error; console.error = () => {}; try { for (const bad of ['{', '{}', '[]', '{"month":"2026-12","usd":null,"day":"2026-12-30","dayUsd":0,"used":{}}']) { writeFileSync(join(d, '.first-replies.json'), bad); f = createFirstReplies({ key: KEY, dir: d, now }); assert.equal(f.on, false, bad); assert.equal(f.left(who('c')), 0); assert.equal(readFileSync(join(d, '.first-replies.json'), 'utf8'), bad); } } finally { console.error = e; }
});
await ok('only the last few lines go, each held to a length', () => {
  const m = trimmed([...Array(30)].map((_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(5000) }))); assert.ok(m.length <= 8 && m[0].role === 'user' && m.every((x) => x.content.length <= 1500));
  assert.deepEqual(trimmed([{ role: 'system', content: 'a' }, { role: 'user', content: [{}] }, null]), []);
});

// --- on a server -------------------------------------------------------------
const freePort = () => new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function site(env) {
  const port = await freePort(), DATA = dir(), LOG = join(DATA, 'asked.log'), B = `http://127.0.0.1:${port}`;
  const p = spawn(process.execPath, ['--import', './test/fakes/first-upstream.mjs', 'server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: DATA, FOUNDER_PASSWORD: '', RENDER: '', FIRST_LOG: LOG, ...env }, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  const post = (path, body, cookie = '') => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie, origin: B }, body: JSON.stringify(body) });
  const r = await post('/api/auth/signup', { email: 'wren@example.com', username: 'wren', password: 'a-long-password-1', age17: true, terms: true });
  const cookie = r.headers.get('set-cookie').split(';')[0], get = (path, c = cookie) => fetch(B + path, { headers: { cookie: c } }).then((x) => x.json());
  const mine = (await get('/api/presences/mine').catch(() => null));
  return { post, cookie, get, mine, LOG, B, asked: () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []), stop: () => new Promise((d) => { p.once('exit', d); p.kill(); }) };
}
const turn = (more = {}) => ({ messages: [{ role: 'user', content: 'hello there' }], presence: 'wren', first: true, ...more });

await ok('a server without the variable offers none and asks nobody, with an old ANTHROPIC_API_KEY set too', async () => {
  const s = await site({ FIRST_REPLIES_KEY: '', ANTHROPIC_API_KEY: KEY });
  try { assert.ok(!('first' in await s.get('/api/health'))); const r = await (await s.post('/api/brain/stream', turn(), s.cookie)).json(); assert.equal(r.available, false); assert.equal(s.asked().length, 0); } finally { await s.stop(); }
});
await ok('a server with it: the person\'s own lines, ten times, on its key and its model, with no picture, no thinking and a capped answer', async () => {
  const s = await site({ FIRST_REPLIES_KEY: KEY });
  try {
    assert.equal((await s.get('/api/health')).first, REPLIES); assert.ok(!('first' in await s.get('/api/health', '')));
    for (const [name, b, c] of [['not asked for', turn({ first: undefined }), s.cookie], ['a guest', turn(), ''], ['an opening', turn({ opening: true }), s.cookie], ['a page', turn({ browse: true, page: { text: 'x' } }), s.cookie], ['someone else\'s presence', turn({ presence: 'nobody' }), s.cookie]]) assert.equal((await (await s.post('/api/brain/stream', b, c)).json()).available, false, name);
    assert.equal((await (await s.post('/api/brain', turn(), s.cookie)).json()).available, false, 'the other route has none'); assert.equal(s.asked().length, 0);
    writeFileSync(s.LOG + '.down', ''); assert.match(await (await s.post('/api/brain/stream', turn(), s.cookie)).text(), /event: error/); rmSync(s.LOG + '.down'); assert.equal((await s.get('/api/health')).first, REPLIES, 'refused: not one of the ten');
    for (let i = 1; i <= REPLIES; i++) { const t = await (await s.post('/api/brain/stream', turn({ image: 'aGk=', model: 'claude-opus-4-8' }), s.cookie)).text(); assert.match(t, /Hello, you\./); assert.match(t, new RegExp(`"first":${REPLIES - i}[,}]`)); }
    assert.equal((await (await s.post('/api/brain/stream', turn(), s.cookie)).json()).available, false); assert.ok(!('first' in await s.get('/api/health')));
    const a = s.asked(); assert.equal(a.length, REPLIES + 1);
    for (const x of a) { assert.equal(x.key, KEY); assert.equal(x.body.model, 'claude-haiku-5-5'); assert.equal(x.body.max_tokens, OUT_MAX); assert.ok(!x.body.thinking && !JSON.stringify(x.body.messages).includes('aGk=')); assert.ok(JSON.stringify(x.body).length < IN_MAX); }
    assert.ok(!JSON.stringify(await s.get('/api/health')).includes(KEY)); console.log(`      (${JSON.stringify(a[1].body).length} characters a turn)`);
  } finally { await s.stop(); }
});
await ok('the page: offered with nothing chosen, used only after a yes that says who answers, and never what makes a presence act by itself', () => {
  const b = readFileSync(join(ROOT, 'src/brain.js'), 'utf8'), m = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  assert.match(b, /export const canLive = \(\) => !!getBrainConfig\(\)\?\.key \|\| ownHere\(\);/);
  assert.match(b, /localStorage\.getItem\(FIRST_YES\) === String\(here\(\)\.id\)/); assert.match(b, /if \(byFirst\) body\.first = true;/); assert.equal(b.match(/body\.first = /g).length, 1);
  assert.match(m, /What you say goes to Claude, made by Anthropic\./); assert.match(readFileSync(join(ROOT, 'legal.html'), 'utf8'), /id="terms-first"/);
});
for (const d of dirs) rmSync(d, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
