// meet.test.mjs — face to face (24 Dec 2026; src/meet.mjs, perceive.js, main.js setMeet).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMeeting, withFace, FIRST_MEETING, GONE_MS, FACE_POINTS, onStage, motesOnFace } from '../src/meet.mjs';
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

// a stand-in head: points on a round front, with the few that onStage measures by where a face has them
const head = (turn = 0, by = 0.2) => { const p = new Float32Array(FACE_POINTS * 3), set = (i, x, y, z) => { p[i * 3] = 0.5 + by * (x * Math.cos(turn) + z * Math.sin(turn)); p[i * 3 + 1] = 0.5 + by * y * 4 / 3; p[i * 3 + 2] = by * (z * Math.cos(turn) - x * Math.sin(turn)); };
  for (let i = 0; i < FACE_POINTS; i++) { const a = i * 2.4, r = Math.sqrt(i / FACE_POINTS); set(i, r * 0.7 * Math.cos(a), r * Math.sin(a), -0.6 * Math.sqrt(1 - r * r)); }
  set(10, 0, -1, 0); set(152, 0, 1, 0); set(33, -0.5, -0.3, -0.3); set(263, 0.5, -0.3, -0.3); set(1, 0, 0.1, -0.9); return p; };
const tall = (o) => Math.hypot(...[0, 1, 2].map((k) => o[10 * 4 + k] - o[152 * 4 + k]));
ok('the mirror: upright, facing them, the same height near or far or side on, and in the frame', () => {
  for (const by of [0.05, 0.3]) for (const turn of [0, 1.2, -1.2]) {
    const o = new Float32Array(FACE_POINTS * 4); assert.equal(onStage(head(turn, by), 4 / 3, o), true);
    assert.ok(Math.abs(tall(o) - 11) < 0.05, `${tall(o)}`); assert.ok(o[10 * 4 + 1] > o[152 * 4 + 1]);
    for (let i = 0; i < FACE_POINTS; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(o[i * 4 + k]) < 9);
  }
  const o = new Float32Array(FACE_POINTS * 4); onStage(head(), 4 / 3, o); assert.ok(o[1 * 4 + 2] > o[33 * 4 + 2], 'the nose is toward them'); assert.ok(o[33 * 4] > o[263 * 4], 'left in the picture is right in a mirror');
  assert.equal(onStage(new Float32Array(FACE_POINTS * 3), 4 / 3, o), false, 'nothing there is no face');
  assert.equal(onStage(head().fill(NaN), 4 / 3, o), false);
});
ok('every mote has a place on it: skin on a triangle, some for the eyes, some for the air', () => {
  const flat = new Float32Array(FACE_POINTS * 4); onStage(head(), 4 / 3, flat);
  const edges = []; for (let i = 0; i + 2 < 468; i += 1) for (const [a, b] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]]) edges.push({ start: a, end: b });
  for (const count of [16384, 5000]) {
    const s = motesOnFace(edges, count, flat), kinds = [0, 0, 0]; assert.equal(s.length, count * 4);
    for (let i = 0; i < count; i++) { kinds[s[i * 4 + 3]] += 1; for (let k = 0; k < 3; k++) assert.ok(s[i * 4 + k] >= 0 && s[i * 4 + k] < FACE_POINTS); if (s[i * 4 + 3] === 0) assert.equal(new Set(s.slice(i * 4, i * 4 + 3)).size, 3); }
    assert.ok(kinds[0] > count * 0.85 && kinds[1] > 100 && kinds[2] > count * 0.05, `${kinds}`);
  }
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
ok('the mirror asks the same question first, and no face is left behind when it is put away', () => {
  assert.match(main, /if \(!meetWanted && !\(await setMeet\(true\)\)\) return null;\n  setMirror\(true\)/); assert.equal(main.split('setMirror(true)').length, 2, 'only by hand');
  assert.match(set, /if \(!on\) \{ meetWanted = false; setMirror\(false\);/); assert.match(read('src/perceive.js'), /if \(!wantMesh\) \{ mesh\.points\.fill\(0\); mesh\.n = 0; \}/);
  assert.match(read('src/holo-stage.js'), /if \(!shown && !look\) \{ want4\.fill\(0\); now4\.fill\(0\);/); assert.equal(main.split('perceive.mesh()').length, 2, 'read by the body only');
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
