// MAKE: a form out of parts. The words are read, nothing a stranger sends gets through unrebuilt, the motes stand
// where the words say, and what was made is still there another day.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const DATA = mkdtempSync(join(tmpdir(), 'y3k-make-')); process.env.DATA_DIR = DATA;
process.on('exit', () => rmSync(DATA, { recursive: true, force: true }));
const { cleanMade, madeWords, readMade, standOn, MAKE_MAX_PARTS, MAKE_KINDS } = await import('../src/make.mjs');
const { parseShape, parseMake, stripShape, scrubTags, parsePaint, parseKommand, shapeFrom, makeLeadStreamParser, extractMoodSpeech } = await import('../src/tags.mjs');
const worn = await import('../worn.mjs');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const N = 6000, at = (s, i) => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]];
const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');

ok('the words are read: numbers, colours, a mirror, a swing, and a word it does not know is stepped over', () => {
  const [ball, cone, tube, word] = parseMake('<<make: ball 0 5 0 1.5 gold shiny | cone 0 0 0 2 -5 0 .7 .3 dark blue mirror z swing 3 4 5 as 2 | tube .6 0 4 0 0 0 0 #ff8800 | word "hi there" 0 8 0 2>>');
  assert.deepEqual(ball, { k: 'ball', n: [0, 5, 0, 1.5, 1.5, 1.5], c: '#ffc83d' });
  assert.deepEqual(cone.n, [0, 0, 0, 2, -5, 0, 0.7, 0.3]); assert.equal(cone.m, 'z'); assert.deepEqual(cone.swing, [3, 4, 5]); assert.equal(cone.as, 2);
  assert.match(cone.c, /^#[0-9a-f]{6}$/); assert.notEqual(cone.c, '#3a6bff', 'dark blue is blue');
  assert.deepEqual(tube.n, [0.6, 0, 4, 0, 0, 0, 0]); assert.equal(tube.c, '#ff8800');
  assert.equal(word.t, 'hi there');
  assert.equal(parseMake('no block'), null); assert.equal(parseMake('<<make: something lovely>>'), null, 'a block with no part in it made something');
  assert.equal(parseMake('<<make: tube 1 0 0 0 | sheet 0 0 0 1 1 1 | cone 0 0 0>>'), null, 'half a part stands');
});

ok('said back in its own words, it is the same thing', () => {
  const a = parseMake('<<make: ball 1 2 3 1 2 3 red mirror | word "ok" 0 1 0 2 | ring 0 0 0 4 .3 flat turn 10 0 -20 stride 2 | sheet 0 0 0 1 0 0 0 1 0 as 4>>');
  assert.equal(a.length, 4); assert.deepEqual(parseMake('<<make: ' + madeWords(a) + '>>'), a);
});

ok('a make block is what it wears, a shape block beside it is how that moves', () => {
  const s = parseShape('Look. <<make: ball 0 0 0 1>> <<shape: throb 3 5 hue 4 @part 2>>');
  assert.equal(s.shape, 'made'); assert.equal(s.made.length, 1); assert.deepEqual(s.ops.map((o) => o.op), ['throb', 'hue']);
  assert.equal(parseShape('<<make: ball 0 0 0 1>>').shape, 'made');
  assert.equal(parseShape('<<shape: made throb 3 5>>').made, undefined, 'made alone invents parts');
  assert.equal(parseShape('<<shape: heart 3>>').shape, 'heart');
});

ok('none of it is ever said aloud, or taken for a painting', () => {
  const block = '<<make: ball 0 0 0 1 #ff0000 | word "hello" 0 2 0 1>>';
  assert.equal(scrubTags('Here. ' + block), 'Here.'); assert.equal(stripShape('a ' + block), 'a ');
  assert.equal(parsePaint(stripShape(block)).length, 0);
  let said = ''; const p = makeLeadStreamParser({ onMood() {}, onForm() {}, onText: (t) => { said += t; } });
  for (const c of '[calm field] Here. ' + block + ' And you?') p.push(c);
  const end = p.end();
  assert.equal(end.shape.made.length, 2); assert.ok(!/ball|hello|make/.test(said), 'spoken: ' + said); assert.match(said, /And you\?/);
  assert.equal(scrubTags(extractMoodSpeech('[calm] Cut off. <<make: ball 0 0 0 1 | cone 0 0').speech), 'Cut off.');
});

ok('what arrives is rebuilt, whoever sent it', () => {
  assert.equal(cleanMade(null), null); assert.equal(cleanMade([{ k: 'constructor', n: [1, 2, 3] }, { k: 'ball' }, null, 7]), null);
  const [b] = cleanMade([{ k: 'ball', n: [NaN, Infinity, 1e9, -3], c: 'url(x)', evil: 1, swing: ['9', 'x', 99], turn: [1e9, 0, 0], as: 40 }]);
  assert.deepEqual(b, { k: 'ball', n: [0, 0, 20, 3, 3, 3], turn: [360, 0, 0], as: 9, swing: [9, 0, 9] });
  assert.equal(cleanMade(Array(200).fill({ k: 'ball', n: [0, 0, 0, 1] })).length, MAKE_MAX_PARTS);
  assert.equal(cleanMade([{ k: 'word', n: [0, 0, 0, 1], t: '<img src=x>' + 'a'.repeat(99) }])[0].t.length, 14);
  assert.ok(/if \(sh\.shape === 'made' && !cleanMade\(sh\.made\)\) return null;/.test(server) && /made: cleanMade\(sh\.made\)/.test(server), 'a stream hands its viewers parts nobody rebuilt');
});

ok('every kind stands: inside the body, every mote placed, none lost', () => {
  const ink = () => Object.assign([0.1, 0.5, 0.2, 0.5, 0.3, 0.6], { rows: 10, wide: 0.5 });
  const one = { ball: 'ball 0 0 0 1 2 3', box: 'box 1 1 1 2 3 4 turn 0 45 0', cone: 'cone 0 0 0 1 4 0 1 0', tube: 'tube .2 0 0 0 1 1 0 2 0 0', ring: 'ring 0 0 0 3 .2 side', sheet: 'sheet 0 0 0 4 0 0 4 3 0 0 3 0', word: 'word "ok" 0 0 0 2', math: 'math "x=(3+cos(v))*cos(u), y=sin(v), z=(3+cos(v))*sin(u)"' };
  assert.deepEqual(Object.keys(one).sort(), [...MAKE_KINDS].sort());
  for (const [k, w] of Object.entries(one)) {
    const s = standOn(parseMake('<<make: ' + w + '>>'), N, { letters: ink });
    assert.ok(s, k + ' does not stand'); let far = 0;
    for (let i = 0; i < N; i++) { const r = Math.hypot(...at(s, i)); assert.ok(r <= 1.0001, k + ' leaves the body or is not a number'); far = Math.max(far, r); }
    assert.ok(far > 0.999, k + ' is not scaled to the body: ' + far); assert.ok(s.grain > 0.5 && s.grain <= 1.2);
  }
  assert.equal(standOn(parseMake('<<make: word "ok" 0 0 0 2>>'), N), null, 'a word with nobody to write it is drawn');
});

ok('the top of the thing goes to the top of the body, so a palette and a mask still mean what they say', () => {
  const s = standOn(parseMake('<<make: ball 0 6 0 1 red | ball 0 -6 0 1 blue>>'), N);
  const red = (i) => s.rgb[i * 3] > s.rgb[i * 3 + 2];
  assert.ok(red(5) && !red(N - 5) && s.part[5] === 0 && s.part[N - 5] === 1);
  let wrong = 0; for (let i = 1; i < N; i++) if (s.pos[i * 3 + 1] > s.pos[(i - 1) * 3 + 1] + 0.12) wrong++;
  assert.ok(wrong < N * 0.01, 'height is no longer in order: ' + wrong);
});

ok('a small part keeps enough motes to be seen, and what is buried in another is not drawn', () => {
  const s = standOn(parseMake('<<make: ball 0 0 0 6 | ball 2 2 6 .2 white>>'), N);
  assert.ok(s.part.filter((p) => p === 1).length >= 60, 'an eye is lost');
  const t = standOn(parseMake('<<make: ball 0 0 0 4 | cone 0 0 0 0 8 0 1 1>>'), N);
  let deep = 0, cone = 0; for (let i = 0; i < N; i++) if (t.part[i] === 1) { cone++; if (t.pos[i * 3 + 1] < -0.05) deep++; }
  assert.ok(cone > 300 && deep < cone * 0.05, `${deep} of ${cone} stand inside the ball`);
});

ok('a mirror is the other side, and mirror z is the far side', () => {
  const s = standOn(parseMake('<<make: ball 4 0 0 1 mirror>>'), N), z = standOn(parseMake('<<make: ball 1 0 4 1 mirror z>>'), N);
  let l = 0, b = 0; for (let i = 0; i < N; i++) { if (s.pos[i * 3] < 0) l++; if (z.pos[i * 3 + 2] < 0) b++; }
  assert.ok(Math.abs(l / N - 0.5) < 0.02 && Math.abs(b / N - 0.5) < 0.02, l + ' ' + b);
});

ok('a swing turns about its first point, a group goes with it, and the rest is still', () => {
  const s = standOn(parseMake('<<make: ball 0 0 0 1 | cone 2 0 0 6 0 0 .3 .3 swing 6 4 as 3 | ball 6.5 0 0 .6 as 3>>'), N), out = s.pos.slice();
  assert.ok(s.move); s.move(0.3, out); let hand = 0;
  for (let i = 0; i < N; i++) {
    const d = Math.hypot(out[i * 3] - s.pos[i * 3], out[i * 3 + 1] - s.pos[i * 3 + 1]);
    if (s.part[i] === 0) assert.equal(d, 0, 'the body moves with the arm'); else hand = Math.max(hand, d);
  }
  assert.ok(hand > 0.2, 'the arm is still: ' + hand);
  assert.equal(standOn(parseMake('<<make: ball 0 0 0 1>>'), N).move, null, 'a still thing costs a write every frame');
});

ok('the same words are the same body', () => {
  const w = parseMake('<<make: ball 0 0 0 1 | tube .1 0 0 0 1 1 1 2 0 0>>'); assert.deepEqual(standOn(w, 500).pos, standOn(w, 500).pos);
});

ok('what it made is kept, told back in its own words, and worn again another day', () => {
  const s = parseShape('<<make: ball 0 0 0 1 gold | cone 0 0 0 0 4 0 1 0>> <<shape: throb 3 5>>');
  worn.record('p1', { mood: 'calm', shape: s });
  assert.match(worn.readout('p1').shape, /^made, throb 3 5 — your own making: <<make: ball .*#ffc83d \| cone /);
  const w = worn.get('p1'), back = shapeFrom(w.shape, w.made);
  assert.deepEqual(back.made, s.made); assert.equal(back.ops[0].op, 'throb');
  worn.record('p1', { mood: 'calm', shape: parseShape('<<shape: heart 3>>') });
  assert.equal(worn.readout('p1').shape, 'heart 3');
  assert.deepEqual(worn.dress('p1', parseShape('<<shape: made>>')).made, s.made, 'it forgot what it made');
  assert.equal(worn.dress('nobody', parseShape('<<shape: made>>')), null); assert.equal(worn.dress('p1', null), null);
  worn.record('p2', { shape: { ...s, once: true } }); assert.equal(worn.get('p2').made, undefined, 'a gesture is kept as a form');
});

ok('EVERY form comes back after a reload: the body reads the words it was kept in', () => {
  const long = parseShape('<<shape: butterfly 7 3 flap 4 3 2 hue 5 @part 1 sat 7 @not rim 2>>');
  worn.record('p3', { shape: long }); const w = worn.get('p3');
  assert.equal(typeof w.shape, 'string'); assert.deepEqual(shapeFrom(w.shape), long);
  assert.equal(shapeFrom(null), null);
  assert.ok(/this\.setShape\(shapeFrom\(w\.shape, w\.made\)\);/.test(readFileSync(new URL('../src/body.js', import.meta.url), 'utf8')), 'the body is handed words again, and goes home');
});

ok('by hand: make/part/part, a wrong word refused, a sentence left alone', () => {
  const k = parseKommand('make/ball,0,3,0,2,gold/cone,0,1,0,0,-4,0,1,1.4,dark blue');
  assert.ok(k.ok, k.why); assert.equal(k.shape.made.length, 2);
  assert.equal(parseKommand('/make/blob,1,2').ok, false); assert.equal(parseKommand('/make').ok, false);
  assert.equal(parseKommand('make/believe is what we did as kids, remember?'), null);
  assert.equal(parseKommand('form/made').ok, false); assert.equal(parseKommand('form/made', { made: k.shape.made }).shape.shape, 'made');
});

ok('every example it is taught, and every one the settings show, is read whole', () => {
  const taught = [...server.matchAll(/<<make: ((?:ball|sheet|cone|word|box|ring|tube) [^>]*)>>/g)]; assert.ok(taught.length >= 2);
  for (const [, t] of taught) { const odd = []; const m = parseMake('<<make: ' + t + '>>', odd); assert.deepEqual(odd, []); assert.equal(m.length, t.split('|').length); assert.ok(standOn(m, 2000)); }
  const shown = [...readFileSync(new URL('../src/settings.js', import.meta.url), 'utf8').matchAll(/eg\('(make\/[^']*)'/g)]; assert.equal(shown.length, 2);
  for (const [, t] of shown) assert.ok(parseKommand(t).ok, t);
});

ok('a hostile block costs nothing', () => {
  const t = performance.now(); parseShape('<<make:'.repeat(9000)); parseShape('<<make: ' + ' '.repeat(64000)); stripShape('<<make: ' + 'ball '.repeat(12000));
  readMade('1 '.repeat(40000), () => null); assert.ok(performance.now() - t < 900, 'it took ' + (performance.now() - t));
});
console.log(`\n${n} checks passed.`);
