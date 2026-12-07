// THE ROOM'S TURN ON YOUR OWN SIGN-IN, THROUGH THE SITE (server.mjs /api/brain/stream, own-relay.mjs). Run:
// node test/room-turn.test.mjs
//
// Colin, 6 Dec 2026: "add a model dropdown from the orb screen, also making sure that the model name at the top is
// accurate (it says fable now, but i'm using opus 5.5) -- and effort level with ultracode as an option should be
// available from the orb screen too". One site, one account, one page of theirs answering as y3kode would: the model
// that answered comes back on the turn's done event, for the name under the wordmark to say.
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(15); } };
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });

// the site, as test/life-brain.test.mjs boots it: its own data folder, a brain only a key could reach (none is sent here)
const DATA = mkdtempSync(join(tmpdir(), 'y3k-room-turn-'));
const port = await freePort();
const BASE = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
  cwd: ROOT, stdio: 'ignore',
  env: { ...process.env, PORT: String(port), DATA_DIR: DATA, FOUNDER_PASSWORD: 'room-' + Math.random().toString(36).slice(2),
    FAKE_BRAIN_SCRIPT: 'speak', RENDER: '', CODE_ROLLOUT: '', MODEL: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' },
});
// the server dies with this script, however it ends
const kill = () => { try { if (child.exitCode === null) child.kill('SIGTERM'); } catch { /* gone */ } };
process.on('exit', kill);
const watchdog = setTimeout(() => { kill(); console.error('room-turn: timed out'); process.exit(1); }, 120000);
for (let i = 0; i < 100; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await sleep(120); }

const post = (path, body, cookie) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const cookieOf = (r) => (r.headers.get('set-cookie') || '').split(';')[0];
async function signup(username) {
  const r = await post('/api/auth/signup', { email: `${username}@example.com`, username, password: 'a-long-password-1', age17: true, terms: true });
  assert.ok(r.ok, `signup ${username}: ${r.status}`);
  return cookieOf(r);
}
// GET /api/own-brain held open for the account, as src/own-brain.js holds it: every job kept, each answered by the test
async function page(cookie) {
  const ac = new AbortController();
  const events = [];
  const as = await fetch(`${BASE}/api/auth/me`, { headers: { cookie } }).then((r) => r.json()).then((j) => j.user?.id);
  const r = await fetch(`${BASE}/api/own-brain?provider=claude&as=${encodeURIComponent(as)}`, { headers: { cookie }, signal: ac.signal });
  assert.equal(r.status, 200, 'the stream was refused');
  (async () => {
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const ev = /^event: (.+)$/m.exec(block)?.[1];
          const data = /^data: (.+)$/m.exec(block)?.[1];
          if (ev) events.push({ ev, data: data ? JSON.parse(data) : null });
        }
      }
    } catch { /* closed */ }
  })();
  assert.ok(await until(() => events.some((e) => e.ev === 'ready')), 'the page was never told it is ready');
  const jobs = () => events.filter((e) => e.ev === 'job').map((e) => e.data);
  return {
    close: () => ac.abort(),
    // ask for a turn, answer the job it hands this page (each answer in `replies`, in turn), → { jobs, res }
    async turn(ask, ...replies) {
      const n = jobs().length;
      const pending = ask();
      const seen = [];
      for (const reply of replies) {
        const job = await until(() => jobs()[n + seen.length]);
        assert.ok(job, 'no job reached the page');
        seen.push(job);
        await post(`/api/own-brain/${job.id}`, reply, cookie);
      }
      return { jobs: seen, res: await pending };
    },
  };
}
const doneOf = (text) => { const d = /event: done\ndata: (.+)/.exec(text)?.[1]; return d ? JSON.parse(d) : null; };
const hi = [{ role: 'user', content: 'which model are you on?' }];

try {
  const wren = await signup('wren');
  const mine = await page(wren);
  const stream = (body = {}) => () => post('/api/brain/stream', { messages: hi, ...body }, wren).then((r) => r.text());
  const said = (extra = {}) => ({ ok: true, text: '[calm] I am here.', usage: { in: 10, out: 5 }, ...extra });

  console.log('the model that answered:');

  await ok('the done event names the model the page says answered, as y3kode names it (0.3.27)', async () => {
    const { res } = await mine.turn(stream(), said({ model: 'claude-opus-5-5', speed: { out: 5, genMs: 400, model: 'claude-opus-5-5' } }));
    const done = doneOf(res);
    assert.ok(done, res.slice(0, 300));
    assert.equal(done.model, 'claude-opus-5-5');
    assert.equal(done.speech, 'I am here.');
  });

  await ok('a name that is not a model\'s is dropped; an engine before 0.3.27 names it only in its speed line', async () => {
    for (const model of ['--model x', 'two words', '<b>', 'x'.repeat(81)]) {
      const done = doneOf((await mine.turn(stream(), said({ model }))).res);
      assert.ok(done && !('model' in done), `${model.slice(0, 12)}: ${JSON.stringify(done)}`);
    }
    const done = doneOf((await mine.turn(stream(), said({ speed: { out: 5, genMs: 400, model: 'claude-fable-5-2' } }))).res);
    assert.ok(!('model' in done));
    assert.equal(done.speed.model, 'claude-fable-5-2', 'the speed line no longer names it');
  });

  await ok('a turn that took the wordless rescue names the rescue\'s model, the one whose words were said', async () => {
    const { jobs, res } = await mine.turn(stream(), { ok: true, text: '[calm]', usage: { in: 10, out: 5 }, model: 'claude-fable-5-2' },
      said({ model: 'claude-sonnet-5-5' }));
    assert.equal(jobs.length, 2, 'no rescue was asked');
    assert.equal(doneOf(res).model, 'claude-sonnet-5-5');
  });

  mine.close();
} finally {
  clearTimeout(watchdog);
  kill();
  await until(() => child.exitCode !== null, 5000);
  rmSync(DATA, { recursive: true, force: true });
}

console.log(`\n${passed} checks passed.`);
