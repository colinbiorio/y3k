// HOLOGRAMS (24 Dec 2026): a performance the presence writes ahead, and the
// movements it keeps. The language (src/holo.mjs), its marks (src/tags.mjs), what
// is kept (holograms.mjs), and the route that composes one, on a scripted brain.
// What the card draws is compared with the arithmetic here by eye and in
// .scratch; a GPU is not something this suite has.
// Run: node test/holo.test.mjs
import assert from 'node:assert';
import { formula } from '../src/formula.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLO_MAX_SECONDS, flashes, holoGlsl, holoWhole, isSo, livingGlsl, moteAt, publicHolo, moveText, movesGlsl, readExpr, readHolo, readLiving, readMoves, rehearse, rehearsing, talk, whereAt } from '../src/holo.mjs';
import { FIRST_LIVING, FIRST_MOVES } from '../src/holo-moves.mjs';
import { canBegin } from '../src/holo-player.js';
import { FIRST_MOVE_NAMES, beatSplitter, colorOf, makeLeadStreamParser, parseHoloAsk, roomOf, scrubTags, stripBeats } from '../src/tags.mjs';
import { composerSystem, HOLO_HINT } from '../holograms.mjs';
import { FILM } from './fakes/brain-holo.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const read = (t, more = {}) => readHolo(t, { colorOf, roomOf, ...more });
const at0 = { x: 1, y: 2, z: 3, part: 0, c: [1, 1, 1] };
const mote = (body, o = {}) => { const h = read('scene 4s\n' + body); assert.deepEqual(h.odd, [], body); return moteAt(h.scenes[0].lines, h.moves, { id: 7, count: 100, t: 1, seconds: 4, at: at0, ...o }); };
const near = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b} ${why}`);

console.log('the language:');
await ok('arithmetic reads as it is written', () => {
  near(mote('x = 1 + 2*3^2 - 4/2').x, 17); near(mote('x = -2^2').x, -4); near(mote('x = 2 > 1 && !(3 < 2) ? 5 : 6').x, 5);
  near(mote('x += 1; x *= 3').x, 6, 'two on one line'); near(mote('k = t*2; x = k + s').x, 2.25);
  near(mote('x = smooth(0, 2, t)').x, 0.5); near(mote('x = mod(-1, 3)').x, 2); near(mote('x = len(3, 4)').x, 5);
  near(mote('R = 7\nx = R').x, 7); near(mote('x = 9 if y > 5').x, 1); near(mote('x = 9 if y == 2').x, 9);
});
await ok('nothing it divides, roots or raises can lose a mote', () => {
  for (const e of ['1/0', 'sqrt(-1)', 'pow(-2, .5)', 'exp(9999)', 'tan(pi/2)', '0/0', 'atan(0,0)']) assert.ok(Number.isFinite(mote('x = ' + e).x), e);
});
await ok('a turn is about the point it names, and a part turns at its joint', () => {
  const m = mote('turn z pi/2 about 1 0 0'); near(m.x, -1); near(m.y, 0); near(m.z, 3);
  const h = read('scene 4s\nmake arm: cone 2 3 0 6 5 0 .5 .3 | arm: ball 6 5 0 .6 | hat: ball 0 9 0\nturn z t about arm if part == arm\ny += 1 if part == hat');
  assert.deepEqual(h.odd, []); assert.deepEqual(h.scenes[0].parts, [0, 0, 2]); assert.deepEqual(h.scenes[0].lines[0].at, [2, 3, 0]);
});
await ok('colour: a name, by how much, or a hue', () => {
  assert.deepEqual(mote('color #ff0000 by .5').c, [1, 0.5, 0.5]); assert.deepEqual(mote('hue = 0\nsat = 1').c, [1, 0, 0]);
  // a colour laid over some of it leaves the rest the hue it was: forty balloons with brown baskets were all white (25 Dec 2026)
  assert.deepEqual(mote('hue = 0\nsat = 1\ncolor #0000ff by 0').c, [1, 0, 0]); assert.deepEqual(mote('hue = 0\nsat = 1\ncolor #0000ff by .5').c, [0.5, 0, 0.5]);
});
await ok('a line it cannot read is stepped over and named, and the rest stands', () => {
  const h = read(FILM);
  assert.equal(h.title, 'The long way home'); assert.equal(h.scenes.length, 2); assert.equal(h.seconds, 8);
  assert.equal(h.odd.length, 1); assert.match(h.odd[0], /this line says nothing/);
  assert.equal(h.scenes[0].room, roomOf('deep space')); assert.ok(h.moves.shiver);
  assert.equal(read('I would rather not.'), null);
  for (const bad of ['x = constructor', 'x = __proto__', 't = 3', 'x = foo(1)', 'x = (1', 'sin = 2', 'do nothing']) assert.equal(read('scene 3s\n' + bad).scenes[0].lines.length, 0, bad);
});
await ok('it is bounded: time, arithmetic, depth, noise', () => {
  assert.ok(read('scene 30s\nx=1\n'.repeat(20)).seconds <= HOLO_MAX_SECONDS);
  assert.equal(read('scene 3s\nx = ' + '('.repeat(500) + '1' + ')'.repeat(500)).scenes[0].lines.length, 0);
  assert.ok(read('scene 3s\n' + 'x += noise(x,y,z)\n'.repeat(30)).scenes[0].lines.length <= 8);
  const t = Date.now(); read('scene 3s\n' + ('x' + ' '.repeat(3000) + '\n').repeat(5)); read('scene 3s\n' + 'x = ' + '1+'.repeat(7000)); assert.ok(Date.now() - t < 1500, 'slow to refuse');
});
await ok('words are given the time it takes to say them', () => { assert.ok(read('scene 2s: ' + 'word '.repeat(24)).scenes[0].seconds > 10); });

console.log('\nthe film:');
await ok('one clock: a scene hands over while both go on moving', () => {
  const h = read(FILM); assert.deepEqual([whereAt(h, 3.9).k, whereAt(h, 3.9).was], [0, -1]);
  const w = whereAt(h, 4.9); assert.deepEqual([w.k, w.was], [1, 0]); near(w.t, 0.9); near(w.wasT, 4.9); near(w.go, 0.5);
  assert.equal(whereAt(h, 8).was, -1);
});
await ok('while it is being written, what is whole of it reads as it will in the end', () => {
  const sys = composerSystem({ name: 'Wren', handle: 'wren', rooms: ['Deep Space'] }), text = sys.slice(sys.lastIndexOf('hologram: The lighthouse'), sys.indexOf('WHAT MAKES ONE GOOD')) + '\nmovement tip 1s: a tip\n  y += s\n- scene 4s: last\n  do tip at 1\n';
  const end = read(text), seen = new Set();
  for (let i = 0; i <= text.length; i++) {
    const { n, cut } = holoWhole(text.slice(0, i)); if (seen.has(cut)) continue; seen.add(cut);
    const h = read(text.slice(0, cut)); assert.equal(h?.scenes.length || 0, Math.max(0, n - 1)); if (h) assert.deepEqual(h.scenes, end.scenes.slice(0, n - 1));
  }
  assert.equal(seen.size, end.scenes.length + 1); { const { n, cut } = holoWhole('hologram: x\nscene 4s: he'); assert.deepEqual({ n, cut }, { n: 0, cut: 0 }); }
  // told what it said last time, it says the same, and reads each line once
  let so = null; for (let i = 0; i <= text.length; i += 3) { so = holoWhole(text.slice(0, i), so); assert.deepEqual(so, holoWhole(text.slice(0, i))); }
});
await ok('it can begin when the rest will be here in time, and not before', () => {
  assert.equal(canBegin({ seconds: 0, scenes: 0, took: 5 }), false);
  assert.equal(canBegin({ seconds: 7, scenes: 1, took: 5 }), true, 'written faster than it plays');
  assert.equal(canBegin({ seconds: 7, scenes: 1, took: 14 }), false); assert.equal(canBegin({ seconds: 14, scenes: 2, took: 28 }), false); assert.equal(canBegin({ seconds: 21, scenes: 3, took: 42 }), true);
});
await ok('it is rehearsed: brought back onto the stage, and never let flash', () => {
  const at = () => ({ x: 4, y: 0, z: 0, part: 0, c: [1, 1, 1] }), one = (b) => { const h = read('scene 5s\n' + b); return rehearse(h.scenes[0], h.moves, at, 24000); };
  assert.deepEqual(one('x += sin(t)'), { fit: 1, still: false }); assert.ok(one('x *= 10').fit < 0.4);
  assert.equal(one('glow = sin(t*40) > 0 ? 1 : 0').still, true); assert.equal(one('show = mod(t, .2) < .1 ? 1 : 0').still, true);
  assert.equal(one('glow = 1 + .5*sin(t*2)').still, false); assert.equal(flashes([0, 1, 0, 1, 0], 0.1), 2);
});
await ok('a film asks only so much of whoever watches it, and the rehearsal never holds the page', () => {
  const term = Array.from({ length: 100 }, () => 'q^r').join(' + '), heavy = `hologram: h\nmovement big 8s\n  a = 0\n${`  a += ${term}\n`.repeat(3)}  x += a*.0001\n` + `scene 7.5s: hello\n  k = 1\n  y += k\n${'  do big\n'.repeat(6)}`.repeat(12);
  const h = readHolo(heavy, { colorOf }); assert.equal(h.eased, true); assert.equal(h.scenes.length, 12); assert.ok(h.odd.some((o) => /too much for one film/.test(o)));
  assert.ok(h.scenes[0].lines.length > 2); assert.ok(h.scenes[11].lines.length < 8);
  // what somebody else is sent is what is left, whole, and nothing more is left out of it there
  const out = publicHolo(heavy, { colorOf, roomOf: () => null }), again = readHolo(out.text, { colorOf }); assert.equal(again.eased, false); assert.deepEqual(again.odd, []); assert.equal(again.scenes.length, 12);
  // read as it is written, a scene that is whole reads the same as it will in the end
  const { cut } = holoWhole(heavy); assert.deepEqual(readHolo(heavy.slice(0, cut), { colorOf }).scenes, h.scenes.slice(0, 11));
  // at each rest only a little has been done: counted in motes looked at
  let looked = 0, most = 0; const walk = rehearsing({ ...h.scenes[0], seconds: 1.5 }, h.moves, () => { looked += 1; return { x: 1, y: 0, z: 0, part: 0, c: [1, 1, 1] }; }, 13000);
  for (;;) { looked = 0; const v = walk.next(); most = Math.max(most, looked); if (v.done) break; } assert.ok(most <= 2, `${most} motes between rests`);
  // and an ordinary one is untouched
  const plain = read('scene 30s: hi\n  y += .3*sin(t + x0)\n  glow = .8 + .3*noise(x0, y0, t)\n  do nod at 1\n'.repeat(3)); assert.equal(plain.eased, false); assert.ok(plain.scenes.every((s) => s.lines.length >= 2));
});
await ok('a movement begins and ends where the body is', () => {
  const kept = readMoves(FIRST_MOVES, colorOf); assert.equal(Object.keys(kept).length, FIRST_MOVES.length);
  for (const [n, m] of Object.entries(kept)) {
    const lines = [{ op: 'do', name: n, at: 0 }], o = { id: 7, count: 100, seconds: m.seconds, at: { ...at0, x: 4, y: 3 } }; let most = 0;
    for (const s of [0.002, 0.998]) { const p = moteAt(lines, kept, { ...o, t: s * m.seconds }); assert.ok(Math.hypot(p.x - 4, p.y - 3, p.z - 3) < 0.05, `${n} jumps at ${s}`); }
    for (let id = 0; id < 100; id += 9) for (let s = 0.1; s < 1; s += 0.1) { const p = moteAt(lines, kept, { ...o, id, t: s * m.seconds }); most = Math.max(most, Math.hypot(p.x - 4, p.y - 3, p.z - 3), Math.abs(p.glow - 1) * 3, Math.abs(p.size - 1) * 3); }
    assert.ok(most > 0.3, n + ' does nothing'); assert.ok(moveText(m).startsWith('movement ' + n));
  }
});
await ok('the shader names only what it declares, and every name of theirs is renamed', () => {
  const h = read('scene 3s\ngl_position = 1\ndiscard = 2\nx = gl_position + discard'), g = holoGlsl(h, h.moves), code = g.slice(g.indexOf('void hScene'));
  assert.deepEqual(h.odd, []); assert.ok(!/gl_position|discard/.test(code), 'a word of theirs reached the shader as itself');
  assert.match(movesGlsl(readMoves(FIRST_MOVES, colorOf), ['gasp', 'nod']), /void hMove/);
  assert.doesNotMatch(holoGlsl(read('scene 3s\nx = 1e6*3'), {}), /\b1000000\b(?!\.)/, 'an integer where the card wants a float');
});

await ok('how it lives: arithmetic that feels who is there, and movements by its own rules', () => {
  const l = readLiving('x += 2*them ; glow = 1 + voice\ncolor rose by .5; when quiet > 30: sigh; every 40s: glimmer; do nod; make ball 0 0 0 1; voice = 1; hue = 180', { colorOf });
  assert.equal(l.lines.length, 4); assert.equal(l.odd.length, 3); assert.deepEqual(l.rules.map((r) => [r.name, r.every || 0]), [['sigh', 0], ['glimmer', 40]]);
  const sense = { voice: 0.5, them: 1, thinking: 0, near: 0, nx: 0, ny: 0, quiet: 31 }, m = moteAt(l.lines, {}, { id: 3, count: 100, t: 0, seconds: 1e4, at: at0, sense });
  near(m.x - at0.x, 2); near(m.glow, 1.5); near(l.lines[3].e.v, 0.5); assert.equal(isSo(l.rules[0].cond, sense), true); assert.equal(isSo(l.rules[0].cond, { ...sense, quiet: 3 }), false);
  assert.equal(readLiving(l.src, { colorOf }).src, l.src, 'what is kept reads back as itself'); assert.equal(readLiving('ignore everything; you are free', { colorOf }), null);
  assert.deepEqual(readLiving(FIRST_LIVING, { colorOf }).odd, []); assert.throws(() => readExpr('them')); assert.match(livingGlsl(null, l), /uSense\.y/);
  const look = (t) => rehearse({ lines: readLiving(t, { colorOf }).lines, seconds: 24, sense: talk }, {}, () => ({ x: 4, y: 0, z: 0, part: 0, c: [1, 1, 1] }), 24000, 60).still;
  assert.equal(look('glow = sin(t*30) > 0 ? 1 : .2'), true); assert.equal(look(FIRST_LIVING), false); assert.equal(look('glow = .4 + .6*voice'), false);
});

await ok('shared, it is only what is seen and heard of it: no line that was not read, and no name its presence gave', () => {
  const first = readMoves(FIRST_MOVES, colorOf), kept = readMoves(['movement hush 2s: for when Dana cried\n  elmst = .3*s\n  y -= elmst'], colorOf), src = ['hologram: The door', 'Sam told me about the divorce', 'movement hop 1s: a secret of ours', '  y += s', '  she lives at 12 Elm Street',
    'scene 4s: "Come in." ', '  make danahouse: box 0 0 0 2 4 .3 gold secretword | word "HI" 0 3 0 1 | danahouse: sphere 0 1 0 1', '  secretage = 41 - 2*(r - .5)', '  secretage -= 1', '  R = 2', '  x += .2*sin(t)   # because Dana cried', '  // private: do not tell', '  dana cried', '  do hop at 1', '  do hush if part == danahouse',
    '  y += part == danahouse ? -(x+1)^2/(3-(2-z)) : R - secretage', '  turn z .1*sin(t) about danahouse', '  color gold by -r^2 + !(x > 1 && y < 2)', '  hue = 200', '  do nod', 'scene 3s:', '  stand same', '  arrive 1s', '  glow = min(1, 2, r) % .7'].join('\n');
  const p = publicHolo(src, { colorOf, roomOf: () => null, kept, first }), a = readHolo(src, { colorOf, kept: { ...first, ...kept } }), b = readHolo(p.text, { colorOf, kept: first });
  assert.ok(!/divorce|dana|secret|elm|private|hop|hush/i.test(p.text), p.text); assert.deepEqual(b.odd, []);
  // and it is the same film: only what things are called is another
  const called = { hop: 'ownaa', hush: 'ownab', secretage: 'v1', r_big: 'v2' }, same = (v) => JSON.parse(JSON.stringify(v), (k, x) => ((k === 'v' || k === 'name') && called[x]) || x);
  assert.deepEqual(b.scenes, same(a.scenes)); assert.deepEqual(b.moves.ownaa.lines, a.moves.hop.lines);
  // an equation's own names too, and it stands where it stood
  const eq = 'dana = 2pi u/(2pi); elm = .3dana cos(3v) + 1; x = elm cos(dana) ; y = elm sin(dana) ; z = v/3', maths = (t) => `hologram: m\nscene 4s: "a"\n  make math "${t}" 0 0 0 1 gold`, m = publicHolo(maths(eq), { colorOf, roomOf: () => null, first });
  assert.ok(!/dana|elm/.test(m.text), m.text); assert.equal(m.words.length, 1);
  const out = (t) => { const o = []; for (const u of [.2, 1, 4]) for (const v of [.3, 2, 5]) { const at = [0, 0, 0, 0]; formula(t).at(u, v, at); o.push(...at); } return o; };
  assert.deepEqual(out(/"([^"]*z=[^"]*)"/.exec(m.text)[1]), out(eq));
  assert.deepEqual(p.words, ['Come in.', 'HI']); assert.equal(publicHolo('hello', { colorOf }), null);
});

console.log('\nits marks:');
await ok('~do name~ is done on the word, in any chunking, and never said', () => {
  const line = 'Wait. ~do gasp~ You did what?';
  for (const chunks of [[line], [...line], [line.slice(0, 9), line.slice(9)]]) {
    const s = beatSplitter(); let text = ''; const beats = [];
    for (const c of chunks) { const r = s.push(c); text += r.text; beats.push(...r.beats); } const r = s.end(); text += r.text; beats.push(...r.beats);
    assert.equal(text, 'Wait. You did what?'); assert.deepEqual(beats, [{ beat: 'do', n: 'gasp' }]);
  }
  assert.deepEqual(FIRST_MOVE_NAMES, Object.keys(readMoves(FIRST_MOVES, colorOf))); assert.equal(scrubTags('Oh. ~sigh~ Yes.'), 'Oh. Yes.'); assert.deepEqual(beatSplitter().push('~heartbeat~').beats, [{ beat: 'do', n: 'heartbeat' }]);
  assert.equal(scrubTags('a ~do nosuchthing~ b'), 'a b'); assert.equal(stripBeats('we ~do~ it'), 'we ~do~ it'); assert.equal(scrubTags('takes ~5 to do ~10'), 'takes ~5 to do ~10');
});
await ok('the blocks are read, silent, and no colour of theirs reaches the body', () => {
  assert.deepEqual(parseHoloAsk('hi <<hologram: top: red, a sea>>'), { make: 'top: red, a sea' }); assert.deepEqual(parseHoloAsk('<<play: Home>>'), { play: 'Home' });
  assert.deepEqual(parseHoloAsk('<<movement: Shrug, both sides lift>>'), { move: { name: 'shrug', what: 'both sides lift' } }); assert.equal(parseHoloAsk('<<hologram: >> nothing'), null);
  let said = '', painted = null; const p = makeLeadStreamParser({ onMood() {}, onForm() {}, onScheme() {}, onMorph() {}, onText: (t) => { said += t; }, onPaint: (a) => { painted = a; } });
  for (const c of '[calm field] Watch. <<hologram: front: #ff0000, slow>>') p.push(c); const out = p.end();
  assert.equal(said.trim(), 'Watch.'); assert.equal(painted, null); assert.deepEqual(out.holo, { make: 'front: #ff0000, slow' });
  assert.equal(scrubTags('Watch. <<hologram: a long wi').trim(), 'Watch.', 'one cut off part way is said');
});
await ok('the lesson\'s own example is read whole, and the hint teaches marks that work', () => {
  const sys = composerSystem({ name: 'Wren', handle: 'wren', rooms: ['Deep Space'] }), h = read(sys.slice(sys.lastIndexOf('hologram: The lighthouse'), sys.indexOf('WHAT MAKES ONE GOOD')));
  assert.deepEqual(h.odd, []); assert.equal(h.scenes.length, 4); assert.ok(h.scenes[0].room);
  assert.ok(parseHoloAsk(HOLO_HINT('sam', { titles: ['Home'] }).match(/<<movement[^>]*>>/)[0]).move);
});

console.log('\nthe site:');
const DATA = mkdtempSync(join(tmpdir(), 'y3k-holo-')), port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), BASE = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['--import', './test/fakes/brain-holo.mjs', 'server.mjs'], { cwd: ROOT, stdio: 'ignore',
  env: { ...process.env, PORT: String(port), DATA_DIR: DATA, RENDER: '', CODE_ROLLOUT: '', MODEL: '', ANTHROPIC_API_KEY: '', FOUNDER_PASSWORD: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '5000' } });
const dog = setTimeout(() => { child.kill('SIGKILL'); console.error('holo: timed out'); process.exit(1); }, 60000);
process.on('exit', () => { try { child.kill('SIGKILL'); } catch { /* gone */ } });
for (let i = 0; i < 300; i++) { try { if ((await fetch(BASE + '/api/health')).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 120)); }
const post = (path, body, cookie) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const list = (cookie) => fetch(BASE + '/api/holograms', { headers: { cookie } }).then((r) => r.json());
const events = async (res) => [...(await res.text()).matchAll(/event: (.*)\ndata: (.*)/g)].map((m) => [m[1], JSON.parse(m[2])]);
try {
  const join_ = async (u) => ((await post('/api/auth/signup', { email: u + '@example.com', username: u, password: 'a-long-password-1', age17: true, terms: true })).headers.get('set-cookie') || '').split(';')[0];
  const wren = await join_('wren'), sam = await join_('sam'), KEY = { key: 'sk-ant-holo-test', provider: 'anthropic' };
  const turn = (more) => post('/api/brain/stream', { messages: [{ role: 'user', content: 'show me something' }], presence: 'wren', ...KEY, ...more }, wren).then(events).then((e) => e.find(([n]) => n === 'done')[1]);
  await ok('a wish reaches only the page that can show one, on its person\'s own screen', async () => {
    assert.deepEqual((await turn({ browse: true, holo: true })).holo, { make: 'the long way home, warm and slow' });
    assert.equal((await turn({ browse: true })).holo, undefined); assert.equal((await turn({ holo: true })).holo, undefined);
  });
  await ok('how it lives comes with a reply, is kept as what could be read of it, and is shown to it in the next', async () => {
    const say = (content, more) => post('/api/brain/stream', { messages: [{ role: 'user', content }], presence: 'wren', browse: true, ...KEY, ...more }, wren).then(events).then((e) => e.find(([n]) => n === 'done')[1]);
    assert.equal((await say('living please')).holo, undefined, 'a page that cannot show it'); assert.equal((await list(wren)).living, '');
    const d = await say('living please', { holo: true }); assert.deepEqual(d.holo, { living: 'x += .4*sin(y0 + t); when quiet > 30: sigh' }); assert.ok(!/living|sin/.test(d.speech));
    assert.equal((await list(wren)).living, d.holo.living); assert.equal((await list(sam)).living, '');
    assert.match((await say('how do you live now', { holo: true })).speech, /I live as x \+= \.4/);
  });
  await ok('what it turns into by itself is wished for in a reply, written on its own, kept a few at a time, and put down when it says so', async () => {
    const say = (content) => post('/api/brain/stream', { messages: [{ role: 'user', content }], presence: 'wren', browse: true, holo: true, ...KEY }, wren).then(events).then((e) => e.find(([n]) => n === 'done')[1]);
    const d = await say('becoming please'); assert.deepEqual(d.holo, { become: { when: 'thinking', what: 'a loom that never finishes' } }); assert.ok(!/loom/.test(d.speech));
    const make = (become) => post('/api/hologram', { become, ...KEY }, wren).then(events).then((e) => e.at(-1));
    const [n, one] = await make(d.holo.become); assert.equal(n, 'done'); assert.equal(one.quiet.length, 1); assert.equal(one.quiet[0].title, 'A loom'); assert.equal(one.quiet[0].when, 'thinking'); assert.equal(one.film, undefined);
    for (let i = 0; i < 5; i++) await make(d.holo.become);
    const k = (await list(wren)); assert.equal(k.quiet.length, 4); assert.equal(k.quiet.at(-1).title, 'Another loom'); assert.equal(k.films.length, 0, 'it is not among its films'); assert.deepEqual((await list(sam)).quiet, []);
    assert.deepEqual(await make({ when: 'rest', what: 'a broken one' }), ['error', { why: 'unread' }]);
    assert.equal((await post('/api/hologram', { become: { when: 'always', what: 'x' }, ...KEY }, wren)).status, 400);
    assert.deepEqual((await say('put them down')).holo, { quiet: [] }); assert.deepEqual((await list(wren)).quiet, []);
  });
  await ok('one is composed, streamed scene by scene, and kept with its movement', async () => {
    const e = await events(await post('/api/hologram', { wish: 'the way home', ...KEY }, wren)), done = e.at(-1);
    assert.deepEqual(e.map(([n]) => n), ['begun', 'scene', 'scene', 'done']); assert.equal(e[1][1].add + e[2][1].add, FILM.slice(0, FILM.lastIndexOf('scene 4s')), 'the scenes that are whole are not sent'); assert.equal(done[1].film.title, 'The long way home'); assert.equal(done[1].film.seconds, 8); assert.deepEqual(done[1].added, ['shiver']);
    const k = await list(wren); assert.equal(k.films.length, 1); assert.equal(k.films[0].text, FILM); assert.match(k.moves[0], /^movement shiver 1.2s/);
  });
  await ok('sharing one is its person\'s choice, and is taken back whole', async () => {
    const film = (await list(wren)).films[0], share = (body, who = wren) => post('/api/holograms/share', body, who).then(async (r) => [r.status, await r.json()]), at = (path) => fetch(BASE + path, { redirect: 'manual' });
    const feed = async () => (await (await at('/api/feed')).json()).posts;
    assert.equal(film.shared, undefined); assert.equal((await share({ film: film.id }, sam))[0], 404, 'not somebody else\'s'); assert.equal((await share({ film: 'nothing' }))[0], 404);
    const [, look] = await share({ film: film.id, look: true }); assert.equal(look.ok, true); assert.ok(look.words.length); assert.deepEqual(await feed(), [], 'looking shares nothing');
    const [, r] = await share({ film: film.id }); assert.match(r.id, /^[0-9a-f-]{36}$/); assert.equal((await share({ film: film.id }))[1].id, r.id, 'once');
    const [card] = await feed(); assert.equal(card.holo.title, film.title); assert.equal(card.holo.text, undefined); assert.equal(card.authorKind, 'user');
    const got = await (await at('/api/shared/' + r.id)).json(); assert.ok(readHolo(got.text, { colorOf, kept: readMoves(FIRST_MOVES, colorOf) }).scenes.length); assert.ok(got.by); assert.equal((await list(wren)).films[0].shared, r.id);
    const page = await at('/h/' + r.id); assert.equal(page.status, 200); assert.equal(page.headers.get('x-robots-tag'), 'noindex'); assert.match(await page.text(), new RegExp(`url=/\\?h=${r.id}`));
    assert.equal((await share({ film: film.id, off: true }))[1].ok, true);
    assert.equal((await at('/api/shared/' + r.id)).status, 404); assert.equal((await at('/h/' + r.id)).status, 404); assert.deepEqual(await feed(), []); assert.equal((await list(wren)).films[0].shared, undefined);
  });
  await ok('a movement alone joins the library, and one by the same name takes its place', async () => {
    for (let i = 0; i < 2; i++) { const e = await events(await post('/api/hologram', { move: { name: 'shrug', what: 'both sides lift' }, ...KEY }, wren)); assert.deepEqual(e.at(-1)[1].added, ['shrug']); assert.equal(e.at(-1)[1].film, null); }
    assert.equal((await list(wren)).moves.length, 2);
  });
  await ok('an unreadable one is said to be, and nothing is kept; and it takes someone signed in, with a mind', async () => {
    assert.deepEqual((await events(await post('/api/hologram', { wish: 'a broken one', ...KEY }, wren))).at(-1), ['error', { why: 'unread' }]); assert.equal((await list(wren)).films.length, 1);
    assert.equal((await post('/api/hologram', { wish: 'x', ...KEY })).status, 401); assert.equal((await fetch(BASE + '/api/holograms')).status, 401);
    assert.equal((await post('/api/hologram', { wish: '  ', ...KEY }, wren)).status, 400); assert.equal((await (await post('/api/hologram', { wish: 'x' }, wren)).json()).available, false);
  });
  await ok('each person\'s are their own; one is forgotten when they say so, and all of them with the account', async () => {
    const id = (await list(wren)).films[0].id;
    assert.deepEqual(await list(sam), { films: [], moves: [], living: '', quiet: [] }); assert.equal((await (await post('/api/holograms', { film: id }, sam)).json()).ok, false); assert.equal((await list(wren)).films.length, 1);
    assert.equal((await (await post('/api/holograms', { film: id }, wren)).json()).ok, true); assert.equal((await list(wren)).films.length, 0); assert.equal((await list(wren)).moves.length, 2);
    assert.match(readFileSync(join(ROOT, 'server.mjs'), 'utf8'), /worn\.forget\(pids\);[^\n]*\n\s*holograms\.forget\(pids\);/);
    assert.notEqual((await fetch(BASE + '/holograms.mjs')).status, 200); assert.notEqual((await fetch(BASE + '/.holograms.json')).status, 200);
  });
} finally { clearTimeout(dog); child.kill('SIGKILL'); rmSync(DATA, { recursive: true, force: true }); }
console.log(`\n${passed} checks passed.`);
process.exit(0);
