// THE WINDOW — REACH stage 2. Run: node test/window.test.mjs
//
// The technique is one matrix, and the matrix is either right or the room is on
// a gimbal. So the maths is mirrored here in plain JS and held to the two
// identities that DEFINE it — the same way shapes.test.mjs mirrors each shape's
// equation — and then the shader-side source is guarded to be the same
// expressions. A mirror that drifts from the source is worse than no test, so
// the guards are on the exact lines, not on the idea.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createOneEuro, createOneEuro3 } from '../src/euro.js';

const ROOT = new URL('..', import.meta.url);
const body = readFileSync(new URL('src/body.js', ROOT), 'utf8');
const main = readFileSync(new URL('src/main.js', ROOT), 'utf8');
const settings = readFileSync(new URL('src/settings.js', ROOT), 'utf8');

let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };

// --- the mirror -------------------------------------------------------------
// Row-major, exactly as Matrix4.set takes its arguments and exactly as body.js
// writes them.
function offAxis({ halfW, halfH, dist, ex = 0, ey = 0, ez = 0, near = 0.1, far = 220 }) {
  const n = near, f = far, d = dist + ez;
  const l = (-halfW - ex) * n / d;
  const r = (halfW - ex) * n / d;
  const b = (-halfH - ey) * n / d;
  const t = (halfH - ey) * n / d;
  return [
    2 * n / (r - l), 0, (r + l) / (r - l), 0,
    0, 2 * n / (t - b), (t + b) / (t - b), 0,
    0, 0, -(f + n) / (f - n), -2 * f * n / (f - n),
    0, 0, -1, 0,
  ];
}

// three's own PerspectiveCamera.updateProjectionMatrix, for r160, with no
// offset/zoom — the matrix the app draws with when the window is off.
function threePerspective(fovDeg, aspect, near = 0.1, far = 220) {
  const top = near * Math.tan((Math.PI / 180) * 0.5 * fovDeg);
  const height = 2 * top, width = aspect * height;
  const left = -0.5 * width;
  const l = left, r = left + width, t = top, b = top - height;
  const n = near, f = far;
  return [
    2 * n / (r - l), 0, (r + l) / (r - l), 0,
    0, 2 * n / (t - b), (t + b) / (t - b), 0,
    0, 0, -(f + n) / (f - n), -2 * f * n / (f - n),
    0, 0, -1, 0,
  ];
}

// Project a world point through an eye at (ex,ey,dist+ez) looking down -z.
function project(m, p, eye) {
  const v = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
  const x = m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3];
  const y = m[4] * v[0] + m[5] * v[1] + m[6] * v[2] + m[7];
  const w = m[12] * v[0] + m[13] * v[1] + m[14] * v[2] + m[15];
  return [x / w, y / w];
}

// The framing fitCamera computes, for a given fov and aspect.
function framing(fovDeg, aspect, R = 1.6) {
  const vHalf = (fovDeg * Math.PI) / 180 / 2;
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  const limit = Math.min(vHalf, hHalf);
  const dist = (R / Math.sin(limit)) * 1.06;
  const halfH = Math.tan(vHalf) * dist;
  return { dist, halfH, halfW: halfH * aspect };
}

console.log('\nthe window:');

ok('centred, the frustum IS three\'s own — bit for bit, at every shape of screen', () => {
  // The acceptance test the brief asks for, as an identity rather than a vibe:
  // with the viewer centred the render must be pixel-identical to tracking off.
  for (const aspect of [0.46, 0.75, 1, 1.6, 2.4, 3.2]) {
    const { dist, halfW, halfH } = framing(45, aspect);
    const mine = offAxis({ halfW, halfH, dist });
    const theirs = threePerspective(45, aspect);
    for (let i = 0; i < 16; i++) {
      assert.ok(Object.is(mine[i], theirs[i]) || Math.abs(mine[i] - theirs[i]) < 1e-12,
        `aspect ${aspect}, element ${i}: ${mine[i]} vs ${theirs[i]} — a centred head would not render identically`);
    }
  }
});

ok('a point ON the glass never moves, wherever the eye goes', () => {
  // This is what makes it a WINDOW and not a camera on a gimbal, and it is
  // exact, not approximate: for p.z = 0 the eye terms cancel algebraically and
  // the projection collapses to px/halfW. The orb sits on this plane, so the
  // orb is nailed to the screen and only the room behind it parallaxes.
  const { dist, halfW, halfH } = framing(45, 1.6);
  const p = [0.8, -0.45, 0];
  const base = project(offAxis({ halfW, halfH, dist }), p, [0, 0, dist]);
  for (const [ex, ey, ez] of [[0.4, 0, 0], [-0.4, 0.3, 0], [0, 0, 0.5], [0.6, -0.6, -0.4]]) {
    const m = offAxis({ halfW, halfH, dist, ex, ey, ez });
    const got = project(m, p, [ex, ey, dist + ez]);
    assert.ok(Math.abs(got[0] - base[0]) < 1e-12 && Math.abs(got[1] - base[1]) < 1e-12,
      `eye ${ex},${ey},${ez} moved a point on the glass to ${got} from ${base} — the world is swinging`);
  }
  assert.ok(Math.abs(base[0] - 0.8 / halfW) < 1e-12, 'the glass does not map to halfW');
});

ok('a point BEHIND the glass parallaxes, the right way and by the right amount', () => {
  // Lean right and the far wall shifts right relative to the orb, which is what
  // reveals its left side. The closed form is ex*Z / (halfW*(Z+dist)) — if the
  // sign of this ever flips, the room is inside out and nobody will be able to
  // say why it feels wrong.
  const { dist, halfW, halfH } = framing(45, 1.6);
  const Z = 6;                        // a wall, behind the glass
  for (const ex of [0.2, 0.5, -0.35]) {
    const m = offAxis({ halfW, halfH, dist, ex });
    const got = project(m, [0, 0, -Z], [ex, 0, dist]);
    const want = ex * Z / (halfW * (Z + dist));
    assert.ok(Math.abs(got[0] - want) < 1e-12, `ex ${ex}: ${got[0]} vs ${want}`);
    assert.ok(Math.sign(got[0]) === Math.sign(ex), 'the far wall moves against the head — the room is inside out');
  }
  // and farther is more: that IS parallax
  const near = Math.abs(project(offAxis({ halfW, halfH, dist, ex: 0.4 }), [0, 0, -1], [0.4, 0, dist])[0]);
  const far = Math.abs(project(offAxis({ halfW, halfH, dist, ex: 0.4 }), [0, 0, -12], [0.4, 0, dist])[0]);
  assert.ok(far > near, 'depth makes no difference — there is no parallax, only a shear');
});

ok('the filter is still when still and quick when moving — measured, not asserted', () => {
  const dt = 1 / 30;
  const sd = (a) => { const m = a.reduce((p, c) => p + c, 0) / a.length; return Math.sqrt(a.reduce((p, c) => p + (c - m) ** 2, 0) / a.length); };
  let seed = 1; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };
  // stillness: a held head with noise on it
  let f = createOneEuro({ minCutoff: 0.3, beta: 0.1 });
  const out = []; for (let i = 0; i < 300; i++) out.push(f.filter(10 + rnd() * 0.6, dt));
  const still = sd(out.slice(100));
  assert.ok(still < 0.05, `too shivery when held still (sd ${still.toFixed(4)})`);
  // responsiveness: 15 units/s for a second, how far behind at the end
  f = createOneEuro({ minCutoff: 0.3, beta: 0.1 });
  for (let i = 0; i < 60; i++) f.filter(0, dt);
  let lag = 0; for (let i = 1; i <= 30; i++) { const truth = i * 0.5; const got = f.filter(truth, dt); if (i === 30) lag = (truth - got) / 0.5; }
  assert.ok(lag < 2, `lags ${lag.toFixed(2)} frames behind a moving head — it will feel like a swimming pool`);
  // a lerp quiet enough to match would lag more than ten frames; that trade is
  // the whole reason this filter is here rather than a lerp
  let v = 0, llag = 0; for (let i = 1; i <= 30; i++) { const truth = i * 0.5; v += (truth - v) * 0.06; if (i === 30) llag = (truth - v) / 0.5; }
  assert.ok(llag > lag * 4, 'the lerp comparison no longer holds — re-derive the constants');
});

ok('a face read at 30Hz under a 60-144Hz loop GLIDES — fed every frame, measured against holding and coasting', () => {
  // The tracker delivers the head at 30Hz (15 when slow) and the loop runs at
  // the display's rate, so most frames see the same reading again. Feeding
  // only the fresh readings and coasting between them on the filtered
  // velocity was proposed (2026-09 audit) as the cure for a stair-step, and
  // it is the worse camera by two orders of magnitude: the filter's speed is
  // not the rate its value moves at, so every reading lands as a sawtooth.
  // The plainer reading of the same proposal — filter only the fresh readings
  // and HOLD the result between them — is the stair-step itself, ~10x the
  // judder at every rate measured. Fed every frame, the held reading is a
  // zero-order hold that the low-pass (its derivative filtered at 1Hz)
  // smooths across the frames. That is what body.js does, and this is the
  // measurement that keeps it that way.
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };
  const LEAD = 1 / 60;
  const run = (hz, face, mode) => {
    seed = 7;
    const head = (t) => 0.15 * Math.sin(t * 1.3);   // a slow lean, in the tracker's own units
    const f = createOneEuro({ minCutoff: 0.3, beta: 0.1 });   // body.js's settings, one axis
    const out = []; let reading = 0, slot = -1, since = 0, fx = 0;
    for (let i = 0; i < hz * 6; i++) {
      const t = i / hz, dt = 1 / hz;
      const fresh = Math.floor(t * face) !== slot;
      if (fresh) { slot = Math.floor(t * face); reading = head(slot / face) + rnd() * 0.004; }
      if (mode === 'every') { out.push(f.filter(reading, dt) + f.velocity() * LEAD); continue; }
      since += dt;
      if (fresh) { fx = f.filter(reading, since); since = 0; }
      if (mode === 'hold') { out.push(fx + f.velocity() * LEAD); continue; }
      out.push(fx + f.velocity() * (Math.min(since, 0.05) + LEAD));   // coast
    }
    // judder: the frame-to-frame change of the frame-to-frame step, after the settle
    let j = 0, n = 0;
    for (let i = hz * 2 + 2; i < out.length; i++) { j += ((out[i] - out[i - 1]) - (out[i - 1] - out[i - 2])) ** 2; n++; }
    return Math.sqrt(j / n);
  };
  for (const [hz, face] of [[60, 30], [120, 30], [120, 15], [144, 30]]) {
    const every = run(hz, face, 'every'), hold = run(hz, face, 'hold'), coast = run(hz, face, 'coast');
    assert.ok(every < 1e-3, `${hz}Hz over ${face}Hz readings judders (${every.toExponential(2)})`);
    assert.ok(every * 5 < hold, `${hz}Hz: filtering only fresh readings (${hold.toExponential(2)}) is no longer the worse camera — re-measure before switching`);
    assert.ok(every * 10 < coast, `${hz}Hz: coasting between readings (${coast.toExponential(2)}) is no longer the worse camera — re-measure before switching`);
  }
  // the loop feeds it every frame, at the frame's own dt, and leads one frame
  assert.ok(/eyeFilt\.filter\(h\.x - eyeBase\.x, h\.y - eyeBase\.y, h\.z - eyeBase\.z, dt, EYE_LEAD\)/.test(body),
    'the eye filter is no longer fed every frame — measure before changing that (see above)');
});

ok('a NaN cannot poison the camera matrix', () => {
  // One NaN through an unguarded filter makes every later output NaN, which
  // makes the projection NaN, which is a black screen with nothing in the
  // console. It has to die at the boundary.
  const f = createOneEuro();
  f.filter(1, 1 / 60);
  assert.ok(Number.isFinite(f.filter(NaN, 1 / 60)), 'a NaN came back out');
  assert.ok(Number.isFinite(f.filter(2, 1 / 60)), 'the filter stayed poisoned after one NaN');
  const f3 = createOneEuro3();
  const out = f3.filter(1, NaN, 3, 1 / 60, 1 / 60);
  assert.ok(out.every(Number.isFinite), 'the vector filter passed a NaN through');
  // a zero dt (two reads in one frame) must not divide by zero either
  assert.ok(Number.isFinite(createOneEuro().filter(1, 0)), 'dt of zero produced a non-finite value');
});

console.log('\nwhat the body actually does:');

ok('the matrix is written by hand, and only ever by us', () => {
  const fn = body.slice(body.indexOf('function setOffAxis('), body.indexOf('function restoreSymmetric('));
  assert.ok(fn.length > 200, 'setOffAxis is gone');
  // makePerspective's signature has moved across three releases; sixteen floats
  // cannot.
  assert.ok(!/\.makePerspective\(/.test(body), 'a three helper is building the projection — its signature has changed across releases');
  assert.ok(/camera\.projectionMatrix\.set\(/.test(fn), 'the matrix is no longer set directly');
  assert.ok(/camera\.projectionMatrixInverse\.copy\(camera\.projectionMatrix\)\.invert\(\)/.test(fn), 'the inverse is stale — raycasting and unproject would be wrong');
  // THE FRAME (2026-10-06): the planes run to the CANVAS's edges at the glass,
  // win.left/right/top/bottom, which fitCamera sets to -halfW/+halfW/+halfH/
  // -halfH when the whole canvas is framed — so the mirror above still holds —
  // and to the canvas's true edges when the body is framed in Code's column.
  assert.ok(/const l = \(win\.left - ex\) \* n \/ d;/.test(fn), 'the left plane no longer matches the mirror in this file');
  assert.ok(/const r = \(win\.right - ex\) \* n \/ d;/.test(fn), 'the right plane no longer matches the mirror in this file');
  assert.ok(/const b = \(win\.bottom - ey\) \* n \/ d;/.test(fn) && /const t = \(win\.top - ey\) \* n \/ d;/.test(fn), 'the vertical planes no longer run to the canvas edges');
  assert.ok(/if \(!\(d > 1e-3\)/.test(fn), 'an eye at or behind the glass would divide by zero');
  // and it is put back when we stop
  const rs = body.slice(body.indexOf('function restoreSymmetric('), body.indexOf('function applyEye('));
  assert.ok(/camera\.updateProjectionMatrix\(\)/.test(rs), 'nothing restores three\'s own matrix');
});

ok('leaving a frame puts the room\'s own matrix back (the orb does not stay in kode\'s column)', () => {
  // Framed, the rest is the frame's off-axis matrix and still counts as "at
  // rest" (eyeSymmetric). fitCamera restored the rest only while framed, so
  // the way OUT of kode left the column's matrix in place and the orb was drawn
  // off to the right at home. At rest it must be restored either way.
  const fit = body.slice(body.indexOf('  function fitCamera('), body.indexOf('    pointScale();', body.indexOf('  function fitCamera(')));
  assert.ok(/if \(!eyeSymmetric\) setOffAxis\(eyeAt\.x, eyeAt\.y, eyeAt\.z\);\s*else restoreSymmetric\(\);/.test(fit), 'fitCamera restores the rest only in some cases');
  const rs = body.slice(body.indexOf('function restoreSymmetric('), body.indexOf('function applyEye('));
  assert.ok(rs.indexOf('if (framed() && setOffAxis(0, 0, 0))') >= 0 && rs.indexOf('camera.updateProjectionMatrix()') > rs.indexOf('if (framed()'), 'unframed, the rest is three\'s own matrix');
});

ok('everything is declared above its FIRST READER, not merely above the loop', () => {
  // THE TDZ RULE, sixth time, and the fifth version of this guard was still too
  // weak — it checked "above the frame loop" and passed while the app was dead
  // on load. fitCamera is also a reader (it writes the window rect) and it runs
  // inside resize() during setup, long before the loop starts. A `let` below
  // THAT is in its temporal dead zone, createBody throws, Y3K is never defined,
  // and the whole app is a black screen with one line in the console.
  //
  // So the bar is the EARLIEST reader of each name, found in the text rather
  // than assumed.
  const decls = ['const win = {', 'const framing = {', 'let eyeSource = null;', 'let eyeGain = 0;', 'let eyeSymmetric = true;', 'const eyeFilt =', 'const eyeBase = {', 'const eyeAt = {'];
  const readers = [body.indexOf('  function frame()'), body.indexOf('function fitCamera()'), body.indexOf('    fitCamera();'), body.indexOf('  resize();')];
  for (const r of readers) assert.ok(r > 0, 'a reader this guard depends on has been renamed — re-derive the list');
  const earliest = Math.min(...readers);
  for (const decl of decls) {
    const at = body.indexOf(decl);
    assert.ok(at > 0, `"${decl}" is gone`);
    assert.ok(at < earliest, `"${decl}" is declared after something that reads it — createBody will throw and the app will not start`);
  }
  assert.ok(/applyEye\(dt\);/.test(body.slice(body.indexOf('  function frame()'))), 'the loop never applies the eye');
  // and the window rect is written before anything could read it back
  assert.ok(body.indexOf('const win = {') < body.indexOf('win.dist = dist;'), 'win is written before it exists');
});

ok('the window is fitted where the framing is decided, and nowhere else', () => {
  const fit = body.slice(body.indexOf('function fitCamera()'), body.indexOf('function fitCamera()') + 2600);
  assert.ok(/win\.dist = dist;/.test(fit), 'the window does not track the camera distance');
  assert.ok(/win\.halfH = Math\.tan\(vHalf\) \* dist;/.test(fit), 'the window height is not the camera\'s own');
  // the FRAME's aspect, which is the canvas's when nothing frames the body
  assert.ok(/win\.halfW = win\.halfH \* frameAspect;/.test(fit), 'the window does not follow the frame\'s aspect — it would skew on resize');
  assert.ok(/const frameAspect = fw \/ fh;/.test(fit) && /readFrame\(W, H\);/.test(fit), 'the seat is no longer fitted to the frame');
  assert.ok(/win\.left = \(0 - fcx\) \* k; win\.right = \(W - fcx\) \* k;/.test(fit), 'the canvas edges at the glass are no longer derived from the frame');
});

ok('framed, the body sits at the frame\'s centre and the frame fills the frustum exactly there', () => {
  // The frame arithmetic, mirrored: a canvas W x H, the body framed in
  // [x0..x1] x [y0..y1] of it (fractions). The frame's half-extents at the
  // glass are the window; the canvas's edges follow from pixels-per-unit.
  const W = 1400, H = 900, x0 = 0.7, x1 = 1.0, y0 = 0, y1 = 1;
  const fw = (x1 - x0) * W, fh = (y1 - y0) * H;
  const { dist, halfH, halfW } = framing(45, fw / fh);
  const k = (2 * halfW) / fw;
  const fcx = ((x0 + x1) / 2) * W, fcy = ((y0 + y1) / 2) * H;
  const edges = { left: (0 - fcx) * k, right: (W - fcx) * k, top: fcy * k, bottom: (fcy - H) * k };
  const n = 0.1, f = 220, d = dist;
  const l = edges.left * n / d, r = edges.right * n / d, b = edges.bottom * n / d, t = edges.top * n / d;
  const m = [2 * n / (r - l), 0, (r + l) / (r - l), 0, 0, 2 * n / (t - b), (t + b) / (t - b), 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0];
  const toPx = ([nx, ny]) => [((nx + 1) / 2) * W, ((1 - ny) / 2) * H];
  // the body's centre lands at the frame's centre, in pixels
  const c = toPx(project(m, [0, 0, 0], [0, 0, dist]));
  assert.ok(Math.abs(c[0] - fcx) < 1e-6 && Math.abs(c[1] - fcy) < 1e-6, `the body is not at the frame's centre (${c})`);
  // the frame's own edges at the glass land on the frame's pixel edges
  const re = toPx(project(m, [halfW, 0, 0], [0, 0, dist]));
  const te = toPx(project(m, [0, halfH, 0], [0, 0, dist]));
  assert.ok(Math.abs(re[0] - x1 * W) < 1e-6, `the frame's right edge is at ${re[0]}, not ${x1 * W}`);
  assert.ok(Math.abs(te[1] - y0 * H) < 1e-6, `the frame's top edge is at ${te[1]}, not ${y0 * H}`);
  // and with the whole canvas framed the edges are the symmetric ones
  const full = framing(45, W / H), kk = (2 * full.halfW) / W;
  assert.ok(Math.abs((0 - W / 2) * kk + full.halfW) < 1e-9 && Math.abs((H / 2) * kk - full.halfH) < 1e-9, 'an unframed canvas no longer reduces to ±halfW/±halfH');
});

ok('reduced motion caps it, the face going caps nothing suddenly', () => {
  assert.ok(/const REDUCED = typeof matchMedia === 'function' && matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches;/.test(body), 'reduced motion is not read');
  assert.ok(/const cap = REDUCED \? EYE_GAIN_REDUCED : EYE_GAIN_MAX;/.test(body), 'reduced motion no longer caps the gain');
  assert.ok(/EYE_GAIN_REDUCED = 0\.0\d+/.test(body) && /EYE_GAIN_MAX = 0\.0\d+/.test(body), 'the caps are gone');
  const ae = body.slice(body.indexOf('function applyEye('));
  assert.ok(/Math\.pow\(0\.05, Math\.min\(0\.25, dt\) \/ EYE_HOME_S\)/.test(ae), 'the face-lost ease is gone — it would snap home on every glance away');
  assert.ok(/EYE_HOME_S = 0\.4/.test(body), 'the ease home is no longer ~400ms');
  assert.ok(/try \{ h = eyeSource\(\); \} catch \{ h = null; \}/.test(ae), 'a throwing eye source would take the render loop with it');
  assert.ok(/Number\.isFinite\(h\.x\)/.test(ae), 'a non-finite head reading would reach the camera matrix');
});

ok('it is hooked by a pull, and it has exactly one dial', () => {
  assert.ok(/body\.setEyeSource\(\(\) => perceive\.snapshot\(\)\.head\);/.test(main), 'the window is not hooked to the eye');
  assert.ok(/id="room-eye"/.test(settings), 'the depth dial is gone');
  assert.ok(/body\.setEye\?\.\(v\)/.test(settings), 'the dial no longer drives the window');
  assert.ok(/save\('y3k\.eye', v\)/.test(settings), 'the dial is not remembered');
  // The switch and the dial are remembered SEPARATELY: turning the window off
  // and on again has to return the feel this person chose, not a default.
  assert.ok(/id="room-face"|tog\('room-face'/.test(settings), 'the window has no on/off of its own');
  // The switch is remembered by main.js, which owns the camera lease — settings
  // must not reach into the camera or the eye itself.
  assert.ok(/localStorage\.setItem\('y3k\.face'/.test(main), 'the switch is not remembered');
  assert.ok(/applyTracking\(\);/.test(main), 'nothing reconciles the switches with the camera at boot');
  assert.ok(/await setFace\?\.\(faceEl\.checked\)/.test(settings), 'the switch no longer hands off to the owner of the lease');
  const note = settings.slice(settings.indexOf('const paintEyeNote'), settings.indexOf('const paintEyeNote') + 1400);
  assert.ok(/reduced motion/i.test(note), 'the note does not admit that reduced motion caps it');
  // The note has to distinguish "you switched nothing on" from "the browser
  // refused the camera" — they look identical from the outside and a person
  // could hunt the wrong one for a long time.
  assert.ok(/Nothing is switched on/.test(note), 'the note cannot say that nothing is switched on');
  assert.ok(/did not open/.test(note) && /refused/.test(note), 'the note cannot tell a refused camera from an unswitched one');
  // THE PRIVACY SENTENCE. While the camera is on, every message carries a still
  // from it (main.js: the image on each turn). So these switches must not turn
  // the camera on, and the panel has to say what turning it on means.
  assert.ok(/camOwners\.has\('chat'\) && \(text \|\| !page\) \? camera\.captureFrame\(\) : null/.test(main), 'the picture no longer rides on the chat lease — re-check whether the settings copy is still true');   // (and never on a page's own turn: 8 Dec 2026)
  // The switches DO open the camera now. That is only defensible because being
  // tracked and being seen are separate leases, so the panel has to say both
  // halves: the light comes on, and nothing leaves.
  assert.ok(/its light will come on/.test(settings), 'the panel no longer admits that the camera opens');
  assert.ok(/Nothing is captured, sent or kept/.test(settings), 'the panel no longer says what does and does not leave');
  assert.ok(/holding the camera button by the message box/.test(settings), 'the panel no longer names the one thing that sends a picture');
  assert.ok(!/camera\.on\(\)|camera\.off\(\)/.test(settings), 'settings reaches into the camera directly instead of through the lease');
  assert.ok(/id="room-camview"|tog\('room-camview'/.test(settings), 'the camera-view switch is gone');
  assert.ok(/setCamView\?\.\(viewEl\.checked\)/.test(settings), 'the camera-view switch is not wired');
});

console.log('\n' + passed + ' checks passed.\n');
