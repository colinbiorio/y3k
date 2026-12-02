#!/usr/bin/env node
// THE INTRO, IN CHROMIUM (src/intro.js; Colin, 1 Dec 2026: "don't display the screen until unimat glyphs are ready
// to be displayed"). Boots the site on temp data, makes an account, and watches what a signed-in arrival sees:
//   - signing in through the card: the intro's black rises over the card before anything of the room changes, and
//     at the moment it opens no glyph on screen is a plain stand-in or an undrawn canvas, and kode's laptop is shown
//     and poured with the rest; it opens because all of that was ready, not at its ceiling; afterwards it is gone;
//   - a reload (the remembered door): the black and the ring are in the first paint, the card is never seen, and the
//     same holds at the moment it opens;
//   - less motion: the same gate, quickly;
//   - a guest on a browser someone has signed in on: the first paint's ring fades with the curtain onto the card;
//     a guest who walks in meets no intro at all.
//
//   node scripts/intro-smoke.mjs [--shots <dir>] [--size 1440x900]
//   (PW_CORE=<a folder holding playwright-core> where playwright is not installed: then, on a Mac, the full
//   Chromium in this computer's cache on its GPU, so the liquid's timing is a real one; SMOKE_SLOW=<n> makes every
//   wait n times as long, where several runs share a machine)
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir, homedir, platform } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const shots = argv.includes('--shots') ? argv[argv.indexOf('--shots') + 1] : null;
const [W, H] = (argv.includes('--size') ? argv[argv.indexOf('--size') + 1] : '1440x900').split('x').map(Number);
const SLOW = Math.max(1, Number(process.env.SMOKE_SLOW) || 1);
const T = (ms) => Math.round(ms * SLOW);
let failures = 0;
const check = (name, cond, detail = '') => { console.log(`${cond ? '  ✓' : '  ✗'} ${name}${!cond && detail ? ` — ${detail}` : ''}`); if (!cond) failures++; };

async function loadPlaywright() {
  try { return { pw: await import('playwright'), gpu: false }; } catch { /* not local */ }
  try {
    const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return { pw: await import(pathToFileURL(join(g, 'playwright', 'index.mjs')).href), gpu: false };
  } catch { /* not global */ }
  if (!process.env.PW_CORE) throw new Error('no playwright: npm i -g playwright, or PW_CORE=<a folder holding playwright-core>');
  const pw = createRequire(join(process.env.PW_CORE, 'x.js'))('playwright-core');
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const full = existsSync(cache) && readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
  const gpuExe = full && join(cache, full, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing');
  if (platform() === 'darwin' && gpuExe && existsSync(gpuExe)) return { pw, exe: gpuExe, gpu: true };
  const shell = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
  const exe = shell ? join(cache, shell, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell') : null;
  return { pw, exe: exe && existsSync(exe) ? exe : null, gpu: false };
}
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });

// What is on screen at the intro's moments, recorded by the page itself (installed at document start).
const WATCH = () => {
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const blank = (c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] > 8) return false; return true; } catch { return null; } };
  const look = () => {
    const glyphs = [...document.querySelectorAll('.nav-btn, .chat-btn, #portal-mark, #life-mark')].filter(shown)
      .map((g) => [g.id || g.className, g.querySelector(':scope > canvas.mercury-blob')]).filter(([, c]) => c);
    const code = document.getElementById('nav-code');
    const intro = document.getElementById('intro');
    return {
      t: Math.round(performance.now()),
      standIns: [...document.querySelectorAll('.mercury > svg[style*="position: absolute"], .mercury > svg[style*="position:absolute"]')].filter(shown).length,
      blank: glyphs.filter(([, c]) => blank(c)).map(([n]) => n),
      glyphs: glyphs.length,
      code: code ? { hidden: code.hidden, drawn: code.querySelector('canvas.mercury-blob') ? !blank(code.querySelector('canvas.mercury-blob')) : false } : null,
      introShown: intro ? getComputedStyle(intro).visibility === 'visible' && !intro.hidden : false,
    };
  };
  const seen = window.__introSeen = { flare: false };
  document.addEventListener('DOMContentLoaded', () => { seen.firstPaint = { been: document.documentElement.dataset.been || null, ...look(), entering: document.body.classList.contains('entering') }; });
  new MutationObserver(() => {
    const c = document.body?.classList;
    if (!c) return;
    if (c.contains('intro') && !seen.on) seen.on = Math.round(performance.now());
    if (!c.contains('gated') && !seen.ungated && document.readyState !== 'loading') seen.ungated = { t: Math.round(performance.now()), intro: c.contains('intro') };
    if (c.contains('intro-out') && !seen.out) seen.out = look();
    if (seen.out && !c.contains('intro') && !seen.gone) seen.gone = { ...look(), hidden: document.getElementById('intro')?.hidden === true };
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
};

const tmp = mkdtempSync(join(tmpdir(), 'y3k-intro-smoke-'));
mkdirSync(join(tmp, 'data'));
const port = Number(process.env.PORT) || await freePort();
const SITE = `http://localhost:${port}`;
// never the y3kode this may be running under: its relay and its handed-over sign-in are left out of the site's env
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore',
  env: { ...process.env, PORT: String(port), DATA_DIR: join(tmp, 'data'), FOUNDER_PASSWORD: 'intro-' + Math.random().toString(36).slice(2), CODE_ROLLOUT: 'all',
    ANTHROPIC_API_KEY: '', RENDER: '', Y3K_CODE_RELAY: '', Y3K_CODE_HANDED_OVER: '' } });
let browser = null;
const stop = async () => { await browser?.close().catch(() => {}); server.kill('SIGTERM'); rmSync(tmp, { recursive: true, force: true }); };
const deadline = setTimeout(async () => { console.log('  ✗ the smoke ran out of time'); await stop(); process.exit(2); }, T(240000));
deadline.unref();

try {
  for (let i = 0; i < 300; i++) { try { if ((await fetch(`${SITE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
  const who = 'intro' + Math.random().toString(36).slice(2, 7);
  const ACCOUNT = { email: `${who}@example.com`, password: 'a-long-password-' + who };
  const made = await fetch(`${SITE}/api/auth/signup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...ACCOUNT, username: who, age17: true, terms: true }) });
  check('an account to sign in with', made.ok, String(made.status));

  const { pw, exe, gpu } = await loadPlaywright();
  browser = await pw.chromium.launch({ ...(exe ? { executablePath: exe } : {}), headless: !gpu,
    args: gpu ? ['--headless=new', '--use-angle=metal', '--ignore-gpu-blocklist'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  console.log(`(${gpu ? 'on the GPU' : 'on swiftshader: the liquid is slow here, and its ceiling may be what opens the intro'})`);
  const context = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...opts });
    await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => {
      const m = /^https:\/\/unpkg\.com\/three@0\.160\.0\/(.+)$/.exec(route.request().url());
      const local = m && join(tmpdir(), 'y3k-smoke-three-0.160.0', 'package', m[1].split('?')[0]);
      return local && existsSync(local) ? route.fulfill({ path: local, contentType: 'application/javascript' }) : route.abort();
    });
    await ctx.route(/^http:\/\/127\.0\.0\.1:478(2\d|30)\//, (r) => r.abort());   // never a real y3kode
    await ctx.addInitScript(WATCH);
    const page = await ctx.newPage();
    page.setDefaultTimeout(T(60000));
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    return { ctx, page, errors };
  };
  const seen = (page) => page.evaluate(() => ({ ...window.__introSeen, report: window.__intro || null }));
  const gate = (label, s, { code = true } = {}) => {
    check(`${label}: the intro played`, !!s.on, JSON.stringify(s).slice(0, 200));
    check(`${label}: it opened because the room was ready, not at its ceiling`, s.report?.why === 'ready', String(s.report?.why) + (gpu ? '' : ' (swiftshader)'));
    check(`${label}: at its opening no glyph was a plain stand-in`, s.out?.standIns === 0, String(s.out?.standIns));
    check(`${label}: ...and every glyph on screen had drawn itself in the liquid`, s.out && s.out.glyphs > 10 && s.out.blank.length === 0, JSON.stringify(s.out?.blank) + ' of ' + s.out?.glyphs);
    if (code) check(`${label}: ...kode's laptop with them, shown and poured`, s.out?.code && !s.out.code.hidden && s.out.code.drawn, JSON.stringify(s.out?.code));
    check(`${label}: afterwards the intro is out of the page`, s.gone?.hidden === true, JSON.stringify(s.gone));
  };

  // 1. SIGNING IN THROUGH THE CARD
  console.log('signing in through the card:');
  const a = await context();
  await a.page.goto(SITE, { waitUntil: 'domcontentloaded' });
  await a.page.waitForSelector('#login-email', { state: 'visible' });
  if (await a.page.getAttribute('#login-form', 'data-mode') === 'signup') await a.page.click('#login-toggle');
  await a.page.fill('#login-email', ACCOUNT.email);
  await a.page.fill('#login-pass', ACCOUNT.password);
  await a.page.keyboard.press('Enter');
  await a.page.waitForFunction(() => window.__introSeen?.gone, null, { timeout: T(30000) });
  const s1 = await seen(a.page);
  gate('sign-in', s1);
  check('sign-in: the room was un-gated only behind the risen black', s1.ungated?.intro === true && s1.ungated.t - s1.on >= 300, JSON.stringify({ on: s1.on, ungated: s1.ungated }));
  if (shots) { mkdirSync(shots, { recursive: true }); await a.page.screenshot({ path: join(shots, 'intro-after-sign-in.png') }); }

  // 2. A RELOAD: THE REMEMBERED DOOR
  console.log('a reload, signed in:');
  await a.page.reload({ waitUntil: 'commit' });
  await a.page.waitForFunction(() => window.__introSeen?.gone, null, { timeout: T(30000) });
  const s2 = await seen(a.page);
  check('reload: the first paint knows this browser (html[data-been]) and shows the intro over the curtain', s2.firstPaint?.been === '1' && s2.firstPaint.introShown && s2.firstPaint.entering, JSON.stringify(s2.firstPaint));
  gate('reload', s2);
  check('reload: the room was un-gated only under the intro', s2.ungated?.intro === true, JSON.stringify(s2.ungated));
  check('no page errors', a.errors.length === 0, a.errors.join(' | ').slice(0, 300));
  await a.ctx.close();

  // 3. LESS MOTION
  console.log('less motion:');
  const b = await context({ reducedMotion: 'reduce' });
  await b.page.goto(SITE, { waitUntil: 'domcontentloaded' });
  await b.page.waitForSelector('#login-email', { state: 'visible' });
  if (await b.page.getAttribute('#login-form', 'data-mode') === 'signup') await b.page.click('#login-toggle');
  await b.page.fill('#login-email', ACCOUNT.email);
  await b.page.fill('#login-pass', ACCOUNT.password);
  await b.page.keyboard.press('Enter');
  await b.page.waitForFunction(() => window.__introSeen?.gone, null, { timeout: T(30000) });
  await b.page.reload({ waitUntil: 'commit' });
  await b.page.waitForFunction(() => window.__introSeen?.gone, null, { timeout: T(30000) });
  const s3 = await seen(b.page);
  gate('less motion', s3);
  check('less motion: the mark is simply there (nothing waits for frames to form it)', s3.report?.quiet === null, String(s3.report?.quiet));

  // 4. A GUEST ON A BROWSER SOMEONE HAS SIGNED IN ON, AND A GUEST WHO WALKS IN
  console.log('a guest:');
  await b.ctx.clearCookies();
  await b.page.reload({ waitUntil: 'commit' });
  await b.page.waitForSelector('#login-email', { state: 'visible' });
  await b.page.waitForFunction(() => window.__introSeen?.firstPaint, null, { timeout: T(15000) });   // the card can be laid out before then
  const g1 = await seen(b.page);
  check('a signed-out browser that has been here: the first paint\'s ring was shown', g1.firstPaint?.been === '1' && g1.firstPaint.introShown, JSON.stringify(g1).slice(0, 400));
  await b.page.waitForFunction(() => document.getElementById('intro')?.hidden === true, null, { timeout: T(5000) }).catch(() => {});
  check('...and it left with the curtain: the card is not under it', await b.page.evaluate(() => document.getElementById('intro').hidden === true));
  await b.page.click('#login-skip');
  await b.page.waitForFunction(() => document.body.classList.contains('in-home'), null, { timeout: T(15000) });
  await b.page.waitForTimeout(T(1500));
  const g2 = await seen(b.page);
  check('a guest who walks in meets no intro', !g2.on, JSON.stringify(g2.on));
  await b.ctx.close();
} catch (err) {
  console.log('  ✗ ' + (err?.message || err));
  failures++;
} finally {
  await stop();
}
console.log(failures ? `\n${failures} failed.` : '\nall passed.');
process.exit(failures ? 1 : 0);
