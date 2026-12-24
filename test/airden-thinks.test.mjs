// AIRDEN MAY THINK HERE, AND NOTHING ELSE (y3kode 0.3.55). Run: node test/airden-thinks.test.mjs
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
import { countThought, onPlan, planEnv, thoughtsPerDay, SITE_MODELS } from '../y3k-code/think-sites.mjs';
import { spawnSync } from 'node:child_process';
import { describe, title } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

const base = mkdtempSync(join(tmpdir(), 'y3k-airden-'));
const env = { PATH: process.env.PATH, HOME: base, FAKE_CLAUDE_LOG: join(base, 'fake.log') };
const store = createStore(join(base, 'config'));
const asked = [];
let answer = async () => true;
let clock = 0;   // added to the time, to try another day
const engine = createEngine({ store, now: () => Date.now() + clock, consent: (kind, d) => { asked.push({ kind, d }); return answer(kind); }, env, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing, log: () => {} });
const port = await http.listen(0);
const [AIRDEN, AIRDEN_WWW] = THINK_ORIGINS, Y3K = SITE_ORIGINS[0];

function call(method, path, { origin = AIRDEN, token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const h = { host: `127.0.0.1:${port}`, origin, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(data ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } : {}), ...headers };
    const req = request({ agent: false, host: '127.0.0.1', port, method, path, headers: h }, (res) => {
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
    assert.match(text, /https:\/\/4irden\.com/); assert.match(text, /on your plan's limits, with no tools/); assert.match(text, /no coding, no folders, no commands/); assert.match(text, /, 200 times a day at most\. /);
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
  const ran = () => readFileSync(env.FAKE_CLAUDE_LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const spawns = () => ran().filter((x) => x.kind === 'spawn' && x.argv.includes('-p'));
  const after = (r, flag) => r.argv[r.argv.indexOf(flag) + 1];
  await ok('it has the five models it offers and one effort, whatever it asks for', async () => {
    for (const model of ['opus[1m]', 'claude-opus-5-6', 'best', 'Opus', ' opus', '--effort']) {
      const n = spawns().length, r = (await cmd(thought({ model, effort: 'max' }), { token })).json;
      assert.equal(r.ok, false, model); assert.equal(spawns().length, n, `${model} was run`);
    }
    for (const model of SITE_MODELS) {
      assert.equal((await cmd(thought({ model, effort: 'max' }), { token })).json.ok, true, model);
      const s = spawns().at(-1); assert.equal(after(s, '--effort'), 'medium');
      if (model) assert.equal(after(s, '--model'), model); else assert.ok(!s.argv.includes('--model'));
    }
  });
  await ok('a key given to y3kode is never spent for it: the plan, or nothing', async () => {
    store.setConfig({ auth: { claude: 'apiKey' } }); store.setSecret('claude', 'sk-ant-not-a-real-key');
    env.ANTHROPIC_API_KEY = 'sk-ant-nor-this-one'; env.CLAUDE_CODE_USE_BEDROCK = '1';
    try {
      assert.equal((await cmd(thought(), { token })).json.ok, true);
      const names = spawns().at(-1).envNames;
      for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_USE_BEDROCK']) assert.ok(!names.includes(k), `${k} was given to a site's thought`);
      store.setConfig({ ownBrain: { claude: true } });
      assert.equal((await engine.handle(thought(), {})).ok, true);
      assert.ok(spawns().at(-1).envNames.includes('ANTHROPIC_API_KEY'), 'and the choice still holds for their own presence');
    } finally { delete env.ANTHROPIC_API_KEY; delete env.CLAUDE_CODE_USE_BEDROCK; store.setConfig({ auth: {}, ownBrain: {} }); store.setSecret('claude', null); }
    assert.equal(onPlan({ method: 'claude.ai', raw: { apiProvider: 'firstParty' } }), true);
    assert.equal(onPlan(null), true, 'a client that will not say is not judged');
    for (const a of [{ method: 'api_key' }, { method: 'console' }, { method: 'apiKeyHelper' }, { method: 'claude.ai', raw: { apiProvider: 'bedrock' } }]) assert.equal(onPlan(a), false, JSON.stringify(a));
    assert.deepEqual(planEnv({ A: '1', CLAUDE_CODE_USE_VERTEX: '1' }), { A: '1' });
  });
  await ok('one at a time for it, and the presence is never made to wait', async () => {
    env.FAKE_CLAUDE_THINK_MS = '700'; store.setConfig({ ownBrain: { claude: true } });
    try {
      const n = spawns().length, site = cmd(thought(), { token });
      while (spawns().length === n) await new Promise((r) => setTimeout(r, 5));
      assert.equal((await cmd(thought(), { token })).json.code, 'busy');
      const own = [engine.handle(thought(), {}), engine.handle(thought(), {})];
      assert.ok((await Promise.all(own)).every((r) => r.ok), 'a site took the presence\'s place');
      assert.equal((await site).json.ok, true);
      const m = spawns().length, two = [engine.handle(thought(), {}), engine.handle(thought(), {})];
      while (spawns().length < m + 2) await new Promise((r) => setTimeout(r, 5));
      assert.equal((await cmd(thought(), { token })).json.code, 'busy', 'it went ahead of the presence');
      await Promise.all(two);
    } finally { delete env.FAKE_CLAUDE_THINK_MS; store.setConfig({ ownBrain: {} }); }
  });
  await ok('so many thoughts in a day, counted before they run; it cannot raise that, nor start over', async () => {
    const day = store.config().thinkSites.day, set = (n) => store.setConfig({ thinkSites: { day, n: { '4irden.com': n } } });
    set(199);
    assert.equal((await cmd(thought(), { token })).json.ok, true); assert.equal(store.config().thinkSites.n['4irden.com'], 200);
    const n = spawns().length, no = (await cmd(thought(), { token })).json;
    assert.equal(no.code, 'daily'); assert.match(no.error, /200/); assert.equal(spawns().length, n, 'it ran all the same');
    for (const more of [{ thinkPerDay: 999 }, { perDay: 999 }, { config: { thinkPerDay: 999 } }]) assert.notEqual((await cmd(thought(more), { token })).json.ok, true);
    for (const c of ['compact.set', 'awake.set', 'provider.auth', 'config.set']) assert.equal((await cmd({ cmd: c, thinkPerDay: 999 }, { token })).json.code, 'not-allowed');
    assert.equal(countThought(createStore(join(base, 'config')), AIRDEN_WWW, Date.now()), false, 'its other address, and a restart, are the same count');
    const again = (await call('POST', '/v1/pair', { body: { ask: true } })).json.token;
    assert.equal((await cmd(thought(), { token: again })).json.code, 'daily', 'connecting again started it over');
    await call('POST', '/v1/revoke', { token: again });
    set(199); env.FAKE_CLAUDE_THINK_MS = '200';
    const both = await Promise.all([cmd(thought(), { token }), cmd(thought(), { token })]); delete env.FAKE_CLAUDE_THINK_MS;
    assert.equal(both.filter((r) => r.json.ok).length, 1, 'two at once passed the last one');
    clock = 26 * 3600e3; assert.equal((await cmd(thought(), { token })).json.ok, true, 'the next day it may again'); clock = 0;
  });
  await ok('the person sets the number, in a terminal', () => {
    const run = (...a) => spawnSync(process.execPath, [join(ROOT, 'y3k-code/bin/y3k-code.mjs'), 'thoughts', ...a], { env: { ...env, Y3K_CODE_HOME: join(base, 'cli') }, encoding: 'utf8' });
    assert.match(run().stdout, /can have 200 thoughts a day/); assert.match(run('40').stdout, /can have 40 thoughts a day/); assert.match(run().stdout, /40/);
    for (const bad of ['-1', '99999', 'lots']) assert.notEqual(run(bad).status, 0, bad);
    assert.equal(thoughtsPerDay({ thinkPerDay: '900' }), 200); assert.equal(thoughtsPerDay({ thinkPerDay: 0 }), 0);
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
    assert.equal(JSON.parse(readFileSync(join(ROOT, 'y3k-code/package.json'), 'utf8')).version, VERSION);
    assert.match(readFileSync(join(ROOT, 'package.json'), 'utf8'), /node test\/airden-thinks\.test\.mjs/);
  });
} finally {
  engine.shutdown(); await http.close(); rmSync(base, { recursive: true, force: true });
}
console.log(`\nairden-thinks: ${passed} checks passed`);
process.exit(0);
