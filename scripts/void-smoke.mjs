#!/usr/bin/env node
// THE VOID, LOOKED AT (GAME.md, "How it is looked at"). The modules that draw
// the void import three, so the suite can only read them as text; what they
// draw, and what the hands do in it, is looked at here: a real browser against
// a throwaway server that dies with this script. A guest opens the world tab
// and the body is walked through what Colin asked of it on 13 Nov 2026 ("tap
// to jump or hold to jump higher -- allowing the character to defy gravity by
// 2x", "omnidirectional dash", flight "only in 'creative' mode", "options for
// both controller and keyboard/mouse, with a dedicated 'controls' menu").
//
//   node scripts/void-smoke.mjs <desk|pad|phone|bodies|fine> [small] [gpu] [firefox|webkit] [dpr=N] [--shots <dir>]
//   (and build, fight, wall, island, ship, light, keys, globe: each said below)
//
//   desk   the keys and the mouse, the pointer held, the controls sheet, a key
//          rebound, the three lights, the societies and back, leaving the tab
//   pad    a controller (a made-up one: navigator.getGamepads answers for it)
//   phone  a thumb on glass, 390 x 844 at two pixels a point, and frame times
//   bodies the body sheet: the five kinds worn in turn, every option put on once, the arrow keys,
//          the sheet clear of the body, each kind walked; `small` does it at a phone's size, by touch
//   build  the shelter (stage 3): built with the key in front of the body, walked into through its door,
//          its walls holding the body in, the eye kept inside, the room dim but for what gets in, at night
//          its hearth; walked out again, taken down. Then the house, chosen from the bar's build list: up
//          its steps and in, its ladder climbed to the loft and back down, taken down
//   fight  the ring and the bots (combat.js, fight.js): the bar's list of five levels, a drifter come up out of
//          the water, the eye turned to it, a cast striking it, the ring spun up and let go breaking it; a
//          sentinel from the list and another with the key at the level chosen, the guard turning their bolts
//          aside, the whirl, a slam from a jump; the binding holding one and throwing it; the bow drawn and a volley; the bell tolled; the torch's flame, its wall and an ember; the thread lashed and a bot snared; seven bots and more up and the frames; the list clearing them
//   wall   the wall run: a house from the list, walked round to its back wall, run along (faster than a run, held
//          up, the body leaning into it) to its corner; run again and leapt off, out and up
//   island the first place of the map (src/game/island/): the controls sheet's map tab offering the void and Lord
//          Howe Island, the island chosen and come to (its ground fetched and inflated), the body on its beach facing
//          Mount Gower, walked inland and up, into the lagoon's shallows (rings on the water), flown out over the
//          deep sea and let down into it to swim with its head out; its palms, birds, woodhens and turtles counted;
//          the map with where the body is; the frames;
//          and back to the void
//   light  the held jump and flight (no light on foot: 20 Nov), a ship called in the air and boarded from beside it,
//          its throttle (shift held, the digits, the wheel and its stop at 9, a drag on the gauge), lightspeed on 0,
//          out of it on forward, the brake
//   globe  the island's map as a globe (src/game/wrap.js): a dart taken to the light there and brought out, the
//          island's middle straight ahead and coming nearer
//   yard   the shipyard (src/game/shipyard.js): opened from the ships list, each of the five seen in it, a choice of each
//          row put on, the drag, surprise me and as it came, Escape; the ship called down wearing what was chosen, on the
//          island by day and by night; what was chosen still there after the page is loaded again
//   seat   from the pilot's seat (src/game/ships/seat.js): each of the five over the water, then in space, their frames;
//          in and out by the key and by the button; the head turned while the ship goes on
//   fine   how fine it is drawn (src/game/fine.js), at two pixels a point: the room's own remembered `low` is not
//          the void's; with `gpu`, a page slow with its own work and a browser held to thirty a second both
//          keep their sharp picture (fewer pixels tried and given back); without, the drawing is the cause and
//          is turned down to its last step, then plain; a person's own ?gfx=low is kept
//   gpu    the machine's own chip (the full Chromium, --use-angle=metal)
//          instead of software drawing: only there do frame times mean anything
//   firefox, webkit   another engine than Chromium, for desk and pad (the
//          phone's touches are sent over Chromium's own protocol)
//
// It prints one JSON object (checks, reads, errors, where the pictures went)
// and exits 1 on a failed check, a console error, a page error or a file of
// the game's that did not arrive. Look at the pictures too: a check cannot
// see a white coin in the sky (there was one, on the phone).
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const scene = ['desk', 'pad', 'phone', 'bodies', 'fine', 'build', 'fight', 'wall', 'island', 'ship', 'light', 'keys', 'globe', 'yard', 'seat'].find((s) => argv.includes(s)) || 'desk';
const small = (scene === 'bodies' || scene === 'yard' || scene === 'seat') && argv.includes('small');
const gpu = argv.includes('gpu');
const engine = ['firefox', 'webkit'].find((e) => argv.includes(e)) || 'chromium';
const dpr = +(argv.find((a) => a.startsWith('dpr='))?.slice(4) || (scene === 'phone' || scene === 'fine' || small ? 2 : 1));
const tmp = mkdtempSync(join(tmpdir(), 'y3k-void-'));
const SHOTS = argv.includes('--shots') ? argv[argv.indexOf('--shots') + 1] : join(tmp, 'shots');
const DATA = join(tmp, 'data');
mkdirSync(SHOTS, { recursive: true }); mkdirSync(DATA);

// Playwright where the house's other smokes find it. Failing that, a
// playwright-core in the folder PW_CORE names; and for Chromium, whichever
// build is already in this Mac's cache (a core newer than the cache asks for
// a build that is not there, so it is handed the path).
async function loadPlaywright() {
  try { return { pw: await import('playwright') }; } catch { /* not local */ }
  try {
    const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return { pw: await import(pathToFileURL(join(g, 'playwright', 'index.mjs')).href) };
  } catch { /* not global */ }
  if (!process.env.PW_CORE) throw new Error('no playwright: npm i -g playwright, or PW_CORE=<a folder holding playwright-core>');
  const pw = createRequire(join(process.env.PW_CORE, 'x.js'))('playwright-core');
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const build = (prefix, tail) => {
    const hit = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith(prefix)).sort().at(-1);
    return hit && existsSync(join(cache, hit, tail)) ? join(cache, hit, tail) : null;
  };
  return { pw, exe: gpu ? build('chromium-', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')
    : build('chromium_headless_shell-', 'chrome-headless-shell-mac-arm64/chrome-headless-shell') };
}
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });

const PORT = Number(process.env.PORT) || await freePort();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slow = gpu ? 1 : 2.5;                              // software drawing is slow: the waits stretch
const out = { scene, engine, gpu, dpr, shots: SHOTS, errors: [], warnings: [], reads: {}, notes: [], checks: {} };
const env = { ...process.env, DATA_DIR: DATA, PORT: String(PORT), ANTHROPIC_API_KEY: '', RENDER: '' }; delete env.FOUNDER_PASSWORD;
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env, stdio: 'ignore' });
let browser = null;
// whatever this script started dies with it, however it ends
process.on('exit', () => { try { server.kill('SIGKILL'); } catch { /* gone */ } });
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(1));
const end = async (code) => {
  try { await browser?.close(); } catch { /* gone */ }
  try { server.kill('SIGKILL'); } catch { /* gone */ }
  rmSync(DATA, { recursive: true, force: true });
  console.log(JSON.stringify(out, null, 1));
  process.exit(code);
};
const dog = setTimeout(() => { out.errors.push('watchdog: took too long'); end(3); }, scene === 'bodies' ? 1500000 : scene === 'ship' ? 900000 : 420000);      // the bodies scene presses every option; the ship scene flies five, the carrier slow to start and stop
const check = (name, ok, got) => { out.checks[name] = ok ? 'ok' : 'NO: ' + JSON.stringify(got); if (!ok) out.errors.push('check failed: ' + name + ' ' + JSON.stringify(got)); };
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode != null) throw new Error('the server exited at boot');
    try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch { /* booting */ }
    await sleep(250);
  }
  if (engine !== 'chromium' && scene === 'phone') throw new Error('the phone scene needs Chromium: its touches are sent over CDP');
  const { pw, exe } = await loadPlaywright();
  // another engine is given this run's folder as its home, so it cannot read or write the person's own Firefox or Safari
  browser = engine !== 'chromium' ? await pw[engine].launch({ headless: true, env: { ...process.env, HOME: tmp, CFFIXED_USER_HOME: tmp } })
    : await pw.chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : gpu ? { channel: 'chromium' } : {}),
      args: gpu ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const phone = scene === 'phone' || small;
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  const listen = (pg) => {
    pg.on('pageerror', (e) => out.errors.push('page: ' + String(e.message).slice(0, 300)));
    // an init script of this smoke's own is refused in a sandboxed blank frame: Chromium says so, and it is not the page's
    pg.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && /^Blocked script execution in 'about:blank' because the document's frame is sandboxed/.test(t)) { if (!out.notes.includes('a sandboxed blank frame refused the smoke\'s init script')) out.notes.push('a sandboxed blank frame refused the smoke\'s init script'); } else if (m.type() === 'error') out.errors.push('console: ' + t.slice(0, 400)); else if (m.type() === 'warning' && /THREE|WebGL|shader|void/i.test(t)) out.warnings.push(t.slice(0, 300)); });
    pg.on('requestfailed', (r) => { if (r.url().includes('/src/')) out.errors.push('failed: ' + r.url()); });
    pg.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/src/')) out.errors.push(r.status() + ': ' + r.url()); });
  };
  // a guest comes in and opens the world tab
  const arrive = async (pg, path = '/') => {
    await pg.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'load', timeout: 60000 });
    await pg.waitForFunction(() => document.body.classList.contains('entered'), null, { timeout: 60000 }); await sleep(1200);
    await pg.locator('#login-skip').click(); await pg.waitForFunction(() => document.body.classList.contains('in-home'), null, { timeout: 30000 }); await sleep(1200);
    await pg.locator('#arrive-later').click({ timeout: 4000 }).catch(() => {});
    await pg.locator('#nav-world').click();
    await pg.waitForSelector('.game-root canvas', { timeout: 30000 });
  };
  // the fine scene: the room is made to remember that it stepped down to `low`, by its own guess and a moment ago
  if (scene === 'fine') await ctx.addInitScript(() => { try { localStorage.setItem('y3k.gfx', 'low'); localStorage.setItem('y3k.gfx.at', String(Date.now())); } catch { /* no storage */ } });
  const page = await ctx.newPage(); listen(page);
  await arrive(page);
  const read = () => page.evaluate(() => window.Y3K?.game?.read?.() || null);
  const shot = async (name) => { await page.screenshot({ path: join(SHOTS, scene + (small ? '-small-' : '-') + name + '.png') }); out.reads[name] = await read(); };
  const until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await read(); if (r && fn(r)) return r; await sleep(50); } out.notes.push('timed out waiting: ' + fn); return read(); };
  const peak = (ms) => page.evaluate(async (ms) => { let m = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { m = Math.max(m, window.Y3K.game.read().p[1]); await new Promise(requestAnimationFrame); } return Math.round(m * 1000) / 1000; }, ms);
  const frames = (ms = 2000) => page.evaluate(async (ms) => { const d = []; let last = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { const n = await new Promise(requestAnimationFrame); if (last) d.push(n - last); last = n; } d.sort((x, y) => x - y); const at = (q) => Math.round(d[Math.min(d.length - 1, Math.floor(q * d.length))] * 10) / 10; return { n: d.length, median: at(0.5), p95: at(0.95), worst: at(1) }; }, ms);
  const hintText = () => page.evaluate(() => { const h = document.querySelector('.game-hint'); return h && !h.hidden ? h.textContent : ''; });
  const speed = (r) => Math.hypot(r.v[0], r.v[2]);
  out.renderer = await page.evaluate(() => { const c = document.querySelector('.game-root canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  await sleep(1500 * slow);
  const key = page.keyboard, box = phone ? { x: 195, y: 420 } : { x: 640, y: 420 };
  const free = () => page.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); });
  // In another engine the lock is refused for the length of a drag, and the drag looks instead, as it does wherever
  // there is no lock to be had. Firefox measures a held pointer from the middle of its window, where a real mouse has
  // just been put back and a script's has not: under its lock a script's drag turns the eye by running sums (measured
  // 13 Nov 2026: ten steps of -52 px read -52, -104, -52, -52, -52, -52, -364, -416, -468, -520). The lock itself is
  // taken below with a click and one move, which reads true in both.
  const refuseLock = (on) => engine === 'chromium' ? null : page.evaluate((on) => {
    const P = Element.prototype;
    if (on) { P.heldLock = P.requestPointerLock; P.requestPointerLock = () => Promise.reject(new Error('refused for a drag')); } else if (P.heldLock) { P.requestPointerLock = P.heldLock; delete P.heldLock; }
  }, on);
  const drag = async (dx, dy) => { await refuseLock(true); await page.mouse.move(box.x, box.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(box.x + (dx * i) / 10, box.y + (dy * i) / 10); await sleep(16); } await page.mouse.up(); await refuseLock(false); await free(); await sleep(60); };
  const start = await page.evaluate(() => ({ focus: document.activeElement?.tagName, inVoid: document.body.classList.contains('in-void'), air: getComputedStyle(document.getElementById('chat-air')).visibility,
    hint: (() => { const b = document.querySelector('.game-hint').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })(),
    grip: (() => { const g = document.querySelector('.nav-collapse-bottom'); if (!g) return null; const b = g.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })(),
    chat: (() => { const b = document.getElementById('chat').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })() }));
  out.start = start;
  check('the canvas holds the focus when the void opens', start.focus === 'CANVAS', start.focus);
  check('the air mark is put away', start.air === 'hidden', start.air);

  if (scene === 'desk') {
    check('the hint stands over the grip', !start.grip || start.hint[1] <= start.grip[0], [start.hint, start.grip]);
    await shot('01-stand');
    // the keys, with no click anywhere first
    await key.down('Space'); await sleep(50); await key.up('Space'); const tap = await peak(1300);
    check('a tap jumps a little over 1.5 m', tap >= 1.49 && tap < 1.8, tap);
    await until((r) => r.grounded);
    // held to just past its top (1.1 s) and let go before 1.25 s, when held on it would gather the light (lightspeed)
    await key.down('Space'); const heldPeak = peak(1900); await sleep(1150); await key.up('Space'); const held = await heldPeak;
    check('a held jump rises 3 m', Math.abs(held - 3) < 0.08, held);
    await until((r) => r.grounded);
    await key.down('KeyW'); await until((r) => speed(r) > 5.2); await sleep(700 * slow); await shot('02-run');
    await key.down('ShiftLeft'); const sp = await until((r) => speed(r) > 8.2); check('sprint is 8.6 m/s', Math.abs(speed(sp) - 8.6) < 0.5, speed(sp)); await key.up('ShiftLeft');
    await key.down('Space'); await until((r) => r.p[1] > 2.4); await shot('04-jump-held'); await key.up('Space');
    await until((r) => r.grounded); await sleep(80); await shot('05-landed');
    const before = await read(); await key.press('KeyQ'); await until((r) => r.dashing, 3000); await shot('06-dash'); await sleep(500);
    const after = await read(); check('a dash covers ground', Math.abs(after.p[2] - before.p[2]) > 6, [before.p[2], after.p[2]]);
    await key.up('KeyW'); await until((r) => speed(r) < 0.1); await sleep(600 * slow);
    await drag(-520, 40); await sleep(500 * slow); await shot('07-from-the-front');
    await drag(260, -120); await sleep(500 * slow); await shot('08-from-the-side-low');
    // the pointer, held: a click on the canvas, then the mouse turns the eye without a button down
    await page.mouse.click(box.x, box.y); await sleep(500);
    out.locked = await page.evaluate(() => !!document.pointerLockElement);
    if (out.locked) {
      const y0 = (await read()).yaw; await page.mouse.move(box.x + 120, box.y); await sleep(200); out.lockTurn = (await read()).yaw - y0;
      out.hintLocked = await hintText();
      await key.press('Escape'); await sleep(400);
      out.afterLockEscape = await page.evaluate(() => ({ locked: !!document.pointerLockElement, menuOpen: !document.getElementById('game-menu').hidden }));
      if (out.afterLockEscape.menuOpen) { await key.press('Escape'); await sleep(400); out.afterLockEscape.menuOpenAfterSecond = await page.evaluate(() => !document.getElementById('game-menu').hidden); }
      check('escape frees the pointer and leaves no sheet behind a second press', !out.afterLockEscape.locked && !out.afterLockEscape.menuOpenAfterSecond, out.afterLockEscape);
    }
    await free(); await sleep(100);
    out.hintStanding = await hintText();
    await key.press('KeyG'); await sleep(200); await key.press('KeyF'); await key.down('Space'); await until((r) => r.p[1] > 6); await key.up('Space');
    check('creative flies', (await read()).flying === true, await read());
    await key.down('KeyW'); await key.down('ShiftLeft'); await until((r) => speed(r) > 30); await sleep(500 * slow); await shot('09-fly');
    await key.up('ShiftLeft'); await key.up('KeyW');
    await key.press('KeyM'); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 }); await sleep(600); await shot('10-menu');
    out.menu = await page.evaluate(() => ({ rows: document.querySelectorAll('#game-menu .game-bind').length, keys: document.querySelectorAll('#game-menu .game-key').length, rootInert: document.querySelector('.game-root').inert, focusIn: !!document.activeElement?.closest?.('#game-menu') }));
    // rebind jump's second box to J, and see it jump after the sheet closes
    await page.locator('#game-menu .game-key[data-act="jump"][data-slot="1"]').click(); await sleep(150); await key.press('KeyJ'); await sleep(250);
    out.rebind = await page.evaluate(() => ({ box: document.querySelector('#game-menu .game-key[data-act="jump"][data-slot="1"]').textContent, stored: localStorage.getItem('y3k.game.controls')?.includes('KeyJ') }));
    check('a box takes the next key', /j/i.test(out.rebind.box) && out.rebind.stored, out.rebind);
    await page.locator('#game-menu [data-light="dusk"]').click(); await sleep(300); await key.press('Escape'); await sleep(500 * slow);
    out.afterEscape = await page.evaluate(() => ({ menuHidden: document.getElementById('game-menu').hidden, rootInert: document.querySelector('.game-root').inert, focus: document.activeElement?.tagName }));
    check('escape closes the sheet and does not reopen it', out.afterEscape.menuHidden, out.afterEscape);
    await shot('11-dusk-flying');
    await key.press('KeyG'); await until((r) => r.grounded, 30000); await sleep(500 * slow); await shot('12-dusk-stand');
    await key.down('KeyJ'); await sleep(50); await key.up('KeyJ'); const jp = await peak(1300); check('the new key jumps', jp >= 1.49 && jp < 1.8, jp);
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    await page.locator('#game-defaults').click(); await sleep(250);
    await page.locator('#game-menu [data-light="night"]').click(); await sleep(300); await page.locator('#game-menu-close').click(); await sleep(500 * slow);
    out.afterClose = await page.evaluate(() => ({ focus: document.activeElement?.tagName, id: document.activeElement?.id, stored: localStorage.getItem('y3k.game.controls') }));
    await key.down('KeyW'); await until((r) => speed(r) > 5.2); await sleep(900 * slow); await shot('13-night-run'); await key.up('KeyW');
    await until((r) => speed(r) < 0.1); await drag(-560, 30); await sleep(500 * slow); await shot('13b-night-front');
    await page.locator('#game-societies').click(); await page.waitForSelector('.world-root', { timeout: 20000 }); await sleep(1500);
    out.societies = await page.evaluate(() => ({ gameRoot: !!document.querySelector('.game-root'), worldRoot: !!document.querySelector('.world-root'), voidButton: !!document.getElementById('world-void'), which: localStorage.getItem('y3k.world.which'), inVoid: document.body.classList.contains('in-void'), air: getComputedStyle(document.getElementById('chat-air')).visibility }));
    check('the societies open and the void is put down', out.societies.worldRoot && !out.societies.gameRoot && !out.societies.inVoid && out.societies.air === 'visible', out.societies);
    await page.locator('#world-void').click(); await page.waitForSelector('.game-root canvas', { timeout: 20000 }); await sleep(1000);
    out.back = await page.evaluate(() => ({ gameRoot: !!document.querySelector('.game-root'), worldRoot: !!document.querySelector('.world-root'), which: localStorage.getItem('y3k.world.which'), state: localStorage.getItem('y3k.game.state') }));
    check('and back', out.back.gameRoot && !out.back.worldRoot && out.back.which === 'void', out.back);
    await shot('15-back-in-the-void');
    // leaving the tab and coming back: the void closes with the tab and is there on return
    await page.locator('#nav-frequencies').click({ timeout: 5000 }); await sleep(900);
    out.left = await page.evaluate(() => ({ gameRoot: !!document.querySelector('.game-root'), inWorld: document.body.classList.contains('in-world'), inVoid: document.body.classList.contains('in-void'), air: getComputedStyle(document.getElementById('chat-air')).visibility }));
    check('leaving the tab puts the void down', !out.left.gameRoot && !out.left.inVoid, out.left);
    await page.locator('#nav-world').click(); await page.waitForSelector('.game-root canvas', { timeout: 20000 }); await sleep(600);
    const again = await read(); check('and it is where it was on return', again && Math.abs(again.p[2] - out.reads['15-back-in-the-void'].p[2]) < 0.5 && again.light === 'night', again);
  }

  if (scene === 'island') {
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const faceYaw = async (target) => { for (let i = 0; i < 5; i++) { const d = wrap(target - (await read()).yaw); if (Math.abs(d) < 0.03) break; await drag(Math.max(-900, Math.min(900, -d / 0.0024)), 0); await sleep(120); } };
    const sheet = async () => { await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 }); await page.locator('#game-menu [data-tab="map"]').click(); await sleep(300); };
    await sheet();
    out.places = await page.locator('#game-menu [data-place]').evaluateAll((els) => els.map((e) => [e.dataset.place, e.getAttribute('aria-pressed')]));
    check('the map tab offers the void (here now), Lord Howe Island and space', JSON.stringify(out.places) === JSON.stringify([['void', 'true'], ['island', 'false'], ['space', 'false']]), out.places);
    out.mapDrawn = await page.evaluate(() => { const svg = document.querySelector('#game-menu .game-map-svg'); return svg ? { paths: svg.querySelectorAll('path').length, peaks: [...svg.querySelectorAll('.peak text')].map((t) => t.textContent) } : null; });
    check('and draws the island, its peaks named', out.mapDrawn && out.mapDrawn.paths > 4 && out.mapDrawn.peaks.some((t) => /Mount Gower/.test(t)), out.mapDrawn);
    await shot('01-map');
    await page.locator('#game-menu [data-place="island"]').click();
    let r = await until((r) => r.world.place === 'island', 30000); await sleep(1500 * slow);
    check('the island chosen, the body is there, on its beach', r.world.place === 'island' && r.world.ground > 1 && r.world.ground < 8 && Math.abs(r.p[1] - r.world.ground) < 0.01, { place: r.world.place, p: r.p, ground: r.world.ground });
    await shot('02-arrived');
    // inland (east) and up
    await faceYaw(-Math.PI / 2); const g0 = (await read()).world.ground;
    await key.down('KeyW'); await sleep(2600); await key.up('KeyW'); r = await until((r) => speed(r) < 0.1, 3000);
    check('walked inland, the ground rises under it', r.world.ground > g0 + 1 && Math.abs(r.p[1] - r.world.ground) < 0.05, { from: g0, to: r.world.ground });
    await sleep(2500); r = await read(); out.life = r.world.life;
    check('its life is there: palms round the body, terns in the air, tropicbirds on the cliffs, woodhens near, turtles in the lagoon', r.world.life && r.world.life.palms > 200 && r.world.life.terns > 100 && r.world.life.tropicbirds === 8 && r.world.life.hens >= 6 && r.world.life.turtles === 6, r.world.life);
    out.frames = { island: await frames(2500) };
    await shot('03-inland');
    // a house on the island: facing downhill (the beach, west), its way in at the ground's height, walked into
    await faceYaw(Math.PI / 2); await key.down('KeyW'); await sleep(350); await key.up('KeyW'); await until((r) => speed(r) < 0.1, 3000);   // a step that way turns the body to it
    await page.locator('#game-build').click(); await sleep(250); await page.locator('#game-build-list [data-build="house"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    out.houseSaid = await hintText();
    r = await until((r) => r.world.buildings.some((b) => b.kind === 'house' && b.built), 15000);
    const hb = r.world.buildings.find((b) => b.kind === 'house');
    check('a house goes up on the island, raised to its ground', !!hb && hb.y > 1, { hb, said: out.houseSaid });
    await shot('03b-island-house');
    if (hb) {
      // round to its front and in (it faces the body: its front is toward where the body stood)
      await faceYaw(hb.yaw); await key.down('KeyW'); r = await until((r) => r.world.inside === 'house', 9000); await sleep(300); await key.up('KeyW'); r = await read();
      check('walked up its steps and in, standing on its floor at its height', r.world.inside === 'house' && Math.abs(r.p[1] - (hb.y + 0.5)) < 0.01, { inside: r.world.inside, y: r.p[1], floor: hb.y + 0.5 });
      await shot('03c-in-the-island-house');
      await key.press('KeyB'); await until((r) => !r.world.buildings.some((b) => b.kind === 'house' && b.down < 0), 6000);
    }
    // a bot over the island's land: it hovers over the ground, not inside it
    await page.locator('#game-bots').click(); await sleep(250); await page.locator('#game-bot-list [data-bot="1"]').click();
    r = await until((r) => r.fight.bots[0]?.mode === 'fight', 6000); await sleep(800); r = await read();
    check('a bot called on the island hovers over its ground', r.fight.bots[0] && r.fight.bots[0].over > 0.6 && r.fight.bots[0].over < 4, r.fight.bots[0]);
    await page.locator('#game-bots').click(); await sleep(250); await page.locator('#game-bot-list [data-bot="clear"]').click(); await sleep(300);
    // back west into the lagoon's shallows
    await faceYaw(Math.PI / 2); await key.down('KeyW'); r = await until((r) => r.world.depth > 0.12, 9000); await sleep(300); await key.up('KeyW');
    r = await read();
    check('into the lagoon: it wades in shallow water', r.world.depth > 0.1 && r.world.depth < 4 && !r.world.swim && r.p[1] < 0, { depth: r.world.depth, swim: r.world.swim, y: r.p[1] });
    await shot('04-wading');
    // up and out over the deep sea, east of the island, and let down into it
    await key.press('KeyG'); await sleep(150); await key.press('KeyF'); await sleep(200);
    await page.evaluate(() => { const g = window.Y3K.game; return g && g.read(); });
    // two climbs, each let go before 0.8 s (held on, flying, the light would gather) and a second apart (not two taps)
    for (let k = 0; k < 2; k++) { await key.down('Space'); await sleep(750); await key.up('Space'); await sleep(250); }
    // east: the island is narrow here and the sea off its east side is deep close in
    await faceYaw(-Math.PI / 2); await key.down('ShiftLeft'); await key.down('KeyW'); r = await until((r) => r.world.ground < -14, 40000); await key.up('KeyW'); await key.up('ShiftLeft');
    await key.down('KeyC'); r = await until((r) => !r.flying, 15000); await key.up('KeyC'); await sleep(700);
    r = await read();
    check('let down into the deep sea, it swims with its head out', r.world.swim && Math.abs(r.p[1] + 1.35) < 0.02 && r.world.depth > 10, { p: r.p, depth: r.world.depth, swim: r.world.swim, flying: r.flying });
    await shot('05-swimming');
    await sheet(); out.you = await page.evaluate(() => !!document.querySelector('#game-menu .game-map-svg .you'));
    check('the map marks where the body is', out.you, out.you);
    await page.locator('#game-menu [data-place="void"]').click();
    r = await until((r) => r.world.place === 'void', 10000); await sleep(600);
    check('and back to the void', r.world.place === 'void' && Math.abs(r.p[1]) < 0.01 && r.world.ground === 0, { place: r.world.place, p: r.p });
    check('the island\'s frames keep up', out.frames.island.median < 20, out.frames.island);
  }

  if (scene === 'wall') {
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const faceYaw = async (target) => { for (let i = 0; i < 5; i++) { const d = wrap(target - (await read()).yaw); if (Math.abs(d) < 0.03) break; await drag(Math.max(-900, Math.min(900, -d / 0.0024)), 0); await sleep(120); } };
    const house = (r) => r.world.buildings.find((b) => b.kind === 'house');
    const local = (r) => { const b = house(r), dx = r.p[0] - b.x, dz = r.p[2] - b.z, c = Math.cos(b.yaw), sn = Math.sin(b.yaw); return [c * dx - sn * dz, sn * dx + c * dz]; };
    const world = (b, lx, lz) => [b.x + Math.cos(b.yaw) * lx + Math.sin(b.yaw) * lz, b.z - Math.sin(b.yaw) * lx + Math.cos(b.yaw) * lz];
    const goto = async (lx, lz) => {
      for (let i = 0; i < 30; i++) {
        const r = await read(), [tx, tz] = world(house(r), lx, lz), dx = tx - r.p[0], dz = tz - r.p[2], dist = Math.hypot(dx, dz);
        if (dist < 0.3) break;
        await faceYaw(Math.atan2(-dx, -dz));
        await key.down('KeyW'); await sleep(Math.max(60, Math.min(700, (dist / 5.6) * 1000 * 0.8))); await key.up('KeyW'); await until((r) => speed(r) < 0.1, 3000);
      }
    };
    await page.locator('#game-build').click(); await sleep(250); await page.locator('#game-build-list [data-build="house"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    let r = await until((r) => house(r)?.built, 15000);
    check('a house to run along', !!house(r)?.built, r.world);
    await goto(-5.2, 6.5); await goto(-5.2, -5.7); await goto(-2.7, -5.7);
    const b = house(await read()), along = Math.atan2(-Math.cos(b.yaw), Math.sin(b.yaw));      // the eye looking along the back wall, toward its +x
    await faceYaw(along); await key.down('KeyD'); await sleep(700); await key.up('KeyD'); await until((r) => speed(r) < 0.1, 3000);
    r = await read(); out.start = { at: local(r) };
    check('behind it, at its back wall', Math.abs(local(r)[1] + 4.8) < 0.05 && local(r)[0] < -1.8, out.start);
    await key.down('KeyD'); await key.down('KeyW'); await sleep(200); await key.press('Space');
    r = await until((r) => r.world.wallrun, 1500); const x0 = local(r)[0];
    check('jumped at along it, the body runs along the wall', r.world.wallrun === true, { at: local(r), y: r.p[1] });
    await sleep(90); r = await read(); await shot('01-wall-run');
    out.wallEye = { eyeD: r.world.eyeD, eye: r.world.eye, p: r.p, pitch: r.pitch, yaw: r.yaw, zoom: r.zoom, at: local(r) };
    check('faster than a run, held up', r.world.wallrun && Math.hypot(r.v[0], r.v[2]) > 7 && r.p[1] > 1, { v: r.v, y: r.p[1] });
    r = await until((r) => !r.world.wallrun, 3000); const x1 = local(r)[0];
    r = await until((r) => r.grounded, 3000); await key.up('KeyW'); await key.up('KeyD');
    check('to its corner, and down', x1 > 2.4 && r.grounded, { from: x0, to: x1 });
    // again, and leapt off
    await goto(-2.7, -5.7); await faceYaw(along); await key.down('KeyD'); await sleep(700); await key.up('KeyD'); await until((r) => speed(r) < 0.1, 3000);
    await key.down('KeyD'); await key.down('KeyW'); await sleep(200); await key.press('Space');
    r = await until((r) => r.world.wallrun, 1500); await sleep(150);
    // looked at all the way, and the picture last: drawing one takes long enough to steer back round the corner in
    const lz = local(await read())[1]; let far = lz, top = 0, off = false; await key.press('Space');
    for (const end = Date.now() + 700; Date.now() < end; await sleep(20)) { const q = await read(); if (q.world.wallrun) continue; off = true; far = Math.min(far, local(q)[1]); top = Math.max(top, q.p[1]); if (far < lz - 1 && top > 1.2) break; }
    await key.up('KeyW'); await key.up('KeyD'); await shot('02-leapt-off');
    check('a jump leaps off it, out and up', off && far < lz - 0.6 && top > 1.2, { z: [lz, far], y: top });
    await until((r) => r.grounded, 4000);
  }

  if (scene === 'fight') {
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const faceYaw = async (target) => { for (let i = 0; i < 5; i++) { const d = wrap(target - (await read()).yaw); if (Math.abs(d) < 0.03) break; await drag(Math.max(-900, Math.min(900, -d / 0.0024)), 0); await sleep(120); } };
    const aimAt = async () => { const r = await read(), b = r.fight.bots[0]; if (b) await faceYaw(Math.atan2(-(b.p[0] - r.p[0]), -(b.p[2] - r.p[2]))); };
    // the bow and the thread go for the bot nearest the eye's line (BOW.assist 0.12 rad, THREAD.assist 0.22): the line
    // from the camera along where it looks, which passes the head the camera turns round. Turning the body toward a bot
    // is not enough: bots hover a metre or two over the eye, so with several about, a level line can sit nearer another
    // (the lash then broke a weak sentinel and had nothing left to snare; an arrow went between them). So the line is
    // laid on the bot from the head, turned and tipped. And a drag turns the eye 0.0024 rad a pixel only while the page
    // holds the pointer: when the lock is not granted it is read as a touch, 0.0052 rad a pixel, and a turn worked out
    // for the first overshot and swung further off each time. So each turn learns the pixel's worth from the last.
    let gx = 0.0024, gy = 0.0024;          // rad a pixel, learned as it turns, kept for the next turn
    const turnTo = async (wantYaw, wantPitch) => {
      for (let i = 0; i < 8; i++) {
        const r0 = await read(), ey = wrap(wantYaw - r0.yaw), ep = wantPitch - r0.pitch;
        if (Math.abs(ey) < 0.01 && Math.abs(ep) < 0.01) return;
        const px = Math.abs(ey) < 0.01 ? 0 : Math.max(-900, Math.min(900, -ey / gx)), py = Math.abs(ep) < 0.01 ? 0 : Math.max(-900, Math.min(900, -ep / gy));
        await drag(px, py); await sleep(120);
        const r1 = await read(), dy = wrap(r1.yaw - r0.yaw), dp = r1.pitch - r0.pitch;
        if (Math.abs(px) > 20 && Math.abs(dy) > 1e-3) gx = Math.min(0.02, Math.max(0.0005, -dy / px));
        if (Math.abs(py) > 20 && Math.abs(dp) > 1e-3) gy = Math.min(0.02, Math.max(0.0005, -dp / py));
      }
    };
    const ahead = (r) => [-Math.sin(r.yaw) * Math.cos(r.pitch), Math.sin(r.pitch), -Math.cos(r.yaw) * Math.cos(r.pitch)];
    const aimTrue = async (which) => {
      for (let i = 0; i < 2; i++) {        // twice: the bot moves while the eye turns
        const r = await read(), b = which(r); if (!b) return null;
        const f = ahead(r), c = r.world.eye, d = r.world.eyeD, at = [c[0] + f[0] * d, c[1] + f[1] * d, c[2] + f[2] * d];
        const dx = b.p[0] - at[0], dy = b.p[1] - at[1], dz = b.p[2] - at[2];
        await turnTo(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)));
      }
      // then one quick turn to where the bot will be when it is let go: its drift over a tenth of a second, carried on
      // for the time a turn and the letting go take (about 0.35 s)
      const q0 = await read(), b0 = which(q0); if (!b0) return null;
      const t0 = Date.now(); await sleep(100);
      const q1 = await read(), b1 = q1.fight.bots.find((x) => x.id === b0.id) || b0, dt = Math.max(0.05, (Date.now() - t0) / 1000), L = 0.35;
      const P = [0, 1, 2].map((k) => b1.p[k] + ((b1.p[k] - b0.p[k]) / dt) * L);
      const f1 = ahead(q1), c1 = q1.world.eye, d1 = q1.world.eyeD, at1 = [c1[0] + f1[0] * d1, c1[1] + f1[1] * d1, c1[2] + f1[2] * d1];
      const ey = wrap(Math.atan2(-(P[0] - at1[0]), -(P[2] - at1[2])) - q1.yaw), ep = Math.atan2(P[1] - at1[1], Math.hypot(P[0] - at1[0], P[2] - at1[2])) - q1.pitch;
      await drag(Math.max(-900, Math.min(900, -ey / gx)), Math.max(-900, Math.min(900, -ep / gy)));
      return { id: b1.id };
    };
    // how far off the eye's line was from a bot, read just after letting go (for the output)
    const offFrom = async (id) => {
      const r = await read(), b = r.fight.bots.find((x) => x.id === id); if (!b) return null;
      const f = ahead(r), c = r.world.eye, v = [b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]], n = Math.hypot(...v);
      const off = Math.acos(Math.max(-1, Math.min(1, (f[0] * v[0] + f[1] * v[1] + f[2] * v[2]) / n)));
      return Math.round(off * 1000) / 1000;
    };
    const nearest = (r) => r.fight.bots.filter((b) => b.mode === 'fight').sort((a, b) => Math.hypot(a.p[0] - r.p[0], a.p[2] - r.p[2]) - Math.hypot(b.p[0] - r.p[0], b.p[2] - r.p[2]))[0];
    const pick = async (level) => { await page.locator('#game-bots').click(); await sleep(250); await page.locator(`#game-bot-list [data-bot="${level}"]`).click(); await sleep(200); };
    await page.locator('#game-bots').click(); await sleep(250);
    const listed = await page.locator('#game-bot-list button').evaluateAll((els) => els.map((e) => e.dataset.bot));
    check('the bots list offers the five levels', listed.join() === '1,2,3,4,5', listed);
    await page.locator('#game-bot-list [data-bot="1"]').click(); await sleep(200);
    let r = await until((r) => r.fight.bots[0]?.mode === 'fight', 6000);
    const b0 = r.fight.bots[0], far = Math.hypot(b0.p[0] - r.p[0], b0.p[2] - r.p[2]);
    check('a drifter comes up out of the water ahead and hovers', b0.level === 1 && b0.p[1] > 1 && far > 6 && far < 17, { b0, far });
    out.hud = await page.evaluate(() => ({ on: document.querySelector('.game-hud').classList.contains('on'), hp: document.querySelector('.game-hud').classList.contains('hp'), foes: document.querySelector('.game-foes').textContent }));
    check('the mark, the body\'s health and the count are shown', out.hud.on && out.hud.hp && /1 bot/.test(out.hud.foes), out.hud);
    await aimAt(); await sleep(150 * slow); await shot('01-drifter');
    const hp0 = (await read()).fight.bots[0].hp;
    await key.down('KeyJ'); await sleep(40); await key.up('KeyJ');
    r = await until((r) => (r.fight.bots[0]?.hp ?? 0) < hp0, 3000);
    check('a cast strikes it', (r.fight.bots[0]?.hp ?? 0) === hp0 - 34, r.fight.bots[0]);
    await until((r) => r.fight.ring === 'held', 4000);
    // in creative from here: what follows is about the ring, and nothing should be struck down in the middle of it
    await key.press('KeyG'); await sleep(200);
    await aimAt(); await key.down('KeyJ'); await sleep(1000); r = await read();
    check('held, the ring spins up', r.fight.ring === 'charging' && r.fight.charge > 0.8, r.fight);
    await shot('02-spun-up'); await key.up('KeyJ');
    r = await until((r) => r.fight.broken >= 1, 4000); await sleep(250);
    check('let go, it breaks the drifter', r.fight.broken === 1 && r.fight.bots.length === 0, r.fight);
    await shot('03-broken');
    await pick(3); r = await until((r) => r.fight.bots[0]?.mode === 'fight', 6000);
    await key.press('KeyN'); r = await until((r) => r.fight.bots.length === 2, 3000);
    check('a sentinel from the list, and the key calls another at the level chosen', r.fight.level === 3 && r.fight.bots.every((b) => b.level === 3), r.fight.bots);
    await until((r) => r.fight.bots.every((b) => b.mode === 'fight'), 4000);
    await aimAt(); await key.down('KeyL'); await sleep(250); r = await read(); check('the guard comes up', r.fight.guard === true, r.fight);
    await shot('04-guard');
    r = await until((r) => r.fight.turned >= 1, 9000); await key.up('KeyL');
    check('the guard turns their bolts aside', r.fight.turned >= 1, r.fight);
    await key.press('KeyE'); r = await until((r) => r.fight.ring === 'whirl', 1500); await sleep(120); await shot('05-whirl');
    check('the whirl goes round', r.fight.ring === 'whirl', r.fight.ring);
    await until((r) => r.fight.ring === 'held', 2000);
    await key.down('Space'); await sleep(420); r = await read(); const top = r.p[1];
    await key.press('KeyJ'); r = await until((r) => r.fight.ring === 'slam' || r.grounded, 1500); const slam = r.fight.ring === 'slam';
    const t0 = Date.now(); r = await until((r) => r.grounded, 3000); const fell = Date.now() - t0; await key.up('Space');
    check('a slam from a jump drives the body down', slam && top > 1.2 && r.grounded && fell < 600, { slam, top, fell });
    await sleep(200); await shot('06-after-slam');
    // the binding: held, it takes the bot looked at and holds it, up beside the head; let go, it is thrown where the eye looks
    await key.press('KeyN'); r = await until((r) => r.fight.bots.length > 0 && r.fight.bots.every((b) => b.mode === 'fight'), 6000);
    await aimAt(); await key.down('KeyX'); await sleep(900); r = await read();
    const held = r.fight.bots.find((b) => b.mode === 'bound');
    check('the binding takes the bot looked at and holds it up beside the head', !!held && held.p[1] > r.p[1] + 1.2 && Math.hypot(held.p[0] - r.p[0], held.p[2] - r.p[2]) < 5.5, r.fight.bots);
    await shot('07-bound'); await key.up('KeyX'); await sleep(80); r = await read();
    check('let go, it is thrown', r.fight.bots.some((b) => b.mode === 'flung' || b.mode === 'tumble') || !r.fight.bots.some((b) => b.id === held?.id), r.fight.bots);
    await sleep(600); await shot('08-thrown');
    // the bow: chosen from the bar's weapons list; held, it draws; let go, its arrow strikes; the whirl's key, a volley
    const pickWeapon = async (w) => { await page.locator('#game-weapons').click(); await sleep(200); await page.locator(`#game-weapon-list [data-weapon="${w}"]`).click(); await sleep(150); };
    await pickWeapon('bow'); r = await read();
    check('the weapons list puts the bow in hand', r.fight.weapon === 'bow' && r.fight.ring === 'held', r.fight);
    const nb = r.fight.bots.length; await key.press('KeyN'); r = await until((r) => r.fight.bots.length > nb && r.fight.bots.every((b) => b.mode === 'fight'), 6000);
    const worth = (r) => r.fight.bots.reduce((a, b) => a + b.hp, 0) - 1000 * r.fight.broken, w0 = worth(r);
    await aimAt(); await key.down('KeyJ'); await sleep(900); r = await read();
    check('held, the bow draws', r.fight.bow === 'drawing' && r.fight.draw > 0.8, r.fight);
    // the bots strafe while the eye turns (a turn takes a few tenths of a second, and the arrow's own allowance is 0.12
    // rad), so a draw may be aimed again: up to three, each said in the output with how far off it was let go
    await shot('09-drawn'); out.bowAims = [await aimTrue(nearest)]; await key.up('KeyJ'); if (out.bowAims[0]) out.bowAims[0].off = await offFrom(out.bowAims[0].id);
    r = await until((r) => worth(r) < w0, 1500);
    while (worth(r) >= w0 && out.bowAims.length < 3) {
      await sleep(400); await key.down('KeyJ'); await sleep(950); const a = await aimTrue(nearest); await key.up('KeyJ'); if (a) a.off = await offFrom(a.id); out.bowAims.push(a);
      r = await until((r) => worth(r) < w0, 1500);
    }
    check('let go, its arrow strikes', worth(r) < w0, { w0, w: worth(r), bots: r.fight.bots });
    await sleep(450); await key.press('KeyE'); await sleep(60); r = await read();
    check('the whirl\'s key looses a volley', r.fight.bolts >= 5, r.fight);
    await sleep(300); await shot('10-volley');
    // the bell: held, its tone builds; let go, it tolls, and the ring of its tone strikes what it passes; T goes on round
    await pickWeapon('bell'); r = await until((r) => r.fight.tones === 0 && r.fight.bolts === 0, 3000);
    check('the bell in hand', r.fight.weapon === 'bell', r.fight.weapon);
    const w1 = worth(r);
    await key.down('KeyJ'); await sleep(1150); r = await read();
    check('held, the bell\'s tone builds', r.fight.bell === 'ringing' && r.fight.power > 0.9, r.fight);
    await shot('11-tolling'); await key.up('KeyJ'); await sleep(50); r = await read();
    check('let go, it tolls: a ring of its tone goes out', r.fight.rang >= 1 && r.fight.tones >= 1, r.fight);
    r = await until((r) => worth(r) < w1, 3000);
    check('and strikes what it passes', worth(r) < w1, { w1, w: worth(r), bots: r.fight.bots });
    await sleep(150); await shot('12-toll');
    // the torch: T from the bell; held, its flame streams and burns what is in it (walked toward it, as the bots keep
    // off); the whirl's key, a wall of fire; a tap, an ember
    await key.press('KeyT'); await sleep(150); r = await until((r) => r.fight.tones === 0, 3000);
    check('T goes on round: from the bell to the torch', r.fight.weapon === 'torch', r.fight.weapon);
    const w3 = worth(r);
    await aimAt(); await key.down('KeyW'); await key.down('KeyJ'); await sleep(350); await aimAt(); await sleep(400); r = await read();
    check('held, the torch\'s flame streams', r.fight.torch === 'flame' && r.fight.reach > 1, r.fight);
    await shot('12d-flame');
    for (let i = 0; i < 6 && worth(r) >= w3; i++) { await aimAt(); await sleep(350); r = await read(); }
    await key.up('KeyJ'); await key.up('KeyW');
    check('and burns what is in it', worth(r) < w3, { w3, w: worth(r), bots: r.fight.bots });
    await sleep(150); await key.press('KeyE'); r = await until((r) => r.fight.fires >= 1, 1500);
    check('the whirl\'s key lays a wall of fire', r.fight.fires >= 1, r.fight);
    await sleep(300); await shot('12e-wall');
    const f0 = r.fight.fires; await sleep(300); await key.press('KeyJ'); r = await until((r) => r.fight.embers > 0 || r.fight.fires > f0, 1500);
    check('a tap throws an ember', r.fight.embers > 0 || r.fight.fires > f0, r.fight);
    // the thread: T from the torch; held, its spindle spins up; let go, it lashes out at the bot looked at and, spun all
    // the way, snares it; T goes on round, to the bow and the ring
    await key.press('KeyT'); await sleep(150); r = await read();
    check('T goes on round: from the torch to the thread', r.fight.weapon === 'thread', r.fight.weapon);
    // a fresh warden to lash: one the lash does not break outright, so there is something left to snare
    const ids0 = new Set(r.fight.bots.map((b) => b.id));
    await pick(5); await key.press('KeyN');
    r = await until((r) => r.fight.bots.some((b) => !ids0.has(b.id) && b.mode === 'fight'), 6000);
    const warden = r.fight.bots.find((b) => !ids0.has(b.id)) || r.fight.bots[0];
    const aimWarden = async () => { const r2 = await read(), b = r2.fight.bots.find((x) => x.id === warden?.id) || r2.fight.bots[0]; if (b) await faceYaw(Math.atan2(-(b.p[0] - r2.p[0]), -(b.p[2] - r2.p[2]))); };
    const w2 = worth(r);
    await aimWarden(); await key.down('KeyJ'); await sleep(1100); r = await read();
    check('held, the thread\'s spindle spins up', r.fight.thread === 'spinning' && r.fight.spin > 0.9, r.fight);
    const theWarden = (r2) => r2.fight.bots.find((x) => x.id === warden?.id && x.mode !== 'broken') || nearest(r2);
    out.lashAims = [await aimTrue(theWarden)]; await key.up('KeyJ'); if (out.lashAims[0]) out.lashAims[0].off = await offFrom(out.lashAims[0].id); await sleep(40); await shot('12b-lash');
    r = await until((r) => worth(r) < w2, 3000);
    check('let go, it lashes out and strikes', worth(r) < w2, { w2, w: worth(r), bots: r.fight.bots });
    r = await until((r) => r.fight.snare != null, 600);
    // as with the bow: the warden strafes while the eye turns, so the spin may be aimed again, up to three times
    while (r.fight.snare == null && out.lashAims.length < 3) {
      await until((r) => r.fight.thread === 'held', 1500); await sleep(450);
      await key.down('KeyJ'); await sleep(1150); const a = await aimTrue(theWarden); await key.up('KeyJ'); if (a) a.off = await offFrom(a.id); out.lashAims.push(a);
      r = await until((r) => r.fight.snare != null, 900);
    }
    check('spun all the way, it snares the bot it meets', r.fight.snare != null, r.fight);
    await sleep(350); await shot('12c-snared');
    await key.press('KeyT'); await sleep(150); const after1 = (await read()).fight.weapon; await key.press('KeyT'); await sleep(150); r = await read();
    check('T goes on round: the bow, then the ring', after1 === 'bow' && r.fight.weapon === 'ring', { after1, now: r.fight.weapon });
    const n0 = (await read()).fight.bots.length, more = Math.max(5, 7 - n0);   // as many as are left, and enough more for seven
    await pick(5); for (let i = 1; i < more; i++) { await key.press('KeyN'); await sleep(150); }
    r = await until((r) => r.fight.bots.length >= n0 + more && r.fight.bots.every((b) => b.mode === 'fight'), 6000);
    await aimAt(); out.frames = { seven: await frames(2500) };
    check('seven bots and more up, and every frame keeps up', r.fight.bots.length === n0 + more && r.fight.bots.length >= 7 && out.frames.seven.median < 20, { n0, more, n: r.fight.bots.length, frames: out.frames.seven });
    await shot('07-seven');
    await page.locator('#game-bots').click(); await sleep(250); await page.locator('#game-bot-list [data-bot="clear"]').click();
    r = await until((r) => r.fight.bots.length === 0, 2000);
    check('the list clears them', r.fight.bots.length === 0, r.fight);
  }

  if (scene === 'build') {
    out.frames ||= {};
    let r0 = null;
    const W = (r) => r.world;
    await key.press('KeyB'); await sleep(300);
    // the blueprint first (blueprint.js): shown where it would go, the panel saying so; Enter puts it there
    r0 = await read();
    check('the build key shows the blueprint, and builds nothing yet', r0.plan && r0.plan.kind === 'shelter' && r0.plan.shown === 'shelter' && r0.plan.panel && W(r0).buildings.length === 0, r0.plan);
    await shot('02b-blueprint');
    await key.press('KeyR'); await sleep(200); const turned = (await read()).plan; await key.press('KeyR'); await sleep(200);
    for (let i = 0; i < 6; i++) { await key.press('KeyR'); await sleep(60); }
    check('the turn key turns it an eighth at a time, and round again', turned?.turn === 1 && (await read()).plan.turn === 0, turned);
    await key.press('Enter'); await sleep(250);
    let r = await read();
    const b = W(r).buildings[0];
    check('the build key puts a shelter up in front of the body, its door toward it', W(r).buildings.length === 1 && b.kind === 'shelter' && Math.hypot(b.x - r.p[0], b.z - r.p[2]) > 3 && Math.hypot(b.x - r.p[0], b.z - r.p[2]) < 4, { b, p: r.p });
    out.sayBuilt = await hintText();
    await sleep(1600 * slow); await shot('01-going-up');
    r = await until((r) => r.world.buildings[0]?.built, 15000); await sleep(400);
    check('it goes up in a few seconds', r.world.buildings[0]?.built === true, r.world.buildings[0]);
    await shot('02-built');
    out.frames.outside = await frames(2000);
    await key.down('KeyW'); r = await until((r) => r.world.inside, 8000); await sleep(900 * slow);
    check('walked in through its door', r.world.inside === 'shelter' && Math.abs(r.p[1] - 0.03) < 0.005, { inside: r.world.inside, p: r.p });
    await sleep(1800 * slow); r = await read(); await key.up('KeyW');
    check('its far wall holds the body in', r.world.inside === 'shelter', r.p);
    await until((r) => speed(r) < 0.1); await sleep(600 * slow); r = await read();
    check('inside, the body is seen by what gets in', r.world.indoor < 0.8, r.world);
    check('inside, the eye has come into the room', r.world.eyeD < 2.5, r.world);
    await shot('03-inside');
    out.frames.inside = await frames(2000);
    await drag(-700, 0); await sleep(600 * slow); await shot('04-inside-turned');
    await drag(-500, 60); await sleep(600 * slow); await shot('05-inside-turned-again');
    // the night: the hearth's light
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    await page.locator('#game-menu [data-light="night"]').click(); await sleep(300); await page.locator('#game-menu-close').click(); await sleep(700 * slow);
    await shot('06-inside-night');
    // the hearth, close: turned toward it (the far side of the room)
    await drag(500, -60); await sleep(600 * slow); r = await read();
    check('inside, the eye stays in the room and clear of the body', r.world.inside && r.world.eyeD >= 0.9, r.world);
    await shot('06b-inside-night-hearth');
    // out again: the eye turned back the way it came in, and the body walked backward
    await drag(700, 0); await sleep(400 * slow);
    await key.down('KeyS'); r = await until((r) => !r.world.inside && Math.hypot(r.p[0] - r.world.buildings[0].x, r.p[2] - r.world.buildings[0].z) > 2.4, 8000); await key.up('KeyS');
    out.outAgain = { p: r.p, inside: r.world.inside };
    check('and out again through the doorway', !r.world.inside && Math.abs(r.p[1]) < 0.001, out.outAgain);
    await until((r) => speed(r) < 0.1); await sleep(500 * slow); await shot('07-outside-night');
    await key.press('KeyB'); r = await until((r) => r.world.buildings.length === 0, 6000);
    check('the key again, near it, takes it down', r.world.buildings.length === 0, r.world);
    await shot('08-taken-down');
    check('no frame slower than the screen while it stands', out.frames.outside.median < 20 && out.frames.inside.median < 20, out.frames);

    // ---- the house, from the build list
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const faceYaw = async (target) => { for (let i = 0; i < 4; i++) { const d = wrap(target - (await read()).yaw); if (Math.abs(d) < 0.03) break; await drag(Math.max(-900, Math.min(900, -d / 0.0024)), 0); await sleep(120); } };
    const house = (r) => r.world.buildings.find((b) => b.kind === 'house');
    const local = (r) => { const b = house(r), dx = r.p[0] - b.x, dz = r.p[2] - b.z, c = Math.cos(b.yaw), sn = Math.sin(b.yaw); return [c * dx - sn * dz, sn * dx + c * dz]; };
    await page.locator('#game-build').click(); await sleep(250);
    const listed = await page.locator('#game-build-list button').evaluateAll((els) => els.map((e) => [e.dataset.build, e.disabled]));
    out.listed = listed;
    check('the build list offers the five, all of them made', listed.length === 5 && listed.filter(([, d]) => !d).map(([k]) => k).join() === 'shelter,house,workshop,tower,hall', listed);
    await page.locator('#game-build-list [data-build="house"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    r = await until((r) => house(r)?.built, 15000);
    check('the house goes up', !!house(r)?.built && r.world.choice === 'house', r.world);
    await faceYaw(Math.atan2(-(house(r).x - r.p[0]), -(house(r).z - r.p[2]))); await sleep(400 * slow);
    await shot('09-house');
    await key.down('KeyW'); r = await until((r) => r.world.inside === 'house' && local(r)[1] < 1.4, 10000); await key.up('KeyW');
    check('up its steps, across the porch and in at the door', r.world.inside === 'house' && Math.abs(r.p[1] - 0.5) < 0.001, { inside: r.world.inside, p: r.p, at: local(r) });
    await until((r) => speed(r) < 0.1); await faceYaw(house(r).yaw); await sleep(300);
    // to the ladder at a walk (V), so the hands stop where they mean to
    await key.down('KeyV'); await key.down('KeyA'); r = await until((r) => local(r)[0] < -0.95, 6000); await key.up('KeyA');
    await until((r) => speed(r) < 0.1); await sleep(200);
    await shot('10-house-room');
    out.frames.house = await frames(2000);
    await key.down('KeyW'); r = await until((r) => r.world.climbing, 6000); await key.up('KeyV');
    check('at the ladder, pushed toward it, the body climbs', r.world.climbing === true, { at: local(r), y: r.p[1] });
    r = await until((r) => !r.world.climbing && r.grounded && r.p[1] > 3.1, 8000); await sleep(300); await key.up('KeyW');
    r = await read();
    check('and steps off onto the loft', Math.abs(r.p[1] - 3.12) < 0.001 && local(r)[1] < -1.6, { y: r.p[1], at: local(r) });
    await until((r) => speed(r) < 0.1); await sleep(500 * slow);
    await shot('11-house-loft');
    await key.down('KeyS'); r = await until((r) => r.grounded && !r.world.climbing && r.p[1] < 0.51, 9000); await key.up('KeyS');
    check('pushed away from it at the top, it climbs back down', Math.abs(r.p[1] - 0.5) < 0.001, { y: r.p[1], at: local(r) });
    await key.press('KeyB'); r = await until((r) => !house(r), 6000);
    check('and the key near it takes the house down', !house(r), r.world);
    check('the house\'s frames keep up', out.frames.house.median < 20, out.frames.house);

    // ---- the workshop, from the build list: its glass shut while the body is away, sliding open as it comes; in at the
    // opening to its stone floor; the kiln's light at night; the key inside takes it down
    const shop = (r) => r.world.buildings.find((b) => b.kind === 'workshop');
    const sLocal = (r) => { const b = shop(r), dx = r.p[0] - b.x, dz = r.p[2] - b.z, c = Math.cos(b.yaw), sn = Math.sin(b.yaw); return [c * dx - sn * dz, sn * dx + c * dz]; };
    await page.locator('#game-build').click(); await sleep(250);
    await page.locator('#game-build-list [data-build="workshop"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    r = await until((r) => shop(r)?.built, 15000);
    check('the workshop goes up', !!shop(r)?.built && r.world.choice === 'workshop', r.world);
    await faceYaw(Math.atan2(-(shop(r).x - r.p[0]), -(shop(r).z - r.p[2]))); await sleep(300);
    await key.down('KeyS'); r = await until((r) => sLocal(r)[1] > 11, 6000); await key.up('KeyS');
    r = await until((r) => speed(r) < 0.1 && shop(r).open < 0.05, 5000);
    check('its glass is shut while the body is away', shop(r).open < 0.05, { open: shop(r).open, at: sLocal(r) });
    await shot('12-workshop');
    await key.down('KeyW'); r = await until((r) => sLocal(r)[1] < 7.6, 6000);
    out.shopOpening = shop(r).open;
    r = await until((r) => r.world.inside === 'workshop' && sLocal(r)[1] < 2, 8000); await key.up('KeyW');
    check('it slides open as the body comes, and the body walks up the steps and in to the stone floor', out.shopOpening > 0.2 && shop(r).open > 0.9 && r.world.inside === 'workshop' && Math.abs(r.p[1] - 0.5) < 0.001, { opening: out.shopOpening, open: shop(r).open, inside: r.world.inside, p: r.p, at: sLocal(r) });
    await until((r) => speed(r) < 0.1); await sleep(500 * slow);
    await shot('13-workshop-in');
    out.frames.workshop = await frames(2000);
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    await page.locator('#game-menu [data-light="night"]').click(); await sleep(300); await page.locator('#game-menu-close').click(); await sleep(700 * slow);
    await shot('14-workshop-night');
    await key.press('KeyB'); r = await until((r) => !shop(r), 6000);
    check('the key inside it takes the workshop down', !shop(r), r.world);
    check('the workshop\'s frames keep up', out.frames.workshop.median < 20, out.frames.workshop);
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    await page.locator('#game-menu [data-light="pale"]').click(); await sleep(300); await page.locator('#game-menu-close').click(); await sleep(400 * slow);

    // ---- the tower, from the build list: in at its door to its stone floor; looking up its well the eye stays inside
    // and over the floor; the key inside takes it down
    const tower = (r) => r.world.buildings.find((b) => b.kind === 'tower');
    await page.locator('#game-build').click(); await sleep(250);
    await page.locator('#game-build-list [data-build="tower"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    r = await until((r) => tower(r)?.built, 15000);
    check('the tower goes up', !!tower(r)?.built && r.world.choice === 'tower', r.world);
    await faceYaw(Math.atan2(-(tower(r).x - r.p[0]), -(tower(r).z - r.p[2]))); await sleep(300);
    await shot('15-tower');
    await key.down('KeyW'); r = await until((r) => r.world.inside === 'tower' && Math.hypot(r.p[0] - tower(r).x, r.p[2] - tower(r).z) < 1.2, 8000); await key.up('KeyW');
    check('in at its door to its stone floor', r.world.inside === 'tower' && Math.abs(r.p[1] - 0.3) < 0.001, { inside: r.world.inside, p: r.p });
    await until((r) => speed(r) < 0.1); await sleep(400 * slow);
    await drag(0, -450); await sleep(700 * slow); r = await read();
    const tw = tower(r), eyeR = Math.hypot(r.world.eye[0] - tw.x, r.world.eye[2] - tw.z);
    check('looking up its well, the eye stays inside it and over its floor', eyeR < 2.5 && r.world.eye[1] > 0.3, { eye: r.world.eye, eyeR, pitch: r.pitch });
    await shot('16-tower-up');
    out.frames.tower = await frames(2000);
    await drag(0, 450); await sleep(300);
    await key.press('KeyB'); r = await until((r) => !tower(r), 6000);
    check('the key inside it takes the tower down', !tower(r), r.world);
    check('the tower\'s frames keep up', out.frames.tower.median < 20, out.frames.tower);

    // ---- the hall, from the build list: into the hangar under its terraces and out; up a lower flight, across, up the
    // middle flights and in at its door; the key inside takes it down
    const hall = (r) => r.world.buildings.find((b) => b.kind === 'hall');
    const hallW = (h, lx, lz) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [h.x + c * lx + s * lz, h.z - s * lx + c * lz]; };
    const goTo = async (lx, lz, ms = 9000) => {
      const t0 = Date.now();
      for (;;) {
        const r = await read(), [x, z] = hallW(hall(r), lx, lz), dx = x - r.p[0], dz = z - r.p[2], d = Math.hypot(dx, dz);
        if (d < 0.6 || Date.now() - t0 > ms) return r;
        await faceYaw(Math.atan2(-dx, -dz)); await key.down('KeyW'); await sleep(Math.max(80, Math.min(500, (d / 5.6) * 700))); await key.up('KeyW'); await sleep(150);
      }
    };
    await page.locator('#game-build').click(); await sleep(250);
    await page.locator('#game-build-list [data-build="hall"]').click(); await sleep(300); await key.press('Enter'); await sleep(250);
    r = await until((r) => hall(r)?.built, 20000);
    check('the hall goes up', !!hall(r)?.built && r.world.choice === 'hall', r.world);
    await faceYaw(Math.atan2(-(hall(r).x - r.p[0]), -(hall(r).z - r.p[2]))); await sleep(300);
    await shot('17-hall');
    await goTo(0, 36); r = await goTo(0, 20);
    check('into the hangar in its lowest terrace', r.world.inside === 'hall' && Math.abs(r.p[1] - 0.05) < 0.001, { inside: r.world.inside, p: r.p });
    await shot('18-hall-hangar');
    await goTo(0, 37); await goTo(-14, 42); r = await goTo(-14, 31);
    check('up a lower flight beside the hangar\'s mouth', Math.abs(r.p[1] - 4.6) < 0.001, r.p);
    await goTo(0, 31); r = await goTo(0, 23);
    check('across, and up the middle flights to the top terrace', Math.abs(r.p[1] - 7) < 0.001, r.p);
    r = await goTo(0, 12);
    check('in at the hall\'s door', r.world.inside === 'hall' && Math.abs(r.p[1] - 7) < 0.001, { inside: r.world.inside, p: r.p });
    await until((r) => speed(r) < 0.1); await sleep(500 * slow);
    await shot('19-hall-in');
    out.frames.hall = await frames(2000);
    await key.press('KeyB'); r = await until((r) => !hall(r), 8000);
    check('the key inside it takes the hall down', !hall(r), r.world);
    check('the hall\'s frames keep up', out.frames.hall.median < 20, out.frames.hall);
  }

  if (scene === 'keys') {
    // one key each (Colin, 19 Nov 2026: "keyboard shortcuts for building, ships, and weapons"): the weapons on 1 to 5, the
    // buildings on 6 to 0 (each shown as its blueprint), the ships on Y U I O P
    await key.press('Digit2'); await sleep(300); let r = await read();
    check('2 takes the bow in hand', r.fight.weapon === 'bow', r.fight.weapon);
    await key.press('Digit5'); await sleep(300); r = await read();
    check('5 the torch', r.fight.weapon === 'torch', r.fight.weapon);
    await page.locator('#game-weapons').click(); await sleep(250);
    const caps = await page.locator('#game-weapon-list .game-cap').allTextContents();
    check('the weapons list shows each one\'s key', caps.join() === '1,2,3,4,5', caps);
    await shot('01-weapons-keys'); await page.locator('#game-weapons').click(); await sleep(250);
    await key.press('Digit7'); r = await until((r) => r.plan?.kind === 'house', 3000);
    check('7 shows the house\'s blueprint', !!r, r?.plan);
    await key.press('Digit8'); r = await until((r) => r.plan?.kind === 'workshop', 3000);
    check('8 while it is shown shows the workshop\'s instead', !!r, r?.plan);
    await key.press('Digit3'); await sleep(250); r = await read();
    check('and a weapon\'s key waits while a blueprint is shown', r.fight.weapon === 'torch' && r.plan?.kind === 'workshop', { weapon: r.fight.weapon, plan: r.plan });
    await key.press('Enter'); r = await until((r) => r.world.buildings.some((b) => b.kind === 'workshop'), 3000);
    check('Enter puts it up', !!r && !r.plan, r?.world.buildings);
    await key.press('KeyU'); r = await until((r) => r.world.ships[0]?.kind === 'dart', 3000);
    check('U calls the dart down', !!r, r?.world.ships);
    await key.press('KeyM'); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    const rows = await page.evaluate(() => ['take_ring', 'build_hall', 'call_carrier'].map((id) => document.querySelector(`#game-menu .game-key[data-act="${id}"][data-slot="0"]`)?.textContent?.trim() || ''));
    check('the controls sheet lists them, with their keys', rows.join() === '3,0,P', rows);
    await shot('02-controls-keys');
    // a ship's own keys, said in the same table (input.js ABOARD_ROWS): shown as the keys they share are now
    const aboardRows = await page.evaluate(() => [...document.querySelectorAll('#game-menu .game-bind')].map((r) => [r.querySelector('.game-act-text')?.firstChild?.textContent || '', ...[...r.querySelectorAll('.game-fixed')].map((c) => c.textContent)]).filter((r) => ['the throttle', 'set the throttle', 'lightspeed', 'brake'].includes(r[0])));
    check('the ships\' card says the throttle, its settings, lightspeed and the brake, as those keys are now', JSON.stringify(aboardRows) === JSON.stringify([['the throttle', 'left shift', 'right shift', 'L3'], ['set the throttle', '1 to 9', '', ''], ['lightspeed', '0', '', ''], ['brake', 'S', '↓', 'left stick']]), aboardRows);
    await page.evaluate(() => [...document.querySelectorAll('#game-menu .game-bind')].find((r) => r.querySelector('.game-act-text')?.firstChild?.textContent === 'board')?.scrollIntoView({ block: 'start' })); await sleep(500);
    await shot('03-controls-ship'); await key.press('Escape'); await sleep(300);
  }

  if (scene === 'light') {
    // the held jump and flight (Colin, 19 Nov 2026: "for lightspeed travel i really only meant when you're in a ship --
    // ... character flying spacebar means go up, shift means go faster"; "remove necessity to be on the ground to call a
    // ship"; boarding "should always just be about proximity to the ship"). On foot a held jump never gathers the light;
    // flying, space climbs and shift is faster, two taps drop; a ship called in the air comes to the body, and is boarded.
    out.frames ||= {};
    let r = await read(); const start = [r.p[0] + r.world.origin[0], r.p[1], r.p[2] + r.world.origin[1]];
    await key.down('Space'); await sleep(2600); r = await read(); await key.up('Space');
    check('on foot, space held on past the top of the jump gathers no light', !r.lightspeed, r.lightspeed);
    r = await until((r) => !r.lightspeed && r.grounded, 4000);
    check('it comes down where it rose', !!r && Math.hypot(r.p[0] + r.world.origin[0] - start[0], r.p[2] + r.world.origin[1] - start[2]) < 0.5 && Math.abs(r.p[1]) < 0.05, r?.p);
    await key.press('KeyG'); await sleep(300); await key.press('KeyF'); await sleep(200);
    await key.down('Space'); await sleep(2600); r = await read(); await key.up('Space');
    check('creative flies, and space held climbs (no light)', r.flying === true && r.p[1] > 20 && !r.lightspeed, { flying: r.flying, p: r.p, light: r.lightspeed });
    await key.down('KeyW'); await sleep(1200); const slowV = Math.hypot((await read()).v[0], (await read()).v[2]);
    await key.down('ShiftLeft'); await sleep(1500); r = await read(); const fastV = Math.hypot(r.v[0], r.v[2]);
    await key.up('ShiftLeft'); await key.up('KeyW'); await sleep(900);
    check('flying, shift is faster', fastV > 2.5 * slowV && !r.lightspeed, { slowV, fastV });
    r = await read(); const hy = r.p[1];
    await key.press('KeyY'); await sleep(400); r = await read();
    const sk = r.world.ships[0];
    check('Y calls a skiff in the air: it comes to the body, at its height', sk?.kind === 'skiff' && Math.abs(sk.p[1] - (hy - 0.02)) < 1.5 && Math.hypot(sk.p[0] - r.p[0], sk.p[2] - r.p[2]) < 5, { ship: sk, p: r.p });
    await key.press('KeyR'); await sleep(400); r = await read();
    check('R boards it from beside it, in the air', r.world.aboard === true && r.world.seated === true, { aboard: r.world.aboard });
    // the throttle and the light, aboard (Colin, 19 Nov 2026: "when you hold down shift, speed should increase, and a
    // throttle should show up ... hit digit to control speed -- 0 being lightspeed and 1 being just above the non-shift
    // speed"; out of the light "you should always continue going forward")
    await key.down('ShiftLeft'); await sleep(1500); r = await read(); await key.up('ShiftLeft');
    check('aboard, shift held opens the throttle and it shows', r.world.ships[0].thr > 3 && r.gauge === true, { thr: r.world.ships[0].thr, gauge: r.gauge });
    await sleep(1200); r = await read();
    check('let go, it stays open and flies the skiff on', r.world.ships[0].thr > 3 && r.world.ships[0].speed > 40, r.world.ships[0]);
    await key.press('Digit2'); await sleep(250); r = await read();
    check('2 sets it at 2 (not the bow: aboard, the digits are the throttle)', r.world.ships[0].thr === 2 && r.fight.weapon !== 'bow', { thr: r.world.ships[0].thr, weapon: r.fight.weapon });
    await page.mouse.move(box.x, box.y); await page.mouse.wheel(0, -300); await sleep(250); r = await read();
    check('the wheel up three clicks: 5', r.world.ships[0].thr === 5, r.world.ships[0].thr);
    await page.mouse.wheel(0, -900); await sleep(450); r = await read();
    check('a long stroke of the wheel stops at 9, short of the light', r.world.ships[0].thr === 9 && !r.lightspeed, { thr: r.world.ships[0].thr, light: r.lightspeed });
    await page.mouse.wheel(0, 500); await sleep(250); r = await read();
    check('and the wheel down brings it down: 4', r.world.ships[0].thr === 4, r.world.ships[0].thr);
    // the gauge, dragged with the pointer free: two thirds of the way up its rail
    const rail = await page.locator('.game-throttle-track').boundingBox();
    await page.mouse.move(rail.x + rail.width / 2, rail.y + rail.height * 0.5); await page.mouse.down(); await page.mouse.move(rail.x + rail.width / 2, rail.y + rail.height * 0.3, { steps: 4 }); await page.mouse.up(); await sleep(250); r = await read();
    check('the gauge dragged to seven tenths of its height: 7', r.world.ships[0].thr === 7, r.world.ships[0].thr);
    await shot('02-throttle'); await page.mouse.move(box.x, box.y);
    await key.press('Digit0'); r = await until((r) => r.lightspeed?.phase === 'go', 3000);
    check('0: the light gathers, and it goes', r?.lightspeed?.phase === 'go', r?.lightspeed);
    r = await until((r) => r.lightspeed?.v > 1e7, 9000); await shot('03-ship-light');
    check('faster and faster', r?.lightspeed?.v > 1e7 && /^lightspeed · /.test(r.lightspeed.line), r?.lightspeed);
    const sh0 = r.world.ships[0], yaw0 = sh0.yaw, at0 = [sh0.p[0] + r.world.origin[0], sh0.p[2] + r.world.origin[1]];
    await key.press('Digit4'); r = await until((r) => r.lightspeed?.phase === 'out' && /^out of the light · /.test(r.lightspeed.line), 1500);
    check('4: out of the light', /^out of the light · .* flown$/.test(r?.lightspeed?.line || ''), r?.lightspeed);
    r = await until((r) => !r.lightspeed, 4000);
    const sh1 = r.world.ships[0], went = [sh1.p[0] + r.world.origin[0] - at0[0], sh1.p[2] + r.world.origin[1] - at0[1]], along = (went[0] * Math.sin(yaw0) + went[1] * Math.cos(yaw0)) / (Math.hypot(...went) || 1);
    check('and on forward along its way at 4, not back to where it set out', !!r && along > 0.99 && Math.hypot(...went) > 1000 && sh1.thr === 4 && Math.abs(sh1.speed - 24 * Math.pow(12, 4 / 9)) < 3, { went, along, ship: sh1 });
    await key.down('KeyS'); await sleep(200); await key.up('KeyS'); await sleep(100); r = await read();
    check('back brakes: the throttle to nothing', r.world.ships[0].thr === 0, r.world.ships[0]);
    r = await until((r) => r.world.ships[0].speed < 1 && !r.gauge, 6000);
    check('it slows to a hover, the gauge put away', !!r, r?.world.ships[0]);
    await key.press('KeyR'); const fall = []; r = await until((r) => { fall.push([+r.p[1].toFixed(2), r.grounded, r.flying, r.world.on]); return !r.world.aboard && Math.abs(r.p[1]) < 0.05 && r.grounded; }, 8000);
    check('R again steps off, and it falls to the water', !!r && !r.world.aboard && Math.abs(r.p[1]) < 0.05, { p: r?.p, aboard: r?.world.aboard, fall: fall.filter((_, i) => i % 6 === 0) });
    await key.press('KeyF'); await sleep(200); await key.down('Space'); await sleep(600); await key.up('Space'); await sleep(200);
    await key.press('Space'); await sleep(110); await key.press('Space');
    r = await until((r) => r.grounded, 8000);
    check('two taps of space drop it out of the air', !!r && r.flying === false && r.grounded, { flying: r?.flying, p: r?.p });
    await key.press('KeyG'); await sleep(200);
  }

  if (scene === 'globe') {
    // the island's map is a globe (Colin, 19 Nov 2026): out of the light the ship goes on forward and the island is ahead
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 });
    await page.locator('#game-menu [data-tab="map"]').click(); await sleep(300);
    await page.locator('#game-menu [data-place="island"]').click();
    let r = await until((r) => r.world.place === 'island', 30000); await sleep(1500 * slow);
    await key.press('KeyU'); await sleep(600); await key.press('KeyR'); await sleep(400); r = await read();
    check('on the island, a dart called and boarded', r.world.aboard === true, r.world);
    await key.press('Digit0'); r = await until((r) => r.lightspeed?.phase === 'go', 3000);
    await drag(400, 0); await sleep(2500);
    r = await read(); const yaw = r.world.ships[0].yaw;
    await key.press('Digit3'); r = await until((r) => r.lightspeed?.phase === 'out' && /^out of the light/.test(r.lightspeed.line), 1500);
    check('3: out of the light, the island ahead', /^out of the light · .* flown · the island ahead$/.test(r?.lightspeed?.line || ''), r?.lightspeed);
    await sleep(900); await shot('01-coming-out');
    r = await until((r) => !r.lightspeed, 4000); await sleep(300); r = await read();
    const sh = r.world.ships[0], to = [-488 - sh.p[0], 472 - sh.p[2]], d = Math.hypot(...to), ahead = (to[0] * Math.sin(sh.yaw) + to[1] * Math.cos(sh.yaw)) / d;
    check('the island\'s middle straight ahead, kilometres off, and it is going toward it', ahead > 0.98 && d > 4500 && d < 8000 && Math.abs(sh.yaw - yaw) < 0.05 && sh.speed > 30, { ahead, d, ship: sh });
    await shot('02-island-ahead');
  }

  if (scene === 'seat') {
    out.frames ||= {}; const press = (sel) => (phone ? page.locator(sel).tap() : page.locator(sel).click()), KINDS = ['skiff', 'dart', 'dhow', 'ark', 'carrier'];
    const call = async (k) => { await press('#game-ships'); await sleep(180); await press(`#game-ship-list [data-ship="${k}"]`); }, says = () => page.locator('#game-seat').textContent();
    check('no seat to look from on foot', await page.locator('#game-seat').isHidden());
    for (const k of KINDS) {
      await call(k); await sleep(400); await press('#game-ships'); await sleep(180); await press('#game-ship-list [data-ship="board"]'); await sleep(300);
      if (k === 'skiff') { await press('#game-seat'); check('the button takes the seat', (await says()) === 'from outside', await says()); }
      if (!phone) { await key.down('KeyW'); await sleep(900 * slow); } else await sleep(500);
      await shot(k); out.frames[k] = await frames(900);
      if (!phone && k === 'skiff') {
        const y0 = (await read()).yaw; await key.down('KeyV'); await drag(260, 0); await sleep(200); check('the head turns, the way does not', Math.abs((await read()).yaw - y0) < 1e-6, [y0, (await read()).yaw]); await shot('skiff-aside'); await key.up('KeyV');
        await key.up('KeyW'); await key.press('Minus', { delay: 90 }); check('further is outside', (await says()) === 'from the seat', await says()); await key.press('Equal', { delay: 90 }); await sleep(150); if ((await says()) !== 'from outside') { await key.down('Equal'); await sleep(900); await key.up('Equal'); } check('closer is the seat', (await says()) === 'from outside', await says());
      }
      if (!phone) await key.up('KeyW');
      await press('#game-ships'); await sleep(180); await press('#game-ship-list [data-ship="leave"]'); await until((r) => r.grounded && !r.world.aboard, 9000);
    }
    check('kept', (await page.evaluate(() => localStorage.getItem('y3k.game.seat'))) === '1');
    await press('#game-controls'); await sleep(400); await press('#game-menu [data-tab="map"]'); await sleep(200); await press('#game-menu [data-place="space"]');
    await page.waitForFunction(() => !!globalThis.Y3K?.game?.space?.(), null, { timeout: 25000 }); await sleep(1500); if (await page.evaluate(() => !document.getElementById('game-menu').hidden)) await press('#game-menu .x'); await sleep(1500);
    for (const k of KINDS) { await call(k); await sleep(300); if (!phone) await key.press('Digit3'); await sleep(1100 * slow); await shot(`space-${k}`); out.frames['space ' + k] = await frames(900); }
  }

  if (scene === 'yard') {
    out.frames ||= {};
    const press = (sel) => (phone ? page.locator(sel).tap() : page.locator(sel).click()), kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('y3k.game.ships') || 'null'));
    const opened = async () => { await press('#game-ships'); await sleep(250); await press('#game-ship-list [data-ship="yard"]'); await page.waitForFunction(() => !document.getElementById('game-yard').hidden, null, { timeout: 8000 }); await sleep(900 * slow); };
    await opened(); check('six rows, the first ship on', (await page.locator('#game-yard .body-row').count()) === 6, await page.locator('#game-yard .body-row').count());
    const wide = await page.evaluate(() => [...document.querySelectorAll('#game-yard .body-opt span')].filter((e) => e.scrollWidth > e.parentElement.clientWidth + 1).map((e) => e.textContent)); check('every word fits its button', !wide.length, wide);
    for (const k of ['skiff', 'dart', 'dhow', 'ark', 'carrier']) { const t0 = Date.now(); await press(`#game-yard [data-kind="${k}"]`); out.reads['made ' + k] = Date.now() - t0; await sleep(1100 * slow); await page.screenshot({ path: join(SHOTS, `yard${small ? '-small' : ''}-${k}.png`) }); out.frames['yard ' + k] = await frames(1200); }
    await press('#game-yard [data-kind="dart"]');
    for (const [c, o] of [['paint', 'ember'], ['trim', 'gold'], ['marks', 'sunburst'], ['finish', 'polished'], ['fins', 'crown'], ['drive', 'violet']]) await press(`#game-yard [data-choice="${c}"][data-option="${o}"]`);
    const l = (await kept())?.dart; check('six choices kept', l && Object.values(l).join() === 'ember,gold,sunburst,polished,crown,violet', l);
    if (!phone) { await page.keyboard.press('ArrowRight'); check('the arrows go along a row', (await kept()).dart.drive === 'jade', (await kept()).dart); await page.keyboard.press('ArrowLeft'); await page.mouse.move(300, 400); await page.mouse.down(); await page.mouse.move(520, 380, { steps: 6 }); await page.mouse.up(); }
    await sleep(900 * slow); await page.screenshot({ path: join(SHOTS, `yard${small ? '-small' : ''}-worn.png`) });
    await press('#game-yard [data-kind="skiff"]'); await press('#game-yard-random'); await press('#game-yard-fresh'); check('as it came', (await kept()).skiff.paint === 'bone', (await kept()).skiff);
    if (phone) await press('#game-yard-close'); else await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('game-yard').hidden, null, { timeout: 5000 }); await sleep(500);
    check('the game goes on', (await read()).open === true, await read());
    if (!phone) for (const k of ['skiff', 'dart', 'dhow', 'ark', 'carrier']) { await press('#game-ships'); await sleep(200); await press(`#game-ship-list [data-ship="${k}"]`); await sleep(1500 * slow); await shot(`void-${k}`); out.frames['void ' + k] = await frames(1500); }
    await page.reload({ waitUntil: 'load' }); check('kept over a visit', (await kept()).dart.paint === 'ember', (await kept()).dart);
  }

  if (scene === 'ship') {
    // the skiff (stage 4): called down from the bar's ships list, boarded with R, driven, lifted, let be, stepped off
    out.frames ||= {};
    await page.locator('#game-ships').click(); await sleep(250);
    const listed = await page.locator('#game-ship-list button').evaluateAll((els) => els.map((e) => [e.dataset.ship, e.disabled]));
    out.shipsListed = listed;
    check('the ships list offers the five, all made, and the shipyard', listed.length === 6 && listed.at(-1)[0] === 'yard' && listed.slice(0, 5).filter(([, d]) => !d).map(([k]) => k).join() === 'skiff,dart,dhow,ark,carrier', listed);
    await page.locator('#game-ship-list [data-ship="skiff"]').click(); await sleep(500);
    let r = await read();
    check('a skiff comes down in front of the body', r.world.ships.length === 1 && r.world.ships[0].kind === 'skiff' && Math.hypot(r.world.ships[0].p[0] - r.p[0], r.world.ships[0].p[2] - r.p[2]) < 4, r.world.ships);
    await shot('01-skiff');
    await key.press('KeyR'); await sleep(400); r = await read();
    check('R boards it: the body sits in it', r.world.aboard === true && r.world.seated === true, { aboard: r.world.aboard, seated: r.world.seated });
    // its thruster points the way it is driven (Colin, 19 Nov 2026: "make the thrusters point in the direction that the ship is moving")
    check('hanging still, its nozzle points straight down', r.world.ships[0].jet[1] < -0.97, r.world.ships[0].jet);
    check('and its landing gear is down', r.world.ships[0].gear === 1, r.world.ships[0].gear);
    out.shipHint = await hintText();
    await key.down('KeyW'); await sleep(1800 * slow); r = await read();
    check('W drives it at its speed', r.world.ships[0].speed > 20, r.world.ships[0]);
    check('and under way its nozzle has swung back', r.world.ships[0].jet[2] < -0.9 && r.world.ships[0].jet[1] < -0.2, r.world.ships[0].jet);
    for (let i = 0; i < 40 && (r = await read()).world.ships[0].gear !== 0; i++) await sleep(250);   // (a busy machine draws it slowly)
    check('its landing gear folded away in flight', r.world.ships[0].gear === 0, r.world.ships[0].gear);
    out.frames.flying = await frames(2000);
    await shot('02-flying');
    // climb and dive, and the bank (Colin, 19 Nov 2026: "ships should be able to go straight up ... and when they turn,
    // the ship should rotate with it like a plane would")
    const y0 = (await read()).world.ships[0].p[1];
    await drag(0, -560); await sleep(1500); r = await read();
    check('the eye as far up as it goes, the skiff points straight up and climbs', r.world.ships[0].tilt < -1.45 && r.world.ships[0].p[1] > y0 + 15, r.world.ships[0]);
    await shot('02b-straight-up');
    await drag(0, 520); await sleep(1200);
    let bank = 0; for (let i = 0; i < 4; i++) { await drag(70, 0); bank = Math.max(bank, Math.abs((await read()).world.ships[0].bank)); }
    check('turning under way, it banks into the turn', bank > 0.4, bank);
    await shot('02c-banked'); await sleep(2500); r = await read();
    check('and levels out of it', Math.abs(r.world.ships[0].bank) < 0.05, r.world.ships[0]);
    await key.up('KeyW');
    await key.down('Space'); await sleep(800); await key.up('Space'); r = await read();
    check('jump lifts it', r.world.ships[0].p[1] > 4, r.world.ships[0]);
    r = await until((r) => r.world.ships[0].speed < 0.5, 5000);
    check('let be, it slows to a hover where it is', r.world.ships[0].speed < 0.5 && r.world.ships[0].p[1] > 4, r.world.ships[0]);
    await shot('03-hover');
    await key.press('KeyR'); r = await until((r) => !r.world.aboard && r.grounded, 9000);
    check('R again steps off: beside it, down to the water', !r.world.aboard && !r.world.seated && Math.abs(r.p[1]) < 0.05, { p: r.p, aboard: r.world.aboard, seated: r.world.seated });
    await shot('04-off');
    check('its frames keep up, flying', out.frames.flying.median < 20, out.frames.flying);
    // the dart: put beside the body, boarded, driven faster, stepped off
    await page.locator('#game-ships').click(); await sleep(250);
    await page.locator('#game-ship-list [data-ship="dart"]').click(); await sleep(500);
    r = await read();
    check('a dart comes down beside the body, in place of the skiff', r.world.ships.length === 1 && r.world.ships[0].kind === 'dart', r.world.ships);
    await sleep(1200); await shot('05-dart');
    await key.press('KeyR'); await sleep(400); r = await read();
    check('R boards the dart', r.world.aboard === true && r.world.seated === true, { aboard: r.world.aboard });
    await key.down('KeyW'); await sleep(2000 * slow); r = await read();
    check('W drives the dart faster than the skiff', r.world.ships[0].speed > 35, r.world.ships[0]);
    out.frames.dart = await frames(2000);
    await shot('06-dart-flying'); await key.up('KeyW');
    await until((r) => r.world.ships[0].speed < 0.5, 6000);
    await key.press('KeyR'); r = await until((r) => !r.world.aboard && r.grounded, 4000);
    check('and off it again', !r.world.aboard && !r.world.seated, { aboard: r.world.aboard, seated: r.world.seated });
    check('its frames keep up, flying the dart', out.frames.dart.median < 20, out.frames.dart);
    // the dhow: put beside, its helm taken from the water, sailed, stepped off
    await page.locator('#game-ships').click(); await sleep(250);
    await page.locator('#game-ship-list [data-ship="dhow"]').click(); await sleep(500);
    r = await read();
    check('a dhow comes down beside the body', r.world.ships.length === 1 && r.world.ships[0].kind === 'dhow', r.world.ships);
    await sleep(1500); await shot('07-dhow');
    await key.press('KeyR'); await sleep(500); r = await read();
    check('R takes its helm, high on the stern cabin', r.world.aboard === true && r.p[1] > 6, { aboard: r.world.aboard, p: r.p });
    await key.down('KeyW'); await sleep(3500 * slow); r = await read();
    check('W sails it, heavy, up to its speed', r.world.ships[0].speed > 12, r.world.ships[0]);
    out.frames.dhow = await frames(2000);
    await shot('08-dhow-sailing'); await key.up('KeyW');
    await until((r) => r.world.ships[0].speed < 0.5, 9000);
    await key.press('KeyR'); r = await until((r) => !r.world.aboard && r.grounded, 5000);
    check('and off it again, onto its cabin\'s roof by the helm (it is solid: 19 Nov)', !r.world.aboard && r.world.on === 'dhow' && r.p[1] > r.world.ships[0].p[1] + 4, { aboard: r.world.aboard, on: r.world.on, p: r.p });
    await key.down('KeyW'); await sleep(900); await key.up('KeyW'); r = await until((r) => r.grounded && r.p[1] < r.world.ships[0].p[1] + 2, 5000);
    check('walked off the roof, down onto its deck, and standing there', !!r && r.world.on === 'dhow' && Math.abs(r.p[1] - (r.world.ships[0].p[1] + 0.72)) < 0.4, { on: r?.world.on, p: r?.p, ship: r?.world.ships[0] });
    await shot('08b-dhow-deck');
    check('its frames keep up, sailing the dhow', out.frames.dhow.median < 20, out.frames.dhow);
    // the ark: put beside, the body lifted from the water up into its dome, flown, stepped off
    await page.locator('#game-ships').click(); await sleep(250);
    await page.locator('#game-ship-list [data-ship="ark"]').click(); await sleep(300);
    out.arkSaid = await hintText(); r = await read();
    const ahead = r.world.ships[0] ? (r.world.ships[0].p[0] - r.p[0]) * -Math.sin(r.yaw) + (r.world.ships[0].p[2] - r.p[2]) * -Math.cos(r.yaw) : 0;
    check('an ark comes down ahead of the body, and it says so', r.world.ships.length === 1 && r.world.ships[0].kind === 'ark' && ahead > 40 && /^an ark comes (down|up) ahead of you/.test(out.arkSaid), { ships: r.world.ships, ahead, said: out.arkSaid });
    await sleep(2500); await shot('09-ark');
    await key.press('KeyR'); await sleep(500); r = await read();
    check('R lifts the body up into its dome, high on the prow', r.world.aboard === true && r.p[1] > 15, { aboard: r.world.aboard, p: r.p });
    await key.down('KeyW'); await sleep(5000 * slow); r = await read();
    check('W flies it, the heaviest, up toward its speed', r.world.ships[0].speed > 12, r.world.ships[0]);
    out.frames.ark = await frames(2000);
    await shot('10-ark-flying'); await key.up('KeyW');
    await until((r) => r.world.ships[0].speed < 0.5, 12000);
    await key.press('KeyR'); r = await until((r) => !r.world.aboard && r.grounded, 8000);
    check('and off the ark, onto the floor of its dome', !r.world.aboard && r.world.on === 'ark' && r.p[1] > r.world.ships[0].p[1] + 2, { aboard: r.world.aboard, on: r.world.on, p: r.p });
    check('its frames keep up, flying the ark', out.frames.ark.median < 20, out.frames.ark);
    // the carrier: put far ahead, the body lifted from the water up to its helm on the top terrace, flown, stepped off
    await page.locator('#game-ships').click(); await sleep(250);
    await page.locator('#game-ship-list [data-ship="carrier"]').click(); await sleep(300);
    out.carrierSaid = await hintText(); r = await read();
    const far = r.world.ships[0] ? (r.world.ships[0].p[0] - r.p[0]) * -Math.sin(r.yaw) + (r.world.ships[0].p[2] - r.p[2]) * -Math.cos(r.yaw) : 0;
    check('a carrier comes down far ahead of the body, and it says so', r.world.ships.length === 1 && r.world.ships[0].kind === 'carrier' && far > 300 && /^a carrier comes (down|up) ahead of you/.test(out.carrierSaid), { ships: r.world.ships, far, said: out.carrierSaid });
    await sleep(2500); await shot('11-carrier');
    await key.press('KeyR'); await sleep(500); r = await read();
    check('R lifts the body up to its helm, high on the top terrace', r.world.aboard === true && r.p[1] > 50, { aboard: r.world.aboard, p: r.p });
    // the thrusters under it ("for the giant carrier, perhaps add some to the bottom of the craft too"): at work as it hangs, their hardest as it rises
    const hang = r.world.ships[0].lift; await key.down('Space'); await sleep(1600); r = await read();
    check('rising, the thrusters under the carrier work their hardest, and its great nozzles turn down as far as they go', hang > 0.3 && hang < 0.8 && r.world.ships[0].lift > 1.1 && Math.abs(Math.acos(-r.world.ships[0].jet[2]) - 0.6) < 0.02, { hang, ship: r.world.ships[0] });
    await drag(0, -560); await sleep(900); await shot('11b-carrier-from-under'); await key.up('Space'); await drag(0, 520); await sleep(600);
    await key.down('KeyW'); await sleep(5000 * slow); r = await read();
    check('W moves it, the slowest of all, toward its speed', r.world.ships[0].speed > 6, r.world.ships[0]);
    out.frames.carrier = await frames(2000);
    await shot('12-carrier-under-way'); await key.up('KeyW');
    await until((r) => r.world.ships[0].speed < 0.5, 15000);
    await key.press('KeyR'); r = await until((r) => !r.world.aboard && r.grounded, 12000);
    check('and off the carrier, onto its top terrace', !r.world.aboard && r.world.on === 'carrier' && r.p[1] > r.world.ships[0].p[1] + 25, { aboard: r.world.aboard, on: r.world.on, p: r.p });
    check('its frames keep up, flying the carrier', out.frames.carrier.median < 20, out.frames.carrier);
  }

  if (scene === 'pad') {
    const setPad = (axes, pressed = []) => page.evaluate(([axes, pressed]) => {
      const pad = { id: 'Look Pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes,
        buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), touched: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null], configurable: true });
    }, [axes, pressed]);
    await setPad([0, -1, 0, 0]); const run = await until((r) => speed(r) > 5.2, 6000);
    check('the stick pushed all the way runs', Math.abs(speed(run) - 5.6) < 0.3 && run.v[2] < 0, run);
    await sleep(400); out.padHint = await hintText(); out.padDevice = (await read()).device;
    check('the game knows it is a controller', out.padDevice === 'pad', out.padDevice);
    await shot('01-run');
    await setPad([0, -0.45, 0, 0]); await sleep(900); const walk = await read(); check('the stick part way walks', speed(walk) > 1 && speed(walk) < 3.2, speed(walk));
    await setPad([0, 0, 0, 0]); await until((r) => speed(r) < 0.1, 4000);
    await setPad([0, 0, 0, 0], [0]); const heldPeak = peak(1900); await sleep(1150); await setPad([0, 0, 0, 0]); const held = await heldPeak;   // (let go past the top: held on, the light)
    check('A held rises 3 m', Math.abs(held - 3) < 0.08, held);
    await until((r) => r.grounded);
    const y0 = (await read()).yaw; await setPad([0, 0, 1, 0]); await sleep(500); await setPad([0, 0, 0, 0]); const y1 = (await read()).yaw;
    check('the right stick turns the eye right', y1 < y0 - 0.3, [y0, y1]);
    await setPad([1, 0, 0, 0], [1]); await until((r) => r.dashing, 3000); await setPad([1, 0, 0, 0]); await sleep(400); await setPad([0, 0, 0, 0]);
    await page.locator('#game-controls').click(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 }); await sleep(500);
    out.padLine = await page.evaluate(() => document.getElementById('game-pad-line')?.textContent);
    // a controller box takes the next controller button
    await page.locator('#game-menu .game-key[data-act="walk"][data-slot="pad"]').click(); await sleep(200); await setPad([0, 0, 0, 0], [5]); await sleep(400); await setPad([0, 0, 0, 0]); await sleep(200);
    out.padBind = await page.evaluate(() => document.querySelector('#game-menu .game-key[data-act="walk"][data-slot="pad"]').textContent);
    check('a controller box takes a controller button', /R1|RB|5/i.test(out.padBind), out.padBind);
    out.scroller = await page.evaluate(() => { const els = [document.querySelector('#game-menu .sheet'), document.getElementById('game-menu-body'), document.getElementById('game-menu')]; const e = els.find((x) => x && x.scrollHeight > x.clientHeight + 4); if (e) e.scrollTop = 99999; return e ? (e.id || e.className) + ' ' + e.scrollHeight + '/' + e.clientHeight : 'none scrolls'; }); await sleep(300); await shot('02-menu-foot');
  }

  if (scene === 'phone') {
    out.phone = await page.evaluate(() => { const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      return { touchShown: !document.querySelector('.game-touch').hidden, jump: r('#game-t-jump'), dash: r('#game-t-dash'), bar: r('.game-bar'), chat: r('#chat'), hint: r('.game-hint'), hole: [getComputedStyle(document.body).getPropertyValue('--hole-t'), getComputedStyle(document.body).getPropertyValue('--hole-b')] }; });
    await shot('01-stand');
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
    // a thumb on the left: pushed up, the body goes forward
    await touch('touchStart', [[90, 520, 1]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[90, 520 - i * 9, 1]]); await sleep(20); }
    const run = await until((r) => speed(r) > 5.2, 6000); check('a thumb pushed up runs forward', speed(run) > 5.2 && run.v[2] < 0, run);
    await sleep(500 * slow); await shot('02-run'); out.framesRun = await frames();
    // a second finger on the jump button while the thumb holds
    const jb = out.phone.jump; await touch('touchStart', [[90, 448, 1], [(jb[0] + jb[2]) / 2, (jb[1] + jb[3]) / 2, 2]]); const held = await peak(1900);
    await touch('touchEnd', [[90, 448, 1]]); await touch('touchEnd', []);
    check('the jump button held rises 3 m', Math.abs(held - 3) < 0.08, held);
    await until((r) => r.grounded && speed(r) < 0.1, 8000);
    // a finger on the right half looks
    const y0 = (await read()).yaw; await touch('touchStart', [[300, 290, 3]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[300 - i * 12, 290, 3]]); await sleep(20); } await touch('touchEnd', []);
    await sleep(200); const y1 = (await read()).yaw; check('a finger on the right turns the eye', Math.abs(y1 - y0) > 0.2, [y0, y1]);
    out.phoneDevice = (await read()).device; out.phoneHint = await hintText();
    await page.locator('#game-controls').tap(); await page.waitForFunction(() => !document.getElementById('game-menu').hidden, null, { timeout: 5000 }); await sleep(600); await shot('03-menu'); out.framesMenu = await frames();
    out.scroller = await page.evaluate(() => { const els = [document.querySelector('#game-menu .sheet'), document.getElementById('game-menu-body'), document.getElementById('game-menu')]; const e = els.find((x) => x && x.scrollHeight > x.clientHeight + 4); if (e) e.scrollTop = 99999; return e ? (e.id || e.className) + ' ' + e.scrollHeight + '/' + e.clientHeight : 'none scrolls'; }); await sleep(300); await shot('03b-menu-foot');
    out.menuBox = await page.evaluate(() => { const b = document.querySelector('#game-menu .sheet').getBoundingClientRect(); const k = document.querySelector('#game-menu .game-key').getBoundingClientRect(); return { sheet: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], key: [Math.round(k.width), Math.round(k.height)], wide: document.documentElement.scrollWidth }; });
    await page.locator('#game-menu-close').tap(); await sleep(400);
    await page.locator('#game-mode').tap(); await sleep(400); out.creative = await page.evaluate(() => ({ mode: window.Y3K.game.read().mode, sinkShown: !document.getElementById('game-t-sink').hidden, hint: document.querySelector('.game-hint').textContent }));
    await shot('04-creative'); out.framesAfter = await frames();
  }

  if (scene === 'fine') {
    // Colin, 15 Nov 2026: "is the pixelation necessary?" The void had taken its measure from the room's tier, which
    // begins in the middle and only ever steps down. Here the room is made to remember that it stepped down (the
    // init script above): the void is drawn with the screen's own pixels all the same, its edges smoothed.
    const top = Math.min(dpr, 2);
    const glass = (pg) => pg.evaluate(() => { const p = window.Y3K.gfx.profile(), c = document.querySelector('.game-root canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
      return { tier: p.tier, manual: p.manual, wide: c.clientWidth, smoothed: gl.getContextAttributes().antialias, samples: gl.getParameter(gl.SAMPLES), fine: window.Y3K.game.read().fine }; });
    // what the canvas holds, read in a frame once the game has drawn it: of a hundred points across it, how many are lit, and how many shades
    const picture = (pg) => pg.evaluate(() => new Promise((res) => requestAnimationFrame(() => {
      const c = document.querySelector('.game-root canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), px = new Uint8Array(4), shades = new Set(); let lit = 0;
      for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { gl.readPixels(Math.floor((i + 0.5) * c.width / 10), Math.floor((j + 0.5) * c.height / 10), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px[0] + px[1] + px[2] > 12) lit += 1; shades.add((px[0] >> 3) + ' ' + (px[1] >> 3) + ' ' + (px[2] >> 3)); }
      res({ lit, shades: shades.size });
    })));
    const whole = (g) => !!g.fine && Math.abs(g.fine.px[0] / g.wide - g.fine.ratio) < 0.01;      // the canvas has the pixels its step says
    const first = await glass(page); out.first = first;
    check('the room begins on the tier it remembers, and that is its own guess', ['low', 'smooth'].includes(first.tier) && first.manual === false, [first.tier, first.manual]);
    check('the void is drawn with the screen\'s own pixels all the same', whole(first) && first.fine.ratio <= top + 1e-9 && (!gpu || (first.fine.ratio === top && first.fine.level === 0 && !first.fine.plain)), first.fine);
    check('its edges are smoothed', first.smoothed === true && first.samples >= 2, [first.smoothed, first.samples]);
    await shot('1-opened');
    if (gpu) {
      out.frames = await frames(3000);
      check('at that, the frames are not long', out.frames.median < 21, out.frames);
      // The page is made slow until its frames are long (its processor held back over Chromium's own protocol): its
      // own work is the cause, and fewer pixels would buy nothing. They are tried, briefly, and given back; the
      // picture is not left turned down, and its stuff is not made plain.
      const cdp = await ctx.newCDPSession(page); out.throttle = [];
      for (const rate of [20, 60, 180]) { await cdp.send('Emulation.setCPUThrottlingRate', { rate }); const f = await frames(2500); out.throttle.push({ rate, ...f }); if (f.median > 30) break; }
      const tried = await until((r) => r.fine.trials >= 1 && !r.fine.trying, 60000);
      await sleep(1000);
      const busy = await read(); out.busy = busy.fine;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      check('a page slow with its own work: fewer pixels tried, given back, nothing made plain', tried.fine.trials >= 1 && busy.fine.level === 0 && !busy.fine.plain, busy.fine);
      await sleep(2500); out.framesAfter = await frames(3000);
      check('…and with the page itself again, the frames are good, and the picture as fine as it began', out.framesAfter.median < 21 && (await read()).fine.level === 0, out.framesAfter);
      await shot('2-kept-sharp');
      // A browser that holds its pages to thirty a second (saving power), imitated: the page's frames are run every
      // other turn of the screen. A first rule turned the void down here for nothing and never back up (16 Nov 2026).
      const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
      await ctx3.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window), waiting = []; let turn = 0;
        const pump = (now) => { raf(pump); turn += 1; if (turn % 2) return; for (const cb of waiting.splice(0)) cb(now); };
        window.requestAnimationFrame = (cb) => { waiting.push(cb); return waiting.length; };
        window.cancelAnimationFrame = () => {};
        raf(pump);
      });
      const page3 = await ctx3.newPage(); listen(page3);
      await arrive(page3);
      const read3 = () => page3.evaluate(() => window.Y3K?.game?.read?.() || null);
      const t0 = Date.now(); let r3 = await read3();
      while (Date.now() - t0 < 45000 && !(r3 && r3.fine.trials >= 1 && !r3.fine.trying)) { await sleep(250); r3 = await read3(); }
      await sleep(1000); r3 = await read3(); out.held = r3.fine;
      check('held to thirty a second: fewer pixels tried and given back; the picture is not left turned down', r3.fine.trials >= 1 && r3.fine.level === 0 && !r3.fine.plain && r3.fine.mean > 25, r3.fine);
      await page3.screenshot({ path: join(SHOTS, 'fine-3-held-to-thirty.png') });
      await ctx3.close();
    } else {
      // software drawing: the drawing is the cause. Down to its last step, the canvas with it, and then plain
      const low = await until((r) => r.fine.level === r.fine.steps - 1, 120000);
      const g1 = await glass(page); out.turnedDown = g1;
      check('a drawing that is the cause is turned down to its last step, and the canvas with it', low.fine.level === low.fine.steps - 1 && low.fine.steps > 1 && whole(g1) && g1.fine.ratio < first.fine.ratio + 1e-9, [low.fine, g1.fine]);
      await shot('2-turned-down');
      const pl = await until((r) => r.fine.plain, 120000);
      check('at the bottom its stuff is made plain', pl.fine.plain, pl.fine);
      await sleep(4000); await shot('3-plain'); out.picturePlain = await picture(page);
      check('made plain, it is still drawn', out.picturePlain.lit > 50 && out.picturePlain.shades > 5, out.picturePlain);
    }
    // a person's own choice of a lighter page is kept (?gfx=low, for one load): fewer pixels a point, plain
    // stuff, and the edges smoothed as ever
    await ctx.close();
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
    const page2 = await ctx2.newPage(); listen(page2);
    await arrive(page2, '/?gfx=low'); await sleep(2500 * slow);
    const own = await glass(page2); out.chosen = own;
    check('a person\'s own choice of a lighter page is kept', own.manual === true && own.tier === 'low' && own.fine.plain === true && whole(own) && (gpu ? own.fine.ratio === Math.min(dpr, 1.25) : own.fine.ratio <= 1.25 + 1e-9) && own.smoothed === true, own);
    await page2.screenshot({ path: join(SHOTS, 'fine-4-chosen.png') });
    out.pictureChosen = await picture(page2);
    check('chosen so, it is drawn', out.pictureChosen.lit > 50 && out.pictureChosen.shades > 5, out.pictureChosen);
  }

  if (scene === 'bodies') {
    // Colin, 13 Nov 2026: "5 different types of customizable characters ... all should have 5 different types of
    // customization, with 5 subset levels"
    const { KINDS, freshLook } = await import(pathToFileURL(join(ROOT, 'src', 'game', 'kinds.js')).href);
    const press = (sel) => (phone ? page.locator(sel).tap() : page.locator(sel).click());
    const sheet = () => page.evaluate(() => {
      const s = document.getElementById('game-body'), b = s.querySelector('.sheet').getBoundingClientRect(), bar = document.querySelector('.game-bar').getBoundingClientRect();
      return { open: !s.hidden, inside: s.contains(document.activeElement), kinds: s.querySelectorAll('.body-kind').length, rows: s.querySelectorAll('#game-body-rows .body-row').length,
        opts: s.querySelectorAll('.body-opt[data-choice]').length, starts: s.querySelectorAll('.body-start').length, tabs: s.querySelectorAll('.body-tab').length, on: [...s.querySelectorAll('.body-opt[data-choice].on')].map((x) => x.dataset.option), box: [b.left, b.top, b.right, b.bottom].map(Math.round), bar: Math.round(bar.bottom),
        size: [innerWidth, innerHeight], pictures: [...s.querySelectorAll('.body-kind img')].filter((i) => i.complete && i.naturalWidth > 0).length,
        cut: [...s.querySelectorAll('.body-opt span, .body-kind span, .body-tab span')].filter((x) => x.scrollWidth > x.parentElement.clientWidth).map((x) => x.textContent) };
    });
    // the sheet's rows scrolled to their end: is its X still on the sheet, and is it what a finger there would press?
    const wayOut = () => page.evaluate(() => {
      const s = document.querySelector('#game-body .sheet'), body = document.getElementById('game-body-body'); s.scrollTop = s.scrollHeight; body.scrollTop = body.scrollHeight;
      const b = s.getBoundingClientRect(), x = document.getElementById('game-body-close').getBoundingClientRect(), at = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
      return { on: x.top >= b.top - 1 && x.bottom <= b.bottom + 1 && x.width > 0, pressed: !!at?.closest('#game-body-close'), x: [x.left, x.top, x.right, x.bottom].map(Math.round), box: [b.left, b.top, b.right, b.bottom].map(Math.round), scrolled: Math.round(Math.max(s.scrollTop, body.scrollTop)) };
    });
    await shot('01-as-it-came');
    await press('#game-body-open'); await page.waitForFunction(() => !document.getElementById('game-body').hidden, null, { timeout: 5000 }); await sleep(1400 * slow);
    const first = await sheet(), r0 = await read();
    out.sheet = first;
    const H = KINDS[0], G0 = H.groups[0].rows.map((id) => H.choices.find((c) => c.id === id));
    check('the body sheet opens with five kinds, six people to begin from, five words along the top and the rows of the first, one of each on', first.open && first.kinds === 5 && first.starts === 6 && first.tabs === 5 && first.rows === G0.length && first.opts === G0.reduce((n, c) => n + c.options.length, 0) && first.on.length === G0.length, first);
    check('the five pictures arrived', first.pictures === 5, first.pictures);
    check('no name in the sheet is cut', first.cut.length === 0, first.cut);
    check('the focus goes into the sheet', first.inside, first.inside);
    check('the game is posing, and the body is the human as it came', r0.posing && r0.kind === 'human' && JSON.stringify(r0.look) === JSON.stringify(freshLook('human')), r0);
    // the body stands in what the sheet leaves: beside it on a desk, over it on a phone, and under the bar
    const clear = (r) => (phone ? r.seen[1] < first.box[1] - 40 : r.seen[0] < first.box[0] - 60) && r.seen[1] > first.bar && r.seen[0] > 30 && r.seen[0] < first.size[0] - 30;
    check('the body stands clear of the sheet', clear(r0), [r0.seen, first.box, first.bar]);
    const turnTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    check('the body has turned to face the eye', turnTo(r0.facing, r0.yaw) < 0.15, [r0.facing, r0.yaw]);
    await shot('02-human');
    // each kind is worn, and each of its options is put on once
    for (const k of KINDS) {
      await press(`.body-kind[data-kind="${k.id}"]`); await sleep(900 * slow);
      const r = await read(); check(`the ${k.id} is worn`, r.kind === k.id, r.kind);
      check(`the ${k.id} stands clear of the sheet`, clear(r), r.seen);
      if (k.id !== 'human') await shot(`02-${k.id}`);
      const missed = [];
      for (const s of Object.keys(k.starts || {})) { await press(`[data-start="${s}"]`); await sleep(500 * slow); const g = await read(); if (JSON.stringify(g.look) !== JSON.stringify(k.starts[s])) missed.push('start:' + s); }
      for (const c of k.choices) for (const o of c.options) {
        const g0 = k.groups?.find((g) => g.rows.includes(c.id)); if (g0 && o === c.options[0]) { await press(`.body-tab[data-tab="${g0.id}"]`); await sleep(900 * slow); await shot(`02-${k.id}-${g0.id}-${c.id}`); }
        await press(`.body-opt[data-choice="${c.id}"][data-option="${o}"]`); await sleep(140 * slow);
        const g = await read(); if (g.kind !== k.id || g.look[c.id] !== o) missed.push(c.id + ':' + o);
      }
      check(`every option of the ${k.id} is put on`, missed.length === 0, missed);
      const cut = (await sheet()).cut; check(`no name of the ${k.id}'s is cut`, cut.length === 0, cut);
      const way = await wayOut(); check(`the ${k.id}'s sheet keeps its way out in reach, its rows scrolled to their end`, way.on && way.pressed, way); out.sheet.scrolled = Math.max(out.sheet.scrolled || 0, way.scrolled);
      await sleep(700 * slow); await shot(`03-${k.id}-last`);
    }
    // the keys: along a row by the arrows, choosing as they go; then the two buttons under the rows
    if (!phone) {
      const c = KINDS.at(-1).choices[0];
      await page.locator(`.body-opt[data-choice="${c.id}"][data-option="${c.options.at(-1)}"]`).focus();
      await key.press('ArrowRight'); await sleep(200 * slow);
      const a1 = await read(), f1 = await page.evaluate(() => document.activeElement?.dataset?.option || '');
      check('an arrow key goes round the row and chooses', a1.look[c.id] === c.options[0] && f1 === c.options[0], [a1.look[c.id], f1]);
      await key.press('ArrowLeft'); await sleep(200 * slow);
      check('and back', (await read()).look[c.id] === c.options.at(-1), (await read()).look[c.id]);
    }
    const before = await read();
    await press('#game-body-left'); await sleep(900 * slow);
    const after = await read(); check('the turn button turns the body an eighth of the way round', Math.abs(turnTo(after.facing, before.facing) - Math.PI / 4) < 0.12, [before.facing, after.facing]);
    await shot('04-turned');
    await press('#game-body-fresh'); await sleep(500 * slow);
    const fresh = await read(); check('as it came: the first of each', JSON.stringify(fresh.look) === JSON.stringify(freshLook(fresh.kind)), fresh.look);
    // closed by Escape (a thumb presses the X): the game goes on, with the body that was chosen, and it is kept
    if (phone) await press('#game-body-close'); else await key.press('Escape');
    await page.waitForFunction(() => document.getElementById('game-body').hidden, null, { timeout: 5000 }); await sleep(900 * slow);
    const shut = await read(), kept = await page.evaluate(() => JSON.parse(localStorage.getItem('y3k.game.state') || 'null'));
    check('the sheet closes and the game goes on', !shut.posing && shut.kind === KINDS.at(-1).id, shut);
    check('the body is kept for the next visit', kept?.kind === KINDS.at(-1).id && Object.keys(kept.looks || {}).length === 5, kept);
    if (!phone) check('the focus goes home to the canvas', (await page.evaluate(() => document.activeElement?.tagName)) === 'CANVAS', await page.evaluate(() => document.activeElement?.tagName));
    // each kind walks (a thumb's stick is the phone scene's; here the sheet is what is looked at)
    if (!phone) {
      out.frames = {};
      for (const k of [...KINDS].reverse()) {
        if (k.id !== KINDS.at(-1).id) {
          await press('#game-body-open'); await page.waitForFunction(() => !document.getElementById('game-body').hidden, null, { timeout: 5000 });
          await press(`.body-kind[data-kind="${k.id}"]`); await sleep(300 * slow); await key.press('Escape');
          await page.waitForFunction(() => document.getElementById('game-body').hidden, null, { timeout: 5000 }); await sleep(600 * slow);
        }
        await key.down('KeyW'); const run = await until((r) => speed(r) > 5.2, 8000); await sleep(900 * slow);
        check(`the ${k.id} runs`, run.kind === k.id && speed(run) > 5.2, [run.kind, speed(run)]);
        out.frames[k.id] = await frames(1500); await shot(`05-${k.id}-run`);
        await key.down('Space'); await sleep(260); await key.up('Space'); await sleep(250); await shot(`06-${k.id}-jump`);
        await key.up('KeyW'); await until((r) => r.grounded && speed(r) < 0.1, 8000);
      }
    }
  }
} catch (e) { out.errors.push('script: ' + String(e?.message || e).split('\n').slice(0, 5).join(' ').slice(0, 300)); }
clearTimeout(dog);
await end(out.errors.length ? 1 : 0);
