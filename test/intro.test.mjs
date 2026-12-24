// THE INTRO FOR A SIGNED-IN ARRIVAL (src/intro.js). Run:  node test/intro.test.mjs
//
// Colin, 1 Dec 2026: "can we create a really smooth unimat y3k intro logo for signed in users? ... and when you log
// in, i notice there's a moment where the glyphs load in but without their unimat, and kode is loaded late -- after
// all the other glyphs are rendered. (try) to replace all of that with the transition screen. don't display the
// screen until unimat glyphs are ready to be displayed". The intro is the gate, so the gate is pinned here on fakes
// (a body's classes, timers at a hundredth of their size, a liquid handle that answers when told to), and the page's
// side of it (the markup, the stylesheet, the door in main.js, the liquid's word) on the files themselves.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIntro, MARK_ASPECT, TIMES, markSize } from '../src/intro.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 2000) => { const end = Date.now() + ms; while (!f()) { if (Date.now() > end) throw new Error('timed out'); await sleep(2); } };

// every step a hundredth of the page's (the order and the rules are what is pinned, not the milliseconds)
const T = { in: 10, room: 60, quiet: 40, bake: 50, form: 8, shine: 4, sweep: 10, min: 30, minLess: 8, ceiling: 400, out: 12, outLess: 6 };

function page({ motion = 'full', dpr = 2, w = 1440, h = 900, times = T } = {}) {
  const classes = new Set();
  const props = {};
  const img = { tagName: 'IMG' };
  const host = { querySelector: (s) => (s === 'img' ? img : null) };
  const el = { hidden: false, querySelector: (s) => (s === '.intro-mark' ? host : null), style: { setProperty: (k, v) => { props[k] = v; } } };
  const doc = {
    body: { classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) } },
    documentElement: { dataset: { motion } },
    visibilityState: 'visible',
    fonts: { ready: Promise.resolve() },
  };
  let t = 0;
  const win = {
    setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: (id) => clearTimeout(id),
    innerWidth: w, innerHeight: h, devicePixelRatio: dpr,
    requestAnimationFrame: (f) => setTimeout(() => f((t += 8)), 1),   // frames on time: the thread is quiet
  };
  // the liquid's handle: its bake lands when the test says so
  const calls = [];
  let land;
  const baked = new Promise((r) => { land = r; });
  const handle = {
    baked: () => baked,
    form: (o) => { calls.push(['form', o]); },
    pour: () => { calls.push(['pour']); },
    shine: (o) => { calls.push(['shine', o]); },
    destroy: () => { calls.push(['destroy']); },
  };
  const mounted = [];
  const pour = (hostEl, cfg) => { mounted.push({ hostEl, cfg }); return handle; };
  let pouredNow = null;
  const pouredAsks = [];
  // whenPoured: resolves when the test says every glyph is in (or at once, if it already said so)
  const poured = () => { pouredAsks.push(Date.now()); return pouredNow || new Promise((r) => { page.pourAll = () => { pouredNow = Promise.resolve(true); r(true); }; }); };
  const page = { classes, props, el, doc, win, calls, land, mounted, poured, pouredAsks, pourAll: () => { pouredNow = Promise.resolve(true); } };
  page.intro = createIntro({ el, pour, poured, orb: () => ({ x: 700, y: 430, r: 200 }), doc, win, T: times });
  return page;
}

console.log('the intro is the gate:');

await ok('a play puts the intro on at once; over a card the black rises first; a second play is the same one', async () => {
  const p = page();
  const a = p.intro.play();
  assert.ok(p.classes.has('intro') && p.classes.has('intro-in'), 'the intro is not on the moment it is asked for');
  assert.equal(p.intro.play({ fromBlack: true }), a, 'a second play started a second intro');
  let black = false;
  a.black.then(() => { black = true; });
  await sleep(2);
  assert.equal(black, false, 'the black over a card was whole before it had risen');
  await sleep(T.in + 5);
  assert.equal(black, true);
  const q = page();
  const b = q.intro.play({ fromBlack: true });
  assert.ok(!q.classes.has('intro-in'), 'from the curtain the black rose again');
  let qb = false;
  b.black.then(() => { qb = true; });
  await sleep(0);
  assert.equal(qb, true, 'from the curtain the black was not whole at once');
});

await ok('the mark is mounted once, as chrome, precise, sized from the short side, drawn only once it forms', async () => {
  const p = page({ w: 1440, h: 900, dpr: 2 });
  p.intro.prepare();
  p.intro.prepare();
  assert.equal(p.mounted.length, 1, 'prepared twice, mounted twice');
  const { cfg } = p.mounted[0];
  assert.equal(cfg.size, markSize(1440, 900));
  assert.equal(p.props['--intro-h'], cfg.size + 'px', 'the stylesheet sizes the ring from another size than the mark');
  assert.equal(cfg.aspect, MARK_ASPECT);
  assert.ok(cfg.bakeH >= 1024, 'the mark is baked at a glyph\'s size, magnified ~4x');
  assert.ok(cfg.round > 0 && cfg.material < 0.6, 'the mark is not the round chrome profile');
  assert.equal(cfg.interactive, false);
  assert.equal(cfg.ss, 1, 'a Retina screen draws it at twice its own pixels');
  p.classes.add('intro');
  assert.equal(cfg.visibleWhen(), false, 'it draws before it forms (a stale frame shows for a frame)');
  p.classes.add('intro-lit');
  assert.equal(cfg.visibleWhen(), true);
  const q = page({ dpr: 1, w: 1920, h: 1200 });
  q.intro.prepare();
  assert.equal(q.mounted[0].cfg.ss, 2);
  assert.ok(q.mounted[0].cfg.size * 1.7 * 2 <= 1200, 'on 1x pixels the mark\'s 2x canvas outgrows the atlas (about the screen\'s height)');
});

await ok('nothing forms before the room has had its chance and the mark\'s own bake has landed', async () => {
  const p = page();
  let made;
  const room = new Promise((r) => { made = r; });
  p.intro.play({ fromBlack: true }).until(room);
  await sleep(T.room / 2);
  assert.equal(p.calls.length, 0, 'the mark formed while the room was still being made');
  made();
  await sleep(10);
  assert.equal(p.calls.length, 0, 'the mark formed before its bake landed');
  assert.ok(!p.classes.has('intro-lit'));
  p.land(true);
  await until(() => p.calls.some(([c]) => c === 'form'));
  const form = p.calls.find(([c]) => c === 'form');
  assert.deepEqual(form[1], { ms: T.form });
  assert.ok(p.classes.has('intro-lit'));
  await until(() => p.calls.some(([c]) => c === 'shine'));
  assert.deepEqual(p.calls.find(([c]) => c === 'shine')[1], { ms: T.sweep }, 'the highlight is not the slow one');
});

await ok('a bake that fails or never lands: the picture itself, never black for good', async () => {
  const p = page();
  p.intro.play({ fromBlack: true });
  p.land(false);
  await until(() => p.classes.has('intro-lit'));
  assert.ok(p.classes.has('intro-plain'));
  assert.ok(!p.calls.some(([c]) => c === 'form'));
  assert.ok(p.calls.some(([c]) => c === 'destroy'), 'the liquid (fallen back to a plus) is left to draw over the picture');
  const q = page();
  q.intro.play({ fromBlack: true });   // its bake never answers
  await until(() => q.classes.has('intro-lit'), 1000);
  assert.ok(q.classes.has('intro-plain'));
  assert.equal(q.intro.play().report.plain, true);
});

await ok('it opens only when the mark has been held, the room has settled, and then every glyph is poured', async () => {
  const p = page();
  let made;
  const a = p.intro.play({ fromBlack: true });
  a.until(new Promise((r) => { made = r; }));
  p.land(true);
  await until(() => p.calls.some(([c]) => c === 'form'), T.room + 200);   // the room's wait runs out: the mark forms anyway
  await sleep(T.min + 20);
  assert.ok(!p.classes.has('intro-out'), 'it opened with the room still being made');
  assert.equal(p.pouredAsks.length, 0, 'it asked the liquid before the room had settled');
  made();
  await until(() => p.pouredAsks.length > 0);
  await sleep(20);
  assert.ok(!p.classes.has('intro-out'), 'it opened with glyphs still to pour');
  p.pourAll();
  await until(() => p.classes.has('intro-out'));
  assert.equal(a.report.why, 'ready');
  const opened = await a.opened;
  assert.equal(opened.why, 'ready');
  assert.ok(opened.open >= opened.pour + T.min - 2, 'it opened before the mark was held');
});

await ok('the hand-over goes into the orb where the orb is, then the intro leaves the page for good', async () => {
  const p = page({ w: 1440, h: 900 });
  p.pourAll();
  p.intro.play({ fromBlack: true });
  p.land(true);
  await until(() => p.classes.has('intro-out'));
  assert.equal(p.props['--intro-dx'], '-20px');   // 700 - 1440/2
  assert.equal(p.props['--intro-dy'], '-20px');   // 430 - 900/2
  await until(() => !p.classes.has('intro'));
  for (const c of ['intro-in', 'intro-lit', 'intro-plain', 'intro-out']) assert.ok(!p.classes.has(c), c + ' left on');
  assert.equal(p.el.hidden, true, 'the intro stays in the layout after it is over (its black would come back with its classes)');
  assert.ok(p.calls.some(([c]) => c === 'destroy'), 'the mark\'s liquid is kept after the intro');
});

await ok('a ceiling, counted only while the page can be seen: nobody is held on black', async () => {
  const p = page();
  const a = p.intro.play({ fromBlack: true });   // its glyphs never pour
  p.land(true);
  await until(() => p.classes.has('intro-out'), 2000);
  assert.equal(a.report.why, 'ceiling');
  const q = page();
  q.doc.visibilityState = 'hidden';
  const b = q.intro.play({ fromBlack: true });
  q.land(true);
  await sleep(T.ceiling + 300);
  assert.ok(!q.classes.has('intro-out'), 'a tab nobody is looking at spent its ceiling');
  q.doc.visibilityState = 'visible';
  await until(() => q.classes.has('intro-out'), 2000);
  assert.equal(b.report.why, 'ceiling');
});

await ok('less motion keeps the gate and drops the movement', async () => {
  const p = page({ motion: 'less' });
  let made;
  const a = p.intro.play({ fromBlack: true });
  a.until(new Promise((r) => { made = r; }));
  p.land(true);
  await until(() => p.classes.has('intro-lit'));
  assert.ok(!p.calls.some(([c]) => c === 'form' || c === 'pour' || c === 'shine'), 'it moved under less motion');
  await sleep(T.minLess + 20);
  assert.ok(!p.classes.has('intro-out'), 'less motion opened past an unmade room');
  made();
  p.pourAll();
  await until(() => p.classes.has('intro-out'));
  assert.equal(p.props['--intro-dx'], undefined, 'less motion still flew the mark into the orb');
});

await ok('not an intro after all: the first paint\'s ring is dismissed, unless an intro starts first', async () => {
  const p = page();
  p.intro.prepare();
  p.intro.dismiss();
  await sleep(760);
  assert.equal(p.el.hidden, true);
  assert.ok(p.calls.some(([c]) => c === 'destroy'), 'a dismissed intro keeps its mark in the liquid');
  const q = page({ times: { ...T, ceiling: 3000 } });   // an intro still playing when the dismissal would have hidden it
  q.intro.dismiss();
  q.intro.play();
  await sleep(760);
  assert.equal(q.el.hidden, false, 'a dismissal hid an intro that had started');
});

await ok('the sizes: a ring about half the short side, the mark bold in it, never too small for a phone', () => {
  assert.equal(markSize(1440, 900), 360);
  assert.equal(markSize(390, 844), 170);
  assert.equal(markSize(3840, 2160), 440);
  assert.equal(markSize(1440, 900, false), 261);
  // the ring as the stylesheet draws it: its bright line max(47vmin, 1.23x the mark) across
  const css = read('styles.css');
  assert.match(css, /\.intro-halo \{ position: relative; width: calc\(max\(47vmin, var\(--intro-h\) \* 1\.23\) \/ 0\.702\);/);
  assert.match(css, /radial-gradient\(closest-side, transparent 56%, rgba\(0, 0, 0, 0\.16\) 64%, rgba\(0, 0, 0, 0\.75\) 69\.4%, #000 70\.2%,/, 'the bright line moved off 70.2%: the division above is wrong');
  for (const dense of [true, false]) {
    for (const [w, h] of [[1440, 900], [1280, 800], [1470, 956], [1728, 1117], [2560, 1440], [390, 844]]) {
      const short = Math.min(w, h), mark = markSize(w, h, dense), ring = Math.max(0.47 * short, 1.23 * mark);
      assert.ok(ring / short >= 0.4 && ring / short <= 0.55, `the ring is ${(100 * ring / short).toFixed(0)}% of the short side at ${w}x${h}`);
      assert.ok(mark * 0.834 / short >= 0.24, `the letters are ${(100 * mark * 0.834 / short).toFixed(0)}% of the short side at ${w}x${h}`);
    }
  }
  assert.ok(TIMES.ceiling <= 7000 && TIMES.min < TIMES.ceiling, 'the ceiling is not a ceiling');
});

await ok('the mark is the tab\'s own icon, cropped, and its proportions are the file\'s', () => {
  const png = readFileSync(join(ROOT, 'src', 'y3k-mark.png'));
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert.equal(MARK_ASPECT, w / h, 'MARK_ASPECT is not src/y3k-mark.png\'s');
});

console.log('\nthe page\'s side of the gate:');

await ok('the markup: the intro above the curtain, aria-hidden, its mark the cropped icon', () => {
  const html = read('index.html');
  const curtain = html.indexOf('<div id="curtain"'), intro = html.indexOf('<div id="intro" aria-hidden="true">');
  assert.ok(curtain > 0 && intro > curtain && intro < html.indexOf('<div id="stage">'), 'the intro is not right after the curtain');
  const block = html.slice(intro, html.indexOf('<div id="stage">'));
  for (const c of ['intro-black', 'intro-halo', 'intro-mark']) assert.ok(block.includes(`class="${c}"`), c);
  assert.match(block, /<img src="src\/y3k-mark\.webp" alt="" \/>/);
});

await ok('the stylesheet: above the curtain, the whole spectrum, the first paint, less motion', () => {
  const css = read('styles.css');
  const z = (sel) => Number(new RegExp(sel + ' \\{[^}]*z-index: (\\d+)').exec(css)?.[1]);
  assert.ok(z('#intro') > z('#curtain'), 'the intro is under the curtain');
  assert.match(css, /#intro\[hidden\] \{ display: none; \}/, 'a hidden intro keeps its place in the layout');
  const ring = /\.intro-halo > i::before \{[^}]*conic-gradient\(([^;]*)\);/.exec(css)?.[1] || '';
  const hues = [...ring.matchAll(/hsl\((\d+) /g)].map((m) => Number(m[1]));
  assert.ok(hues.length >= 7 && hues[0] === 0 && hues.at(-1) === 360, 'the ring is not the whole hue circle, red round to red');
  assert.match(css, /:root\[data-been\] body\.entering #intro/, 'a returning browser\'s first paint has no intro');
  assert.match(css, /:root\[data-motion="less"\] \.intro-halo > i::before,/, 'the ring keeps turning under less motion');
  assert.match(css, /:root\[data-motion="less"\] #intro \.intro-halo > i \{ animation: none;/);
  // the bloom is an animation (it must play from the first paint), and the out move lives on another element
  assert.match(css, /body\.intro \.intro-halo > i \{ animation: intro-bloom/);
  assert.match(css, /body\.intro-out \.intro-halo \{\s*opacity: 0; transform: translate\(var\(--intro-dx\), var\(--intro-dy\)\)/);
});

await ok('the first paint knows a browser someone has signed in on', () => {
  const boot = read('src/boot-gfx.js');
  assert.match(boot, /if \(get\('y3k\.been'\) === '1'\) root\.setAttribute\('data-been', '1'\);/);
  assert.match(read('src/doorstep.js'), /const BEEN = 'y3k\.been';/, 'main.js writes the mark under another name');
});

await ok('the door: an account comes in through the intro, a guest still flares; kode is decided with the room', () => {
  const main = read('src/main.js');
  const door = main.slice(main.indexOf('enterApp.now = function enterAppNow() {'), main.indexOf('function showLoginError('));
  assert.match(door, /const veil = account \? intro\.play\(\) : null;/);
  assert.match(door, /else \{ body\.setMood\('excited'\); body\.setAudioLevel\(1\); body\.setSpeaking\(true\); \}/, 'an account still gets the flare');
  assert.match(door, /if \(veil\) await veil\.black;/, 'the room changes under a black still rising');
  assert.match(door, /const health = fetch\('\/api\/health'\)/);
  assert.match(door, /const coded = revealCode\(health\);/, 'the laptop waits for its own fetch after the presence');
  assert.match(door, /veil\?\.until\(made\);/, 'the intro does not wait for the room');
  assert.match(door, /if \(veil\) veil\.black\.then\(\(\) => \{ inside\(\); loginEl\.style\.display = 'none'; \}\);/, 'the rails un-gate under a black still rising');
  assert.match(main, /async function revealCode\(asked = fetch\('\/api\/health'\)\.then\(\(r\) => r\.json\(\)\)\) \{/);
  const ent = main.slice(main.indexOf('// THE ENTRANCE.'), main.indexOf('// A way through to the other world.'));
  assert.match(ent, /if \(!needsTerms\(\)\) intro\.play\(\{ fromBlack: true \}\);\s*else intro\.dismiss\(\);/, 'the remembered door does not go straight into the intro');
  assert.match(ent, /intro\.dismiss\(\);[^\n]*\n\s*doorstep\.lift\(\);/, 'a guest keeps the first paint\'s ring');
  assert.match(main, /poured: \(\) => \(sdfMercury && merc\.whenPoured \? merc\.whenPoured\(\) : Promise\.resolve\(true\)\)/);
});

await ok('the liquid\'s word: every glyph on screen asked after each frame, a precise bake uploaded as half floats', () => {
  const m = read('src/mercury-buttons.js');
  assert.match(m, /export function whenPoured\(\)/);
  assert.match(m, /pass\(now, dt, flowMs, false\);\n\s*if \(POURED\.length\) settlePoured\(\);/, 'whenPoured is not asked after the frame\'s blits');
  assert.match(m, /if \(px instanceof Float32Array\) \{[\s\S]{0,300}gl\.R16F, W, H, 0, gl\.RED, gl\.FLOAT, px\)/);
  assert.match(m, /uniform highp sampler2D uSDF;/);
  // the glyphs' own bakes are untouched: still bytes, still R8
  assert.match(m, /gl\.texImage2D\(gl\.TEXTURE_2D, 0, gl\.R8, W, H, 0, gl\.RED, gl\.UNSIGNED_BYTE, px\);/);
  assert.match(m, /const px = precise \? new Float32Array\(W \* H\) : new Uint8Array\(W \* H\);/);
});

console.log(`\n${passed} checks passed.`);
process.exit(0);
