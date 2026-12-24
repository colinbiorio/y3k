// meet.test.mjs — face to face (24 Dec 2026; src/meet.mjs, perceive.js, main.js setMeet).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMeeting, withFace, FIRST_MEETING, GONE_MS } from '../src/meet.mjs';
import { readLiving, readMoves, rehearse, moteAt, talk, SENSES } from '../src/holo.mjs';
import { FIRST_LIVING, FIRST_MOVES } from '../src/holo-moves.mjs';
import { colorOf } from '../src/tags.mjs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let n = 0; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); };
const seen = (o = {}) => ({ ok: true, nose: [0.5, 0.5], span: 0.2, smile: 0, ...o }), gone = { ok: false };

ok('where they are, as a mirror has it', () => {
  const m = createMeeting(); let f = m(seen({ nose: [0.3, 0.2] }), 0);
  assert.equal(f.face, 1); assert.ok(f.facex > 2, 'left in the picture is their right'); assert.ok(f.facey > 2);
  f = m(seen({ nose: [5, -9] }), 33); assert.ok(Math.abs(f.facex) <= 6 && Math.abs(f.facey) <= 4.5);
});
ok('a smile is more than a mouth at rest', () => {
  const m = createMeeting(); assert.equal(m(seen({ smile: 0.2 }), 0).smile, 0); assert.equal(m(seen({ smile: 0.9 }), 33).smile, 1);
});
ok('closer is closer than they usually sit, whoever they are', () => {
  for (const span of [0.08, 0.3]) {
    const m = createMeeting(); let t = 0; for (; t < 3000; t += 33) assert.equal(m(seen({ span }), t).close, 0);
    assert.ok(m(seen({ span: span * 1.6 }), t).close > 0.8);
    for (; t < 200000; t += 33) m(seen({ span: span * 1.6 }), t);
    assert.equal(m(seen({ span: span * 1.6 }), t).close, 0, 'and after a while it is how they sit');
  }
});
ok('someone who looks away for a moment has not left; then they have', () => {
  const m = createMeeting(); m(seen({ smile: 1 }), 0);
  let f = m(gone, 1000); assert.equal(f.face, 1); assert.equal(f.smile, 0);
  f = m(gone, GONE_MS + 1); assert.equal(f.face, 0); assert.equal(m(null, 9e9).face, 0);
  assert.ok(Object.values(m(seen({ nose: [NaN, NaN], span: NaN, smile: NaN }), 9e9 + 9)).every(Number.isFinite));
});
const living = readLiving(FIRST_LIVING, { colorOf }), both = withFace(living, { colorOf });
ok('what a body does about a face is read whole, and only names movements everybody has', () => {
  const l = readLiving(FIRST_MEETING, { colorOf }); assert.deepEqual(l.odd, []); assert.equal(l.rules.length, 3);
  const first = readMoves(FIRST_MOVES, colorOf); for (const r of l.rules) assert.ok(first[r.name], r.name);
  assert.equal(both.lines.length, living.lines.length + l.lines.length);
});
ok('one that answers a face in its own way is left as it was written', () => {
  const own = readLiving('z += 3*smile', { colorOf }); assert.equal(withFace(own, { colorOf }), own); assert.equal(withFace(null), null);
});
const at = (sense, id = 7, x = 0, y = 0, z = 5) => moteAt(both.lines, {}, { id, count: 100, t: 1, seconds: 1e4, at: { x, y, z, part: 0, c: [1, 1, 1] }, sense: { ...Object.fromEntries(SENSES.map((k) => [k, 0])), ...sense } });
ok('nobody there: it lives as it did', () => {
  const plain = moteAt(living.lines, {}, { id: 7, count: 100, t: 1, seconds: 1e4, at: { x: 0, y: 0, z: 5, part: 0, c: [1, 1, 1] }, sense: Object.fromEntries(SENSES.map((k) => [k, 0])) });
  assert.deepEqual(at({}), plain);
});
ok('it looks back, warms, and comes nearer', () => {
  assert.ok(at({ face: 1, facex: 4 }).x > 0.4); assert.ok(at({ face: 1, facex: -4 }).x < -0.4);
  assert.ok(at({ face: 1 }).glow > at({}).glow + 0.4); assert.ok(at({ face: 1 }, 7, 0, 0, -5).glow < 0.75, 'the light that looks is on the side toward them');
  assert.ok(at({ close: 1 }).z > at({}).z + 1.5); assert.ok(at({ smile: 1 }).c[2] < at({}).c[2] - 0.1);
});
ok('it never flashes', () => {
  for (const x of [0, 4]) assert.equal(rehearse({ lines: both.lines, seconds: 24, sense: talk }, {}, () => ({ x, y: 0, z: 3, part: 0, c: [1, 1, 1] }), 24000, 60).still, false);
});

const main = read('src/main.js'), set = main.slice(main.indexOf('async function setMeet('), main.indexOf('function setCamView('));
ok('it asks before the camera opens, and only "always" opens it again by itself', () => {
  assert.ok(set.indexOf('await consent(') > 0 && set.indexOf('await consent(') < set.indexOf("wantCam('meet')"));
  assert.match(set, /if \(!a\) return false;/); assert.match(set, /if \(a === 'always'\) keep\('1'\);/); assert.equal(set.split("keep('1')").length, 2);
  assert.match(main, /localStorage\.getItem\('y3k\.meet'\) === '1' && remembered\('face'\)\) setMeet\(true\)/); assert.match(main, /let meetWanted = false;/);
  assert.match(read('legal.html'), /<li id="terms-face">/);
});
ok('a camera that closes by itself ends it, and is not opened again', () => {
  const ended = main.slice(main.indexOf('function meetEnded()')).split('\n')[0];
  assert.match(ended, /meetWanted = false; holos\.facing\(false\); perceive\.setFace\(faceWanted\); perceive\.setSmile\(false\);/); assert.ok(!/wantCam|applyTracking/.test(ended));
});
ok('nothing it saw is sent: no picture for this lease, and no reading in a request', () => {
  assert.match(main, /camOwners\.has\('chat'\) && \(text \|\| !page\) \? camera\.captureFrame\(\)/);
  assert.equal(main.split('meeting(').length - 1, 1, 'read in one place only, by the body');
  assert.match(main, /body\.setAttend\(\(\) => \(\{[^\n]*meeting\(perceive\.snapshot\(\)\.head/);
  assert.match(main, /face: \(\) => \(faceWanted \? perceive/, 'the hearing tells the mind they faced it: that asks its own switch');
  assert.ok(!/fetch|XMLHttp|sendBeacon|localStorage/.test(read('src/meet.mjs')));
  for (const f of ['src/brain.js', 'src/social.js', 'src/holo-player.js']) assert.ok(!/stage\.feels|facex|perceive/.test(read(f)), f);
});
console.log(`\n${n} checks passed.`);
