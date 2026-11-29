#!/usr/bin/env node
// KODE'S MODEL PICKER, in a real browser (Colin, 29 Nov 2026: "when any model
// is selected, the first click on the model dropdown should only list the top
// model tiers -- a second click or 'more models' option lists a longer,
// scrollable list of all offered models from your provider"). The site (a
// throwaway server, an ordinary account), the engine in this process with the
// stand-in `claude` offering the list a real Claude Code 2.1.312 offered on 12
// Nov 2026 (FAKE_CLAUDE_MODELS), and Chromium paired with it, at a laptop's
// size and then a phone's. It checks, and shows (--shots):
//   the first click: the newest Fable, Opus, Sonnet and Haiku, and "More models"
//   "More models", and a second click: every model, by family, scrollable
//   an older model chosen is marked, and stays on the first click
//   the keyboard: ArrowDown opens it, the arrows reach "More models", Enter opens
//   the whole list, Enter picks, Escape closes
//   a phone: the same two lists, inside the screen
//
//   node scripts/kode-picker-smoke.mjs [--shots <dir>]
//   (SMOKE_SLOW=<n> makes every wait n times as long; PW_CORE=<folder> finds a playwright-core there)
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp } from '../y3k-code/http.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const shots = argv.includes('--shots') ? argv[argv.indexOf('--shots') + 1] : null;
const SLOW = Math.max(1, Number(process.env.SMOKE_SLOW) || 1);
const T = (ms) => ms * SLOW;
let failures = 0;
const check = (name, cond, detail = '') => { console.log(`${cond ? '  ✓' : '  ✗'} ${name}${!cond && detail ? ` — ${detail}` : ''}`); if (!cond) failures++; };

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* not local */ }
  try {
    const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return await import(pathToFileURL(join(g, 'playwright', 'index.mjs')).href);
  } catch { /* not global */ }
  if (!process.env.PW_CORE) throw new Error('no playwright: npm i -g playwright, or PW_CORE=<a folder holding playwright-core>');
  const pw = createRequire(join(process.env.PW_CORE, 'x.js'))('playwright-core');
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const hit = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
  const exe = hit && join(cache, hit, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
  if (exe && existsSync(exe)) { const launch = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = (o = {}) => launch({ executablePath: exe, ...o }); }
  return pw;
}
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const { chromium } = await loadPlaywright();

// What Claude Code 2.1.312 answered `initialize` with on 12 Nov 2026 (test/models.test.mjs HEARD), in its own shape.
const OFFERED = [
  ['default', 'Default (recommended)', 'Fable 5.1', 'claude-fable-5-1'], ['opus', 'Opus 5.5', 'For complex work and everyday tasks', 'claude-opus-5-5'],
  ['claude-fable-5-2', 'Fable 5.2', 'For your toughest challenges', 'claude-fable-5-2'], ['sonnet', 'Sonnet 5.5', 'Most efficient for simpler tasks', 'claude-sonnet-5-5'],
  ['haiku', 'Haiku 5.5', 'Fastest for quick answers', 'claude-haiku-5-5'], ['fable[1m]', 'Fable 5.1', 'Most capable for your hardest and longest-running tasks', 'claude-fable-5-1'],
  ['claude-haiku-4-5-20251001', 'Haiku 4.5', 'Fastest for quick answers', 'claude-haiku-4-5-20251001'], ['claude-sonnet-5', 'Sonnet 5', 'Efficient for routine tasks', 'claude-sonnet-5'],
  ['claude-opus-5', 'Opus 5', 'Best for everyday, complex tasks', 'claude-opus-5'], ['claude-fable-5', 'Fable 5', 'Most capable for your hardest and longest-running tasks', 'claude-fable-5'],
  ['claude-opus-4-8', 'Opus 4.8', 'Best for everyday, complex tasks', 'claude-opus-4-8'], ['claude-opus-4-7', 'Opus 4.7', 'Best for everyday, complex tasks', 'claude-opus-4-7'],
  ['claude-opus-4-6', 'Opus 4.6', 'Best for everyday, complex tasks', 'claude-opus-4-6'], ['claude-sonnet-4-6', 'Sonnet 4.6', 'Efficient for routine tasks', 'claude-sonnet-4-6'],
].map(([value, displayName, description, resolvedModel]) => ({ value, displayName, description, resolvedModel, supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'] }));

const tmp = mkdtempSync(join(tmpdir(), 'y3k-picker-smoke-'));
const repo = realpathSync(mkdtempSync(join(homedir(), 'y3k-picker-smoke-repo-')));
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
execSync('git init -q && git -c user.email=s@s -c user.name=s add . && git -c user.email=s@s -c user.name=s commit -qm first', { cwd: repo });
mkdirSync(join(tmp, 'data'));
const sitePort = Number(process.env.PORT) || await freePort();
const SITE = `http://localhost:${sitePort}`;
const server = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, PORT: String(sitePort), DATA_DIR: join(tmp, 'data'), FOUNDER_PASSWORD: 'picker-smoke-' + Math.random().toString(36).slice(2),
    CODE_ROLLOUT: 'all', ANTHROPIC_API_KEY: '', FAKE_BRAIN_SCRIPT: 'handoff', RENDER: '' },
});
server.stdout.on('data', () => {});
server.stderr.on('data', () => {});
let browser = null, engine = null, current = null;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${SITE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
  const who = 'pick' + Math.random().toString(36).slice(2, 7);
  const ACCOUNT = { email: `${who}@example.com`, password: 'a-long-password-' + who };
  const made = await fetch(`${SITE}/api/auth/signup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...ACCOUNT, username: who, age17: true, terms: true }) });
  if (!made.ok) throw new Error('could not make an account: ' + made.status);
  const ME = (await made.json()).user.id;

  const store = createStore(join(tmp, 'engine'));
  store.setConfig({ signIn: true });
  store.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: repo.split('/').pop(), isGit: true });
  engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(tmp, 'fake.log'), CLAUDE_CONFIG_DIR: join(tmp, 'claude'), FAKE_CLAUDE_MODELS: JSON.stringify(OFFERED) },
    bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') }, door: () => null });
  const heard = [];
  const handle = engine.handle.bind(engine);
  engine.handle = (o, meta) => { heard.push(o); return handle(o, meta); };
  const pairing = createPairing({ load: store.tokens, save: store.setTokens });
  const http = createHttp({ engine, pairing, origins: [SITE] });
  const enginePort = await http.listen(0);
  const token = pairing.mint({ origin: SITE, agent: 'picker-smoke', preapproved: true });

  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

  // One device: signed in, kode open, a conversation begun. → page
  async function inRoom(view, name) {
    const ctx = await browser.newContext({ ...view, permissions: ['local-network-access'] }).catch(() => browser.newContext(view));
    await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
    // a y3kode of the person's own may be on one of its ten ports: never knocked on
    await ctx.route(/^http:\/\/127\.0\.0\.1:478(2\d|30)\//, (route) => route.abort());
    const page = await ctx.newPage();
    current = { page, name };
    page.setDefaultTimeout(T(30000));
    page.setDefaultNavigationTimeout(T(120000));
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push('pageerror: ' + e.message));
    await page.addInitScript(([port, tok, by]) => { if (window === window.top) localStorage.setItem('y3k-code:pair', JSON.stringify({ port, token: tok, by })); }, [enginePort, token, ME]);
    await page.goto(SITE);
    await page.waitForSelector('#login-email', { state: 'visible' });
    if (await page.getAttribute('#login-form', 'data-mode') === 'signup') await page.click('#login-toggle');
    await page.fill('#login-email', ACCOUNT.email);
    await page.fill('#login-pass', ACCOUNT.password);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.body.classList.contains('in-home'));
    await page.waitForSelector('#nav-code:not([hidden])', { state: 'attached' });   // (on a phone the rail is folded away)
    await page.evaluate(() => document.getElementById('nav-code').click());
    // the conversation the first device began is picked up by the second; the first begins one from the folder
    const first = await Promise.race([page.waitForSelector('.cv-folderrow').then(() => 'folders'), page.waitForSelector('#chat .cv-composer .cv-input, .cv-dock .cv-input').then(() => 'room')]);
    if (first === 'folders') {
      await page.click('.cv-folderrow');
      await page.click('.cv-modecard.m-ask', { timeout: T(15000) });
    }
    await page.waitForFunction(() => [...document.querySelectorAll('.gs-btn')].some((b) => /^Model, /.test(b.getAttribute('aria-label') || '')), null, { timeout: T(30000) });
    // the site's models join the menu a moment after it is first drawn
    await page.waitForTimeout(T(1500));
    page.shot = async (n) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}-${n}.png`) }); } };
    return page;
  }
  const modelBtn = '.code-root .cv-sel .gs-btn[aria-label^="Model, "]';
  const listNow = (page) => page.evaluate(() => {
    const pop = document.querySelector('.gs-pop');
    if (!pop) return null;
    const rows = [...pop.querySelectorAll('.gs-opt')].map((r) => (r.querySelector('.gs-label')?.textContent || r.textContent).trim());
    const groups = [...pop.querySelectorAll('.gs-group')].map((g) => g.getAttribute('aria-label'));
    const on = [...pop.querySelectorAll('.gs-opt.on')].map((r) => r.querySelector('.gs-label')?.textContent);
    const list = pop.querySelector('.gs-list'), r = pop.getBoundingClientRect();
    return { rows, groups, on, scrolls: list.scrollHeight > list.clientHeight + 2, box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], vw: innerWidth, vh: innerHeight };
  });

  // --- a laptop ---------------------------------------------------------------------------------
  console.log('\na laptop (1440x900):');
  let page = await inRoom({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, 'laptop');
  const label = await page.getAttribute(modelBtn, 'aria-label');
  console.log(`    the toolbar: ${label}`);
  await page.click(modelBtn);
  let l = await listNow(page);
  console.log(`    the first click: ${l?.rows.join(' · ')}`);
  check('the first click: the newest Fable, Opus, Sonnet and Haiku, the one chosen, and "More models"',
    !!l && JSON.stringify(l.rows) === JSON.stringify(['Fable 5.2', 'Fable 5.1', 'Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'More models']) && JSON.stringify(l.on) === '["Fable 5.1"]', JSON.stringify(l));
  await page.shot('1-first-click');
  await page.click(modelBtn);   // a second click
  l = await listNow(page);
  console.log(`    a second click: ${l?.groups.join(' · ')}; ${l?.rows.length} rows; scrolls ${l?.scrolls}; box ${l?.box}`);
  check('a second click: every model, by family, newest first, scrollable', !!l && JSON.stringify(l.groups) === JSON.stringify(['Fable', 'Opus', 'Sonnet', 'Haiku'])
    && l.rows.indexOf('Opus 5.5') < l.rows.indexOf('Opus 4.8') && l.rows.includes('Sonnet 4.6') && l.rows.at(-1) === 'Another model…' && l.scrolls && l.box[3] <= l.vh, JSON.stringify(l));
  await page.shot('2-more-models');
  // an older one, from the whole list: set by the tool's own name, marked, and on the first click from then on
  await page.click('.gs-pop .gs-opt:has(.gs-label:text-is("Opus 4.8"))');
  await page.waitForFunction(() => /Opus 4\.8/.test(document.querySelector('.code-root .cv-sel .gs-btn')?.getAttribute('aria-label') || ''), null, { timeout: T(10000) }).catch(() => {});
  check('a pick from the whole list is set by the name the tool gave it', heard.some((o) => o.cmd === 'session.setModel' && o.model === 'claude-opus-4-8'), JSON.stringify(heard.filter((o) => o.cmd === 'session.setModel')));
  check('the toolbar and the composer say it', /Opus 4\.8/.test(await page.getAttribute(modelBtn.replace('[aria-label^="Model, "]', ''), 'aria-label')) && (await page.textContent('#chat .cv-whoname')) === 'Opus 4.8');
  await page.click(modelBtn);
  l = await listNow(page);
  console.log(`    the first click, Opus 4.8 chosen: ${l?.rows.join(' · ')}`);
  check('an older model chosen stays on the first click, marked', !!l && JSON.stringify(l.rows) === JSON.stringify(['Fable 5.2', 'Opus 5.5', 'Opus 4.8', 'Sonnet 5.5', 'Haiku 5.5', 'More models']) && JSON.stringify(l.on) === '["Opus 4.8"]', JSON.stringify(l));
  await page.shot('3-older-chosen');
  await page.keyboard.press('Escape');
  check('Escape closes it', !(await listNow(page)));
  // the keyboard alone
  await page.focus(modelBtn);
  await page.keyboard.press('ArrowDown');
  l = await listNow(page);
  check('ArrowDown on the button opens the first list', !!l && l.groups.length === 0 && l.rows.at(-1) === 'More models', JSON.stringify(l));
  for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowDown');
  const lit = await page.evaluate(() => document.querySelector('.gs-pop .gs-opt.active')?.textContent.trim());
  check('the arrows reach "More models"', lit === 'More models', lit);
  await page.keyboard.press('Enter');
  l = await listNow(page);
  check('Enter on it opens the whole list, its filter holding the keys', !!l && l.groups.length === 4 && (await page.evaluate(() => document.activeElement?.className)) === 'gs-filter', JSON.stringify(l));
  await page.keyboard.type('haiku');
  l = await listNow(page);
  check('the filter narrows it to a family', !!l && JSON.stringify(l.groups) === '["Haiku"]', JSON.stringify(l));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(T(600));
  check('Enter picks from it', heard.some((o) => o.cmd === 'session.setModel' && o.model === 'claude-haiku-4-5-20251001'), JSON.stringify(heard.filter((o) => o.cmd === 'session.setModel').map((o) => o.model)));
  check('no page errors on a laptop', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // --- a phone's size ---------------------------------------------------------------------------
  // (kode is not offered on a touch-only phone, where there is no engine to pair: main.js revealCode. A phone's
  // size is where it is narrow — the desktop app or a browser at that width — so the pointer here is a mouse's.)
  console.log('\na phone\'s size (390x844):');
  page = await inRoom({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, 'phone');
  // narrow, the toolbar is a row that scrolls sideways (a swipe brings the picker in)
  const seen = await page.evaluate((sel) => {
    const b = document.querySelector(sel);
    b?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const r = b?.getBoundingClientRect();
    return r ? { w: Math.round(r.width), x: Math.round(r.left), vis: r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth + 1 } : null;
  }, modelBtn);
  console.log(`    the picker at a phone's size, the toolbar swiped to it: ${JSON.stringify(seen)}`);
  check('the picker is reached on a phone-sized screen', !!seen?.vis, JSON.stringify(seen));
  await page.click(modelBtn);
  l = await listNow(page);
  console.log(`    the first click: ${l?.rows.join(' · ')}; box ${l?.box} of ${l?.vw}x${l?.vh}`);
  check('the first click: the four newest and the one chosen, inside the screen with a margin', !!l && l.rows.at(-1) === 'More models' && l.rows.includes('Opus 5.5') && l.box[0] >= 8 && l.box[2] <= l.vw - 8 && l.box[3] <= l.vh, JSON.stringify(l));
  await page.shot('4-first-click');
  await page.click('.gs-pop .gs-more');
  l = await listNow(page);
  console.log(`    "More models": ${l?.groups.join(' · ')}; scrolls ${l?.scrolls}; box ${l?.box}`);
  check('"More models" at a phone\'s size: every model by family, scrollable, inside the screen with a margin', !!l && l.groups.length === 4 && l.scrolls && l.box[0] >= 8 && l.box[2] <= l.vw - 8 && l.box[3] <= l.vh && l.box[1] >= 0, JSON.stringify(l));
  await page.shot('5-more-models');
  check('no page errors at a phone\'s size', page.errors.length === 0, page.errors.join(' | '));
} catch (err) {
  check(String(err?.message || err).split('\n').slice(0, 3).join(' / '), false);
  if (shots && current?.page) await current.page.screenshot({ path: join(shots, `${current.name}-error.png`) }).catch(() => {});
} finally {
  await browser?.close().catch(() => {});
  engine?.shutdown?.();
  server.kill('SIGTERM');
  rmSync(tmp, { recursive: true, force: true });
  rmSync(repo, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll picker checks passed.');
process.exit(failures ? 1 : 0);
