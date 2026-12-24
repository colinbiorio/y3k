// THE SAFETY REVIEW BEFORE THE BETA (24 Dec 2026). Run:  node test/doors.test.mjs
//
// Wrong passwords, and what a live room is sent of what its presence reads. On a server of its own with made-up people,
// never the live site.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tally = (list) => list.reduce((m, x) => { m[x] = (m[x] || 0) + 1; return m; }, {});
const PW = 'a-made-up-password';

const data = mkdtempSync(join(tmpdir(), 'y3k-doors-')), LOG = join(data, 'prompts.log');
const port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const base = `http://127.0.0.1:${port}`;
let child;
async function boot() {
  child = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], { cwd: ROOT, stdio: 'ignore',
    env: { ...process.env, PORT: String(port), DATA_DIR: data, FAKE_BRAIN_SCRIPT: 'speak', FAKE_BRAIN_LOG: LOG, FOUNDER_PASSWORD: '', ANTHROPIC_API_KEY: '', RENDER: '' } });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`${base}/api/health`)).ok) return; } catch { /* booting */ } await sleep(100); }
}
const halt = async () => { if (child && child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } };
const post = (path, body, cookie, ip) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...(ip ? { 'x-forwarded-for': ip } : {}) }, body: JSON.stringify(body) });
const get = (path, cookie) => fetch(base + path, { headers: cookie ? { cookie } : {} });
const signup = async (u) => { const r = await post('/api/auth/signup', { email: `${u}@example.com`, username: u, password: PW, age17: true, terms: true }); assert.equal(r.status, 200, u); return r.headers.get('set-cookie').split(';')[0]; };
const login = (identifier, password, ip) => post('/api/auth/login', { identifier, password }, null, ip).then((r) => r.status);

try {
  await boot();
  const ann = await signup('ann'), bob = await signup('bob');

  console.log('wrong passwords:');
  await ok('sixty at once from one place: five are looked at', async () => {
    assert.deepEqual(tally(await Promise.all(Array.from({ length: 60 }, (_, i) => login('ann', `guess-${i}`, '203.0.113.5')))), { 401: 5, 429: 55 });
  });
  await ok('the email is not a second budget, and the right password does not open it there either', async () => {
    assert.equal(await login('ann@example.com', 'guess', '203.0.113.5'), 429);
    assert.equal(await login('ann', PW, '203.0.113.5'), 429);
  });
  await ok('the owner, somewhere else, comes in', async () => assert.equal(await login('ann', PW, '198.51.100.8'), 200));
  await ok('a slip or two, then the right one, and the count begins again', async () => {
    for (let round = 0; round < 3; round++) { for (let i = 0; i < 4; i++) assert.equal(await login('bob', 'slip', '198.51.100.9'), 401); assert.equal(await login('bob', PW, '198.51.100.9'), 200); }
  });
  await ok('many machines on one account are stopped together', async () => {
    const eve = await signup('eve'); assert.ok(eve);
    const all = []; for (let m = 0; m < 14; m++) all.push(...await Promise.all(Array.from({ length: 5 }, () => login('eve', 'guess', `192.0.2.${m + 1}`))));
    assert.deepEqual(tally(all), { 401: 60, 429: 10 });
  });
  await ok('one machine trying one password on many names is stopped', async () => {
    const all = []; for (let i = 0; i < 110; i++) all.push(await login(`nobody_${i}`, 'password1', '192.0.2.99'));
    assert.deepEqual(tally(all), { 401: 100, 429: 10 });
  });
  await ok('closing an account asks for the password five times, not for ever, and deletes nothing', async () => {
    const all = []; for (let i = 0; i < 7; i++) all.push((await post('/api/me/delete', { password: `guess-${i}` }, ann)).status);
    assert.deepEqual(tally(all), { 403: 5, 429: 2 });
    assert.equal((await post('/api/me/delete', { password: PW }, ann)).status, 429, 'nor with the right one until it is over');
    assert.equal((await get('/api/auth/me', ann).then((r) => r.json())).user.username, 'ann');
  });
  await ok('the accounts file is this program\'s alone', () => assert.equal(statSync(join(data, '.accounts.json')).mode & 0o077, 0));

  console.log('a live room:');
  const seen = [];
  await post('/api/live/ann/publish', { kind: 'start' }, ann);
  const watching = await get('/api/live/ann/events');
  (async () => { const dec = new TextDecoder(); try { for await (const c of watching.body) seen.push(dec.decode(c, { stream: true })); } catch { /* over */ } })();
  const heard = async (what) => { for (let i = 0; i < 40 && !seen.join('').includes(what); i++) await sleep(50); return seen.join(''); };
  await ok('it is told a letter or a shelf text is being read, and none of it', async () => {
    assert.equal((await post('/api/shelf', { title: 'A private thing', by: 'ann', text: 'KEPT-TEXT that ann gave her presence, whole, to keep on its shelf.' }, ann)).status, 200);
    for (const url of ['letters', 'shelf:1', 'shelf', ' Shelf:1']) {
      assert.equal((await post('/api/live/ann/publish', { kind: 'read', page: { url, title: 'A private thing', text: 'KEPT-TEXT of it' } }, ann)).status, 200);
      await post('/api/live/ann/publish', { kind: 'clip', text: 'KEPT-TEXT, a line of it' }, ann);
      assert.equal((await get(`/api/fetch/render?live=ann&url=${encodeURIComponent(url.trim())}`)).status, 403, url);
    }
    const all = await heard('something on its shelf');
    assert.match(all, /its letters/); assert.ok(!/KEPT-TEXT|A private thing/.test(all), all);
  });
  await ok('a page of the web is still read along with', async () => {
    await post('/api/live/ann/publish', { kind: 'read', page: { url: 'https://example.com/', title: 'Example', text: 'WEB-TEXT' } }, ann);
    await post('/api/live/ann/publish', { kind: 'clip', text: 'WEB-CLIP' }, ann);
    const all = await heard('WEB-CLIP'); assert.match(all, /WEB-TEXT/); assert.match(all, /WEB-CLIP/);
  });
  await post('/api/live/ann/publish', { kind: 'end' }, ann);

} finally { await halt(); rmSync(data, { recursive: true, force: true }); }

console.log(`\n${passed} checks passed.`);
process.exit(0);
