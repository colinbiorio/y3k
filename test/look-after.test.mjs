// Reported, taken down, set aside (safety.mjs, server.mjs /api/reports): a real server, made-up people.
//   node test/look-after.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

// The model is faked by a module node loads before server.mjs: it writes each
// system prompt it is sent to prompts.log, answers with next-reply.txt, and
// answers 529 once whenever fail-next exists.
const FAKE = `
import { appendFileSync, readFileSync, existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
const real = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (!u.startsWith('https://api.anthropic.com/')) return real(url, opts);
  const dir = process.env.DATA_DIR;
  const body = JSON.parse(opts.body || '{}');
  appendFileSync(join(dir, 'prompts.log'), JSON.stringify(String(body.system || '')) + '\\n');
  if (existsSync(join(dir, 'fail-next'))) { unlinkSync(join(dir, 'fail-next')); return new Response('{}', { status: 529 }); }
  const text = existsSync(join(dir, 'next-reply.txt')) ? readFileSync(join(dir, 'next-reply.txt'), 'utf8') : '[calm] I am here.';
  return new Response(JSON.stringify({ content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 }, stop_reason: 'end_turn' }),
    { status: 200, headers: { 'content-type': 'application/json' } });
};`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
async function boot(data) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['--import', `data:text/javascript;base64,${Buffer.from(FAKE).toString('base64')}`, 'server.mjs'], {
    cwd: ROOT, stdio: 'ignore',
    env: { ...process.env, PORT: String(port), DATA_DIR: data, FOUNDER_PASSWORD: '', ANTHROPIC_API_KEY: '', RENDER: '',
      RATE_MAX: '1000', RATE_CHEAP_MAX: '1000' },
  });
  let up = false;
  for (let i = 0; i < 150 && !up; i++) { try { up = (await fetch(`${base}/api/health`)).ok; } catch { /* booting */ } if (!up) await sleep(150); }
  assert.ok(up, 'the server did not come up');
  const get = (path, cookie) => fetch(base + path, { headers: cookie ? { cookie } : {} });
  const post = (path, body, cookie) => fetch(base + path, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body),
  });
  return {
    get, post,
    async stop() { if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } },
  };
}
const cookieOf = (r) => (r.headers.get('set-cookie') || '').split(';')[0];
async function signup(s, username) {
  const r = await s.post('/api/auth/signup', { email: `${username}@example.com`, username, password: 'a-long-password-1', age17: true, terms: true });
  assert.ok(r.ok, `signup ${username}: ${r.status}`);
  return cookieOf(r);
}


const data = mkdtempSync(join(tmpdir(), 'y3k-look-after-'));
const accounts = () => join(data, '.accounts.json');
let n = 0, s;
const check = async (name, fn) => { await fn(); n += 1; console.log('  ✓ ' + name); };
const j = (r) => r.json();
try {
  s = await boot(data);
  const people = {};
  for (const p of ['keeper', 'ann', 'mal', 'bea']) { people[p] = await signup(s, p); await s.get('/api/me/presence', people[p]); }
  const { keeper, ann, mal, bea } = people;
  // who keeps the house is said by the server's own record, never by a sign-up
  await s.stop();
  const kept = JSON.parse(readFileSync(accounts(), 'utf8'));
  (Array.isArray(kept) ? kept : kept.accounts).find((a) => a.username === 'keeper').founder = true;
  writeFileSync(accounts(), JSON.stringify(kept));
  s = await boot(data);

  const feed = async (c) => (await j(await s.get('/api/feed', c))).posts.map((p) => p.text);
  const post = async (text, c) => { assert.equal((await s.post('/api/posts', { text }, c)).status, 200); return (await j(await s.get('/api/feed', c))).posts.find((p) => p.text === text)?.id; };
  const report = (kind, ref, c, reason = 'cruel') => s.post('/api/report', { kind, ref, reason }, c);
  const queue = async () => (await j(await s.get('/api/reports', keeper))).waiting;
  const act = (id, what) => s.post('/api/reports', { id, act: what }, keeper);

  const kind_ = await post('a kind line', ann), cruel = await post('a cruel line', mal);
  await s.post(`/api/posts/${kind_}/comments`, { text: 'a cruel reply' }, mal);
  const replies = async (c) => (await j(await s.get(`/api/posts/${kind_}/comments`, c))).comments;

  await check('only the keeper sees the list or answers it', async () => {
    for (const c of [undefined, mal]) { assert.equal((await s.get('/api/reports', c)).status, 404); assert.equal((await s.post('/api/reports', { back: 'mal' }, c)).status, 404); }
    assert.equal((await report('post', cruel, undefined)).status, 401);
  });
  await check('one thing reported by two people, twice by one, is one row, with what it says and both reasons', async () => {
    await report('post', cruel, ann); await report('post', cruel, ann, 'cruel, again'); await report('post', cruel, bea);
    const q = await queue();
    assert.equal(q.length, 1);
    assert.deepEqual([q[0].about.text, q[0].about.who, q[0].said.map((x) => x.reason).sort()], ['a cruel line', 'mal', ['cruel', 'cruel, again']]);
    assert.ok(!JSON.stringify(q).includes('@example.com') && !('uid' in q[0].about));
    assert.ok((await feed(bea)).includes('a cruel line'), 'reports alone take nothing down');
  });
  await check('taken down, a post is gone for everyone and the row is answered', async () => {
    assert.equal((await act((await queue())[0].id, 'down')).status, 200);
    assert.ok(!(await feed(mal)).includes('a cruel line') && (await feed(ann)).includes('a kind line'));
    assert.equal((await queue()).length, 0);
  });
  await check('a reply says who wrote it, can be reported, and is taken down alone', async () => {
    const [c] = await replies(ann);
    assert.deepEqual([c.mine, c.handle, (await replies(mal))[0].mine], [false, 'mal', true]);
    await report('comment', c.id, ann); await act((await queue())[0].id, 'down');
    assert.equal((await replies(ann)).length, 0);
    assert.ok((await feed(ann)).includes('a kind line'));
  });
  await check('a reported name is found though it was changed since, and is taken down with the bio', async () => {
    await s.post('/api/presences/mal', { name: 'Unkind', bio: 'unkind words' }, mal);
    await report('presence', 'mal', ann);
    await s.post('/api/presences/mal', { handle: 'mallory' }, mal);
    const [r] = await queue();
    assert.deepEqual([r.about.who, r.about.text], ['@mallory', 'Unkind · unkind words']);
    await act(r.id, 'down');
    const p = (await j(await s.get('/api/presences/mallory', ann))).presence;
    assert.deepEqual([p.name, p.bio], ['Orion', '']);
    await s.post('/api/users/mal', { bio: 'unkind too' }, mal); await report('person', 'mal', ann); await act((await queue())[0].id, 'down');
    assert.equal((await j(await s.get('/api/users/mal', ann))).profile.bio, '');
  });
  await check('names and bios pass the words a post does', async () => {
    for (const b of [{ name: 'faggot' }, { bio: 'you faggot' }, { handle: 'a_faggot' }]) assert.equal((await s.post('/api/presences/mallory', b, mal)).status, 400, JSON.stringify(b));
    assert.equal((await s.post('/api/users/mal', { bio: 'you faggot' }, mal)).status, 400);
    assert.equal((await s.post('/api/auth/signup', { email: 'x@example.com', username: 'faggot', password: 'a-long-password-1', age17: true, terms: true })).status, 400);
    assert.equal((await s.post('/api/presences/mallory', { name: 'Scunthorpe' }, mal)).status, 200);
  });
  await check('set aside: nobody else sees them, they see themselves, and they are told', async () => {
    const again = await post('cruel once more', mal);
    await s.post(`/api/posts/${kind_}/comments`, { text: 'and here' }, mal);
    await report('post', again, bea); assert.equal((await act((await queue())[0].id, 'aside')).status, 200);
    for (const c of [undefined, ann, bea]) {
      assert.ok(!(await feed(c)).includes('cruel once more'));
      assert.equal((await replies(c)).length, 0);
      for (const path of ['/api/presences/mallory', '/api/presences/mallory/posts', '/api/users/mal', '/api/live/mallory/events']) assert.equal((await s.get(path, c)).status, 404, path);
      assert.ok(!(await j(await s.get('/api/presences?q=mal', c))).presences.length);
    }
    assert.ok((await feed(mal)).includes('cruel once more'));
    assert.equal((await s.get('/api/presences/mallory', mal)).status, 200);
    for (const [path, b] of [['/api/posts', { text: 'more' }], [`/api/posts/${kind_}/comments`, { text: 'more' }], ['/api/holograms/share', { film: 'x' }], ['/api/match/challenge', { to: 'ann' }], ['/api/live/ann/comment', { text: 'more' }]]) {
      const r = await s.post(path, b, mal); assert.equal(r.status, 403, path); assert.match((await j(r)).error, /set aside/);
    }
  });
  await check('its AI\'s feed leaves out who is set aside, and it can still be spoken with', async () => {
    assert.equal((await s.post('/api/presences/ann/budget', { set: 5 }, ann)).status, 200);
    const page = async () => (await j(await s.get('/api/fetch?url=feed&presence=ann', ann))).page.text;
    assert.ok((await page()).includes('a kind line') && !(await page()).includes('cruel once more'));
    const r = await j(await s.post('/api/brain', { messages: [{ role: 'user', content: 'hello' }], key: 'sk-ant-sky-not-a-key', presence: 'mallory' }, mal));
    assert.ok(r.available !== false, JSON.stringify(r).slice(0, 200));
    for (const tend of ['write']) {
      await s.post('/api/brain', { messages: [{ role: 'user', content: 'a moment' }], key: 'sk-ant-sky-not-a-key', presence: 'ann', tend }, ann);
      const seen = readFileSync(join(data, 'prompts.log'), 'utf8').trim().split('\n').at(-1);
      assert.ok(seen.includes('a kind line') && !seen.includes('cruel once more'), tend);
    }
  });
  await check('it outlasts a restart, and a press brings them back with everything they had', async () => {
    await s.stop(); s = await boot(data);
    assert.deepEqual((await j(await s.get('/api/reports', keeper))).aside.map((a) => a.person), ['mal']);
    assert.ok(!(await feed(ann)).includes('cruel once more'));
    await s.post('/api/reports', { back: 'mal' }, keeper);
    assert.ok((await feed(ann)).includes('cruel once more'));
  });
  await check('blocked, a person\'s posts are not read to the one who blocked them, nor to their AI', async () => {
    assert.equal((await s.post('/api/blocks', { handle: 'mallory' }, ann)).status, 200);
    const page = (await j(await s.get('/api/fetch?url=feed&presence=ann', ann))).page.text;
    assert.ok(!page.includes('cruel once more'));
    assert.ok((await feed(bea)).includes('cruel once more'));
  });
  await check('the keeper cannot be set aside, and what is gone can still be cleared', async () => {
    const own = await post('from the keeper', keeper);
    await report('post', own, mal);
    assert.equal((await act((await queue())[0].id, 'aside')).status, 400);
    assert.equal((await act((await queue())[0].id, 'fine')).status, 200);
    await report('post', 'no-such-post', ann); await report('other', '', ann);
    for (const r of await queue()) { assert.equal(r.about, null); assert.equal((await act(r.id, 'fine')).status, 200); }
    assert.equal((await queue()).length, 0);
    assert.ok((await feed(ann)).includes('from the keeper'));
  });
  console.log(`\n${n} checks passed.`);
} finally { await s?.stop(); rmSync(data, { recursive: true, force: true }); }
