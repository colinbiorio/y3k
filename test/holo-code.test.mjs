// A SCENE AS DATA (src/holo-code.mjs), WORKED OUT AWAY FROM THE PAGE (src/holo-work.mjs), AND THE FIRST SOUND (src/sound-ready.js).
// Run: node test/holo-code.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ACROSS, AT, OPS, codeOf, codeOfMove, pictureOf } from '../src/holo-code.mjs';
import { FIRST_MOVES } from '../src/holo-moves.mjs';
import { FN, WAY, moteAt, readHolo, readMoves, rehearse, wayAt } from '../src/holo.mjs';
import { JOBS, inked, standFor, workOut } from '../src/holo-work.mjs'; import { readySound, speakers } from '../src/sound-ready.js';
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok ' + name); };
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const colorOf = (c) => ({ gold: '#ffcc33', blue: '#3366ff' }[c] || (/^#[0-9a-f]{6}$/i.test(c) ? c : null));

// what the card does with it, said once more here: the shader is the other half (readerGlsl)
const wheel = (h, s) => [0, 2 / 3, 1 / 3].map((o) => { const v = clamp(Math.abs((((h + o) % 1) + 1) % 1 * 6 - 3) - 1, 0, 1); return 1 + (v - 1) * clamp(s, 0, 1); });
const smooth = FN.smooth[1], turned = (p, o, a, u, v) => { const c = Math.cos(a), s = Math.sin(a), q = p.map((n, k) => n - o[k]), r = [...q]; r[u] = c * q[u] - s * q[v]; r[v] = s * q[u] + c * q[v]; return r.map((n, k) => n + o[k]); };
function run(code, R) {
  let was = null;
  for (let k = 0; ; k++) {
    const at = (j) => code.slice(j * 4, j * 4 + 4), [n, ...v] = at(k), op = OPS[n & 63], to = (n >> 6) & 127, [a, b, c] = v.map((x, j) => (n & (8192 << j) ? x : R[x]));
    if (op === 'end') return R;
    const P = R.slice(0, 3), T = (b_) => +b_; let out;
    if (op === 'skip') { if (!(a > 0.5)) k += b; continue; }
    if (op === 'enter') { const t = R[AT.t] - a, s = t / b; if (s <= 0 || s >= 1) { k += c; continue; } was = R.slice(); R[11] = 0; R[12] = t; R[13] = s; R[14] = b; [R[AT.x0], R[AT.y0], R[AT.z0]] = P; continue; }
    if (op === 'leave') { const s = R[13], e = smooth(0, 0.14, s) * (1 - smooth(0.7, 1, s)), now = R.slice(); if (now[6] > -5 && was[6] <= -5) { now.splice(3, 3, ...wheel(now[6], now[7])); now[6] = was[6]; now[7] = was[7]; } else if (now[6] <= -5 && was[6] > -5) { was.splice(3, 3, ...wheel(was[6], was[7])); was[6] = now[6]; was[7] = now[7]; }
      for (let j = 0; j < 11; j++) R[j] = was[j] + (now[j] - was[j]) * e; for (const j of [12, 13, 14, AT.x0, AT.y0, AT.z0]) R[j] = was[j]; continue; }
    if (['turnx', 'turny', 'turnz', 'grow', 'color', 'follow'].includes(op)) {
      const o = at(++k).slice(0, 3);
      if (op === 'color') { const by = clamp(a, 0, 1); if (by > 0) { const C = R[6] > -5 ? wheel(R[6], R[7]) : R.slice(3, 6); C.forEach((x, j) => { R[3 + j] = x + (o[j] - x) * by; }); R[6] = -9; } continue; }
      let p; if (op === 'turnx') p = turned(P, o, a, 1, 2); else if (op === 'turny') p = turned(P, o, a, 2, 0); else if (op === 'turnz') p = turned(P, o, a, 0, 1); else if (op === 'grow') p = P.map((x, j) => o[j] + (x - o[j]) * clamp(a, -50, 50));
      else { const pts = Array.from({ length: WAY }, (_, j) => at(k + 1 + j).slice(0, 3)); k += WAY; const { p: q, go: f } = wayAt({ pts, round: b > 0.5 }, a), d = P.map((x, j) => x - o[j]), X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; let z = X(f, [-0.05, 1, 0]); const l = Math.hypot(...z); z = z.map((x) => x / l); const y = X(z, f); p = q.map((x, j) => x + f[j] * d[0] + y[j] * d[1] + z[j] * d[2]); }
      p.forEach((x, j) => { R[j] = x; }); continue;
    }
    switch (op) { case 'mov': out = a; break; case '+': out = a + b; break; case '-': out = a - b; break; case '*': out = a * b; break; case 'mad': out = a * b + c; break; case '/': out = a / (Math.abs(b) < 1e-5 ? 1e-5 : b); break; case '%': out = FN.mod[1](a, b); break; case 'neg': out = -a; break; case 'not': out = T(a <= 0.5); break; case 'sq': out = a * a; break;
      case '<': out = T(a < b); break; case '>': out = T(a > b); break; case '<=': out = T(a <= b); break; case '>=': out = T(a >= b); break; case '==': out = T(Math.abs(a - b) < 0.01); break; case '!=': out = T(Math.abs(a - b) >= 0.01); break; case '&&': out = T(a > 0.5 && b > 0.5); break; case '||': out = T(a > 0.5 || b > 0.5); break; case 'if': out = a > 0.5 ? b : c; break;
      case 'song': out = 0; break; default: assert.ok(FN[op], op); out = FN[op][1](...[a, b, c].slice(0, FN[op][0])); }
    R[to] = out;
  }
}
const hash = (n) => { let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
function same(lines, moves, seconds, name) {
  const code = codeOf(lines, moves); assert.ok(code, name);
  for (const id of [3, 40, 71, 99]) for (const s of [0.02, 0.2, 0.45, 0.8, 0.98]) {
    const t = s * seconds, at = { x: id * 0.09 - 4, y: 3 - id * 0.05, z: id % 7 - 3, part: id % 3 + 1, c: [0.2, 0.5, 0.9] }, sense = { near: 0.7, nx: 1, ny: -1, nz: 0, voice: 0.4, them: 0.1, beat: 0.6, loud: 0.5, low: 0.4, high: 0.3, hit: 0.2 };
    const m = moteAt(lines, moves, { id, count: 100, t, seconds, at, sense }), R = new Array(96).fill(0), put = (o) => { for (const [k, v] of Object.entries(o)) R[AT[k]] = v; };
    put({ ...at, x0: at.x, y0: at.y, z0: at.z, red: 0.2, green: 0.5, blue: 0.9, hue: -9, sat: 0.85, glow: 1, size: 1, show: 1, t, s, seconds, i: id / 99, r: hash(id + 11), q: hash(id + 70001), w: hash(id + 140009), ...sense }); run(code, R);
    const c = (R[6] > -5 ? wheel(R[6], R[7]) : R.slice(3, 6)).map((v) => clamp(v, 0, 1));
    [[m.x, R[0]], [m.y, R[1]], [m.z, R[2]], ...m.c.map((v, k) => [v, c[k]]), [m.glow, clamp(R[8], 0, 2.5)], [m.size, clamp(R[9], 0, 4)], [m.show, clamp(R[10], 0, 1)]].forEach(([a, b], k) => assert.ok(Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(a)), `${name} mote ${id} at ${t}: ${k}: ${a} ${b}`));
  }
  return code.length / 4;
}
const ALL = `movement bow 3s: a bow
  k = sin(s*pi)
  turn z k*.8 about 0 -3 0
  hue = .1 + .2*q
  x += x0*.1*k
scene 10s: everything it can say
  make body: ball 0 0 0 3 2 2 gold | arm: tube .4 2 0 0 5 2 1 7 0 0 blue | tail: cone -3 0 0 -7 1 0 .8 .2 gold
  way road: -6 -2 0, 0 3 2, 6 -1 0, 0 -4 -2, -6 -2 0
  way lane: -6 -2 0, 0 3 2, 6 -1 0
  k = t*1.7 + noise(x*.4, y*.4, t*.3)*2
  j = (k % 3) / (q + .1) - -w^2.5
  turn z .3*sin(k) about tail if part == tail
  turn x sqrt(abs(j))*.1 + atan(y, x)*.05
  turn y .3
  grow 1 + .3*max(0, sin(t*2)) about 1 0 0 if part != arm && r > .2 || i < .1
  follow road s*2 + i*.1 about 0 0 0 if part == arm
  follow lane i if part == tail
  y += clamp(tan(t*.3), -1, 1) + mix(.2, .9, smooth(0, 1, s)) - step(.5, q)*.4 + (r > .5 ? .5 : exp(-t))
  x += sign(q - .5)*fract(t + w)*.8 + floor(r*3)*.1 + min(len(x, y, z)*.05, .4) + pow(s, 3)
  do bow at 2
  color gold by smooth(-3, 3, y)
  hue = .3*q + .1*t if r < .3
  sat = .7
  color blue by .3 if w > .5
  glow = .6 + .5*!(w > .5) + (s <= .5)*.2 + (s >= .9)*.1 + near*beat
  size = .8 + .3*cos(t + i*20) + voice - low*hit
  do bow at 5 if q > .3
  show = r < .97 || x == 3`;

await ok('read as data, a scene does what it does: every word there is', () => { const h = readHolo(ALL, { colorOf }); assert.deepEqual(h.odd, []); const n = same(h.scenes[0].lines, h.moves, 10, 'all'); assert.ok(n < 260, String(n)); });
await ok('and so do its first movements, and a name of its own that is also the name of a sense', () => {
  const m = readMoves(FIRST_MOVES, colorOf); assert.equal(Object.keys(m).length, FIRST_MOVES.length);
  for (const [n, v] of Object.entries(m)) { assert.ok(codeOfMove(v), n); same([{ op: 'do', name: n, at: 0.3 }], m, v.seconds + 0.5, n); }
  const h = readHolo('scene 6s:\n  stand cloud\n  near = near*2\n  y += near', { colorOf }); same(h.scenes[0].lines, h.moves, 6, 'near'); });
await ok('there is one program for every scene ever written, so that a new one has nothing to be made ready', () => {
  const stage = src('src/holo-stage.js'); assert.match(stage, /filmVert\(!code, holo, moves/); assert.match(stage, /\$\{own \? holoGlsl\(holo, moves, from\) : readerGlsl\(/); assert.match(src('src/body.js'), /stage\.warm\(\)/);
  const code = codeOf(readHolo(ALL, { colorOf }).scenes[0].lines, {}), p = pictureOf([code, code, [0, 0, 0, 0]]); assert.deepEqual(p.at, [0, 1, 2].map((k) => k * Math.ceil(code.length / 4 / ACROSS))); assert.equal(p.data.length, p.rows * ACROSS * 4); });
await ok('one with more in it than the reader has room for is a program of its own, as all of them were', () => {
  const h = readHolo('scene 9s:\n' + Array.from({ length: 70 }, (_, i) => `  x += .1*sin(t*${i + 1} + y*.3 + cos(q*${i + 1}))*r*w`).join('\n'), { colorOf }); assert.equal(codeOf(h.scenes[0].lines, h.moves), null); });
await ok('what is worked out about a scene is the same wherever it is done, and only numbers go across', async () => {
  const h = readHolo(ALL, { colorOf }), job = { holo: { scenes: h.scenes, sounds: h.sounds }, moves: h.moves, k: 0, count: 2000, ink: inked(h.scenes[0], null), known: false }, all = (g) => { let v; do v = g.next(); while (!v.done); return v.value; };
  const a = all(JOBS.scene(structuredClone(job))), b = await workOut('scene', job, all); assert.deepEqual(a.r, b.r); assert.deepEqual(a.p, b.p); assert.equal(a.p.length, 160 * 13 * 4);
  const at = standFor(h.scenes[0], 2000, null, null), o = [0, 0, 0, 0]; at.put(7, o); assert.ok(o.every(Number.isFinite)); assert.equal(rehearse({ lines: [], seconds: 2 }, {}, () => ({ x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1] }), 10).still, false); });
await ok('a word is inked on the page and built from its ink in the worker', () => {
  const pen = () => Object.assign([0.1, 0.1, 0.5, 0.5, 0.9, 0.2], { rows: 72, wide: 1.4 }), h = readHolo('scene 5s:\n  make word "yes" 0 0 0 4 gold', { colorOf }); assert.deepEqual(h.odd, []);
  const ink = inked(h.scenes[0], pen); assert.equal(ink.size, 1); const g = JOBS.scene(structuredClone({ holo: { scenes: h.scenes, sounds: [] }, moves: {}, k: 0, count: 500, ink })); let v; do v = g.next(); while (!v.done); const here = standFor(h.scenes[0], 500, pen, null), o = [0, 0, 0, 0]; here.put(5, o); o.forEach((x, k) => assert.ok(Math.abs(x - v.value.p[20 + k]) < 1e-5)); });
await ok('the speakers are opened by a silent sound, muted, once, and only where the page would wait for them', async () => {
  const made = []; class Player { constructor(u) { made.push(this); this.u = u; } play() { return Promise.resolve(); } }
  assert.equal(readySound({ nav: {}, Player }), false); assert.equal(speakers(), null); assert.equal(readySound({ nav: { userAgentData: {} }, Player }), true); assert.equal(readySound({ nav: { userAgentData: {} }, Player }), false);
  assert.equal(made.length, 1); assert.equal(made[0].muted, true); assert.ok(speakers()); await speakers(); assert.equal(speakers(), null); assert.match(src('src/holo-sound.mjs'), /const w = !ctx && speakers\(\)/); });
await ok('the game does not stop to ask each program for its errors, unless somebody is looking for them', () => { assert.match(src('src/game/view.js'), /checkShaderErrors = proving\(\)/); });
console.log(`\n${passed} checks passed.`); process.exit(0);
