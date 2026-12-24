// formula.test.mjs — a part of a made body written as maths (24 Dec 2026; src/formula.mjs, make.mjs 'math').
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formula, skinOf, FORMULA_MAX } from '../src/formula.mjs';
import { readMade, madeWords, cleanMade, standOn, MAKE_MAX_MATHS } from '../src/make.mjs';
import { parseShape, scrubTags, stripShape, parsePaint } from '../src/tags.mjs';
import { readHolo } from '../src/holo.mjs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let passed = 0; const ok = (n, f) => { f(); passed += 1; console.log('  ok  ' + n); };
const val = (e, u = 0.7, v = 1.9) => { const f = formula(`x=${e}, y=0`); return f ? f.at(u, v, [0, 0, 0, 0])[0] : null; };
const near = (a, b, m) => assert.ok(a !== null && Math.abs(a - b) < 1e-9, `${m}: ${a} is not ${b}`);

ok('it reads maths as it is written', () => {
  const u = 0.7, v = 1.9;
  for (const [e, w] of [['1+2*3', 7], ['-2^2', -4], ['2^3^2', 512], ['2^-1', 0.5], ['2**3', 8], ['8/4/2', 1], ['2-3-4', -5], ['2pi', 2 * Math.PI], ['3sin(u)', 3 * Math.sin(u)], ['2(u+1)(v)', 2 * (u + 1) * v],
    ['(1+2)(3)', 9], ['.5u', u / 2], ['θ·2', 2 * u], ['phi', v / 2 - Math.PI / 2], ['sin(u)^2+cos(u)^2', 1], ['atan(1,0)', Math.PI / 2], ['mod(-1,3)', 2], ['min(3,1,2)', 1], ['clamp(9,0,4)', 4], ['mix(2,4,.5)', 3],
    ['step(1,u)', 0], ['smoothstep(0,1,.5)', 0.5], ['noise(2,3,4)', val('noise(2,3,4)')], ['e', Math.E]]) near(val(e), w, e);
  const f = formula('a=2+cos(v)\nx = a*cos(u) y = a*sin(u); z = sin(v)').at(u, v, [0, 0, 0]);
  near(f[0], (2 + Math.cos(v)) * Math.cos(u), 'names of its own'); near(f[2], Math.sin(v), 'three lines');
  for (let i = 0; i < 200; i++) assert.ok(Math.abs(val('noise(u,v,3)', i * 0.37, i * 0.21)) <= 1);
});
ok('it is maths and nothing else: whatever it does not know, it does not run', () => {
  for (const t of ['', 'x=1', 'y=1, z=2', 'x=alert(1), y=1', 'x=constructor, y=1', 'x=__proto__, y=1', 'x=tostring(1), y=1', 'x=window.y, y=1', 'x=[1], y=1', 'x=(1, y=1', 'x=1), y=1', 'x=sin, y=1', 'x=sin(), y=1', 'x=sin(1,2), y=1',
    'u=3, x=u, y=1', 'pi=3, x=1, y=1', 'sin=3, x=1, y=1', 'x=q, y=1', 'x=y, y=1', 'x=`1`, y=1', "x='a', y=1", 'x=1 y', 'x==1, y=2', 'x=1;;alert()', 'hello']) assert.equal(formula(t), null, t);
  assert.ok(!/\beval\b\(|new Function|import\(/.test(read('src/formula.mjs')));
});
ok('no formula can keep anyone waiting', () => {
  const t0 = performance.now();
  for (const t of ['x=' + '('.repeat(200) + '1' + ')'.repeat(200) + ',y=1', 'x=' + '-'.repeat(400) + '1,y=1', 'x=' + 'sin('.repeat(90), 'x=1' + '+u'.repeat(200) + ',y=1', 'x=1' + '^2'.repeat(150) + ',y=1', 'r=' + '1'.repeat(FORMULA_MAX), Array.from({ length: 20 }, (_, i) => 'a' + i + '=1').join(',') + ',x=1,y=1']) assert.equal(formula(t), null, t.slice(0, 30));
  assert.ok(performance.now() - t0 < 200);
  const heavy = formula('r=1' + '+noise(u,v,u)'.repeat(25)); assert.ok(heavy); const t1 = performance.now(); skinOf(heavy, 20, 12); assert.ok(performance.now() - t1 < 100, 'reading one asks too much of a server');
});
const TORUS = 'math "x=(3+cos(v))*cos(u), y=sin(v), z=(3+cos(v))*sin(u)"';
ok('the motes stand on the surface it says, evenly', () => {
  const s = standOn(readMade(TORUS, () => null), 6000); let off = 0;
  for (let i = 0; i < 6000; i++) { const [x, y, z] = [0, 1, 2].map((k) => s.pos[i * 3 + k] * s.by + s.mid[k]); off = Math.max(off, Math.abs(Math.hypot(Math.hypot(x, z) - 3, y) - 1)); }
  assert.ok(off < 1e-3, 'off by ' + off); assert.ok(Math.abs(s.area / (4 * Math.PI * Math.PI * 3) - 1) < 0.08, 'its size: ' + s.area);
  // no stripes: round the ring, no slice of a cell is favoured over another
  const slice = new Array(8).fill(0); for (let i = 0; i < 6000; i++) { const x = s.pos[i * 3] * s.by + s.mid[0], z = s.pos[i * 3 + 2] * s.by + s.mid[2]; slice[Math.min(7, Math.floor((((Math.atan2(z, x) / (2 * Math.PI) + 1) * 48) % 1) * 8))] += 1; }
  assert.ok(Math.min(...slice) > 600 && Math.max(...slice) < 900, 'in stripes: ' + slice);
  const ball = standOn(readMade('math "r=2"', () => null), 6000); let up = 0; for (let i = 0; i < 6000; i++) if (ball.pos[i * 3 + 1] > 0.5) up += 1;
  assert.ok(Math.abs(up / 6000 - 0.25) < 0.03, 'crowded at a pole: ' + up);
});
ok('holes where it runs off, a line where it is a line, and nothing where it is nowhere', () => {
  const open = standOn(readMade('math "x=2(u-pi), y=1/(u-pi), z=v"', () => null), 3000); assert.ok(open && [...open.pos].every(Number.isFinite));
  assert.ok(standOn(readMade('math "x=2cos(3u), y=u-pi, z=2sin(3u)"', () => null), 3000));
  for (const t of ['x=1/0, y=1', 'x=sqrt(-1), y=u', 'r=1000', 'x=1, y=1, z=1']) assert.equal(readMade(`math "${t}"`, () => null), null, t);
});
ok('it has a place, a size and a turn; its hue is its own colour, and beats the part\'s', () => {
  const mid = (w) => standOn(readMade(w, () => '#ff0000'), 3000);
  const a = mid('math "r=1" 4 5 6 2'); assert.ok(Math.abs(a.mid[0] - 4) < 0.05 && Math.abs(a.mid[1] - 5) < 0.05 && Math.abs(a.by - 2) < 0.05); assert.ok(a.rgb === null);
  const red = mid('math "r=1" red'), own = mid('math "r=1, hue=1/3" red'); assert.ok(red.rgb[0] > red.rgb[1] * 3); assert.ok(own.rgb[1] > own.rgb[0] * 2);
  const two = standOn(readMade('math "r=1, hue=1/3" | ball 5 0 0 1 red', (c) => (c === 'red' ? '#ff0000' : null)), 3000); let g = 0, r = 0;
  for (let i = 0; i < 3000; i++) if (two.rgb[i * 3] > two.rgb[i * 3 + 1]) r += 1; else g += 1; assert.ok(r > 600 && g > 600);
});
ok('beside other parts, over several lines, and back in its own words', () => {
  const m = readMade('ball 0 0 0 1 gold | math "x=u-pi;\ny=sin(u);\nz=v" 1 2 3 .5 mirror swing 2 3 | word "a|b" 0 1 0 2', (c) => (c === 'gold' ? '#ffcc00' : null));
  assert.deepEqual(m.slice(0, 2).map((p) => p.k), ['ball', 'math']); assert.deepEqual(m[1].n, [1, 2, 3, 0.5]); assert.equal(m[1].m, true);
  assert.deepEqual(readMade(madeWords(m), () => null)[1], m[1]);
  assert.equal(readMade(Array(9).fill('math "r=1"').join('|'), () => null).length, MAKE_MAX_MATHS); assert.equal(cleanMade(Array(9).fill({ k: 'math', n: [0, 0, 0, 1], t: 'r=1' })).length, MAKE_MAX_MATHS);
  for (const t of ['r=1>>', 'x=alert(1), y=1', 7, null, 'r="1"', { a: 1 }]) { const c = cleanMade([{ k: 'math', n: [0, 0, 0, 1], t }]); assert.ok(!c || !/[<>"|]/.test(c[0].t)); }
  assert.equal(cleanMade([{ k: 'math', n: [0, 0, 0, 1], t: 'x=alert(1), y=1' }]), null);
});
ok('a body in its own colours keeps them, however excited it is', () => {
  assert.match(read('src/body.js'), /plasmaTarget \* \(1 - 0\.75 \* uniforms\.uPaint\.value\)/);
});
ok('in a reply it is worn and never said; in a hologram it stands too; the words teach it', () => {
  const t = 'Watch. <<make: math "r=3+sin(5*theta), hue=phi" gold | ball 0 0 0 1>>';
  assert.equal(parseShape(t).made.length, 2); assert.equal(scrubTags(t).trim(), 'Watch.'); assert.equal(stripShape(t).trim(), 'Watch.');
  assert.ok(read('server.mjs').includes('math "r=3+2*abs(cos(2.5*theta))*cos(phi)^2, hue=.9+.2*phi"')); assert.ok(formula('r=3+2*abs(cos(2.5*theta))*cos(phi)^2, hue=.9+.2*phi')); assert.ok(formula('x=2(u-pi), z=2(v-pi), y=2*noise(u,v)'));
  assert.match(read('package.json'), / && node test\/formula\.test\.mjs(?: && |")/);
  const h = readHolo('scene 4: "sea"\nmake math "x=2(u-pi), z=2(v-pi), y=noise(u,v)" 0 -3 0 blue\ny = y0 + sin(t)', { colorOf: () => '#0000ff' }); assert.ok(JSON.stringify(h).includes('"math"'), JSON.stringify(h).slice(0, 300));
});
console.log(`\n${passed} checks passed.`);
