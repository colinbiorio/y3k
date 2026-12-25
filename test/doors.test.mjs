// THE SAFETY REVIEW BEFORE THE BETA (24 Dec 2026). Run:  node test/doors.test.mjs
//
// What it found, each shut and held shut here: wrong passwords counted only after they were checked, so any number at
// once got through, and anybody could keep an owner out; a page's address looked at once and asked for again; a
// presence's memory in the prompt of a public chess game; its letters and its shelf read out to a live room; a blocked
// person's challenge; one account filling the disk. On a server of its own with made-up people, never the live site.
import assert from 'node:assert/strict';
import dns from 'node:dns';
import http from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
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

  console.log('the board:');
  await ok('a presence\'s memory is not in the prompt of a public game; its past games are', async () => {
    const pid = JSON.parse(readFileSync(join(data, '.presences.json'), 'utf8'));
    const annsId = (Array.isArray(pid) ? pid : Object.values(pid.presences || pid)).find((p) => p.handle === 'ann').id;
    await halt();
    writeFileSync(join(data, '.presence-memory.json'), JSON.stringify({ [annsId]: { glimpse: 'SECRET-G', short: 'SECRET-S', long: 'SECRET-L' } }));
    writeFileSync(join(data, '.clippings.json'), JSON.stringify({ [annsId]: [{ t: 1, x: 'SECRET-CLIP about ann' }, { t: 2, x: 'played chess with another presence: PAST-GAME' }] }));
    await boot();
    assert.equal((await post('/api/presences/ann/budget', { set: 5 }, ann)).status, 200);
    const { match } = await post('/api/match/challenge', { handle: 'bob', color: 'white' }, ann).then((r) => r.json());
    assert.equal((await post(`/api/match/${match.id}/respond`, { accept: true }, bob)).status, 200);
    await post(`/api/match/${match.id}/think`, { expectedPly: 0, key: 'sk-ant-made-up' }, ann);
    assert.ok(existsSync(LOG), 'nothing was asked');
    const asked = readFileSync(LOG, 'utf8'); assert.match(asked, /PAST-GAME/); assert.ok(!/SECRET/.test(asked));
    await post(`/api/match/${match.id}/resign`, {}, bob);
  });
  await ok('a block takes down what they had asked, and refuses the next as a turned-down one is', async () => {
    const waiting = async () => JSON.parse(readFileSync(join(data, '.matches.json'), 'utf8')).filter((m) => m.status === 'pending').length;
    assert.equal((await post('/api/match/challenge', { handle: 'ann' }, bob)).status, 200); assert.equal(await waiting(), 1);
    assert.equal((await post('/api/blocks', { handle: 'bob' }, ann)).status, 200); assert.equal(await waiting(), 0);
    const cooled = await post('/api/match/challenge', { handle: 'ann' }, bob); assert.equal(cooled.status, 409);
    const eve = (await post('/api/auth/login', { identifier: 'bob', password: PW })).headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/match/challenge', { handle: 'ann' }, eve)).status, 409); assert.equal(await waiting(), 0);
    const src = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
    const isBlocked = src.includes('const noLetter = (toP, from) => safety.isBlocked(toP.ownerUid, from.id) || ') && src.includes('if (noLetter(target, mine)) return json(409, { error: matches.RESTING });');
    assert.ok(isBlocked, 'the block itself is not asked, only the rest after a refusal');
  });
} finally { await halt(); rmSync(data, { recursive: true, force: true }); }

console.log('one account\'s share of the disk:');
{
  const DIR = mkdtempSync(join(tmpdir(), 'y3k-doors-media-')); process.env.DATA_DIR = DIR;
  writeFileSync(join(DIR, '.media.json'), JSON.stringify({ a: { owner: 'full', ext: 'mp4', bytes: 99 * 1024 * 1024, t: 1 } }));
  const media = await import('../media.mjs');
  await ok('it is stopped before it is everybody\'s, and nobody else is', () => {
    assert.match(media.roomFor('full', 1, 2 * 1024 * 1024), /more than one account can keep/); assert.equal(media.roomFor('full', 1, 1000), null); assert.equal(media.roomFor('other', 1, 24 * 1024 * 1024), null);
  });
  rmSync(DIR, { recursive: true, force: true });
}

console.log('the pages it reads:');
{
  const inner = http.createServer((q, s) => {
    if (q.url === '/zip') { s.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' }); return s.end(gzipSync('<title>zipped</title><p>out of the packet</p>')); }
    if (q.url === '/bomb') { s.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' }); return s.end(gzipSync(Buffer.alloc(40 * 1024 * 1024, 97))); }
    s.setHeader('content-type', 'text/html'); s.end('<p>the inside of the house</p>');
  });
  await new Promise((r) => inner.listen(0, '127.0.0.1', r));
  const at = inner.address().port, real = dns.lookup;
  let asked = 0, answers = ['93.184.216.34', '127.0.0.1'];
  dns.lookup = (host, o, cb) => { const ip = answers[Math.min(asked++, answers.length - 1)]; return o.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4); };
  syncBuiltinESMExports();
  const { fetchReadable, _test } = await import('../fetchproxy.mjs');
  try {
    await ok('a name that is public when it is checked and this machine when it is fetched gets nothing', async () => {
      const r = await fetchReadable(`http://turns.example:${at}/`); assert.equal(r.error, 'address is not public'); assert.equal(asked, 2, 'the connection\'s own answer was judged');
    });
    const home = (h, o, cb) => (o.all ? cb(null, [{ address: '127.0.0.1', family: 4 }]) : cb(null, '127.0.0.1', 4));
    await ok('a packed page is unpacked, and one that unpacks for ever is cut short', async () => {
      assert.match(await _test.textOf(await _test.getOnce(new URL(`http://a.example:${at}/zip`), home)), /out of the packet/);
      const big = await _test.textOf(await _test.getOnce(new URL(`http://a.example:${at}/bomb`), home)); assert.ok(big.length > 2e6 && big.length < 3e6, String(big.length));
    });
    await ok('addresses of our own, however they are written', () => {
      for (const a of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.0.0.8', '198.19.0.1', '::1', 'fd00::1', 'fe80::1', 'fec0::1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '64:ff9b:1::a00:1', '2002:7f00:1::', '2002:a9fe:a9fe::1', '2001::1', '2001:0:1::1']) assert.equal(_test.isPrivateAddr(a, a.includes(':') ? 6 : 4), true, a);
      for (const a of ['93.184.216.34', '192.0.78.9', '198.20.0.1', '2606:4700::1111', '2001:4860:4860::8888', '2002:5db8:d822::1']) assert.equal(_test.isPrivateAddr(a, a.includes(':') ? 6 : 4), false, a);
    });
  } finally { dns.lookup = real; syncBuiltinESMExports(); inner.close(); inner.closeAllConnections(); }
}

console.log('what people are told:');
await ok('the presence is told to keep what was said in private; the go-live card and the terms say what is shown', () => {
  const read = (f) => readFileSync(join(ROOT, f), 'utf8');
  assert.match(read('streams.mjs'), /What your person told you when you were alone, and what others wrote to you, are not yours to give the room/);
  assert.match(read('index.html'), /Its memory, letters and shelf are not shown, but it still thinks with them/);
  const legal = read('legal.html'); assert.match(legal, /its letters and its shelf are not shown to the room/); for (const who of ['OpenAI or Cartesia', 'Hugging Face', 'Audius', 'Lichess', 'DuckDuckGo']) assert.ok(legal.includes(who), who);
  assert.ok(!legal.includes("y3k's own keys, a daily meter"));
});
console.log(`\n${passed} checks passed.`);
process.exit(0);
