// THE FLOOR (track 2, s1; 2026-12-10): a presence thinking on a model that lives
// on this computer (y3k-code/local.mjs), against a stand-in Ollama on a port of
// its own. Nothing here needs Ollama installed.
import assert from 'node:assert';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { describe, title, KINDS } from '../y3k-code/consent.mjs';
import { thinkLocal, localStatus, chatBody, lineOf, localUrl, LOCAL_HOST } from '../y3k-code/local.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

// a stand-in Ollama: /api/tags lists `models`; /api/chat streams `chunks` (or answers `status` with `error`)
// a stand-in Ollama: also `stallAfter` lines, then nothing more (a body that stops coming)
function fakeOllama({ models = [{ name: 'small:3b', size: 2e9 }, { name: 'big:8b', size: 5e9 }, { name: 'm', size: 6e9 }], chunks, status = 200, error, delayMs = 0, stallAfter = null, seen = [] } = {}) {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', async () => {
      seen.push({ method: req.method, url: req.url, host: req.headers.host, body: body ? JSON.parse(body) : null });
      if (req.url === '/api/tags') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ models })); }
      if (req.url !== '/api/chat') { res.writeHead(404); return res.end(); }
      if (status !== 200) { res.writeHead(status, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error })); }
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      res.writeHead(200, { 'content-type': 'application/x-ndjson' });
      for (const c of chunks.slice(0, stallAfter ?? chunks.length)) { res.write(JSON.stringify(c) + '\n'); await new Promise((r) => setTimeout(r, 5)); }
      if (stallAfter == null) res.end();
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ port: server.address().port, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }), seen })));
}
const words = (model, parts, fin = {}) => [
  ...parts.map((p) => ({ model, message: { role: 'assistant', content: p }, done: false })),
  { model, message: { role: 'assistant', content: '' }, done: true, done_reason: 'stop', prompt_eval_count: 812, eval_count: 40, eval_duration: 2e9, ...fin },
];

console.log('\nthe floor (y3k-code/local.mjs):');

await ok('no hands: the request carries no tools, only the system prompt and the turn', () => {
  const b = chatBody({ model: 'small:3b', system: 'You are Orion.', prompt: 'hello' });
  assert.deepEqual(Object.keys(b).sort(), ['keep_alive', 'messages', 'model', 'stream']);
  assert.ok(!('tools' in b) && !('functions' in b) && !('format' in b));
  assert.deepEqual(b.messages, [{ role: 'system', content: 'You are Orion.' }, { role: 'user', content: 'hello' }]);
});

await ok('only this computer: the address is 127.0.0.1 whatever port is given, and a port that is not one is the default', () => {
  assert.equal(LOCAL_HOST, '127.0.0.1');
  assert.equal(localUrl('/api/chat', 5555), 'http://127.0.0.1:5555/api/chat');
  assert.equal(localUrl('/api/chat', 'evil.example:80'), 'http://127.0.0.1:11434/api/chat');
  assert.equal(localUrl('/api/chat', 70000), 'http://127.0.0.1:11434/api/chat');
});

await ok('a turn streams its words as they come and ends with the model, the usage and the rate', async () => {
  const o = await fakeOllama({ chunks: words('small:3b', ['I am ', 'here, ', 'on my small self.']) });
  try {
    const parts = [];
    const r = await thinkLocal({ system: 'sys', prompt: 'are you there?', model: 'small:3b', port: o.port, onPart: (t) => parts.push(t) });
    assert.equal(r.ok, true); assert.equal(r.rung, 'local');
    assert.equal(r.text, 'I am here, on my small self.');
    assert.deepEqual(parts, ['I am ', 'I am here, ', 'I am here, on my small self.']);
    assert.equal(r.model, 'small:3b');
    assert.deepEqual(r.usage, { in: 812, out: 40, cacheRead: 0, cacheWrite: 0 });
    assert.equal(r.speed.tps, 20, "Ollama's own count over its own clock: 40 tokens in 2 s");
    const chat = o.seen.find((s) => s.url === '/api/chat');
    assert.equal(chat.host, `127.0.0.1:${o.port}`);
    assert.ok(!('tools' in chat.body), 'what reached the model had no tools');
  } finally { await o.close(); }
});

await ok('without a model named, the smallest one held', async () => {
  const o = await fakeOllama({ models: [{ name: 'big:8b', size: 5e9 }, { name: 'tiny:1b', size: 8e8 }], chunks: words('tiny:1b', ['ok']) });
  try {
    const st = await localStatus({ port: o.port });
    assert.deepEqual(st, { up: true, models: [{ name: 'tiny:1b', bytes: 8e8 }, { name: 'big:8b', bytes: 5e9 }] });
    const r = await thinkLocal({ system: 's', prompt: 'p', port: o.port });
    assert.equal(r.ok, true); assert.equal(o.seen.find((s) => s.url === '/api/chat').body.model, 'tiny:1b');
  } finally { await o.close(); }
});

await ok('asleep where there is no Ollama: a closed port is "no-local", said plainly, quickly', async () => {
  const o = await fakeOllama({ chunks: [] }); const port = o.port; await o.close();
  const st = await localStatus({ port });
  assert.equal(st.up, false);
  const t0 = Date.now();
  const r = await thinkLocal({ system: 's', prompt: 'p', port });
  assert.equal(r.ok, false); assert.equal(r.code, 'no-local'); assert.ok(Date.now() - t0 < 3000);
  const named = await thinkLocal({ system: 's', prompt: 'p', model: 'small:3b', port });
  assert.equal(named.code, 'no-local');
});

await ok('Ollama with no model is no floor yet; a model it lacks is "no-model"', async () => {
  const empty = await fakeOllama({ models: [], chunks: [] });
  try { assert.equal((await thinkLocal({ system: 's', prompt: 'p', port: empty.port })).code, 'no-local'); } finally { await empty.close(); }
  const o = await fakeOllama({ status: 404, error: "model 'm' not found" });
  try {
    const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: o.port });
    assert.equal(r.code, 'no-model'); assert.match(r.error, /not found/);
    const n = await thinkLocal({ system: 's', prompt: 'p', model: 'nope', port: o.port });
    assert.equal(n.code, 'no-model'); assert.match(n.error, /not a model held on this computer/);
    assert.equal(o.seen.filter((x) => x.url === '/api/chat').length, 1, 'a name not held here is never sent');
  } finally { await o.close(); }
});

await ok('a tool call the model names anyway is counted and dropped, never run; a picture is said to be unseen', async () => {
  const chunks = [{ model: 'm', message: { role: 'assistant', content: 'Let me look.', tool_calls: [{ function: { name: 'shell', arguments: { cmd: 'ls ~' } } }] }, done: false }, ...words('m', [])];
  const o = await fakeOllama({ chunks });
  try {
    const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: o.port, image: '/9j/xxxx' });
    assert.equal(r.ok, true); assert.equal(r.text, 'Let me look.'); assert.equal(r.toolsDropped, 1); assert.equal(r.unseen, true);
  } finally { await o.close(); }
});

await ok('a stream that stops before it is done is a failure, not a short answer; an error line is its words', async () => {
  const cut = await fakeOllama({ chunks: [{ model: 'm', message: { content: 'half' }, done: false }] });
  try { const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: cut.port }); assert.equal(r.ok, false); assert.equal(r.code, 'failed'); } finally { await cut.close(); }
  const bad = await fakeOllama({ chunks: [{ error: 'out of memory' }] });
  try { const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: bad.port }); assert.equal(r.code, 'failed'); assert.equal(r.error, 'out of memory'); } finally { await bad.close(); }
});

await ok('a model too slow is stopped at the timeout: a slow load is "failed", not "no Ollama"; so is a body that stops coming', async () => {
  const o = await fakeOllama({ chunks: words('m', ['late']), delayMs: 800 });
  try { const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: o.port, timeoutMs: 150 }); assert.equal(r.ok, false); assert.equal(r.code, 'failed'); assert.match(r.error, /too long/); } finally { await o.close(); }
  const s = await fakeOllama({ chunks: words('m', ['half', 'never']), stallAfter: 1 });
  try {
    const t0 = Date.now();
    const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: s.port, timeoutMs: 300 });
    assert.equal(r.code, 'failed'); assert.match(r.error, /too long/); assert.ok(Date.now() - t0 < 2000, 'the timeout covers reading the body');
  } finally { await s.close(); }
});

await ok('only this computer, again: a cloud model Ollama serves through its local port is never chosen nor sent', async () => {
  const o = await fakeOllama({ models: [{ name: 'gpt-oss:120b-cloud', size: 384 }, { name: 'stub', size: 300, remote_host: 'https://ollama.com:443', remote_model: 'x' }, { name: 'small:3b', size: 2e9 }], chunks: words('small:3b', ['ok']) });
  try {
    assert.deepEqual((await localStatus({ port: o.port })).models.map((m) => m.name), ['small:3b'], 'the stubs, smallest of all, are not listed');
    const r = await thinkLocal({ system: 'memory', prompt: 'p', port: o.port });
    assert.equal(r.ok, true); assert.equal(o.seen.find((x) => x.url === '/api/chat').body.model, 'small:3b');
    for (const m of ['gpt-oss:120b-cloud', 'stub', 'deepseek-v3.1:671b-cloud']) assert.equal((await thinkLocal({ system: 'memory', prompt: 'p', model: m, port: o.port })).code, 'no-model', m);
    assert.equal(o.seen.filter((x) => x.url === '/api/chat').length, 1, 'no turn ever went to a cloud model');
  } finally { await o.close(); }
});

await ok("a thinking model's inline reasoning is not spoken; a turn of no words is a failure", async () => {
  const o = await fakeOllama({ chunks: words('m', ['<think>The user', ' wants a hello.</think>', '\n\nHello.']) });
  try {
    const parts = [];
    const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: o.port, onPart: (t) => parts.push(t) });
    assert.equal(r.text, 'Hello.'); assert.deepEqual(parts, ['Hello.'], 'the reasoning never reached the page');
  } finally { await o.close(); }
  const e = await fakeOllama({ chunks: [{ model: 'm', message: { content: '', thinking: 'hmm' }, done: false }, ...words('m', [])] });
  try { const r = await thinkLocal({ system: 's', prompt: 'p', model: 'm', port: e.port }); assert.equal(r.ok, false); assert.match(r.error, /no words/); } finally { await e.close(); }
});

await ok('a model name that is not one held here is refused, not sent', async () => {
  const o = await fakeOllama({ chunks: words('small:3b', ['ok']) });
  try {
    assert.equal((await thinkLocal({ system: 's', prompt: 'p', model: 'x"; rm -rf /', port: o.port })).code, 'no-model');
    assert.ok(!o.seen.some((s) => s.url === '/api/chat'));
  } finally { await o.close(); }
});

await ok('a line of the stream is read for words, thinking, tools and the end', () => {
  assert.equal(lineOf('not json'), null);
  assert.deepEqual(lineOf('{"message":{"content":"a","thinking":"b"},"done":false}'), { text: 'a', thinking: 'b', tools: 0, done: false, final: null });
  assert.equal(lineOf('{"done":true,"eval_count":3}').final.eval_count, 3);
});

console.log('\nthe floor in the engine (brain.complete, provider \'local\'):');

await ok('asked once on this computer in its own words, then each turn goes to the floor; a no stops it', async () => {
  assert.ok(KINDS.includes('brain.local'));
  assert.match(title('brain.local'), /this computer/);
  const said = describe('brain.local', {});
  assert.match(said, /no tools/); assert.match(said, /nothing it is told leaves this computer/); assert.doesNotMatch(said, /sign-in|plan's limits/);
  const o = await fakeOllama({ chunks: words('small:3b', ['still here']) });
  const base = mkdtempSync(join(tmpdir(), 'y3k-floor-'));
  const asked = [];
  let answer = true;
  const store = createStore(join(base, 'config'));
  store.setConfig({ localPort: o.port });
  const engine = createEngine({ store, consent: async (kind, d) => { asked.push(kind); return answer; }, env: {}, bins: {} });
  try {
    assert.equal(engine.hello().floor, 'local', 'hello says this engine knows the floor');
    assert.deepEqual(engine.hello().thinkers, ['claude'], 'the clients that think are unchanged');
    const r1 = await engine.handle({ cmd: 'brain.complete', provider: 'local', system: 'You are Orion.', prompt: 'are you there?', tag: 'job-1' });
    assert.equal(r1.ok, true, JSON.stringify(r1)); assert.equal(r1.rung, 'local'); assert.equal(r1.text, 'still here');
    const r2 = await engine.handle({ cmd: 'brain.complete', provider: 'local', system: 'You are Orion.', prompt: 'again' });
    assert.equal(r2.ok, true); assert.deepEqual(asked, ['brain.local'], 'asked once, not per turn');
    assert.equal((await engine.handle({ cmd: 'brain.partial', tag: 'job-1' })).done, true, 'a finished turn leaves no words "still coming"');
    const store2 = createStore(join(base, 'config2')); store2.setConfig({ localPort: o.port });
    answer = false;
    const engine2 = createEngine({ store: store2, consent: async (kind) => { asked.push(kind); return answer; }, env: {}, bins: {} });
    try {
      const n = await engine2.handle({ cmd: 'brain.complete', provider: 'local', system: 's', prompt: 'p' });
      assert.equal(n.ok, false); assert.equal(n.code, 'declined');
      assert.equal(o.seen.filter((x) => x.url === '/api/chat').length, 2, 'a no sends nothing to the model');
    } finally { engine2.shutdown?.(); }
  } finally { engine.shutdown?.(); await o.close(); rmSync(base, { recursive: true, force: true }); }
});

console.log(`\n${passed} checks passed.`);
process.exit(0);
