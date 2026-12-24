// AIRDEN MAY THINK HERE, AND NOTHING ELSE (y3kode 0.3.54). Run: node test/airden-thinks.test.mjs
//
// Colin, 24 Dec 2026, of 4irden.com: "if you could make it possible to use subscription just like y3k, that'd be
// great". The engine lets one more site in, and only as far as a thought: these checks pin how far that is, through the
// real door (http.mjs) and engine, with the stand-in for Claude Code.
import assert from 'node:assert';
import { request } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine, VERSION } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp, SITE_ORIGINS, THINK_ORIGINS } from '../y3k-code/http.mjs';
import { describe, title } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

const base = mkdtempSync(join(tmpdir(), 'y3k-airden-'));
const env = { PATH: process.env.PATH, HOME: base, FAKE_CLAUDE_LOG: join(base, 'fake.log') };
const store = createStore(join(base, 'config'));
const asked = [];
let answer = async () => true;
const engine = createEngine({ store, consent: (kind, d) => { asked.push({ kind, d }); return answer(kind); }, env, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing, log: () => {} });
const port = await http.listen(0);
const [AIRDEN, AIRDEN_WWW] = THINK_ORIGINS, Y3K = SITE_ORIGINS[0];

function call(method, path, { origin = AIRDEN, token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const h = { host: `127.0.0.1:${port}`, origin, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(data ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } : {}), ...headers };
    const req = request({ host: '127.0.0.1', port, method, path, headers: h }, (res) => {
      let text = ''; res.setEncoding('utf8'); res.on('data', (c) => { text += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(text); } catch { /* not json */ } resolve({ status: res.statusCode, headers: res.headers, json, text }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
}
const cmd = (body, o) => call('POST', '/v1/cmd', { body, ...o });
const thought = (more = {}) => ({ cmd: 'brain.complete', provider: 'claude', system: 'You are a tree.', prompt: 'Their newest message:\nhello', ...more });

try {
  let token;
  await ok('it hears that y3kode is here and can think, and nothing about the person', async () => {
    const r = await call('GET', '/v1/hello');
    assert.deepEqual(r.json, { name: 'y3k-code', protocol: r.json.protocol, version: VERSION, thinks: true, thinkers: ['claude'], paired: false });
    assert.equal(r.headers['access-control-allow-origin'], AIRDEN);
    const p = await call('OPTIONS', '/v1/cmd', { headers: { 'access-control-request-private-network': 'true' } });
    assert.equal(p.status, 204); assert.equal(p.headers['access-control-allow-private-network'], 'true');
  });
  await ok('a site that only looks like it is still turned away', async () => {
    for (const origin of ['http://4irden.com', 'https://4irden.com.evil.example', 'https://x4irden.com', 'https://4irden.com:8443']) {
      const r = await call('GET', '/v1/hello', { origin });
      assert.equal(r.status, 403, origin); assert.ok(!r.headers['access-control-allow-origin']);
    }
  });
  await ok('nothing without the yes: no thought, and a no is a no', async () => {
    assert.equal((await cmd(thought())).status, 401);
    answer = async () => false;
    assert.equal((await call('POST', '/v1/pair', { body: { ask: true } })).status, 403);
    assert.equal((await call('POST', '/v1/pair', { body: { code: 'ABCDEFGH' } })).status, 400, 'a y3k pairing code is not its way in');
    assert.deepEqual(store.tokens(), {});
  });
  await ok('the question names the site and says what it may do; pressed twice, asked once', async () => {
    asked.length = 0;
    let say; answer = () => new Promise((r) => { say = r; });
    const first = call('POST', '/v1/pair', { body: { ask: true } });
    while (!say) await new Promise((r) => setTimeout(r, 5));
    assert.equal((await call('POST', '/v1/pair', { body: { ask: true } })).status, 409);
    say(true); token = (await first).json.token; answer = async () => true;
    assert.equal(asked.length, 1); assert.equal(asked[0].kind, 'think.site');
    const text = describe('think.site', asked[0].d);
    assert.match(text, /https:\/\/4irden\.com/); assert.match(text, /on your plan's limits, with no tools/); assert.match(text, /no coding, no folders, no commands/);
    assert.notEqual(title('think.site'), 'Allow this?');
  });
  await ok('then a thought comes back, from Claude Code on this computer, with no second question', async () => {
    asked.length = 0;
    const r = await cmd(thought(), { token });
    assert.equal(r.json.ok, true, r.text); assert.match(r.json.text, /hello/); assert.equal(asked.length, 0);
    assert.ok(!store.config().ownBrain?.claude, 'and that yes is not taken for y3k\'s own');
    assert.equal((await call('GET', '/v1/hello', { token })).json.paired, true);
  });
  await ok('no other command is open to it', async () => {
    for (const c of [{ cmd: 'session.list' }, { cmd: 'workspace.recent' }, { cmd: 'shell.run', line: 'ls' }, { cmd: 'session.start', provider: 'claude', cwd: base }, { cmd: 'computer.look' }, { cmd: 'audit.tail' }, { cmd: 'life.status' }, { cmd: 'engine.update' }, { cmd: 'provider.refresh' }, {}]) {
      const r = await cmd(c, { token }); assert.equal(r.json.ok, false, c.cmd); assert.equal(r.json.code, 'not-allowed', c.cmd);
    }
    const h = (await cmd({ cmd: 'engine.hello' }, { token })).json;
    assert.deepEqual(Object.keys(h).sort(), ['name', 'ok', 'protocol', 'thinkers', 'thinks', 'version'], 'its hello says no folder and no conversation');
    assert.equal((await call('GET', '/v1/events', { token })).status, 404);
  });
  await ok('its pass opens nothing for y3k, and y3k\'s nothing for it', async () => {
    assert.equal((await cmd({ cmd: 'engine.hello' }, { token, origin: Y3K })).status, 401);
    assert.equal((await call('GET', '/v1/events', { token, origin: Y3K })).status, 401);
    assert.equal((await cmd(thought(), { token, origin: AIRDEN_WWW })).status, 401, 'nor on its other address: each asks for itself');
    const y3k = pairing.mint({ origin: Y3K, agent: 'Chrome' });
    assert.equal((await cmd({ cmd: 'engine.hello' }, { token: y3k, origin: Y3K })).json.ok, true);
    assert.equal((await cmd(thought(), { token: y3k })).status, 401);
  });
  await ok('neither site reads the other\'s words, whatever tag it names', async () => {
    let part = null;
    const going = cmd(thought({ tag: 'same' }), { token });
    for (let i = 0; i < 400 && !part; i++) {
      const mine = await engine.handle({ cmd: 'brain.partial', tag: 'same' }, { think: AIRDEN });
      if (!mine.done) part = await engine.handle({ cmd: 'brain.partial', tag: 'same' }, {});
      else await new Promise((r) => setTimeout(r, 5));
    }
    await going; assert.ok(part, 'the thought was never seen under way'); assert.equal(part.done, true); assert.equal(part.text, '');
  });
  await ok('it is not a paired browser, and it gives back only its own pass', async () => {
    assert.equal(pairing.list().length, 1); assert.equal(pairing.list()[0].origin, Y3K);
    assert.deepEqual(pairing.list({ think: true }).map((p) => p.origin), [AIRDEN]);
    assert.equal((await call('POST', '/v1/revoke', { token })).status, 200);
    assert.equal((await cmd(thought(), { token })).status, 401); assert.equal(pairing.list().length, 1);
  });
  await ok('it cannot ask without end', async () => {
    answer = async () => false; let last;
    for (let i = 0; i < 6; i++) last = await call('POST', '/v1/pair', { body: { ask: true } });
    assert.equal(last.status, 429);
  });
  await ok('the version is said in each place, and this file is in npm test', () => {
    assert.equal(VERSION, '0.3.54');
    assert.equal(JSON.parse(readFileSync(join(ROOT, 'y3k-code/package.json'), 'utf8')).version, VERSION);
    assert.match(readFileSync(join(ROOT, 'package.json'), 'utf8'), /node test\/airden-thinks\.test\.mjs/);
  });
} finally {
  engine.shutdown(); await http.close(); rmSync(base, { recursive: true, force: true });
}
console.log(`\nairden-thinks: ${passed} checks passed`);
process.exit(0);
