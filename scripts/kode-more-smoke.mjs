#!/usr/bin/env node
// MORE OF WHAT THE PROVIDERS OFFER, in a real browser (slice 4; Colin, 29 Nov 2026: "you can't reset your limit in
// y3k, you can't select ultracode or rapid mode -- those would be great, with our own y3k twist on the visual
// presentation"). The site (a throwaway server, an ordinary account), two engines in this process with the stand-in
// `claude` (test/fakes/claude.mjs, answering as Claude Code 2.1.332 does), and Chromium paired with each, at a laptop's
// size and a phone's. It checks, and shows (--shots):
//   the toolbar: rapid (a bolt) and ultracode in unimat; the meters with each window's reset time, a full window said
//   plainly ("Fable: back …"), and "usage ↗" to the person's own claude.ai/settings/usage
//   rapid's sheet: billed to usage credits, never the plan, with the price for the model on screen; on after a turn,
//   lit, and the cost chip saying billed
//   ultracode's sheet: what it spends, and how many agents at once; on, lit
//   usage credits off (a second engine): rapid unavailable, its sheet the usage page and nothing else; and a refusal
//   by the plan's limit said in the room with its reset and the link
//   a phone's size: the switches reached on the toolbar
//
//   node scripts/kode-more-smoke.mjs [--shots <dir>]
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
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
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

// What Claude Code 2.1.332 answers `initialize` with (its shape, 1 Dec 2026): the default is Fable 5.2, and fast mode is
// on the models that have it (supportsFastMode).
const OFFERED = [
  ['default', 'Default (recommended)', 'Fable 5.2', 'claude-fable-5-2', true], ['opus', 'Opus 5.5', 'For complex work and everyday tasks', 'claude-opus-5-5', true],
  ['sonnet', 'Sonnet 5.5', 'Most efficient for simpler tasks', 'claude-sonnet-5-5', false], ['haiku', 'Haiku 5.5', 'Fastest for quick answers', 'claude-haiku-5-5', false],
  ['claude-fable-5-1', 'Fable 5.1', 'Most capable for your hardest and longest-running tasks', 'claude-fable-5-1', false],
  ['claude-opus-5', 'Opus 5', 'Best for everyday, complex tasks', 'claude-opus-5', true],
].map(([value, displayName, description, resolvedModel, fast]) => ({ value, displayName, description, resolvedModel, supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'], ...(fast ? { supportsFastMode: true } : {}) }));

const tmp = mkdtempSync(join(tmpdir(), 'y3k-more-smoke-'));
const repo = realpathSync(mkdtempSync(join(homedir(), 'y3k-more-smoke-repo-')));
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
execSync('git init -q && git -c user.email=s@s -c user.name=s add . && git -c user.email=s@s -c user.name=s commit -qm first', { cwd: repo });
mkdirSync(join(tmp, 'data'));
const sitePort = Number(process.env.PORT) || await freePort();
const SITE = `http://localhost:${sitePort}`;
const server = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, PORT: String(sitePort), DATA_DIR: join(tmp, 'data'), FOUNDER_PASSWORD: 'more-smoke-' + Math.random().toString(36).slice(2),
    CODE_ROLLOUT: 'all', ANTHROPIC_API_KEY: '', FAKE_BRAIN_SCRIPT: 'handoff', RENDER: '' },
});
server.stdout.on('data', () => {});
server.stderr.on('data', () => {});
let browser = null, current = null;
const engines = [];
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${SITE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
  const who = 'more' + Math.random().toString(36).slice(2, 7);
  const ACCOUNT = { email: `${who}@example.com`, password: 'a-long-password-' + who };
  const made = await fetch(`${SITE}/api/auth/signup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...ACCOUNT, username: who, age17: true, terms: true }) });
  if (!made.ok) throw new Error('could not make an account: ' + made.status);
  const ME = (await made.json()).user.id;

  // An engine in this process, its own store, the stand-in `claude` with `env`; every command the page sent, kept;
  // every permission the stand-in asks for, allowed (the turns here are about the toolbar, not the cards).
  async function makeEngine(name, env) {
    const store = createStore(join(tmp, 'engine-' + name));
    store.setConfig({ signIn: true });
    store.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: repo.split('/').pop(), isGit: true });
    const engine = createEngine({ store, consent: fixedConsent(true), bins: { claude: FAKE }, door: () => null,
      env: { ...process.env, FAKE_CLAUDE_LOG: join(tmp, name + '.log'), CLAUDE_CONFIG_DIR: join(tmp, 'claude-' + name), FAKE_CLAUDE_MODELS: JSON.stringify(OFFERED), FAKE_CLAUDE_INIT_MODEL: 'claude-fable-5-2', ...env } });
    const heard = [];
    const handle = engine.handle.bind(engine);
    engine.handle = (o, meta) => { heard.push(o); return handle(o, meta); };
    engine.subscribe((e) => { if (e.type === 'permission.request') handle({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow', scope: 'once' }); });
    const pairing = createPairing({ load: store.tokens, save: store.setTokens });
    const http = createHttp({ engine, pairing, origins: [SITE] });
    const port = await http.listen(0);
    const token = pairing.mint({ origin: SITE, agent: 'more-smoke', preapproved: true });
    const e = { engine, heard, port, token, http };
    engines.push(e);
    return e;
  }

  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

  // One device: signed in, kode open on the engine `eng`, a conversation begun in the folder. → page
  async function inRoom(eng, view, name) {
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
    // (a link opened in a new tab is noted, never followed: the usage page is the person's own)
    page.opened = [];
    await page.exposeFunction('__opened', (u) => { page.opened.push(u); });
    await page.addInitScript(() => { window.open = (u) => { window.__opened(String(u)); return null; }; });
    await page.addInitScript(([port, tok, by]) => { if (window === window.top) localStorage.setItem('y3k-code:pair', JSON.stringify({ port, token: tok, by })); }, [eng.port, eng.token, ME]);
    await page.goto(SITE);
    await page.waitForSelector('#login-email', { state: 'visible' });
    if (await page.getAttribute('#login-form', 'data-mode') === 'signup') await page.click('#login-toggle');
    await page.fill('#login-email', ACCOUNT.email);
    await page.fill('#login-pass', ACCOUNT.password);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.body.classList.contains('in-home'));
    await page.waitForSelector('#nav-code:not([hidden])', { state: 'attached' });
    await page.evaluate(() => document.getElementById('nav-code').click());
    const first = await Promise.race([page.waitForSelector('.cv-folderrow').then(() => 'folders'), page.waitForSelector('#chat .cv-composer .cv-input, .cv-dock .cv-input').then(() => 'room')]);
    if (first === 'folders') {
      await page.click('.cv-folderrow');
      await page.click('.cv-modecard.m-ask', { timeout: T(15000) });
    }
    await page.waitForSelector('.code-root .cv-rapid:not([hidden])', { timeout: T(30000) });
    page.shot = async (n) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}-${n}.png`) }); } };
    page.sheetShot = async (n) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}-${n}.png`) }); } };
    return page;
  }
  const say = async (page, text) => {
    const before = await page.evaluate(() => document.querySelectorAll('.cv-list .it.us').length);
    await page.fill('#chat .cv-composer .cv-input, .cv-dock .cv-input', text);
    await page.keyboard.press('Enter');
    await page.waitForFunction((n) => document.querySelectorAll('.cv-list .it.us').length > n, before, { timeout: T(20000) });
    // the turn's end: the stop button gives way to send again. The stand-in's first turn asks to
    // edit (the folder is in ask mode): an empty Enter allows it, as a person would (10 Dec: the
    // smoke waited on "Waiting on you" for good)
    const end = Date.now() + T(30000);
    for (;;) {
      if (await page.evaluate(() => !document.querySelector('#chat .cv-composer.running, .cv-dock .cv-composer.running'))) break;
      if (await page.$('.it.pm:not(.done)')) { await page.focus('#chat .cv-composer .cv-input, .cv-dock .cv-input'); await page.keyboard.press('Enter'); }
      if (Date.now() > end) throw new Error('the turn did not end within ' + T(30000) + ' ms');
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  const sw = (page, cls) => page.evaluate((c) => {
    const b = document.querySelector('.code-root .' + c);
    return b ? { hidden: b.hidden, on: b.classList.contains('on'), unavail: b.classList.contains('unavail'), pressed: b.getAttribute('aria-pressed'), title: b.title,
      poured: !!b.querySelector('.cv-g[data-pour]') } : null;
  }, cls);
  const sheet = (page) => page.evaluate(() => {
    const c = document.querySelector('.consent-card');
    return c ? { title: c.querySelector('.consent-title')?.textContent, note: c.querySelector('.consent-note')?.textContent, buttons: [...c.querySelectorAll('button')].map((b) => b.textContent) } : null;
  });
  const meters = (page) => page.evaluate(() => ({
    resets: [...document.querySelectorAll('.code-root .mt-lim .mt-reset')].map((r) => r.textContent),
    back: document.querySelector('.code-root .mt-back')?.textContent || null,
    usage: (() => { const a = document.querySelector('.code-root a.mt-usage'); return a ? { href: a.href, target: a.target, rel: a.rel, text: a.textContent } : null; })(),
    cost: document.querySelector('.code-root .mt-cost')?.textContent || null,
  }));

  // --- a laptop, usage credits on ---------------------------------------------------------------------
  console.log('\na laptop (1440x900), usage credits on:');
  const on = await makeEngine('credits-on', { FAKE_CLAUDE_CREDITS: 'on' });
  let page = await inRoom(on, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, 'laptop');
  await page.waitForFunction(() => document.querySelector('.code-root a.mt-usage') && document.querySelectorAll('.code-root .mt-lim').length, null, { timeout: T(20000) });
  let r = await sw(page, 'cv-rapid'), u = await sw(page, 'cv-ultra');
  console.log(`    rapid: ${r?.title}\n    ultracode: ${u?.title}`);
  check('the toolbar: rapid and ultracode, each a glyph to pour, off', !!r && !r.hidden && !r.on && r.poured && !!u && !u.hidden && !u.on && u.poured, JSON.stringify({ r, u }));
  check('rapid says it is billed to usage credits before it is pressed', /billed to your usage credits/.test(r?.title || ''), r?.title);
  let m = await meters(page);
  console.log(`    the meters: resets ${JSON.stringify(m.resets)}; ${m.back}; ${JSON.stringify(m.usage)}`);
  check('each window says when it resets', m.resets.length === 2 && m.resets.every((t) => t.length > 0), JSON.stringify(m.resets));
  check('a full window is said plainly: "Fable: back …"', /^Fable: back \S+/.test(m.back || ''), m.back);
  check('"usage ↗" opens the person\'s own claude.ai/settings/usage, in its own tab', m.usage?.href === 'https://claude.ai/settings/usage' && m.usage.target === '_blank' && /noopener/.test(m.usage.rel) && /usage/.test(m.usage.text), JSON.stringify(m.usage));
  await page.shot('1-toolbar');

  // rapid: its sheet, cancelled; then switched on, a turn, lit, billed
  await page.click('.code-root .cv-rapid');
  await page.waitForSelector('.consent-card');
  let s = await sheet(page);
  console.log(`    rapid's sheet: ${s?.title} | ${s?.buttons.join(' · ')}`);
  check('rapid\'s sheet: usage credits, never the plan, the price for the model on screen, the person\'s own page, nothing spent unasked',
    !!s && /Fable 5\.2/.test(s.title) && /billed to your usage credits/.test(s.note) && /never to the plan/.test(s.note) && /\$16 per million tokens in and \$80 out on Fable 5\.2/.test(s.note)
    && /claude\.ai\/settings\/usage/.test(s.note) && /Keep going switches it off/.test(s.note) && JSON.stringify(s.buttons) === '["cancel","switch rapid on"]', JSON.stringify(s));
  await page.sheetShot('2-rapid-sheet');
  await page.click('.consent-card .consent-cancel');
  check('cancelled: nothing asked of the engine', !on.heard.some((o) => o.cmd === 'session.setFast'), JSON.stringify(on.heard.filter((o) => o.cmd === 'session.setFast')));
  await page.click('.code-root .cv-rapid');
  await page.waitForSelector('.consent-card');
  await page.click('.consent-card .consent-once');
  await page.waitForFunction(() => document.querySelector('.code-root .cv-rapid')?.classList.contains('on'), null, { timeout: T(10000) });
  check('switched on: asked of the engine for this conversation', on.heard.some((o) => o.cmd === 'session.setFast' && o.on === true));
  r = await sw(page, 'cv-rapid');
  check('before a turn: on from the next turn, as asked', !!r?.on && /from the next turn/.test(r.title), r?.title);
  await say(page, 'hello');
  await page.waitForFunction(() => /^Rapid: on/.test(document.querySelector('.code-root .cv-rapid')?.title || ''), null, { timeout: T(15000) });
  await page.waitForFunction(() => /billed/.test(document.querySelector('.code-root .mt-cost')?.textContent || ''), null, { timeout: T(15000) }).catch(() => {});
  r = await sw(page, 'cv-rapid');
  m = await meters(page);
  console.log(`    after a turn: ${r?.title}; cost ${m.cost}`);
  check('after a turn: on as Claude Code says it, and lit', !!r?.on && /^Rapid: on · Fable 5\.2/.test(r.title), r?.title);
  check('the cost chip says billed once a rapid turn has run', /billed/.test(m.cost || ''), m.cost);
  await page.shot('3-rapid-on');

  // ultracode: its sheet; on, lit
  await page.click('.code-root .cv-ultra');
  await page.waitForSelector('.consent-card');
  s = await sheet(page);
  console.log(`    ultracode's sheet: ${s?.title} | ${s?.buttons.join(' · ')}`);
  check('ultracode\'s sheet: workflows of many agents, how many at once here, the plan spent several times faster, held off under keep going',
    !!s && /workflow/.test(s.note) && /at a time/.test(s.note) && /several times faster/.test(s.note) && /22,000 tokens/.test(s.note) && /keep going holds it off/.test(s.note)
    && JSON.stringify(s.buttons) === '["cancel","allow just this time","always allow"]', JSON.stringify(s));
  await page.sheetShot('4-ultracode-sheet');
  await page.click('.consent-card .consent-once');
  await page.waitForFunction(() => document.querySelector('.code-root .cv-ultra')?.classList.contains('on'), null, { timeout: T(10000) });
  u = await sw(page, 'cv-ultra');
  check('ultracode on, as Claude Code read it back, and lit', !!u?.on && /^Ultracode: on/.test(u.title) && on.heard.some((o) => o.cmd === 'session.setUltracode' && o.on === true), u?.title);
  await page.shot('5-both-on');
  // rapid off again: one press, no sheet
  await page.click('.code-root .cv-rapid');
  await page.waitForFunction(() => !document.querySelector('.code-root .cv-rapid')?.classList.contains('on'), null, { timeout: T(10000) });
  check('rapid off is one press, no sheet', !(await page.$('.consent-card')) && on.heard.some((o) => o.cmd === 'session.setFast' && o.on === false));
  check('no page errors, credits on', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // --- a laptop, usage credits off, and a refusal by the plan's limit ----------------------------------
  console.log('\na laptop, usage credits off:');
  const off = await makeEngine('credits-off', { FAKE_CLAUDE_CREDITS: 'off', FAKE_CLAUDE_LIMIT_TURNS: '1', FAKE_CLAUDE_LIMIT_RESET_MS: String(3 * 3600e3) });
  page = await inRoom(off, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, 'credits-off');
  await say(page, 'hello');
  await page.waitForFunction(() => document.querySelector('.code-root .cv-rapid')?.classList.contains('unavail'), null, { timeout: T(20000) }).catch(() => {});
  r = await sw(page, 'cv-rapid');
  console.log(`    rapid: ${r?.title}`);
  check('rapid unavailable: usage credits are off, said, drawn faint', !!r?.unavail && /unavailable: usage credits are off/.test(r.title), JSON.stringify(r));
  await page.click('.code-root .cv-rapid');
  await page.waitForSelector('.consent-card');
  s = await sheet(page);
  check('its sheet: the person\'s own page and nothing else', !!s && /needs usage credits/.test(s.title) && /never turns them on or buys anything/.test(s.note) && JSON.stringify(s.buttons) === '["not now","open the usage page"]', JSON.stringify(s));
  await page.sheetShot('6-credits-off-sheet');
  await page.click('.consent-card .consent-once');
  await page.waitForTimeout(T(300));
  check('"open the usage page" opens claude.ai/settings/usage, and nothing is asked of the engine', page.opened.includes('https://claude.ai/settings/usage') && !off.heard.some((o) => o.cmd === 'session.setFast'), JSON.stringify(page.opened));
  // a second line is refused by the plan's limit (the stand-in's), usage credits off
  await say(page, 'again');
  await page.waitForSelector('.cv-limitline', { timeout: T(15000) });
  const line = await page.evaluate(() => { const l = document.querySelector('.cv-limitline'); const a = l?.querySelector('a'); return l && { text: l.textContent, href: a?.href, target: a?.target }; });
  console.log(`    the refusal: ${line?.text}`);
  check('the plan\'s refusal is said in the room: when it is back, that nobody can reset it early, usage credits off, the person\'s page',
    !!line && /Your plan's limit is reached: the 5-hour limit is back/.test(line.text) && /Nobody can reset it early/.test(line.text) && /they are off now/.test(line.text)
    && line.href === 'https://claude.ai/settings/usage' && line.target === '_blank' && /y3k never buys anything/.test(line.text), JSON.stringify(line));
  await page.evaluate(() => document.querySelector('.cv-limitline')?.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(T(400));
  await page.shot('7-limit-line');
  check('no page errors, credits off', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // --- a phone's size -------------------------------------------------------------------------------
  console.log('\na phone\'s size (390x844):');
  page = await inRoom(on, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, 'phone');
  const seen = await page.evaluate(() => {
    const b = document.querySelector('.code-root .cv-rapid');
    b?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const r = b?.getBoundingClientRect(), u = document.querySelector('.code-root .cv-ultra')?.getBoundingClientRect();
    return r && u ? { rapid: r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1, ultra: u.width > 0 && u.left >= 0 && u.right <= innerWidth + 1 } : null;
  });
  check('the switches are reached on a phone-sized screen', !!seen?.rapid && !!seen?.ultra, JSON.stringify(seen));
  await page.waitForTimeout(T(400));
  await page.shot('8-toolbar');
  check('no page errors at a phone\'s size', page.errors.length === 0, page.errors.join(' | '));
} catch (err) {
  check(String(err?.message || err).split('\n').slice(0, 3).join(' / '), false);
  if (shots && current?.page) await current.page.screenshot({ path: join(shots, `${current.name}-error.png`) }).catch(() => {});
} finally {
  await browser?.close().catch(() => {});
  for (const e of engines) { e.engine?.shutdown?.(); await e.http?.close?.().catch?.(() => {}); }
  server.kill('SIGTERM');
  rmSync(tmp, { recursive: true, force: true });
  rmSync(repo, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
