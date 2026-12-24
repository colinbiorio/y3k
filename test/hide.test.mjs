// A PASSWORD TYPED INTO KODE IS NOT KEPT IN IT (y3k-code/hide.mjs, 0.3.46). Every secret below is made up.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hide, hideSaid, holdsSecret, hideIn, DOTS } from '../y3k-code/hide.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const j = (...a) => a.join('');   // (built here, so no scanner takes a made-up key in this file for a real one)
const KEYS = [j('sk-', 'ant-api03-', 'Zx9'.repeat(12)), j('sk_', 'live_', 'a1B2'.repeat(6)), j('gh', 'p_', 'Ab1'.repeat(12)), j('github', '_pat_', 'Ab1_'.repeat(10)), j('AK', 'IA', 'ABCD1234EFGH5678'), j('AI', 'za', 'x'.repeat(35)), j('xo', 'xb-', '1234567890-abc'), j('ey', 'Jhbciabcdefg.', 'ey', 'Jzdwiabcdefg.', 'sig0123456789')];

await ok('the page\'s copy is this file', () => assert.equal(readFileSync(join(ROOT, 'src/code/hide.js'), 'utf8'), readFileSync(join(ROOT, 'y3k-code/hide.mjs'), 'utf8')));
await ok('keys, wherever they stand', () => {
  for (const k of KEYS) { const out = hide(`use ${k} for it`); assert.equal(out, `use ${DOTS} for it`, k.slice(0, 6)); }
  assert.equal(hide(j('a\n-----BEGIN RSA ', 'PRIVATE KEY-----\nabc\n-----END RSA ', 'PRIVATE KEY-----\nb')), `a\n${DOTS}\nb`);
});
await ok('a password said as one is said', () => {
  for (const [said, kept] of [['the password is Blue!Heron42.', `the password is ${DOTS}.`], ['password: hunter2hunter', `password: ${DOTS}`], ['DB_PASSWORD=abc123xyz', `DB_PASSWORD=${DOTS}`], ['"password": "q1w2e3r4"', `"password": "${DOTS}"`], ['my passcode was 4f9k2z, ok?', `my passcode was ${DOTS}, ok?`]]) assert.equal(hide(said), kept);
  assert.equal(hideSaid('Blue!Heron42'), DOTS); assert.ok(holdsSecret('Blue!Heron42'));
});
await ok('and everything else is left as it was', () => {
  for (const t of ['the password is wrong', 'password reset flow is broken', 'const password = process.env.DB_PASSWORD;', 'token: string', 'the token expired yesterday', 'fix the password field in src/login.js', 'sha-256 token is utf-8', 'if (password) { go(); }', 'v0.3.46', 'the secret garden', 'READ_ME!', 'src/Main2.js', 'What about Q4?', 'the api key is missing', '', '   ']) { assert.equal(hideSaid(t), t); assert.ok(!holdsSecret(t), t); }
  const e = { type: 'turn.ended', lastUuid: '0b1c2d3e-1111-4222-8333-444455556666', n: 4, ok: true, none: null, list: [1, 'a'] };
  assert.deepEqual(hideIn(e), e);
  const t = Date.now(); hide('password '.repeat(60000)); hide('token = '.repeat(60000)); hide('eyJ' + 'a'.repeat(400000)); assert.ok(Date.now() - t < 1500, 'a long text holds the engine: ' + (Date.now() - t));
});
await ok('in the engine: the coder reads it whole; the file, the name and the audit have dots', async () => {
  const base = mkdtempSync(join(tmpdir(), 'y3k-hide-')), repo = join(base, 'repo'); mkdirSync(repo);
  const { createStore } = await import('../y3k-code/store.mjs'), { createEngine } = await import('../y3k-code/engine.mjs');
  const dir = join(base, 'config'), log = join(base, 'claude.log');
  const engine = createEngine({ store: createStore(dir), consent: async () => true, env: { ...process.env, HOME: base, FAKE_CLAUDE_LOG: log }, bins: { claude: join(ROOT, 'test/fakes/claude.mjs') } });
  const events = []; engine.subscribe((e) => events.push(e));
  const cmd = (c) => engine.handle(c, { via: 'test' }), SECRET = 'Blue!Heron42x';
  await cmd({ cmd: 'workspace.open', path: repo });
  const st = await cmd({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'acceptEdits' });
  assert.ok(st.ok, st.error);
  await cmd({ cmd: 'session.send', sid: st.sid, text: `the password is ${SECRET}` });
  for (let i = 0; i < 100 && !events.some((e) => e.type === 'turn.ended'); i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal(events.find((e) => e.type === 'message.user').text, `the password is ${SECRET}`, 'the page lost it');
  assert.ok(readFileSync(log, 'utf8').includes(SECRET), 'the coder was sent dots');
  engine.shutdown();
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)]));
  let dots = 0;
  for (const f of walk(dir)) { const s = readFileSync(f, 'utf8'); assert.ok(!s.includes(SECRET), 'kept in ' + f.slice(dir.length)); if (s.includes(DOTS)) dots++; }
  assert.ok(dots >= 2, 'the conversation and its name');
  rmSync(base, { recursive: true, force: true });
});
await ok('the composer holds such a line once', () => {
  const v = readFileSync(join(ROOT, 'src/code/code-view.js'), 'utf8'), s = v.slice(v.indexOf('  async function send(s, ta) {'));
  assert.ok(s.indexOf('if (holdsSecret(text) && heldLine !== text) {') > 0 && s.indexOf('holdsSecret(text)') < s.indexOf("cmd: 'session.resume'"));
});
console.log(`\n${n} checks passed.`);
process.exit(0);
