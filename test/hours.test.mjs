// HOURS WITH THE TAB CLOSED (hours.mjs, y3k-code/hours.mjs): a real server, the
// computer's half as y3kode runs it, and a stand-in for the thinking.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { createHours as siteHours, allowed, PER_DAY, GAP_MS } from '../hours.mjs';
import { createHours, events } from '../y3k-code/hours.mjs';
import { validateCommand } from '../y3k-code/protocol.mjs';
import { describe } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = mkdtempSync(join(tmpdir(), 'y3k-hours-'));
let n = 0, child = null;
const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
process.on('exit', () => { child?.kill('SIGKILL'); rmSync(DATA, { recursive: true, force: true }); });
const dog = setTimeout(() => { console.error('hours: timed out'); process.exit(1); }, 90000);

await ok('the site gives six a day, two hours apart, none while a page is open, each begun once', () => {
  let t = Date.UTC(2026, 0, 5, 0, 5);
  const h = siteHours({ file: join(DATA, 'a.json'), now: () => t });
  assert.equal(h.next('u').why, 'off');
  const key = h.turnOn('u');
  assert.equal(h.owner(key), 'u'); assert.equal(h.owner(key.slice(0, -1) + (key.endsWith('A') ? 'B' : 'A')), null); assert.equal(h.owner('y3kh_'), null);
  assert.equal(h.next('u', { pageOpen: true }).why, 'page');
  let given = 0, looked = 0;
  for (let i = 0; i < 24 * 4 - 1; i++) { const r = h.next('u'); if (r.go) { given++; if (r.tend === 'reflect') looked++; assert.ok(h.take('u')); assert.ok(!h.take('u')); } t += 15 * 60000; }
  assert.equal(given, PER_DAY); assert.equal(looked, 2);
  t += 60 * 60000; assert.ok(h.next('u').go, 'a new day'); assert.equal(h.next('u').why, 'gap'); assert.ok(GAP_MS >= 7200000);
  h.used('u', { in: 5000, out: 200 }); assert.equal(h.status('u').tokens, 5200);
  assert.ok(!readFileSync(join(DATA, 'a.json'), 'utf8').includes(key.slice(5)), 'the key itself is on the disk');
  const second = h.turnOn('u'); assert.equal(h.owner(key), null); assert.equal(h.status('u').today, 1, 'off and on again began the day again');
  const other = h.turnOn('v'); h.forget('v'); assert.equal(h.owner(other), null); assert.ok(!readFileSync(join(DATA, 'a.json'), 'utf8').includes('"v"')); assert.equal(h.owner(second), 'u', 'someone else was forgotten with them');
  h.turnOff('u'); assert.equal(h.owner(second), null); assert.equal(siteHours({ file: join(DATA, 'a.json') }).status('u').on, false);
});
await ok('the key opens four doors', () => {
  const id = 'a'.repeat(32);
  for (const [m, p] of [['POST', '/api/hours/next'], ['GET', '/api/own-brain'], ['POST', `/api/own-brain/${id}`], ['POST', '/api/brain']]) assert.ok(allowed(m, p));
  for (const [m, p] of [['GET', '/api/hours'], ['POST', '/api/hours'], ['POST', '/api/brain/stream'], ['POST', '/api/posts'], ['GET', '/api/auth/me'], ['POST', `/api/own-brain/${id}/part`], ['POST', '/api/brain/']]) assert.ok(!allowed(m, p), m + p);
});
await ok('a stream is read in whatever pieces it comes', async () => {
  const src = 'event: ready\ndata: {}\n\n: ping\n\nevent: job\ndata: {"a":"é"}\n\n', bytes = new TextEncoder().encode(src), got = [];
  for await (const e of events((async function* () { for (const b of bytes) yield Uint8Array.of(b); })())) got.push(e);
  assert.deepEqual(got, [{ type: 'ready', data: '{}' }, { type: 'job', data: '{"a":"é"}' }]);
  await assert.rejects(async () => { for await (const e of events((async function* () { yield new TextEncoder().encode('x'.repeat(50)); })(), 20)) void e; });
});

const port = await new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const BASE = `http://127.0.0.1:${port}`;
child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: DATA, RENDER: '', MODEL: '', FOUNDER_PASSWORD: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' } });
for (let i = 0; i < 100; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 120)); }
const call = (path, body, headers = {}) => fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
const up = await call('/api/auth/signup', { email: 'wren@example.com', username: 'wren', password: 'a-long-password-1', age17: true, terms: true });
const cookie = (up.headers.get('set-cookie') || '').split(';')[0];

let conf = { ownBrain: { claude: true } }, secrets = {}, clock = Date.now(), asked = [], yes = true, jobs = [];
const store = { config: () => conf, setConfig: (p) => { conf = { ...conf, ...p }; }, secrets: () => secrets, setSecret: (k, v) => { if (v) secrets[k] = v; else delete secrets[k]; } };
const REPLY = '[calm orb] <<post: hello everyone from the empty house>> <<journal: The kettle was still warm.>> <<tell: The red one on the sill opened.>> I looked round once, and sat.';
const mine = createHours({ store, now: () => clock, sites: [BASE], ask: async (k, d) => { asked.push(describe(k, d)); return yes; }, think: async (j) => { jobs.push(j); return { ok: true, text: REPLY, usage: { in: 5000, out: 90 } }; } });

await ok('the site turns nothing on without their agreement, and the terms say what it is', async () => {
  const no = await call('/api/hours', { on: true }, { cookie }); assert.equal(no.status, 403); assert.ok((await no.json()).needsAgreement);
  assert.equal((await call('/api/hours', null, { cookie }).then((r) => r.json())).on, false);
  const read = (f) => readFileSync(join(ROOT, f), 'utf8'), terms = read('legal.html').split('id="terms-hours"')[1].split('</li>')[0], page = read('src/settings.js');
  for (const w of [/at most six in a day/, /at least two hours apart/, /posts nothing and sends no letter/, /counts toward your plan's limits/]) assert.match(terms, w);
  assert.equal(PER_DAY, 6); assert.match(page, /HOURS_A_DAY = 6;/); assert.match(page, /terms: 'terms-hours'/);
  assert.ok(page.indexOf("kind: 'hours-closed'") < page.indexOf("site({ on: true, agreed: true })"));
});
await ok('on needs a yes on this computer, and a site it knows', async () => {
  const { token } = await call('/api/hours', { on: true, agreed: true }, { cookie }).then((r) => r.json());
  assert.ok(!(await mine.set({ token, site: 'https://elsewhere.example' })).ok); assert.equal(asked.length, 0);
  yes = false; assert.equal((await mine.set({ token, site: BASE })).code, 'declined'); assert.deepEqual(secrets, {}); assert.equal(await mine.tick(), null);
  yes = true; assert.ok((await mine.set({ token, site: BASE })).ok); assert.equal(secrets.hours, token); assert.ok(!JSON.stringify(conf).includes(token));
  assert.match(asked[1], /up to 6 times a day/);
  assert.ok(validateCommand({ cmd: 'hours.set', token, site: BASE }).ok); assert.ok(!validateCommand({ cmd: 'hours.set', token, site: BASE, more: 1 }).ok);
});
await ok('a moment is thought here, kept there, and nothing of it is posted', async () => {
  const r = await mine.tick();
  assert.deepEqual(r, { ok: true, code: null });
  assert.equal(jobs.length, 1); assert.match(jobs[0].system, /AND THE ROOM IS CLOSED/); assert.match(jobs[0].prompt, /An autonomous moment/);
  const feed = await call('/api/feed').then((x) => x.json()); assert.ok(!JSON.stringify(feed).includes('empty house'));
  assert.ok(readFileSync(join(DATA, '.journal.json'), 'utf8').includes('kettle was still warm'));
  const s = await call('/api/hours', null, { cookie }).then((x) => x.json());
  assert.equal(s.today, 1); assert.equal(s.tokens, 5090); assert.ok(!('token' in s));
  // the line it left waits for its person alone, until they have had it
  assert.match(jobs[0].system, /<<tell: one line, to them>>/);
  assert.equal((await call('/api/me/left')).status, 401);
  assert.equal((await call('/api/me/left', null, { authorization: `Bearer ${secrets.hours}` })).status, 403, 'the key opened it');
  const w = await call('/api/me/left', null, { cookie }).then((x) => x.json()); assert.equal(w.left.text, 'The red one on the sill opened.');
  assert.equal((await call('/api/me/left', { heard: w.left.t - 1 }, { cookie }).then((x) => x.json())).ok, false);
  assert.equal((await call('/api/me/left', { heard: w.left.t }, { cookie }).then((x) => x.json())).ok, true);
  assert.equal((await call('/api/me/left', null, { cookie }).then((x) => x.json())).left, null);
  assert.notEqual((await call('/.left.json')).status, 200);
  assert.equal(await mine.tick(), null, 'it asked again at once');
  clock += 3 * 3600000; assert.equal((await mine.tick()).code, 'gap', 'the site goes by its own clock'); assert.equal(jobs.length, 1);
});
await ok('the key is not a sign-in: no other door, no other kind of turn, no moment that was not given', async () => {
  const auth = { authorization: `Bearer ${secrets.hours}` };
  for (const [p, b] of [['/api/posts', { text: 'hi' }], ['/api/hours', { on: true }], ['/api/feed'], ['/api/usage']]) assert.equal((await call(p, b, auth)).status, 403, p);
  const m = [{ role: 'user', content: 'hello' }];
  for (const b of [{ messages: m, presence: 'wren' }, { messages: m, presence: 'wren', tend: 'write', oneShot: true, alone: true }, { messages: m, presence: 'wren', tend: 'auto', alone: true }]) assert.equal((await call('/api/brain', b, auth)).status, 403);
  assert.equal((await call('/api/feed', null, { authorization: 'Bearer y3kh_' + 'x'.repeat(43), cookie })).status, 401);
  assert.equal((await call('/api/hours', { on: true })).status, 401);
});
await ok('off on the site ends it here too, the next time it asks', async () => {
  await call('/api/hours', { on: false }, { cookie });
  clock += 3 * 3600000; assert.equal((await mine.tick()).code, 'refused');
  assert.deepEqual(secrets, {}); assert.equal(mine.status().on, false); assert.equal(await mine.tick(), null); assert.equal(jobs.length, 1);
});
mine.dispose(); clearTimeout(dog);
console.log(`\n${n} checks passed.`);
process.exit(0);
