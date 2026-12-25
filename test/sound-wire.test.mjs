// The sound itself (src/sound.mjs clipOf), from the page's request to the mind: only to a model that takes sound, only with
// a line that was heard, once, and never where it was refused or is not a clip. Run: node test/sound-wire.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { clipOf, clipFrom, CLIP_S, RATE } from '../src/sound.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); let n = 0;
const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const tone = (s) => Float32Array.from({ length: s * RATE }, (_, i) => (i > 8000 ? 0.3 * Math.sin((2 * Math.PI * 200 * i) / RATE) : 0));
const clip = clipOf(tone(2));

await ok('a clip is a WAV of the line, its last seconds, and nothing when nothing was near', () => {
  const b = Buffer.from(clip, 'base64'); assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWAVE'); assert.equal(b.readUInt32LE(24), RATE); assert.equal(b.readUInt32LE(40), b.length - 44);
  assert.ok(b.length < 2 * RATE * 1.75 + 44 && b.length > 2 * RATE * 1.4); const long = clipOf(tone(40)); assert.equal(Buffer.from(long, 'base64').length, 44 + CLIP_S * RATE * 2); assert.equal(clipFrom(long), long);
  assert.equal(clipOf(new Float32Array(RATE)), null); for (const bad of [null, 7, 'UklGR', clip + '"', 'x' + clip, long + long]) assert.equal(clipFrom(bad), null);
});

const DATA = mkdtempSync(join(tmpdir(), 'y3k-hears-')), LOG = join(DATA, 'calls.log'); writeFileSync(LOG, '');
const port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), BASE = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['--import', './test/fakes/hears.mjs', 'server.mjs'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORT: String(port), DATA_DIR: DATA, HEARS_LOG: LOG, RENDER: '', MODEL: '', ANTHROPIC_API_KEY: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' } });
let logged = ''; for (const o of [child.stdout, child.stderr]) o.on('data', (d) => { logged += d; });
const end = () => { try { child.kill('SIGKILL'); } catch { /* gone */ } }; process.on('exit', end); const dog = setTimeout(() => { console.error('timed out\n' + logged); process.exit(1); }, 60000);
for (let i = 0; i < 100; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 120)); }
const post = (path, body, cookie) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const cookie = ((await post('/api/auth/signup', { email: 'wren@example.com', username: 'wren', password: 'a-long-password-1', age17: true, terms: true })).headers.get('set-cookie') || '').split(';')[0];
const mine = await (await fetch(`${BASE}/api/presences/mine`, { headers: { cookie } })).json().catch(() => null);
const presence = (mine?.presences || mine)?.[0]?.handle || 'wren';
const calls = () => { const l = readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)); writeFileSync(LOG, ''); return l; };
const ask = async (o, path = '/api/brain/stream') => { const r = await post(path, { messages: [{ role: 'user', content: 'hello there' }], key: 'sk-or-lab', provider: 'openrouter', presence, browse: true, heard: { sign: 'name', near: 0 }, sound: clip, ...o }, cookie); await r.text(); return calls(); };
const audio = (c) => c.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((x) => x.type === 'input_audio');

await ok('to a model that takes sound: once, with the words, in OpenRouter\'s own shape, on both routes', async () => {
  for (const path of ['/api/brain/stream', '/api/brain']) {
    const [c, ...more] = await ask({ model: 'lab/ears' }, path); assert.equal(more.length, 0); assert.deepEqual(audio(c), [{ type: 'input_audio', input_audio: { data: clip, format: 'wav' } }]);
    const last = c.messages.at(-1).content; assert.match(last[0].text, /hello there/); assert.match(last[1].text, /Never say who a voice belongs to/);
  }
});
await ok('never to one that does not, to a line that was typed, from a stranger\'s room, or when it is not a clip', async () => {
  for (const o of [{ model: 'lab/deaf' }, { model: 'lab/ears', heard: undefined }, { model: 'lab/ears', browse: false }, { model: 'lab/ears', presence: undefined }, { model: 'lab/ears', sound: 'AAAA'.repeat(99) }]) {
    const l = await ask(o); assert.ok(l.length); for (const c of l) assert.equal(audio(c).length, 0, JSON.stringify(o).slice(0, 80));
  }
});
await ok('one that says it does and will not is asked again with the words alone', async () => { const l = await ask({ model: 'lab/shy' }); assert.deepEqual(l.map((c) => audio(c).length), [1, 0]); });
await ok('which models take sound is told to someone signed in', async () => {
  const hears = async (m, c = cookie) => { const r = await fetch(`${BASE}/api/brain/hears?model=${m}`, { headers: { cookie: c } }); return r.status === 200 ? (await r.json()).hears : r.status; };
  assert.equal(await hears('lab/ears'), true); assert.equal(await hears('lab/deaf'), false); assert.equal(await hears('lab/ears', ''), 401);
});
await ok('may it cut in: asked of their own mind about their own presence, and WAIT is nothing', async () => {
  const b = { said: 'right I am in the taxi and I told the driver terminal five', presence, recent: [{ role: 'user', content: 'terminal two tomorrow' }], key: 'sk-or-lab', provider: 'openrouter', model: 'lab/cuts' }, may = async (o, c = cookie) => { const r = await post('/api/brain/may-i', { ...b, ...o }, c); return r.status === 200 ? (await r.json()).say : r.status; };
  assert.equal(await may({}), 'Terminal two, not five.'); const [c] = calls(); assert.match(JSON.stringify(c.messages), /THEM: terminal two tomorrow/); assert.equal(await may({ model: 'lab/ears' }), ''); calls();
  const t0 = Date.now(); assert.equal(await may({ model: 'lab/slow' }), 'Terminal two, not five.'); assert.ok(Date.now() - t0 < 2500, 'it waited for the turn to close'); calls();
  assert.equal(await may({}, ''), 401); assert.equal(await may({ presence: 'nobody' }), 400); assert.equal(await may({ said: 'hi' }), 400); assert.equal(await may({ key: undefined }), ''); assert.equal(calls().length, 0);
});
await ok('the sound is neither kept nor logged', () => {
  const bit = clip.slice(20000, 20060); assert.ok(!logged.includes(bit));
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); for (const f of walk(DATA)) assert.ok(!readFileSync(f, 'latin1').includes(bit), f);
});
clearTimeout(dog); end(); rmSync(DATA, { recursive: true, force: true });
console.log(`\n${n} checks passed`); process.exit(0);
