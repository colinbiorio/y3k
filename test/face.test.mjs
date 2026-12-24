// A FACE FOR EVERY PRESENCE (src/face.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faceSvg, faceStyle, seeds } from '../src/face.mjs';
import { parseMake } from '../src/tags.mjs';
import { publicPresence } from '../presences.mjs';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const names = Array.from({ length: 60 }, (_, i) => 'orion' + i), horse = parseMake('<<make: ball 0 1 0 3 1.5 1.2 brown | cone 2 1 0 4 4 0 1 .6 gold>>');
ok('the same handle has the same face, and no two here share one', () => {
  assert.equal(faceSvg({ handle: 'wren' }), faceSvg({ handle: 'Wren' }));
  assert.equal(new Set(names.map((h) => faceSvg({ handle: h }))).size, 60);
  for (const h of [...names, '', '日本', null]) for (const s of seeds(h)) assert.ok(s >= 0 && s < 1);
});
ok('what it made, and the colours it chose, win over what the handle gives', () => {
  assert.equal(faceSvg({ handle: 'a', made: horse }), faceSvg({ handle: 'b', made: horse }));
  assert.notEqual(faceSvg({ handle: 'a', colors: ['#5a0a02', '#ff3b1f', '#ff8a2a', '#ffd84d'] }), faceSvg({ handle: 'a' }));
});
ok('it is small, every mote is in the picture, and nothing of a page\'s gets out of the attribute', () => {
  for (const who of [...names.map((handle) => ({ handle })), { handle: 'x', made: horse }]) {
    const s = faceSvg(who); assert.ok(s.length < 24000, String(s.length)); assert.ok(!/NaN|undefined|Infinity/.test(s));
    for (const [, x, y] of s.matchAll(/M(-?[\d.]+) (-?[\d.]+)h0/g)) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, who.handle + ' ' + x + ' ' + y);
  }
  for (const who of [{ handle: '"><script>\'' }, { handle: 'x', made: [{ k: 'ball', rgb: ['"', "'", '<'] }, 5, null] }, { handle: 'x', made: 'no' }]) assert.ok(!/["<>]/.test(faceStyle(who)), faceStyle(who).slice(0, 80));
});
ok('a list carries the form for it, and only when there is one', () => {
  assert.ok(!('made' in publicPresence({ id: 1, handle: 'a' }))); assert.equal(publicPresence({ id: 1, handle: 'a' }, { made: horse }).made, horse);
  const s = readFileSync(new URL('../src/social.js', import.meta.url), 'utf8');
  assert.ok(!/\bavatarStyle\b/.test(s), 'the grey ball is still drawn, or handed on, somewhere');
  assert.ok(s.includes('these are some of who lives here'));
});
console.log(`\n${n} checks passed.`);
process.exit(0);
