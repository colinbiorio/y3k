// A way back in (auth.mjs, src/way-back.js): the code, the password change, and what neither of them lets anybody do
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DIR = mkdtempSync(join(tmpdir(), 'y3k-back-')); process.env.DATA_DIR = DIR; process.env.SESSION_SECRET = 'for-this-test-only'; delete process.env.FOUNDER_PASSWORD;
writeFileSync(join(DIR, '.accounts.json'), JSON.stringify([{ id: 'goo', email: 'goo@example.com', emailLower: 'goo@example.com', username: 'goo', usernameLower: 'goo', oauth: { google: 'g1' }, createdAt: 1, age17: true, termsAt: 1 }]));
const auth = await import('../auth.mjs');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
async function route(path, body, cookie, method = 'POST') {
  const out = { headers: {} }, req = { method, url: path, headers: { ...(cookie ? { cookie } : {}) }, socket: { remoteAddress: '198.51.100.9' } };
  const res = { setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, getHeader: (k) => out.headers[k.toLowerCase()], writeHead() {}, end() {} };
  await auth.handleAuthRoute(req, res, path, { json: (s, o) => { out.status = s; out.body = o; }, readJsonBody: async () => body, secure: true, afterSignup() {} });
  out.cookie = String(out.headers['set-cookie'] || '').split(';')[0] || null; return out;
}
const me = async (c) => (await route('/api/auth/me', null, c, 'GET')).body.user, tick = () => new Promise((r) => setTimeout(r, 5));
const PW = 'the-first-password', open = await route('/api/auth/signup', { email: 'wren@example.com', username: 'Wren', password: PW, age17: true, terms: true });
const stored = () => JSON.parse(readFileSync(join(DIR, '.accounts.json'), 'utf8')).find((a) => a.usernameLower === 'wren');
let code;

await ok('a code needs someone signed in and their password again; it is shown once and kept as a hash', async () => {
  assert.equal((await route('/api/auth/recovery', { password: PW })).status, 401);
  assert.equal((await route('/api/auth/recovery', { password: 'not-that-one' }, open.cookie)).status, 401); assert.equal((await me(open.cookie)).recovery, false);
  const r = await route('/api/auth/recovery', { password: PW }, open.cookie); code = r.body.code;
  assert.match(code, /^([0-9A-HJKMNP-TV-Z]{4}-){4}[0-9A-HJKMNP-TV-Z]{4}$/); assert.equal(r.headers['cache-control'], 'no-store'); assert.equal((await me(open.cookie)).recovery, true);
  const file = readFileSync(join(DIR, '.accounts.json'), 'utf8'); assert.ok(!file.includes(code) && !file.includes(auth.plainCode(code))); assert.ok(!JSON.stringify(await me(open.cookie)).includes(stored().recovery.hash));
});
await ok('a wrong code, a wrong name and an account with none are one answer, and the code still stands', async () => {
  const no = await Promise.all([['wren', '0000-0000-0000-0000-0000'], ['nobody', code], ['goo', code]].map(([identifier, c]) => route('/api/auth/recover', { identifier, code: c, password: 'a-new-password' })));
  for (const r of no) { assert.equal(r.status, 401); assert.equal(r.body.error, no[0].body.error); assert.equal(r.cookie, null); }
  assert.equal((await route('/api/auth/recover', { identifier: 'wren', code, password: 'short' })).status, 400); assert.ok(stored().recovery);
});
await ok('the code, typed as people type, brings them in with a new password; the old one and every old session are over; it works once', async () => {
  await tick(); const typed = ' ' + code.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l');
  const twice = await Promise.all([1, 2].map(() => route('/api/auth/recover', { identifier: 'WREN@example.com', code: typed, password: 'my-second-password' })));
  assert.deepEqual(twice.map((r) => r.status).sort(), [200, 401]); const back = twice.find((r) => r.status === 200);
  assert.equal((await me(back.cookie)).username, 'Wren'); assert.equal(await me(open.cookie), null);
  assert.equal((await route('/api/auth/login', { identifier: 'wren', password: PW })).status, 401); assert.equal((await route('/api/auth/login', { identifier: 'wren', password: 'my-second-password' })).status, 200);
  assert.equal(stored().recovery, undefined); open.cookie = back.cookie;
});
await ok('a password is changed with the one before it; this session goes on and the others end; a newer code replaces an older', async () => {
  await tick(); assert.equal((await route('/api/auth/password', { password: PW, next: 'my-third-password' }, open.cookie)).status, 401); assert.equal((await route('/api/auth/password', { password: 'my-second-password', next: 'x' }, open.cookie)).status, 400);
  const r = await route('/api/auth/password', { password: 'my-second-password', next: 'my-third-password' }, open.cookie); assert.equal(r.status, 200); assert.ok(await me(r.cookie)); assert.equal(await me(open.cookie), null); assert.ok(!('code' in r.body));
  const a = (await route('/api/auth/recovery', { password: 'my-third-password' }, r.cookie)).body.code, b = (await route('/api/auth/recovery', { password: 'my-third-password' }, r.cookie)).body.code;
  assert.notEqual(a, b); assert.equal((await route('/api/auth/recover', { identifier: 'wren', code: a, password: 'my-fourth-password' })).status, 401); assert.equal((await route('/api/auth/recover', { identifier: 'wren', code: b, password: 'my-fourth-password' })).status, 200);
});
await ok('a code made with the old password ends with it', async () => {
  const inn = await route('/api/auth/login', { identifier: 'wren', password: 'my-fourth-password' }), old = (await route('/api/auth/recovery', { password: 'my-fourth-password' }, inn.cookie)).body.code;
  const r = await route('/api/auth/password', { password: 'my-fourth-password', next: 'my-fifth-password' }, inn.cookie); assert.equal(r.status, 200); assert.equal(r.body.user.recovery, false);
  assert.equal((await route('/api/auth/recover', { identifier: 'wren', code: old, password: 'somebody-elses' })).status, 401);
  assert.equal((await route('/api/auth/password', { password: 'my-fifth-password', next: 'my-fourth-password' }, r.cookie)).status, 200);
});
await ok('guessing the password asked for again is slowed; wrong codes never shut the owner out', async () => {
  let last; for (let i = 0; i < 6; i++) last = await route('/api/auth/recover', { identifier: 'someone', code: '1111', password: 'a-new-password' }); assert.equal(last.status, 401);
  const inn = await route('/api/auth/login', { identifier: 'wren', password: 'my-fourth-password' }); for (let i = 0; i < 6; i++) last = await route('/api/auth/recovery', { password: 'guess-' + i }, inn.cookie); assert.equal(last.status, 429);
});
await ok('a provider proving the address drops the code with the password; an account with no password makes none', () => {
  const src = readFileSync(new URL('../auth.mjs', import.meta.url), 'utf8'); const drop = src.slice(src.indexOf('function dropPassword'), src.indexOf('async function exchangeCode')); assert.match(drop, /delete u\.recovery;/);
  assert.match(src, /if \(!u\.hash \|\| !u\.salt\) return \{ status: 409/);
});
await ok('it is told once, and only to someone with nothing to come back with', async () => {
  const { tellOnce } = await import('../src/way-back.js'); const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; const said = [];
  assert.equal(tellOnce({ id: 'a', noWayBack: false }, (l) => said.push(l), store), false); assert.equal(tellOnce({ id: 'a', noWayBack: true }, (l) => said.push(l), store), true); assert.equal(tellOnce({ id: 'a', noWayBack: true }, (l) => said.push(l), store), false); assert.equal(said.length, 1);
  assert.equal(auth.userById('goo').noWayBack, false);
});
rmSync(DIR, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
