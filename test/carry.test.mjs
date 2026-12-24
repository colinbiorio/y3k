// A change of form is travelled, never cut (src/carry.js). The spring is GLSL, so its arithmetic is read out of the
// shader and run here; what 24,000 real motes do is scripts/continuity-check.mjs, which needs a GPU.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/carry.js', import.meta.url), 'utf8'), body = readFileSync(new URL('../src/body.js', import.meta.url), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

// one axis of carryOff, without the sideways term, as the shader writes it
const off = (p, v, w, t) => { const x = w * t, e = Math.exp(-x), c = v + w * p; return { x: (p + c * t) * e, v: (v - w * c * t) * e }; };
const side = (w, t) => { const x = w * t, e = Math.exp(-x); return { x: x * x * e, v: w * x * (2 - x) * e }; };

ok('the shader says the spring this test runs', () => {
  for (const line of ['float w = uCarryW * p.w, x = w * uCarryT, e = exp(-x);', 'vec3 c = v + w * p.xyz;',
    'vel = (v - w * c * uCarryT) * e + side * (w * x * (2.0 - x) * e);', 'return (p.xyz + c * uCarryT) * e + side * (x * x * e);']) assert.ok(src.includes(line), line);
});
ok('at the instant of a change a mote is exactly where it was, going as fast as it was', () => {
  const a = off(1.3, -0.7, 4.4, 0), s = side(4.4, 0);
  assert.equal(a.x, 1.3); assert.equal(a.v, -0.7); assert.equal(s.x, 0); assert.equal(s.v, 0);
});
ok('the speed it hands to the next change is the speed it has', () => {
  for (const t of [0.05, 0.2, 0.7, 1.5]) { const h = 1e-6;
    assert.ok(Math.abs((off(1, 2, 4.4, t + h).x - off(1, 2, 4.4, t - h).x) / (2 * h) - off(1, 2, 4.4, t).v) < 1e-5);
    assert.ok(Math.abs((side(4.4, t + h).x - side(4.4, t - h).x) / (2 * h) - side(4.4, t).v) < 1e-5); }
});
ok('it arrives with the mood: 95% of the way in the same time, and what is let go at the end cannot be seen', () => {
  const paceOf = new Function('return ' + src.match(/export const paceOf = ([^;]+);/)[1])();
  for (const k of [0.025, 0.045, 0.105]) { const t95 = 3 / (-60 * Math.log(1 - k)); assert.ok(Math.abs(off(1, 0, paceOf(k), t95).x - 0.05) < 0.006, String(k)); }
  const DONE = +src.match(/const DONE = (\d+)/)[1];
  assert.ok(off(2, 0, 1, DONE).x < 1e-3 && 0.32 * 2 * side(1, DONE).x < 1e-3);
});
ok('every change of form is remembered before it is written', () => {
  const set = body.slice(body.indexOf('    setShape(spec) {'), body.indexOf('// THE ORB IS MADE OF ITS MEMORIES'));
  assert.ok(set.indexOf('goShape(1)') > 0 && set.indexOf('goShape(1)') < set.indexOf('uShapeId.value = id'), 'the new form is written before the old place is held');
  assert.ok(!/shapeMixTarget = /.test(set), 'a road around goShape: that change would be cut');
  const go = body.slice(body.indexOf('function goShape('), body.indexOf('function goShape(') + 400);
  assert.ok(go.indexOf('carry.hold()') < go.indexOf('uShapeMix.value = to'));
});
ok('the dots, the web and the memory edges all travel by it', () => {
  assert.equal((body.match(/\$\{CARRY_GLSL\}/g) || []).length, 2);
  assert.equal((body.match(/carryOut\(pos, cTint, cSize, dir\);/g) || []).length, 2);
  assert.equal((body.match(/\.\.\.carryUniforms\(\)/g) || []).length, 3);
  const layers = body.slice(body.indexOf('createCarry({'), body.indexOf('createCarry({') + 500);
  for (const g of ['geometry: geo', 'geometry: lineGeo', 'geometry: memEdgeGeo']) assert.ok(layers.includes(g), g);
});
ok('nothing else on the body is switched in one frame: paint, core, web, grain and light are eased', () => {
  assert.ok(!/uniforms\.uPaint\.value = [01];/.test(body)); assert.ok(!/uGrain\.value = 0\.45/.test(body));
  assert.ok(!/core\.visible = f\.core|lines\.visible = f\.lines/.test(body)); assert.ok(!/coreMat\.color\.set\(coreColorFor/.test(body));
});
console.log(`\n${n} checks: a change is travelled, never cut.`);
