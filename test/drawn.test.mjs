// A LINE IN THE AIR (src/drawn.mjs, 25 December 2026): drawn by hand or hummed, the lights fly to it, and a scene can use it as a road.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOIN_S, LINGER_S, ROAD_S, createDrawing, createHum, drawing, laid, noteIn } from '../src/drawn.mjs';
import { ROAD_LIB, ROAD_N, moteAt, plainRoad, readHolo, readLiving } from '../src/holo.mjs';
import { codeOf } from '../src/holo-code.mjs';
import { STAGE, standFor, workOut } from '../src/holo-work.mjs';
import { createTape, touchAt } from '../src/holo-tape.mjs';
import { flowAsk, flowSystem } from '../flow.mjs';
import { colorOf } from '../src/tags.mjs';

const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = (t) => readHolo(t, { colorOf, roomOf: () => null });
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const at = (d, u) => { const i = Math.round(u * (ROAD_N - 1)) * 4; return [d[i], d[i + 1]]; }, near = (a, b, e = 0.1) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < e, `${a} ${b}`), F = 1 / 60;
const drag = (d, pts, dt = F) => { for (const p of pts) { d.pen(p); d.step(dt); } d.pen(null); }, wait = (d, s) => { for (let t = 0; t < s; t += F) { d.pen(null); d.step(F); } };

await ok('it is the line that was drawn: evenly along it, however unevenly the hand went, and whole through its corners', () => {
  const out = new Float32Array(ROAD_N * 4), n = laid([[[0, 0], [0.1, 0], [0.2, 0], [4, 0], [4, 4]]], out); assert.ok(Math.abs(n - 8) < 1e-6);
  near(at(out, 0), [0, 0]); near(at(out, 0.5), [4, 0], 0.1); near(at(out, 0.25), [2, 0], 0.1); near(at(out, 1), [4, 4]);
  for (let i = 0; i < ROAD_N; i++) assert.equal(out[i * 4 + 2], 0); assert.equal(laid([[[1, 1]]], out), 0, 'a tap is no line'); assert.equal(laid([], out), 0);
});
await ok('several strokes are one drawing, and nothing flies across the gap between them', () => {
  const out = new Float32Array(ROAD_N * 4); laid([[[-3, 0], [-1, 0]], [[1, 0], [3, 0]]], out); let gaps = 0;
  for (let i = 0; i < ROAD_N; i++) { assert.ok(Math.abs(out[i * 4]) >= 1 - 1e-5, String(out[i * 4])); gaps += out[i * 4 + 2]; } assert.equal(gaps, 1);
  const d = createDrawing(); drag(d, [[-3, 0], [-2, 0], [-1, 0]]); wait(d, JOIN_S - 0.5); drag(d, [[1, 0], [2, 0], [3, 0]]); assert.ok(Math.abs(d.long - 4) < 0.01);
  wait(d, JOIN_S + 0.5); drag(d, [[0, -4], [0, 0], [0, 4]]); assert.ok(Math.abs(d.long - 8) < 0.01, 'later, it is another drawing');
});
await ok('the lights come while it is drawn, stay a little, and go back; it is a road for longer, and then there is none', () => {
  const d = createDrawing(); d.pen([0, 0]); d.step(F); assert.equal(d.swarm, 0); for (let k = 1; k <= 40; k++) { d.pen([k / 8, 0]); d.step(F); } assert.ok(d.swarm > 0.7);
  wait(d, LINGER_S - 0.5); assert.equal(d.swarm, 1); wait(d, 2.5); assert.equal(d.swarm, 0); assert.equal(d.road, 1); wait(d, ROAD_S); assert.equal(d.road, 0); wait(d, 5); assert.equal(d.is, false);
});
await ok('what is not a place, and what is far off the stage, does it no harm; nor does an hour of drawing', () => {
  const d = createDrawing(); for (const p of [[NaN, 0], [Infinity, 2], undefined, [1e9, -1e9]]) { d.pen(p); d.step(F); } for (let k = 0; k < 5000; k++) { d.pen([Math.sin(k) * 9, Math.cos(k * 1.3) * 9]); d.step(F); }
  assert.ok(d.data.every((v) => Number.isFinite(v) && Math.abs(v) <= 17)); d.clear(); assert.equal(d.is || d.road || d.swarm, 0);
});

const RATE = 48000, tone = (hz, t, much = 0.2) => { const data = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const s = t + i / RATE; data[i] = much * (Math.sin(2 * Math.PI * hz(s) * s) + 0.4 * Math.sin(4 * Math.PI * hz(s) * s)); } return { data, rate: RATE }; };
const hummed = (hz, seconds, much) => { const h = createHum(); let line = null, t = 0; for (; t < seconds; t += F) line = h.feed(() => tone(hz, t, much), F) || line; return { h, line }; };
await ok('a hum is a line, as high as it sounds', () => {
  assert.ok(Math.abs(noteIn(tone(() => 220, 0).data, RATE) - 57) < 0.1); const { h, line } = hummed((t) => (t < 1 ? 196 : t < 2 ? 262 : 196), 3); assert.equal(h.on, true); assert.ok(line.length > 30);
  const mid = line[Math.floor(line.length / 2)][1], end = line.at(-1)[1]; assert.ok(mid > line[0][1] + 2.2 && mid > end + 2.2, `${line[0]} ${mid} ${end}`); assert.ok(line.at(-1)[0] > 3 && line[0][0] < -3);
});
await ok('talk is not, nor a hush, nor a hiss; and it is over when they stop', () => {
  assert.equal(hummed((t) => 140 + 60 * Math.sin(t * 9), 3).line, null, 'a voice that slides'); assert.equal(hummed(() => 220, 2, 0.002).line, null); const h = createHum(); let l = null;
  for (let t = 0; t < 2; t += F) l = h.feed(() => ({ data: Float32Array.from({ length: 2048 }, () => Math.random() - 0.5), rate: RATE }), F) || l; assert.equal(l, null);
  const g = hummed(() => 220, 1).h; assert.equal(g.on, true); for (let t = 0; t < 1.2; t += F) g.feed(() => tone(() => 220, 0, 0), F); assert.equal(g.on, false); hummed(() => 220, 1).h.feed(null, F);
});
await ok('a hand comes before a voice, and a hum never into what is kept of the performance nor into a request', () => {
  const d = createDrawing(); drag(d, [[0, 0], [3, 0], [6, 0]]); d.sing([[0, 0], [0, 3]]); assert.equal(d.sung, false); assert.ok(d.long > 5); wait(d, LINGER_S + 1); d.sing([[0, 0], [0, 3]]); assert.equal(d.sung, true);
  const flow = src('src/holo-flow.js'), stage = src('src/holo-stage.js'); assert.ok(!/stage\.line|\.sung|\.wave\b/.test(flow)); assert.ok(!/fetch|localStorage|sendBeacon|XMLHttp|WebSocket/.test(src('src/drawn.mjs')));
  assert.match(stage, /pen: penAt \}/); assert.match(stage, /if \(flows && !film\.holo\.again\) \{ const tune = hum\.feed\(hears\(\)\?\.wave/, 'and nothing heard now is in a performance seen again');
  assert.match(src('src/voice.js'), /if \(!rafId \|\| !meterSrc\) return null;\n    if \(shapeOf/, 'only while the microphone is open for talking');
});
await ok('seen again, it is drawn again', () => {
  const t = createTape(); t.scene({ seconds: 9 }, 0); t.felt(1, 0, 2, 3, 1); t.felt(1.1, 0.5, 3, 3, 1); t.felt(1.2, 0.6, 3, 3); t.scene({ seconds: 9 }, 9); const k = t.end(18);
  assert.deepEqual(touchAt(k, 1.05), { near: 0.25, nx: 2.5, ny: 3, pen: true }); assert.deepEqual(touchAt(k, 1.2), { near: 0.6, nx: 3, ny: 3 });
});

const GEESE = 'scene 12s: geese\n  n = floor(w*60)\n  u = fract(n/60 + t/16)\n  x = lx(u) + .5*(i-.5)\n  y = ly(u)\n  z = lz(u)\n  glow = .5 + .5*drawn';
await ok('a scene goes along it: a slow wave until there is one, then where the hand went', () => {
  const h = read(GEESE), s = h.scenes[0], o = { id: 50, count: 100, t: 3, seconds: 12, at: { x: 0, y: 0, z: 0, c: [1, 1, 1] } }; assert.deepEqual(h.odd, []); const a = moteAt(s.lines, {}, o), b = moteAt(s.lines, {}, { ...o, sense: { drawn: 1, road: () => [4, 5, 6] } }), c = moteAt(s.lines, {}, { ...o, sense: { drawn: 0.5, road: () => [4, 5, 6] } });
  assert.ok(Math.abs(b.x - 4) < 0.3 && b.y === 5 && b.z === 6 && b.glow === 1); assert.ok(Math.abs(c.x - (a.x + b.x) / 2) < 1e-9); assert.equal(plainRoad(0.5)[0], 0);
  const code = codeOf(s.lines); assert.ok(code, 'and the card reads it as data, with no program of its own'); assert.match(ROAD_LIB, /2\.2\*sin\(u\*6\.2831853\)/); assert.match(ROAD_LIB, /\(u-0\.5\)\*17\.0/);
});
await ok('only a scene can, and a name of its own by one of these words is still its own', () => {
  assert.ok(!readLiving('x += lx(i)', colorOf)?.lines.length); const s = read('scene 5s\n lx = 3\n drawn = 2\n x = lx + drawn').scenes[0]; assert.equal(moteAt(s.lines, {}, { id: 1, count: 9, t: 1, seconds: 5, at: { x: 0, y: 0, z: 0, c: [1, 1, 1] }, sense: { drawn: 1 } }).x, 5);
});
await ok('it is rehearsed with somebody drawing', async () => {
  for (let t = 0; t < 30; t += 0.1) { const d = drawing(t); assert.ok(d.drawn >= 0 && d.drawn <= 1 && d.road(0.3).every(Number.isFinite)); }
  const go = (w) => { for (;;) { const v = w.next(); if (v.done) return v.value; } }, out = await workOut('scene', { holo: { scenes: read(GEESE).scenes, sounds: [] }, moves: {}, k: 0, count: 2400, ink: null, known: false }, go); assert.equal(out.r.still, false); assert.ok(STAGE && standFor);
});
await ok('its mind is told there is a road, never what is on it', () => {
  const sys = flowSystem({ name: 'A', handle: 'a', host: 'wren' }); assert.match(sys, /THEIR LINE\. wren can draw/); assert.match(sys, /You are never told what was drawn/); assert.match(flowAsk({ past: 'x', touched: true, host: 'wren' }), /lx\(u\) ly\(u\) lz\(u\) is it/); assert.doesNotMatch(flowAsk({ past: 'x' }), /lx\(/);
  const example = /Sixty birds on it[^\n]*\n([\s\S]+?)\ndrawn is/.exec(sys)[1]; assert.deepEqual(read('scene 12s: birds\n  n = floor(w*60)\n' + example).odd, []);
  assert.match(src('src/holo-flow.js'), /touched, theme: r\.theme/); assert.match(src('src/holo-flow.js'), /if \(stage\.touched\) r\.touched = true;/);
});
await ok('a hand on a flow draws; with shift held, or on anything else, it turns the body as it did', () => {
  const b = src('src/body.js'); assert.match(b, /if \(pen === null && stage\.draws && e\.isPrimary !== false && !e\.button && !e\.shiftKey\) pen = e\.pointerId;/); assert.match(b, /dragging = !takesPen\(e\) && !\(e\.pointerType === 'touch' && stage\.touchable\)/);
  assert.match(src('src/holo-stage.js'), /get draws\(\) \{ return !!film\?\.holo\.flows && !film\.holo\.again && !leaving; \}/); assert.match(src('src/holo-stage.js'), /if \(uCalm > 0\.5\) \{ if \(g > 0\.5\) \{ p = vec4\(to, 1\.2\)/, 'and for less motion nothing flies');
});
console.log(`\n${passed} passed\n`);
