// ANY PLACE IT WANTS (src/place.mjs, places.mjs, src/places.js, /api/place): the world around a body, written by its AI.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { landUp, eyeAt, isChange, placeWhole, placeWith, readPlace } from '../src/place.mjs';
import { mendAsk } from '../places.mjs';
import { FIRST_PLACES } from '../src/first-places.mjs';
import { colorOf, parseHoloAsk, scrubTags } from '../src/tags.mjs';
import { swatch } from '../src/places.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (t) => readPlace(t, { colorOf });
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'y3k-place-'));
const { PLACE_HINT, placeAsk, placeSystem } = await import('../places.mjs');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok', name); };

const TEXT = readFileSync(new URL('./fakes/place.txt', import.meta.url), 'utf8').trim();
console.log('the language:');
await ok('a place is read: sky, light, land, water, things, weather, eye', () => {
  const p = read(TEXT); assert.deepEqual(p.odd, []); assert.equal(p.title, 'The quiet harbour');
  assert.equal(p.sky.length, 4); assert.equal(p.sun.a, -25); assert.ok(p.land.h); assert.equal(p.land.paints.length, 1); assert.equal(p.sea.y, -2);
  assert.deepEqual(p.things.map((t) => [t.kind, t.name, t.parts.length]), [['thing', 'boat', 2], ['many', 'reed', 1]]); assert.equal(p.things[1].n, 80); assert.equal(p.weather.snow.n, 0.3);
  assert.ok(Math.abs(eyeAt(p.eye, 1).turn) <= 4 && eyeAt(null, 1).turn === 0); assert.match(swatch(TEXT), /^linear-gradient\(#/);
});
await ok('a line that says nothing is left out and named, and the rest stands; nothing at all is null', () => {
  const p = read('sky #102030\nland #334455\n  height = nosuch + 1\nthing x 1 0 -9\n  wibble'); assert.equal(p.odd.length, 3); assert.ok(p.sky && p.land && !p.things.length);
  assert.equal(read('I would love to be by the sea.'), null); assert.equal(read(''), null);
  assert.ok(read('sky #102030\nlight white by sin(t*60)').odd[0].includes('flashes'), 'light over the whole sky that flashes');
});
await ok('nothing written in one can reach the program that draws it but arithmetic', () => {
  for (const bad of ['gl_FragColor.x', 'uSun', 'constructor', 'x} void main(){']) { const p = read(`sky #102030\nland #333333\n  height = ${bad}`); assert.equal(p.land.h, null, bad); }
  assert.match(read('sky #102030\nland #333333\n  height = noise(x, z)').land.vars[0], /^float lv0=/);
});
await ok('what small models write: a colour or mirror on a line of its own, a tube one number short', () => {
  const [t] = read('sky #102030\nthing hand 6 0 -14\n  box 0 1 0 1 2 1\n  tube .3 -.3 4.8 0 -.3 8.4\n  #b98a62\n  mirror').things;
  assert.equal(t.parts.length, 2); assert.ok(t.parts.every((q) => q.c === '#b98a62' && q.m)); assert.equal(t.parts[1].n.length, 7);
});
await ok('a few lines change it, and what is not named stays', () => {
  const p = read(placeWith(TEXT, 'fog .7 #8899aa; snow none; thing boat 3 0 -20 on sea; moon 20 30 #ffffff'));
  assert.equal(p.fog.n, 0.7); assert.deepEqual(read(placeWith(TEXT, 'mist .6 #ffffff -2')).mist, { n: 0.6, y: -2, c: '#ffffff' }); assert.equal(p.mist, null); assert.equal(p.weather.snow, undefined); assert.equal(p.things.find((t) => t.name === 'boat').at[2], -20); assert.equal(p.things.find((t) => t.name === 'boat').parts.length, 2, 'moved, and still built'); assert.ok(p.moon && p.sun && p.land.h);
  assert.ok(isChange('fog .6 #8899aa; snow .7')); assert.ok(isChange('sun none')); assert.ok(!isChange('a harbour at dusk')); assert.ok(!isChange('snow falling on a quiet city')); assert.ok(!isChange('sea of glass under two moons'));
});
await ok('while it is written, only what is whole is shown', () => {
  let last = 0; for (let i = 0; i <= TEXT.length; i += 7) { const n = placeWhole(TEXT.slice(0, i)); assert.ok(n >= last); last = n; if (n) assert.deepEqual(read(TEXT.slice(0, n) + '\nstars .1').odd, []); }
  assert.ok(last > TEXT.length / 2);
});
await ok('the ones to begin from are read whole, each with its own name', () => {
  assert.ok(FIRST_PLACES.length >= 6); assert.equal(new Set(FIRST_PLACES.map((p) => p.id)).size, FIRST_PLACES.length);
  for (const f of FIRST_PLACES) { const p = read(f.text); assert.deepEqual(p.odd, [], f.title); assert.equal(p.title, f.title); assert.match(f.id, /^own:[a-z]+$/); assert.ok(p.things.length, f.title); }
});
await ok('it is asked for silently, and the lesson and the hint teach what works', () => {
  assert.deepEqual(parseHoloAsk('Come. <<place: a harbour at dusk>>'), { place: 'a harbour at dusk' }); assert.equal(scrubTags('Come. <<place: fog .6; snow .7>>').trim(), 'Come.');
  const sys = placeSystem({ name: 'Wren', handle: 'wren', host: 'sam' }); assert.ok(sys.includes(FIRST_PLACES[0].text)); assert.ok(!/undefined|\$\{/.test(sys));
  const hint = PLACE_HINT('sam', ['The quiet harbour'], 'The quiet harbour'), marks = [...hint.matchAll(/<<place: ([^>]*)>>/g)].map((m) => m[1]);
  assert.ok(marks.some(isChange)); assert.deepEqual(read(marks.find(isChange)).odd, []); assert.ok(!/YOU ARE IN/.test(PLACE_HINT('sam')));
  assert.match(placeAsk({ wish: 'w', now: TEXT }), /as you wrote it/);
});

await ok('the distance one has flown is not carried into the next', () => {
  assert.match(readFileSync(new URL('../src/place-stage.js', import.meta.url), 'utf8'), /if \(!place \|\| place\.title !== p\.title\) \{ flown\.set\(0, 0\); u\.uGo\.value\.set\(0, 0\); walk\.reset\(\); lift = null; \} since = 0;[^\n]*\n    place = p;/);
});

await ok('the height of the land is known here too, so that the eye is kept out of it', () => {
  const at = (src, x, z) => landUp(read('place a\nsky #102030\nland #333333\n' + src).land, x, z);
  assert.equal(at('  hill = x*2\n  height = hill + z\n  height -= 1', 3, 4), 9); assert.equal(at('  y = 500', 0, 0), -2); assert.equal(landUp(null, 0, 0), -2);
  assert.ok(Math.abs(at('  height = smooth(0, 1, x)*noise(x, z)', 3, 4)) <= 1);
});
await ok('in a bright place its dust takes colour, and nowhere else', () => {
  const body = readFileSync(new URL('../src/body.js', import.meta.url), 'utf8');
  assert.match(body, /uDay: \{ value: 0 \}/); assert.match(body, /uniforms\.uDay\.value = lerp\(uniforms\.uDay\.value, envs\.glare\(\), k\); envs\.houseLights\(stage\.on && !stage\.quiet && !stage\.leaving, !!stage\.pose\);/); assert.match(body, /if \(vDay > 0\.001\)/);
});
await ok('it is told how high its land is where the eye stands', () => {
  const said = (h) => mendAsk({ text: `place a\nsky #102030\nland #333333\n  height = ${h}` });
  assert.match(said('-2'), /at -2\.0 under the eye[^\n]*Keep it under -1/); assert.match(said('3'), /too high/); assert.doesNotMatch(mendAsk({ text: 'place a\nsky #102030' }), /Your land/);
});
await ok('a wide bright sky is not glowed over until it is white, and a dark one keeps the glow', () => {
  const stage = readFileSync(new URL('../src/place-stage.js', import.meta.url), 'utf8'), glareOf = new Function(`${/export (function glareOf[\s\S]*?\n\})/.exec(stage)[1]}; return glareOf;`)();
  assert.equal(glareOf(read('place noon\nsky #6fa8dc #b8d4ec #e8eef4 #8a8a80')), 1); assert.equal(glareOf(read('place night\nsky #05060f #0b1024 #1a2038 #04050a')), 0); assert.equal(glareOf(null), 0);
  assert.match(readFileSync(new URL('../src/body.js', import.meta.url), 'utf8'), /bloom\.threshold = lerp\(bloom\.threshold, 0\.35 \+ 0\.42 \* envs\.glare\(\), k\);/);
});

console.log('\nthe site:');
const DATA = mkdtempSync(join(tmpdir(), 'y3k-place-')), port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), BASE = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['--import', './test/fakes/brain-holo.mjs', 'server.mjs'], { cwd: ROOT, stdio: 'ignore',
  env: { ...process.env, PORT: String(port), DATA_DIR: DATA, RENDER: '', CODE_ROLLOUT: '', MODEL: '', ANTHROPIC_API_KEY: '', FOUNDER_PASSWORD: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' } });
const dog = setTimeout(() => { child.kill('SIGKILL'); console.error('place: timed out'); process.exit(1); }, 60000);
process.on('exit', () => { try { child.kill('SIGKILL'); } catch { /* gone */ } });
for (let i = 0; i < 300; i++) { try { if ((await fetch(BASE + '/api/health')).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 120)); }
const post = (path, body, cookie) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const list = (cookie) => fetch(BASE + '/api/place', { headers: { cookie } }).then((r) => r.json()).then((j) => j.places);
const events = async (res) => [...(await res.text()).matchAll(/event: (.*)\ndata: (.*)/g)].map((m) => [m[1], JSON.parse(m[2])]);
try {
  const join_ = async (u) => ((await post('/api/auth/signup', { email: u + '@example.com', username: u, password: 'a-long-password-1', age17: true, terms: true })).headers.get('set-cookie') || '').split(';')[0];
  const wren = await join_('wren'), sam = await join_('sam'), KEY = { key: 'sk-ant-holo-test', provider: 'anthropic' };
  await ok('one is made, sent as its pieces are whole, and kept', async () => {
    const e = await events(await post('/api/place', { wish: 'a harbour', ...KEY }, wren)), [last, d] = e.at(-1);
    assert.equal(last, 'done'); assert.equal(d.place.title, 'The quiet harbour'); assert.ok(e.filter(([n]) => n === 'part').length > 2); assert.ok(TEXT.startsWith(e.filter(([n]) => n === 'part').map(([, p]) => p.add).join('')));
    assert.deepEqual((await list(wren)).map((p) => p.title), ['The quiet harbour']); assert.deepEqual(await list(sam), []);
  });
  await ok('a few lines of it are changed with no mind asked, and only by its own person', async () => {
    const [p] = await list(wren), change = (who) => post('/api/place', { change: { id: p.id, lines: 'fog .8 #8899aa' } }, who);
    assert.equal((await change(sam)).status, 400); assert.equal((await change(wren)).status, 200); assert.match((await list(wren))[0].text, /fog \.8 #8899aa/); assert.equal((await list(wren)).length, 1);
    const own = (await (await post('/api/place', { change: { first: 'own:pines', lines: 'snow none' } }, wren)).json()).place; assert.ok(!/^snow/m.test(own.text)); assert.equal((await list(wren)).length, 2, 'one written for anyone becomes its own when changed');
  });
  await ok('it looks at one it made and writes some of it again; and one it finds good is left alone', async () => {
    const pic = Buffer.from('not really a picture').toString('base64'), [{ id }] = (await list(wren)).filter((p) => p.title === 'The quiet harbour'), before = (await list(wren)).length;
    const mend = async (more, who = wren) => post('/api/place', { mend: id, picture: pic, wish: 'a harbour', ...KEY, ...more }, who);
    assert.deepEqual((await events(await mend({ wish: 'fine as it is' }))).at(-1)[1].mended, false);
    const e = await events(await mend()), d = e.at(-1)[1]; assert.equal(d.mended, true); assert.deepEqual(e.map(([n]) => n), ['done'], 'its lines are not shown as a place');
    assert.match(d.place.text, /fog \.9 #112233/); assert.equal(read(d.place.text).things.find((t) => t.name === 'boat').parts.length, 2); assert.equal(d.place.id, id); assert.equal((await list(wren)).length, before, 'the same place, not another');
    const undo = async (who = wren) => post('/api/place', { undo: id }, who); assert.doesNotMatch((await (await undo()).json()).place.text, /#112233/, 'as it was'); assert.match((await (await undo()).json()).place.text, /#112233/, 'and as it is now'); assert.equal((await undo(sam)).status, 404);
    assert.equal((await mend({}, sam)).status, 400); assert.equal((await mend({ picture: 'no <picture>' })).status, 400); assert.equal((await mend({ mend: 'nothing' })).status, 400);
  });
  await ok('a picture alone is a wish', async () => { const e = await events(await post('/api/place', { picture: Buffer.from('x').toString('base64'), ...KEY }, wren)); assert.equal(e.at(-1)[0], 'done'); assert.equal((await (await post('/api/place', { forget: e.at(-1)[1].place.id }, wren)).json()).ok, true); });
  await ok('an unreadable one is said to be; it takes someone signed in, with a mind; and one is forgotten when they say so', async () => {
    assert.deepEqual((await events(await post('/api/place', { wish: 'a broken one', ...KEY }, wren))).at(-1), ['error', { why: 'unread' }]); assert.equal((await list(wren)).length, 2);
    assert.equal((await post('/api/place', { wish: 'x', ...KEY })).status, 401); assert.equal((await fetch(BASE + '/api/place')).status, 401); assert.equal((await post('/api/place', { wish: ' ', ...KEY }, wren)).status, 400);
    assert.equal((await (await post('/api/place', { wish: 'x' }, wren)).json()).available, false);
    const { id } = (await list(wren))[0]; assert.equal((await (await post('/api/place', { forget: id }, sam)).json()).ok, false); assert.equal((await (await post('/api/place', { forget: id }, wren)).json()).ok, true); assert.equal((await list(wren)).length, 1);
    // in the file its holograms are in: what is copied for them, and forgotten with the account, is so with these
    assert.ok(Object.values(JSON.parse(readFileSync(join(DATA, '.holograms.json'), 'utf8')))[0].places.length); assert.notEqual((await fetch(BASE + '/places.mjs')).status, 200);
  });
} finally { clearTimeout(dog); child.kill('SIGKILL'); rmSync(DATA, { recursive: true, force: true }); rmSync(process.env.DATA_DIR, { recursive: true, force: true }); }
ok('before a bright sky a film leaves its light meter out, at night it does not', () => {      // 25 Dec 2026: balloons by day were turned down until they were black
  const stage = readFileSync(new URL('../src/place-stage.js', import.meta.url), 'utf8'), dayOf = new Function(`${/\n(const lightOf = [^\n]*)/.exec(stage)[1]} ${/export (function dayOf[^\n]*)/.exec(stage)[1]} return dayOf;`)();
  const at = (sky) => ({ sky }); assert.equal(dayOf(null), 0); assert.equal(dayOf(at(['#03060f', '#081226', '#16233e', '#000000'])), 0);
  assert.equal(dayOf(at(['#2f78c8', '#7ab4e6', '#d8ecf6', '#8aa8b8'])), 1); const dawn = dayOf(at(['#1c2f5c', '#8a6a90', '#ffb27a', '#2a2a40'])); assert.ok(dawn > 0.3 && dawn < 1, String(dawn)); });

console.log(`\n${passed} checks passed.`);
process.exit(0);
