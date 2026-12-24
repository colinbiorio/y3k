#!/usr/bin/env node
// y3kode, end to end in a real browser: the site (temp data, founder signed
// in), the engine (in this process, with the fake `claude` and every "yes on
// your computer" answered yes), and Chromium. It pairs through the link the
// engine opens, picks a folder, chooses a mode, and then checks what the
// person would see:
//   the diff on the permission card BEFORE its buttons, the file untouched
//   until allowed, the amber dot on the laptop while it waits, green/red rows,
//   the context ring, the 5-hour and weekly bars, the cost, todos, a subagent
//   with its own tool nested inside, Esc stopping a turn, the orb keeping the
//   whole window behind the glass pane, the rails' glyphs, /new starting afresh
//   from the folders (one conversation: no tabs), and no page errors.
//
//   node scripts/code-smoke.mjs [--shots <dir>] [--size 1440x900]
//   (PORT=<n> serves the site on that port, and SMOKE_SLOW=<n> makes every
//   wait n times as long, where several runs share a machine)
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync, existsSync, readdirSync } from 'node:fs';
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
const [W, H] = (argv.includes('--size') ? argv[argv.indexOf('--size') + 1] : '1440x900').split('x').map(Number);
const PASSWORD = 'smoke-founder-' + Math.random().toString(36).slice(2);

// Playwright where it is installed. Failing that, a playwright-core in the
// folder PW_CORE names, with the Chromium already in this computer's cache
// (as void-smoke.mjs finds its own).
async function loadPlaywright() {
  try { return { pw: await import('playwright') }; } catch { /* not local */ }
  try {
    const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return { pw: await import(pathToFileURL(join(g, 'playwright', 'index.mjs')).href) };
  } catch { /* not global */ }
  if (!process.env.PW_CORE) throw new Error('no playwright: npm i -g playwright, or PW_CORE=<a folder holding playwright-core>');
  const pw = createRequire(join(process.env.PW_CORE, 'x.js'))('playwright-core');
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const hit = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
  const exe = hit ? join(cache, hit, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell') : null;
  return { pw, exe: exe && existsSync(exe) ? exe : null };
}
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });

// Waits are 10s or more: with the room drawn behind the kode pane, a frame
// under SwiftShader takes a long while, and Playwright's waits poll on frames.
let failures = 0;
const check = (name, cond, detail = '') => { console.log(`${cond ? '  ✓' : '  ✗'} ${name}${!cond && detail ? ` — ${detail}` : ''}`); if (!cond) failures++; };

// (found before anything is started: a run that cannot find its browser
// leaves no server running and no folder behind)
const { pw, exe } = await loadPlaywright();

const tmp = mkdtempSync(join(tmpdir(), 'y3k-smoke-'));
const repo = realpathSync(mkdtempSync(join(homedir(), 'y3k-smoke-repo-')));
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
execSync('git init -q && git -c user.email=s@s -c user.name=s add . && git -c user.email=s@s -c user.name=s commit -qm first', { cwd: repo });
mkdirSync(join(tmp, 'data'));
const sitePort = Number(process.env.PORT) || await freePort();
const SITE = `http://localhost:${sitePort}`;

// --- the site ---------------------------------------------------------------
// The founder's presence (orion) answers on a key kept in this browser (the
// note and talking to orion from Code send it), answered by a stand-in for
// Anthropic's API (test/fakes/brain-scripted.mjs, FAKE_BRAIN_SCRIPT=handoff):
// no model is called. /api/code/voice thinks on the same kept key now, but the
// coder's words here are a few short lines, and the stand-in answers its
// prompt with the handoff note (FAKE_BRAIN_TRANSLATE is off), which is no
// faithful rephrase of any of them (code-voice.mjs faithful): the translation
// steps aside and the coder's own words stay.
const KEY = 'sk-ant-code-smoke';
let serverLog = '';
async function bootSite() {
  const child = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(sitePort), DATA_DIR: join(tmp, 'data'), FOUNDER_PASSWORD: PASSWORD, CODE_ROLLOUT: 'founder', ANTHROPIC_API_KEY: '',
      FAKE_BRAIN_SCRIPT: 'handoff', RENDER: '' },
  });
  child.stdout.on('data', (d) => { serverLog += d; });
  child.stderr.on('data', (d) => { serverLog += d; });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${SITE}/api/health`)).ok) break; } catch { /* booting */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  return child;
}
// the founder is seeded on the first boot, orion on the next
let server = await bootSite();
await new Promise((r) => setTimeout(r, 1500));
server.kill('SIGTERM');
await new Promise((r) => server.once('exit', r));
server = await bootSite();

// --- the engine -----------------------------------------------------------------
const store = createStore(join(tmp, 'engine'));
store.setConfig({ signIn: true });
store.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: repo.split('/').pop(), isGit: false });
let enginePort = 0;
const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(tmp, 'fake.log') }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') },
  door: () => (enginePort ? `http://127.0.0.1:${enginePort}` : null) });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing, origins: [SITE] });
enginePort = await http.listen(0);
const code = pairing.issueCode();

// --- the browser ------------------------------------------------------------------
const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
// Chromium now asks before a page reaches this computer's own ports (Local
// Network Access): the person's Allow, given here. Without it Playwright
// 1.56's Chromium refuses the page's knock on y3kode at once, and it never
// pairs. (A Playwright that does not know the permission makes the context
// without it, as before.)
const view = { viewport: { width: W, height: H }, deviceScaleFactor: 1 };
const ctx = await browser.newContext({ ...view, permissions: ['local-network-access'] }).catch(() => browser.newContext(view));
// three.js is served from src/vendor; any outside request (the camera's vision
// bundle, fonts, …) is refused at once rather than left to time out.
const threeDir = join(tmpdir(), 'y3k-smoke-three-0.160.0');
try { readFileSync(join(threeDir, 'package', 'package.json')); } catch {
  mkdirSync(threeDir, { recursive: true });
  execSync('npm pack three@0.160.0 --silent', { cwd: threeDir, stdio: 'ignore' });
  execSync('tar xzf three-0.160.0.tgz', { cwd: threeDir });
}
await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => {
  const m = /^https:\/\/unpkg\.com\/three@0\.160\.0\/(.+)$/.exec(route.request().url());
  if (m) return route.fulfill({ path: join(threeDir, 'package', m[1].split('?')[0]), contentType: 'application/javascript' });
  return route.abort();
});
// A y3kode of the person's own may be running on this computer, on one of its
// ten ports. The engines here listen elsewhere (a port the system picks), so
// when the front door looks for an engine it must find none, and it never
// knocks on theirs.
await ctx.route(/^http:\/\/127\.0\.0\.1:478(2\d|30)\//, (route) => route.abort());
const page = await ctx.newPage();
// a machine shared with other runs, drawing in software: the first load alone
// can outlast Playwright's 30s, and SMOKE_SLOW stretches every wait below
const SLOW = Math.max(1, Number(process.env.SMOKE_SLOW) || 1);
page.setDefaultNavigationTimeout(120000 * SLOW);
if (SLOW > 1) {
  page.setDefaultTimeout(30000 * SLOW);
  const longer = (o) => (o?.timeout ? { ...o, timeout: o.timeout * SLOW } : o);
  const forSelector = page.waitForSelector.bind(page);
  const forFunction = page.waitForFunction.bind(page);
  page.waitForSelector = (sel, o) => forSelector(sel, longer(o));
  page.waitForFunction = (fn, arg, o) => forFunction(fn, arg, longer(o));
}
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('response', (r) => { if (r.status() >= 400 && process.env.SMOKE_VERBOSE) console.log(`  (http ${r.status()} ${r.request().method()} ${r.url().replace(SITE, '')})`); });
await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
// The founder's own key, kept in this browser before they sign in, so signing
// in claims it (claimBrowser). Once, so a reload keeps whatever the page has
// done with it since.
await page.addInitScript((key) => {
  if (window !== window.top) return;
  if (sessionStorage.getItem('code-smoke-seeded')) return;
  sessionStorage.setItem('code-smoke-seeded', '1');
  localStorage.setItem('y3k.brain', JSON.stringify({ provider: 'anthropic', key, model: '' }));
  // and its kept copy, or Settings → Brain, building on a site with no key of
  // its own, finds none kept for Anthropic and clears the one in use
  localStorage.setItem('y3k.brainKeys', JSON.stringify({ anthropic: { key, model: null } }));
}, KEY);
const shot = async (name) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}.png`) }); } };

try {
  await page.goto(`${SITE}/#y3k-code=${enginePort}-${code}`);
  await page.waitForFunction(() => !location.hash, null, { timeout: 10000 }).catch(() => {});
  check('the pairing code left the address bar at once', !(await page.evaluate(() => location.hash)).includes('y3k-code'));
  // sign in the way a person does, through the card
  await page.waitForSelector('#login-email', { state: 'visible', timeout: 10000 });
  // a browser that has never signed in here meets "create an account" first (2026-10-08)
  if (await page.getAttribute('#login-form', 'data-mode') === 'signup') await page.click('#login-toggle');
  await page.fill('#login-email', 'colinbiorio@gmail.com');
  await page.fill('#login-pass', PASSWORD);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.body.classList.contains('in-home'), null, { timeout: 10000 });
  check('the founder signs in', true);

  await page.waitForSelector('#nav-code:not([hidden])', { timeout: 15000 });
  check('the laptop shows for the founder', true);
  const rails = await page.evaluate(() => ['home-nav', 'home-nav-right'].map((id) => [...document.querySelectorAll(`#${id} .nav-btn`)].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.id)));
  check('the rails: six glyphs on the left, seven on the right (frequencies, 9 Nov)', JSON.stringify(rails) === JSON.stringify([['nav-profile', 'nav-feed', 'nav-post', 'nav-live', 'broadcast', 'nav-search'],
    ['nav-settings', 'nav-code', 'nav-world', 'nav-games', 'nav-mine', 'nav-frequencies', 'nav-orb']]), JSON.stringify(rails));
  check('go live is on the left rail', rails[0].includes('broadcast') && !rails[1].includes('broadcast'));

  // the engine's link carried us straight into Code, which paired
  await page.waitForSelector('.cv-folderrow', { timeout: 20000 });
  check('paired through the link, with a yes on the computer', pairing.list().length === 1);
  await shot('1-folders');

  await page.click('.cv-folderrow');
  await page.waitForSelector('.cv-modecard.m-ask', { timeout: 10000 });
  check('a first visit to a folder asks for a mode', true);
  await shot('2-mode');
  await page.click('.cv-modecard.m-ask');
  await page.waitForSelector('.cv-input', { timeout: 8000 });
  check('the mode is remembered for the folder', store.folders()[repo]?.mode === 'ask');

  // the orb keeps the whole window (styles.css, "WIDE: NO FRAME", 29 Oct): the
  // pane floats over it as glass. Its frame (slice 5, "THE ORB AT THE ROOM'S
  // CENTRE") is the window itself, the same size, moved so that its centre is
  // the room's: under the toolbar's line, between the rails.
  const geo = await page.evaluate(() => {
    const st = document.getElementById('orb-frame').getBoundingClientRect();
    const pane = document.querySelector('.cv-pane').getBoundingClientRect();
    const cv = document.querySelector('#stage canvas')?.getBoundingClientRect();
    const bar = document.querySelector('.code-root .cv-barwrap').getBoundingClientRect();
    const cs = getComputedStyle(document.body), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0;
    const room = [(px('--hole-l') + innerWidth - px('--hole-r')) / 2, (bar.bottom + innerHeight - px('--hole-b')) / 2];
    return { st: [st.left, st.width, st.height], mid: [Math.round(st.left + st.width / 2), Math.round(st.top + st.height / 2)], room: room.map(Math.round),
      pane: [pane.left, pane.right], cv: cv ? [cv.left, cv.width] : null, vw: innerWidth, vh: innerHeight };
  });
  check('wide: the canvas spans the window, the pane floats over it between the rails, and the orb\'s frame is the window moved to the room\'s centre',
    Math.round(geo.st[1]) === geo.vw && Math.round(geo.st[2]) === geo.vh && Math.abs(geo.mid[0] - geo.room[0]) <= 1 && Math.abs(geo.mid[1] - geo.room[1]) <= 1
    && geo.cv && geo.cv[1] === geo.vw && geo.pane[0] >= 80 && geo.pane[1] <= geo.vw - 80, JSON.stringify(geo));
  // and the body is DRAWN at the window's middle, behind the glass
  const drawnX = await page.evaluate(() => { const e = window.Y3K.body.eye().proj; return ((1 - e[8]) / 2) * innerWidth; });
  check('the orb is drawn at the middle of the window', Math.abs(drawnX - geo.vw / 2) < 6, JSON.stringify({ drawnX, vw: geo.vw }));

  // orion writes the coder a note; it waits, editable, for the first message
  // (the ask to code as itself stands first when it has not been answered, since One Orion: not now, and the note comes)
  await page.locator('.cv-notecard.cv-selfask button', { hasText: 'Not now' }).first().click({ timeout: 2500 }).catch(() => {});
  await page.waitForSelector('.cv-notecard:not(.writing) .cv-noteta', { timeout: 10000 });
  const noteShown = await page.inputValue('.cv-notecard .cv-noteta');
  check('orion writes Claude a note, cleaned, for you to read first', /Colin is building y3kode/.test(noteShown) && !/<<|HACKED|\[tender/.test(noteShown), noteShown);
  await page.fill('.cv-notecard .cv-noteta', noteShown + ' (edited)');
  await shot('3a-note');
  // THE COMPOSER IN THE BAR (Colin, 18 Nov: "the text box is a lil misaligned with the nav bar -- notice how the
  // green/blue line extends above the silver one -- also, the extended chat stays small instead of actually taking up
  // the extended space"): a long prompt stays inside the bottom bar; the bar extended, the composer fills it
  const barFit = () => page.evaluate(() => {
    const r = (el) => el.getBoundingClientRect(), chat = r(document.getElementById('chat')), bar = r(document.getElementById('home-nav-bottom'));
    const menu = r(document.querySelector('#chat .chat-menu')), comp = r(document.querySelector('#chat .chat-menu > .cv-composer')), ta = r(document.querySelector('#chat .cv-input'));
    return { chatTop: Math.round(chat.top), barTop: Math.round(bar.top), menuW: Math.round(menu.width), compW: Math.round(comp.width), menuH: Math.round(menu.height), compH: Math.round(comp.height), taH: Math.round(ta.height) };
  });
  const draft0 = await page.inputValue('.cv-input');
  await page.fill('.cv-input', 'A long prompt for the coder, its first line going on past the edge of the box and further still\nand a second line\nand a third line\nand a fourth');
  await page.waitForTimeout(300);
  let fit = await barFit(); await shot('3b-long-prompt');
  check('a long prompt stays inside the bottom bar: the composer\'s edge is not above the bar\'s', fit.chatTop >= fit.barTop - 1, JSON.stringify(fit));
  await page.evaluate(() => document.body.classList.add('chat-typing'));   // the bar's arrow extends it
  await page.waitForTimeout(700);
  fit = await barFit(); await shot('3c-extended');
  check('the bar extended, the composer fills it, the words with it', fit.compW >= fit.menuW - 40 && fit.compH >= fit.menuH - 40 && fit.taH >= fit.compH * 0.6, JSON.stringify(fit));
  await page.evaluate(() => document.body.classList.remove('chat-typing'));
  await page.waitForTimeout(500);
  await page.fill('.cv-input', draft0);
  await page.fill('.cv-input', "Use the Edit tool to change the word 'world' to 'y3k' in hello.txt.");
  await page.keyboard.press('Enter');
  await page.waitForSelector('.it.pm:not(.done)', { timeout: 10000 });
  const card = await page.evaluate(() => {
    const pm = document.querySelector('.it.pm:not(.done)');
    const what = pm.querySelector('.pm-what');
    const acts = pm.querySelector('.pm-acts');
    return {
      del: [...pm.querySelectorAll('.df-del .df-code')].map((e) => e.textContent),
      add: [...pm.querySelectorAll('.df-add .df-code')].map((e) => e.textContent),
      diffFirst: !!(what && acts && (what.compareDocumentPosition(acts) & Node.DOCUMENT_POSITION_FOLLOWING)),
      q: pm.querySelector('.pm-q')?.textContent,
      dot: document.getElementById('nav-code').classList.contains('needs-you'),
    };
  });
  check('the card shows the change: − world, + y3k', card.del.join() === 'world' && card.add.join() === 'y3k', JSON.stringify(card));
  check('the change comes before the buttons', card.diffFirst);
  check('it says who wants what', /Claude wants to edit/.test(card.q || ''), card.q);
  check('the laptop wears the amber dot while it waits', card.dot);
  check('nothing has changed on disk while it asks', readFileSync(join(repo, 'hello.txt'), 'utf8') === 'hello\nworld\n');
  const firstIn = readFileSync(join(tmp, 'fake.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.kind === 'in' && x.msg.type === 'user');
  const sent = firstIn?.msg.message.content.find((b) => b.type === 'text')?.text || '';
  check('the note went to the coder with the first message, framed, as you left it', /^<context from="yearthreethousand" kind="companion-note" presence="orion">/.test(sent) && /\(edited\)/.test(sent) && /Use the Edit tool/.test(sent), sent.slice(0, 160));
  check('the note card is gone once the conversation starts', !(await page.$('.cv-notecard')));
  check('your message says it carried the note', /with a note from orion/.test(await page.textContent('.it.us')));
  await shot('3-permission');

  await page.focus('.cv-input');
  await page.keyboard.press('Enter'); // an empty Enter answers the waiting card
  await page.waitForSelector('.it.pm.done.pm-allow', { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('.mt-ctx .mt-num')?.textContent === '11%', null, { timeout: 8000 }).catch(() => {});
  const after = await page.evaluate(() => ({
    file: null,
    edit: !!document.querySelector('.it.tl.tk-edit.st-ok .df-add'),
    ctx: document.querySelector('.mt-ctx .mt-num')?.textContent,
    lims: [...document.querySelectorAll('.mt-lim')].map((e) => e.textContent),
    cost: document.querySelector('.mt-cost')?.textContent,
    dot: document.getElementById('nav-code').classList.contains('needs-you'),
    text: document.querySelector('.cv-list .it.as:last-of-type')?.textContent,
  }));
  check('allowed: the file changed', readFileSync(join(repo, 'hello.txt'), 'utf8') === 'hello\ny3k\n');
  check('the edit\'s card keeps its green/red diff', after.edit);
  check('context ring 11%', after.ctx === '11%', after.ctx);
  check('5-hour and weekly bars (a model\'s own weekly window is in the panel)', after.lims.length === 2 && /5h/.test(after.lims[0]) && /wk/.test(after.lims[1]), JSON.stringify(after.lims));
  check('cost, and who pays: the fake signs in with a Max plan, so it is covered', /^\$\d+\.\d\d · covered$/.test(after.cost || ''), after.cost);
  check('the dot goes when nothing waits', !after.dot);
  // the turn's summary, under its reply (2026-10-08)
  await page.waitForSelector('.cv-list .it.cv-turnsum', { timeout: 10000 });
  const sum = await page.textContent('.cv-list .it.cv-turnsum');
  check('the turn landed with its summary: how long, its file, its tokens, its cost, who pays', /^Worked \S+ · 1 file \+1 −1 · \d+ tokens( · \d+ tok\/s)? · \$\d+\.\d\d covered$/.test(sum || ''), sum);
  await shot('4-allowed');

  // THE CONTEXT PANEL: the ring opens it; the breakdown opens in it; Escape closes it
  await page.click('.mt-ctx');
  await page.waitForSelector('.cx-panel', { timeout: 10000 });
  const cx = await page.evaluate(() => {
    const p = document.querySelector('.cx-panel');
    const r = p.getBoundingClientRect();
    return { text: p.textContent, segs: p.querySelectorAll('.cx-seg').length, limits: [...p.querySelectorAll('.cx-limname')].map((e) => e.textContent), onScreen: r.top >= 0 && r.right <= innerWidth && r.width > 200 };
  });
  check('the ring opens the context panel: the window by part, until auto-compact, the plan by window', /Context window/.test(cx.text) && /\d+(\.\d)?k until auto-compact/.test(cx.text) && cx.segs >= 3 && cx.onScreen
    && JSON.stringify(cx.limits) === JSON.stringify(['5-hour limit', 'Weekly · all models', 'Weekly · Fable']) && /Plan usage limits · Max/.test(cx.text), JSON.stringify(cx));
  await page.click('.cx-panel .cx-more');
  await page.waitForSelector('.cx-panel .cx-parts', { timeout: 10000 });
  const parts = await page.evaluate(() => [...document.querySelectorAll('.cx-panel .cx-part .cx-name')].map((e) => e.textContent));
  check('the detailed breakdown lists every part, deferred too', parts.includes('Messages') && parts.includes('Free space') && parts.some((x) => /deferred/.test(x)), JSON.stringify(parts));
  await shot('4b-context-panel');
  await page.keyboard.press('Escape');
  check('Escape closes the panel, and stops nothing', !(await page.$('.cx-panel')) && !(await page.$('.it.sys.st-stopped')));

  // THE MODEL DROPDOWN, in y3k glass: the newest of each family first (Colin, 29 Nov 2026: "the first click on the
  // model dropdown should only list the top model tiers -- a second click or 'more models' option lists a longer,
  // scrollable list"), then every model with its line, and any other by name
  await page.click('.cv-controls .cv-sel .gs-btn');
  await page.waitForSelector('.gs-pop .gs-opt', { timeout: 10000 });
  const listed = () => page.evaluate(() => ({
    opts: [...document.querySelectorAll('.gs-pop .gs-opt:not(.gs-other) .gs-label')].map((e) => e.textContent),
    descs: document.querySelectorAll('.gs-pop .gs-desc').length,
    more: !!document.querySelector('.gs-pop .gs-more'),
    groups: [...document.querySelectorAll('.gs-pop .gs-group')].map((g) => g.getAttribute('aria-label')),
    other: !!document.querySelector('.gs-pop .gs-other'),
    native: getComputedStyle(document.querySelector('.cv-controls select')).display,
  }));
  let dd = await listed();
  check('the model list is y3k glass: first the newest of each family, a line under each, and "More models"', dd.opts.includes('Fable 5.2') && dd.opts.includes('Opus 5.5') && dd.descs >= 1 && dd.more && !dd.other && dd.native === 'none', JSON.stringify(dd));
  await shot('4c-model-dropdown');
  await page.click('.cv-controls .cv-sel .gs-btn');   // a second click
  dd = await listed();
  check('…a second click: every model by family, and "Another model…"', dd.groups.includes('Opus') && dd.opts.length > 6 && dd.other && !dd.more, JSON.stringify(dd));
  await shot('4d-model-dropdown-whole');
  await page.keyboard.press('Escape');
  check('Escape closes the list', !(await page.$('.gs-pop')));

  // the folder's changes, from the git chip
  await page.waitForSelector('.cv-gitbtn .cv-gitn', { timeout: 8000 });
  check('the git chip counts the changed file', (await page.textContent('.cv-gitbtn .cv-gitn')) === '1');
  await page.click('.cv-gitbtn');
  await page.click('.cv-change');
  await page.waitForSelector('.cv-diffs .df-add', { timeout: 8000 });
  check('the changes drawer shows the file\'s diff', (await page.textContent('.cv-diffs .df-add .df-code')) === 'y3k');
  await shot('4b-changes');
  await page.click('.cv-iconbtn[title="What y3kode did on this computer"]');
  await page.waitForSelector('.cv-actrow', { timeout: 8000 });
  check('the activity drawer reads the local record', /Allowed Edit/.test(await page.textContent('.cv-drawer')));
  await page.click('.cv-iconbtn[title="Connectors"]');
  await page.waitForFunction(() => /Add a connector/.test(document.querySelector('.cv-drawer')?.textContent || ''), null, { timeout: 8000 });
  check('the connectors drawer opens', true);
  await page.click('.cv-drawerhead .cv-iconbtn');
  await page.click('.cv-iconbtn[title="Coding tools and keys"]');
  await page.waitForSelector('.cv-vias', { timeout: 8000 });
  const tools = await page.evaluate(() => ({ names: [...document.querySelectorAll('.cv-prov .cv-provhead b')].map((b) => b.textContent), vias: document.querySelectorAll('.cv-vias .cv-keyin').length }));
  check('the tools drawer lists every coding tool, and a key for each open-model provider', ['Claude Code', 'Codex', 'Gemini CLI', 'OpenCode'].every((n) => tools.names.includes(n)) && tools.vias === 8, JSON.stringify(tools));
  await shot('4c-tools');
  await page.click('.cv-drawerhead .cv-iconbtn');

  await page.fill('.cv-input', 'now plan it');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.cv-todos', { timeout: 8000 });
  await page.waitForSelector('.it.tl.tk-task .tl-children .tk-search', { timeout: 8000 });
  const rich = await page.evaluate(() => ({
    todos: document.querySelector('.cv-todos summary')?.textContent,
    nested: document.querySelectorAll('.it.tl.tk-task .tl-children .it').length,
    // the last reply (its turn's summary now comes after it)
    code: [...document.querySelectorAll('.cv-list .it.as')].at(-1)?.querySelector('.md-code')?.textContent,
    bullets: [...document.querySelectorAll('.cv-list .it.as')].at(-1)?.querySelectorAll('li').length,
  }));
  check('todos: 1 of 3 done', /1 of 3 done/.test(rich.todos || ''), rich.todos);
  check('the subagent\'s tool and words are nested inside its card', rich.nested >= 2, String(rich.nested));
  check('markdown: inline code and a list', rich.code === 'the plan' && rich.bullets === 2, JSON.stringify(rich));
  await shot('5-rich');

  // who answers: the maker's mark and the model, at the composer's edge
  const who = await page.evaluate(() => ({ mark: !!document.querySelector('.cv-who .mk-anthropic'), name: document.querySelector('.cv-who .cv-whoname')?.textContent, orion: document.querySelector('.cv-who')?.classList.contains('orion') }));
  check('the composer shows who answers: Claude\'s mark, the model under it', who.mark && !!who.name && who.name !== 'Claude' && !who.orion, JSON.stringify(who));

  // THE CODER MOVES THE ORB: its `orb` tool, called the way Claude Code calls
  // it (the MCP config the engine handed the fake claude), reaches this page,
  // moves the orb, and the page's answer is what the coder hears back
  const spawnLine = readFileSync(join(tmp, 'fake.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.kind === 'spawn');
  const mcpCfg = JSON.parse(readFileSync(spawnLine.argv[spawnLine.argv.indexOf('--mcp-config') + 1], 'utf8')).mcpServers.y3k;
  const orbCall = async (kommand) => (await (await fetch(mcpCfg.url, { method: 'POST', headers: { ...mcpCfg.headers, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'orb', arguments: { kommand } } }) })).json()).result;
  const moved = await orbCall('color/gold/form/heart/mood/excited');
  check('the coder moves the orb: the page did it, and said so back', !moved.isError && /^The orb moved: color\/gold\/form\/heart\/mood\/excited$/.test(moved.content[0].text), JSON.stringify(moved));
  // a body of its own (0.3.48), an equation's slashes and quotes whole, all the way to the page's body
  const own = await orbCall('make: math "s=2+cos(3*u)+.3*cos(v), x=s*cos(2*u), y=s*sin(2*u), z=sin(3*u)+.3*sin(v), hue=u/tau"');
  const wears = await page.evaluate(() => window.Y3K.body.worn().made?.map((p) => p.k + ' ' + p.t).join());
  check('the coder makes a body of its own: the page wears the equation it wrote', !own.isError && /^The orb moved: make: math$/.test(own.content[0].text) && /^math s=2\+cos\(3\*u\).*hue=u\/tau$/.test(wears || ''), JSON.stringify([own.content, wears]));
  await page.waitForTimeout(2500); await shot('5a-made');
  const wrong = await orbCall('form/blob');
  check('words the orb does not know: the coder hears why, and what to try', wrong.isError && /no form called blob.*sphere/.test(wrong.content[0].text), JSON.stringify(wrong));
  await page.evaluate(async () => {
    const { createCodeView } = await import('/src/code/code-view.js');
    const cv = createCodeView(), sid = cv._state.active;
    cv._feed({ sid, type: 'tool.call', callId: 'orb1', name: 'mcp__y3k__orb', kind: 'mcp', title: 'y3k · orb', input: { kommand: 'color/gold/form/heart' }, preview: {} });
    cv._feed({ sid, type: 'tool.result', callId: 'orb1', status: 'ok', output: { text: 'The orb moved: color/gold/form/heart' } });
  });
  // drawn on the view's next frame, which is not always before this line runs
  await page.waitForSelector('.it.tl.orbcall', { timeout: 10000 }).catch(() => {});
  const bead = await page.evaluate(() => document.querySelector('.it.tl.orbcall')?.textContent || '');
  check('in the transcript it is a bead of the orb\'s colours, not a tool card', /moved the orb/.test(bead) && /color\/gold\/form\/heart/.test(bead), bead);
  await shot('5a-orb');

  // talk to orion from here: the coder does not see it, orion answers here.
  // Pressing the mark turns it into a small orb: orion alone, no hands on the computer
  await page.click('.cv-who');
  await page.waitForSelector('.cv-who.orion');
  await page.waitForTimeout(600);
  const mini = await page.evaluate(() => ({ name: document.querySelector('.cv-who .cv-whoname')?.textContent, orb: getComputedStyle(document.querySelector('.cv-who .cv-whoorb')).opacity, mark: getComputedStyle(document.querySelector('.cv-who .cv-whomark')).opacity, ph: document.querySelector('.cv-input').placeholder }));
  check('pressed, the mark turns into a small orb: orion, alone', mini.name === 'orion' && +mini.orb > 0.9 && +mini.mark < 0.1 && /orion/.test(mini.ph), JSON.stringify(mini));
  await shot('5b-orion-mini');
  await page.fill('.cv-input', 'orion, how is it going?');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.it.or.or-you', { timeout: 10000 });
  await page.waitForSelector('.it.or.or-orion', { timeout: 20000 });
  const orionSaid = await page.textContent('.it.or.or-orion .or-text');
  check('talking to orion from Code: it answers here, not to the coder', /Colin is building/.test(orionSaid) && !readFileSync(join(tmp, 'fake.log'), 'utf8').includes('how is it going'), orionSaid);
  await page.hover('.it.or.or-orion');
  await page.click('.it.or.or-orion .pass');
  const passed = await page.evaluate(() => ({ text: document.querySelector('.cv-input').value, orion: document.querySelector('.cv-who')?.classList.contains('orion') }));
  check('pass to Claude puts orion\'s words in your message to Claude, unsent — and the mark is back', /Colin is building/.test(passed.text) && passed.orion === false, JSON.stringify(passed));
  await shot('5b-orion');
  await page.fill('.cv-input', '');

  await page.fill('.cv-input', 'go slow');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /Working on it/.test(document.querySelector('.cv-list')?.textContent || ''), null, { timeout: 8000 });
  // the turn's own line, while it works: its clock moves, and it says what it is at
  await page.waitForSelector('.cv-working', { timeout: 10000 });
  // (read once it says what it is at: the line can be drawn a moment before the first words are, "Working 0:00 · ~1 tok/s")
  await page.waitForFunction(() => /· Writing/.test(document.querySelector('.cv-working')?.textContent || ''), null, { timeout: 10000 }).catch(() => {});
  const work0 = await page.textContent('.cv-working');
  await page.waitForFunction((was) => document.querySelector('.cv-working')?.textContent !== was, work0, { timeout: 10000 }).catch(() => {});
  const work1 = await page.textContent('.cv-working');
  check('while it works, the strip says for how long and at what', /^Working 0:\d\d · Writing( · ~\d+ tok\/s)?$/.test(work0 || '') && /^Working 0:\d\d · Writing( · ~\d+ tok\/s)?$/.test(work1 || '') && work1 !== work0, `${work0} → ${work1}`);
  await shot('5c-working');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.it.sys.st-stopped', { timeout: 8000 });
  check('Esc stops a running turn', true);
  check('the turn\'s line goes with the turn', !(await page.$('.cv-working')));

  // ONE CONVERSATION (no tabs since 9 Nov): a second session is a second opinion's, reached from its column; a fresh
  // start is /new, at the front door below

  const md = await page.evaluate(async () => {
    const { markdown } = await import('/src/code/render/markdown.js');
    const el = markdown('![x](https://evil.example/x.png) [bad](javascript:alert(1)) <img src=x onerror=alert(1)> [ok](https://example.com)\n\n```js\nconst a = "<b>";\n```');
    return { imgs: el.querySelectorAll('img').length, hrefs: [...el.querySelectorAll('a')].map((a) => a.getAttribute('href')), bold: el.querySelectorAll('b').length, code: el.querySelector('pre')?.textContent };
  });
  check('markdown never loads an image', md.imgs === 0, JSON.stringify(md));
  check('markdown links are http(s) only', md.hrefs.every((h) => /^https:/.test(h)) && md.hrefs.length === 2, JSON.stringify(md.hrefs));
  check('markup in a message stays text', md.bold === 0 && md.code === 'const a = "<b>";', JSON.stringify(md));

  // the line back: drafted here, read and sent by you, onto orion's shelf
  await page.click('.cv-tell');
  await page.waitForSelector('.cv-notecard.back .cv-noteta', { timeout: 10000 });
  const draft = await page.inputValue('.cv-notecard.back .cv-noteta');
  check('a factual line back is drafted', /^Coded with Claude .* in y3k-smoke-repo-\w+ for \d+ min: \d+ turns?, changed 1 file \(hello\.txt\)\.$/.test(draft), draft);
  await page.click('.cv-notecard.back .btn-allow');
  await page.waitForFunction(() => !document.querySelector('.cv-notecard.back'), null, { timeout: 10000 });
  const shelf = JSON.parse(readFileSync(join(tmp, 'data', '.clippings.json'), 'utf8'));
  const lines = Object.values(shelf).flat().map((c) => c.x);
  check('it lands on orion\'s shelf, labelled', lines.some((x) => x.startsWith('from y3kode (a coding session): Coded with Claude')), JSON.stringify(lines.slice(-2)));
  // the coding history (Colin, 18 Nov): asked once; yes keeps the turn with orion, shown with a way to forget it
  await page.waitForSelector('.cv-remember', { timeout: 10000 });
  check('kode asks once whether orion may remember what is done here', /remember what you do here/.test(await page.textContent('.cv-remember')));
  await page.click('.cv-remember .btn-allow');
  await page.waitForSelector('.cv-remembered', { timeout: 10000 });
  const hist = Object.values(JSON.parse(readFileSync(join(tmp, 'data', '.code-history.json'), 'utf8'))).flat();
  check('yes keeps the turn with orion: the folder by name, what was asked, what was done', hist.length >= 1 && /^y3k-smoke-repo-/.test(hist.at(-1).project) && !!hist.at(-1).ask && !/[\\/]/.test(hist.at(-1).project), JSON.stringify(hist.slice(-1)));

  // --- RENDERING: smooth, flicker-free, keeps your typing ----------------------------
  // Made-up events go in through the view's own path (the controller's _feed),
  // exactly as a stream from the engine would, and the page is watched as it
  // draws them. Counts and identities only: timings mean nothing under
  // SwiftShader on a shared machine.
  const drawn = await page.evaluate(async () => {
    const { createCodeView } = await import('/src/code/code-view.js');
    const { markdown } = await import('/src/code/render/markdown.js');
    const cv = createCodeView();
    const S = cv._state;
    const sid = S.active;
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const out = {};
    // 1. a reply streaming in: one element for its whole life, one rise
    const rises = new Map();
    const onRise = (e) => { if (/^(cv-rise|lg-in|lg-melt)$/.test(e.animationName)) rises.set(e.target, (rises.get(e.target) || 0) + 1); };
    document.addEventListener('animationstart', onRise, true);
    const id = 'msg_smoke_stream';
    const full = 'Streaming words arrive a few at a time, and **nothing** flickers.\n\n```js\nconst x = 1;\nfunction f() { return x; }\n```\n\n- one\n- two\n\nDone.';
    let el0 = null, replaced = 0;
    for (const w of full.match(/[\s\S]{1,5}/g)) {
      cv._feed({ sid, type: 'message.delta', id, block: 0, kind: 'text', text: w });
      await frame();
      const el = document.querySelector('.cv-list > .it.as:last-child');
      if (!el0) el0 = el; else if (el !== el0) replaced++;
    }
    cv._feed({ sid, type: 'message.end', id });
    await frame();
    await new Promise((r) => setTimeout(r, 400));
    document.removeEventListener('animationstart', onRise, true);
    out.stream = { replaced, rises: rises.get(el0) || 0, reRisen: [...rises.values()].filter((n) => n > 1).length, opacity: getComputedStyle(el0).opacity,
      same: el0.querySelector('.md')?.textContent === markdown(full).textContent, code: el0.querySelectorAll('.md-pre .tk-k').length };
    // 2. typing while meta events land: the same textarea, focus and caret
    const ta = document.querySelector('.cv-input');
    ta.focus();
    ta.value = 'half a thought';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.setSelectionRange(4, 4);
    const sel = document.querySelector('.cv-controls select');
    const other = 'smoke-bg';
    for (const e of [{ type: 'turn.started' }, { type: 'usage.context', used: 30000, limit: 200000 }, { type: 'todo.update', items: [{ content: 'a', status: 'in_progress', activeForm: 'doing a' }] },
      { type: 'usage.cost', totalUsd: 0.5 }, { type: 'git.status', branch: 'main', files: [] }, { type: 'session.state', state: 'running' },
      { sid: other, type: 'session.started', provider: 'claude', cwd: '/tmp/smoke-bg', mode: 'ask' },
      { sid: other, type: 'message.delta', id: 'bg1', block: 0, kind: 'text', text: 'elsewhere' }, { type: 'turn.ended', status: 'success' }]) {
      cv._feed({ sid, ...e });
      await frame();
    }
    out.composer = { same: document.querySelector('.cv-input') === ta, focused: document.activeElement === ta, caret: ta.selectionStart, value: ta.value,
      selectKept: document.querySelector('.cv-controls select') === sel,
      bgQuiet: !/elsewhere/.test(document.querySelector('.cv-list')?.textContent || '') };
    ta.value = '';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    // 3. a long session opens in slices: a few items at once, the rest after
    const long = 'smoke-long';
    cv._feed({ sid: long, type: 'session.started', provider: 'claude', cwd: '/tmp/smoke-long', mode: 'ask' });
    for (let i = 0; i < 800; i++) {
      cv._feed({ sid: long, type: 'message.user', text: 'question ' + i });
      cv._feed({ sid: long, type: 'message.block', id: 'l' + i, block: 0, kind: 'text', text: `answer **${i}**\n\n\`\`\`js\nconst n = ${i};\n\`\`\`` });
      cv._feed({ sid: long, type: 'message.end', id: 'l' + i });
    }
    await frame();
    cv._show(long);                                        // one conversation: no tab to press; the view's own way to put a session on screen
    const atOnce = document.querySelectorAll('.cv-list > .it').length;
    for (let k = 0; k < 200 && document.querySelectorAll('.cv-list > .it').length < 400; k++) await new Promise((r) => setTimeout(r, 50));
    const all = document.querySelectorAll('.cv-list > .it').length;
    const older = document.querySelector('.cv-older')?.textContent;
    document.querySelector('.cv-older')?.click();
    for (let k = 0; k < 200 && document.querySelectorAll('.cv-list > .it').length < 500; k++) await new Promise((r) => setTimeout(r, 50));
    out.long = { atOnce, all, older, paged: document.querySelectorAll('.cv-list > .it').length, first: document.querySelector('.cv-list > .it .us-text')?.textContent };
    // back to the real session; the made-up ones end
    cv._show(sid);
    cv._feed({ sid: long, type: 'session.ended', reason: 'stopped' });
    cv._feed({ sid: other, type: 'session.ended', reason: 'stopped' });
    await frame();
    return out;
  });
  check('rendering: a streaming reply keeps one element from first word to last', drawn.stream.replaced === 0, JSON.stringify(drawn.stream));
  check('rendering: it rises in once, and nothing already on screen rises again', drawn.stream.rises <= 1 && drawn.stream.reRisen === 0, JSON.stringify(drawn.stream));
  check('rendering: it ends fully opaque, drawn as the whole text would be, its code coloured', drawn.stream.opacity === '1' && drawn.stream.same && drawn.stream.code >= 2, JSON.stringify(drawn.stream));
  check('rendering: typing survives meta events — same textarea, focus, caret, words', drawn.composer.same && drawn.composer.focused && drawn.composer.caret === 4 && drawn.composer.value === 'half a thought', JSON.stringify(drawn.composer));
  check('rendering: the toolbar is patched, not rebuilt (the model select is the same element)', drawn.composer.selectKept, JSON.stringify(drawn.composer));
  check('rendering: a session not on screen draws nothing on it', drawn.composer.bgQuiet, JSON.stringify(drawn.composer));
  check('rendering: a long session opens with a few items at once, the rest in slices', drawn.long.atOnce <= 40 && drawn.long.all === 400, JSON.stringify(drawn.long));
  check('rendering: "show earlier" adds a page above, not everything', drawn.long.older === 'show 1200 earlier' && drawn.long.paged === 500 && drawn.long.first === 'question 550', JSON.stringify(drawn.long));
  await page.waitForSelector('.cv-list .it.tl.tk-edit', { timeout: 8000 });

  // leaving and coming back keeps the session
  await page.click('#nav-feed');
  await page.waitForFunction(() => !document.querySelector('.code-root'), null, { timeout: 10000 });
  const stageBack = await page.evaluate(() => [document.getElementById('stage').getBoundingClientRect().width, innerWidth]);
  check('leaving Code gives the orb the whole room again', stageBack[0] === stageBack[1], String(stageBack));
  await page.click('#nav-code');
  await page.waitForSelector('.cv-list .it.tl.tk-edit', { timeout: 8000 });
  check('coming back, the session is still there', true);

  // DONE FROM HERE (Colin, 18 Nov 2026: "it would be cool if orion could actually do stuff straight from the home screen
  // too"): on the home screen a line for kode, the yes, and it runs there with the room shut; a card over the chat bar
  // follows it to its end, and the presence says how it went (main.js homeRun, sayOutcome; src/home-run.js)
  console.log('\n  done from here:');
  await page.click('#nav-orb');
  await page.waitForFunction(() => !document.querySelector('.code-root:not(.leaving)') && !document.body.classList.contains('in-code'), null, { timeout: 10000 });
  const linesBefore = await page.evaluate(() => document.querySelectorAll('#chat-history .hl-ai').length);
  await page.fill('#chat-input', 'kode: say hello from home');
  await page.press('#chat-input', 'Enter');
  await page.waitForSelector('.consent-card .consent-once', { timeout: 8000 });
  const asked = await page.evaluate(() => ({ title: document.querySelector('.consent-title')?.textContent, yes: document.querySelector('.consent-once')?.textContent, always: !!document.querySelector('.consent-always') }));
  check('the yes is asked every time, and it is from here', asked.title === 'Do it in kode, from here?' && asked.yes === 'yes, from here' && !asked.always, JSON.stringify(asked));
  await page.click('.consent-card .consent-once');
  await page.waitForSelector('#home-run', { timeout: 15000 });
  await shot('5a-home-run');
  await page.waitForFunction(() => document.querySelector('#home-run')?.dataset.tone === 'done', null, { timeout: 30000 }).catch(() => {});
  const ran = await page.evaluate(() => {
    const c = document.querySelector('#home-run'), r = c?.getBoundingClientRect(), air = document.querySelector('#chat-air'), chat = (air && getComputedStyle(air).visibility !== 'hidden' ? air : document.querySelector('#chat .chat-menu'))?.getBoundingClientRect();
    return { tone: c?.dataset.tone, head: c?.querySelector('.hr-head')?.textContent, line: c?.querySelector('.hr-line')?.textContent,
      inCode: document.body.classList.contains('in-code'), room: !!document.querySelector('.code-root:not(.leaving)'),
      cardBottom: r ? Math.round(r.bottom) : null, chatTop: chat ? Math.round(chat.top) : null, close: !c?.querySelector('.hr-close')?.hidden };
  });
  check('…a card stands over the chat bar and follows it to its end: done in the folder, with the coder\'s words', ran.tone === 'done' && /^Done in /.test(ran.head || '') && /again: say hello from/.test(ran.line || '') && ran.close, JSON.stringify(ran));
  check('…over the chat bar and its air mark, not on them', ran.cardBottom != null && ran.chatTop != null && ran.cardBottom <= ran.chatTop + 1, JSON.stringify(ran));
  check('…and the room never opened', !ran.inCode && !ran.room, JSON.stringify(ran));
  await page.waitForFunction((n) => document.querySelectorAll('#chat-history .hl-ai').length > n, linesBefore, { timeout: 30000 }).catch(() => {});
  const said = await page.evaluate(() => [...document.querySelectorAll('#chat-history .hl-ai')].map((x) => x.textContent.trim()).pop() || '');
  check('…and the presence says how it went', /say hello|again|done/i.test(said), said);
  // WORDS YOU CAN TAKE (Colin, 18 Nov 2026: "i can't highlight/ copy paste your messages"): at home a drag on the
  // lines scrolls them, so a double-click on one selects it whole, for the copy key
  const lineBox = await page.evaluate(() => { const l = [...document.querySelectorAll('#chat-history .hl-ai')].pop(); const r = l?.getBoundingClientRect(); return r && { x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2, text: l.textContent.trim() }; });
  if (lineBox) await page.mouse.dblclick(lineBox.x, lineBox.y);
  const picked = await page.evaluate(() => (window.getSelection()?.toString() || '').trim());
  check('…and a double-click on its line selects the line whole, to copy', !!lineBox && picked === lineBox.text, JSON.stringify({ picked, want: lineBox?.text }));
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  await shot('5b-home-done');
  await page.click('#home-run .hr-close');
  check('…and the card closes', !(await page.$('#home-run')));
  // back into the room for what follows: the same conversation, with the line in it
  await page.click('#nav-code');
  await page.waitForSelector('.cv-list .it.tl.tk-edit', { timeout: 8000 });
  const inRoom = await page.evaluate(() => [...document.querySelectorAll('.cv-list .us-text')].map((x) => x.textContent).pop());
  check('…and in kode it is the same conversation, the line in it', inRoom === 'say hello from home', String(inRoom));
  // …and kode's messages select as text: a drag across the coder's reply takes its words
  // (measured once it has stopped moving: the room rises in as it opens and the list settles to its foot after the
  // scroll, so a box read at once could be 100px from where the reply is by the time the mouse comes down; seen
  // on 1 Dec 2026, on main as well, whenever the machine was busy)
  const reply = await page.evaluate(async () => {
    const m = [...document.querySelectorAll('.cv-list .it.as')].pop();
    if (!m) return null;
    m.scrollIntoView({ block: 'center' });
    let r = m.getBoundingClientRect(), still = 0;
    for (let i = 0; i < 60 && still < 3; i++) {
      await new Promise((res) => setTimeout(res, 100));
      const n = m.getBoundingClientRect();
      still = Math.abs(n.top - r.top) < 0.5 && Math.abs(n.left - r.left) < 0.5 ? still + 1 : 0;
      r = n;
    }
    return { x0: r.left + 4, y0: r.top + r.height / 2, x1: r.right - 4, y1: r.top + r.height / 2, text: m.textContent };
  });
  if (reply) { await page.mouse.move(reply.x0, reply.y0); await page.mouse.down(); await page.mouse.move((reply.x0 + reply.x1) / 2, reply.y1, { steps: 4 }); await page.mouse.move(reply.x1, reply.y1, { steps: 4 }); await page.mouse.up(); }
  const took = await page.evaluate(() => (window.getSelection()?.toString() || '').trim());
  check('…and in kode a drag across the coder\'s reply selects its words, to copy', !!reply && took.length >= 6 && reply.text.includes(took.slice(0, 6)), JSON.stringify({ took: took.slice(0, 60) }));
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  await page.waitForTimeout(400);
  const csp = await page.evaluate(() => window.__csp);
  const codeErrors = errors.filter((e) => /code|y3k-code|127\.0\.0\.1/i.test(e));
  check('no page errors from Code', codeErrors.length === 0, codeErrors.join(' | '));
  check('no content-policy violations', csp.length === 0, csp.join(' | '));
  if (errors.length) console.log('  (other console errors:', errors.slice(0, 5).join(' | '), ')');
  await shot('6-final');

  // --- y3kode's front door (src/code/onboard.js) -------------------------------------
  // The glyph's name; a signed-out Claude Code shows how to sign in, never a key
  // field, while the open models still take theirs; the first-run card with its
  // two ways in; the copied command ending in --pair <CODE>; and, against a
  // second engine whose "yes on your computer" is held, the pairing screen
  // (which used to be painted over) and the approval window for a companion.
  console.log('\n  the front door:');
  const doorFrom = errors.length;
  const glyph = await page.evaluate(() => { const b = document.getElementById('nav-code'); return [b.title, b.getAttribute('aria-label')]; });
  check('the laptop glyph is called kode', glyph[0] === 'kode' && glyph[1] === 'kode', JSON.stringify(glyph));

  // Claude Code signed out, as the engine reports it (patched on the way back)
  const cmdUrl = `http://127.0.0.1:${enginePort}/v1/cmd`;
  await page.route(cmdUrl, async (route) => {
    const req = route.request();
    let body = {};
    try { body = JSON.parse(req.postData() || '{}'); } catch { /* not ours */ }
    if (req.method() !== 'POST' || !['provider.refresh', 'engine.hello'].includes(body.cmd)) return route.continue();
    const res = await route.fetch();
    const j = await res.json();
    if (Array.isArray(j.providers)) j.providers = j.providers.map((x) => (x.id === 'claude' ? { ...x, auth: 'signed-out', loginCommand: 'claude', keySet: false } : x));
    const headers = { ...res.headers() };
    delete headers['content-length'];
    return route.fulfill({ status: res.status(), headers, body: JSON.stringify(j) });
  });
  await page.click('.cv-iconbtn[title="Coding tools and keys"]');
  await page.click('.cv-drawer > .cv-acts .btn');
  // other tools' rows show a sign-in line of their own: wait for Claude Code's
  await page.waitForFunction(() => [...document.querySelectorAll('.cv-drawer .cv-prov')].some((r) => r.querySelector('.cv-provhead b')?.textContent === 'Claude Code' && r.querySelector('.ob-signin')), null, { timeout: 8000 });
  const claudeRow = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.cv-drawer .cv-prov')].find((r) => r.querySelector('.cv-provhead b')?.textContent === 'Claude Code');
    return row && { text: row.textContent, cmd: row.querySelector('.ob-signin code')?.textContent, inputs: row.querySelectorAll('input').length, useKey: !!row.querySelector('.ob-usekey') };
  });
  // (the engine here is patched to name `claude`, as one before 0.3.24 does: with a LAPSED sign-in that opens an
  // ordinary prompt and asks nothing, so the page names the command that opens the sign-in, src/code/sign-in.js)
  check('a signed-out Claude Code says how to sign in: `claude auth login`, even from an engine that names `claude`', claudeRow?.cmd === 'claude auth login' && /Sign in to Claude Code.*[Oo]pen Terminal, run claude auth login, approve the page that opens in your browser, then come back/.test(claudeRow.text), JSON.stringify(claudeRow));
  check('…and shows no key field (only "Use an API key instead")', claudeRow?.inputs === 0 && claudeRow.useKey, JSON.stringify(claudeRow));
  const viaKeys = await page.evaluate(() => document.querySelectorAll('.cv-drawer .cv-vias .cv-keyin').length);
  check('the open models reached through OpenCode still ask for their key', viaKeys === 8, String(viaKeys));
  await shot('7-signin');
  await page.click('.cv-drawerhead .cv-iconbtn');
  // a fresh start: /new stops the conversation left and goes back to the folders, as Claude Code's /clear does
  await page.fill('.cv-input', '/new');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.ob-gate', { timeout: 8000 });
  for (let k = 0; k < 100 && engine.sessionCount !== 0; k++) await new Promise((r) => setTimeout(r, 100));
  check('/new stops the conversation left and starts afresh from the folders', engine.sessionCount === 0, String(engine.sessionCount));
  const gate = await page.evaluate(() => ({ text: document.querySelector('.ob-gate')?.textContent, cont: !!document.querySelector('.ob-continue') }));
  check('the folder screen asks for the sign-in before a folder and a mode', /Sign in to Claude Code first/.test(gate.text || '') && /run claude auth login, approve the page/.test(gate.text || '') && !gate.cont, JSON.stringify(gate));
  await shot('7b-signin-gate');
  // THEN COME BACK (2026-11-27): signed in, in a terminal, and the page is come back to. It looks again by itself;
  // "Check again" was below the fold on Colin's screen, and the step stayed after he had signed in.
  const looked = [];
  const onLook = (req) => {
    if (req.url() !== cmdUrl || req.method() !== 'POST') return;
    try { if (JSON.parse(req.postData() || '{}').cmd === 'provider.refresh') looked.push(Date.now()); } catch { /* not ours */ }
  };
  page.on('request', onLook);
  await page.unroute(cmdUrl);
  // (back from the terminal with no text field holding the focus: then Enter is the button's, as below. Back into
  // the composer, the button leaves the focus where it was, as it does for anyone typing.)
  await page.evaluate(() => { document.activeElement?.blur?.(); window.dispatchEvent(new Event('focus')); });
  const backAgain = await page.waitForSelector('.ob-continue', { timeout: 12000 }).then(() => true, () => false);
  page.off('request', onLook);
  check('signed in, and the page come back to: y3kode is asked again by itself and the sign-in step goes (no "Check again" pressed)', backAgain && looked.length >= 1, JSON.stringify({ backAgain, looks: looked.length }));
  const cont = await page.evaluate(() => ({ text: document.querySelector('.ob-continue')?.textContent, focused: document.activeElement?.classList.contains('ob-continue'), gate: !!document.querySelector('.ob-gate') }));
  check('signed in: one button to start afresh (after /new), focused for Enter', /^Start in y3k-smoke-repo-\w+ · Claude · ask/.test(cont.text || '') && cont.focused && !cont.gate, JSON.stringify(cont));
  await shot('8-continue');

  const BUILDS = [['mac', 'arm64', 'Mac · Apple silicon'], ['mac', 'x64', 'Mac · Intel'], ['win', 'x64', 'Windows'], ['win', 'arm64', 'Windows on Arm'], ['linux', 'x64', 'Linux'], ['linux', 'arm64', 'Linux on Arm']];
  // first run: this browser disconnected
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE });
  await page.route(`${SITE}/api/code/setup`, (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, command: `npx -y ${SITE}/code/dl/SMOKETOKEN/y3k-code.tgz`, download: '/api/code/engine.tgz', appUrl: null, expiresAt: Date.now() + 86400000, node: '20.6',
      builds: BUILDS.map(([os, arch, label]) => ({ os, arch, label, url: `https://dl.test/y3k-${os}-${arch}.bin` })) }) }));
  await page.click('.cv-iconbtn[title="Coding tools and keys"]');
  await page.click('.cv-drawer >> text=Disconnect this browser');
  await page.waitForSelector('.ob-first .ob-copystart', { timeout: 8000 });
  const first = await page.evaluate(() => ({
    app: document.querySelector('.ob-apppath')?.textContent, cmd: document.querySelector('.ob-cmdpath')?.textContent,
    buttons: [...document.querySelectorAll('.ob-first .btn-allow')].map((b) => b.textContent),
    open: [...document.querySelectorAll('.ob-apppath button')].some((b) => b.textContent === 'Open the y3k app'),
    dl: document.querySelector('.ob-apppath a.ob-dl')?.getAttribute('href'),
    here: document.querySelector('.ob-build[aria-pressed="true"]')?.textContent,
  }));
  // the build this browser says it is on (headless Chromium says what its machine is): the one chosen, offered, and linked
  const here = BUILDS.find(([, , label]) => first.here === label + 'this computer');
  check('first run: y3kode is better on desktop (this computer\'s build chosen), or one line for Terminal', /y3kode is better on desktop/.test(first.app || '') && /Or start it from Terminal/.test(first.cmd || '')
    && !!here && first.buttons.includes('Download for ' + here[2]) && first.dl === `https://dl.test/y3k-${here[0]}-${here[1]}.bin`
    && first.open && first.buttons.includes('Copy the start command'), JSON.stringify(first));
  await shot('9-first-run');
  await page.click('.ob-copystart');
  await page.waitForSelector('.ob-after .ob-watch', { timeout: 8000 });
  const copiedCmd = await page.evaluate(async () => ({
    shown: document.querySelector('.ob-after .ob-cmd')?.textContent,
    clip: await navigator.clipboard.readText().catch((e) => 'unreadable: ' + e.message),
    steps: [...document.querySelectorAll('.ob-steps li')].map((li) => li.textContent),
    watch: document.querySelector('.ob-watch')?.textContent,
  }));
  const PAIRED = /^npx -y \S+\/code\/dl\/SMOKETOKEN\/y3k-code\.tgz --pair [ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;
  check('Copy the start command copies it, ending in --pair <CODE>', PAIRED.test(copiedCmd.clip) && copiedCmd.clip === copiedCmd.shown, JSON.stringify(copiedCmd));
  check('then: Open Terminal · Paste · Press Return, and it waits by itself', copiedCmd.steps.length === 3 && /Open Terminal/.test(copiedCmd.steps[0]) && /Waiting for y3kode to start/.test(copiedCmd.watch || ''), JSON.stringify(copiedCmd.steps));
  await shot('10-copied');

  // a second engine, whose yes is held until this script gives it
  let answer = null;
  const store2 = createStore(join(tmp, 'engine2'));
  const engine2 = createEngine({ store: store2, consent: () => new Promise((res) => { answer = res; }), env: { ...process.env, FAKE_CLAUDE_LOG: join(tmp, 'fake2.log') }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
  const pairing2 = createPairing({ load: store2.tokens, save: store2.setTokens });
  const http2 = createHttp({ engine: engine2, pairing: pairing2, origins: [SITE] });
  const port2 = await http2.listen(0);
  try {
    await page.goto(`${SITE}/#y3k-code=${port2}-${pairing2.issueCode()}`, { waitUntil: 'commit' });
    await page.waitForSelector('.ob-pairing .ob-approve', { timeout: 30000 });
    await page.waitForTimeout(800); // what used to paint over it came right after
    const asking = await page.evaluate(() => ({ title: document.querySelector('.ob-pairing .cv-title')?.textContent, btn: !!document.querySelector('.ob-pairing .ob-approve') }));
    check('the pairing screen stays up while the computer is asked', asking.title === 'Say yes on your computer' && asking.btn, JSON.stringify(asking));
    await shot('11-pairing');
    answer?.(true);
    await page.waitForSelector('.cv-pick', { timeout: 15000 });
    check('said yes on the computer: paired, on to the folders', pairing2.list().length === 1);
    const other = realpathSync(mkdtempSync(join(tmp, 'untrusted-')));
    const opening = engine2.handle({ cmd: 'workspace.open', path: other });
    await page.waitForSelector('.cv-banner .ob-ask .ob-approve', { timeout: 10000 });
    const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), page.click('.cv-banner .ob-ask .ob-approve')]);
    check('a consent pending on a companion opens its approval window', popup.url() === `http://127.0.0.1:${port2}/approve`, popup.url());
    await popup.close();
    await shot('12-approve');
    answer?.(false);
    await opening;
    await page.waitForFunction(() => !document.querySelector('.cv-banner .ob-ask'), null, { timeout: 8000 });
  } finally {
    engine2.shutdown();
    await http2.close();
  }
  // Probing a port nobody listens on is how the watch looks; the browser logs
  // each refusal. Anything else from the front door is a failure.
  const doorErrors = errors.slice(doorFrom).filter((e) => /code|y3k|127\.0\.0\.1/i.test(e) && !/127\.0\.0\.1:478\d\d\/v1\/hello.*(ERR_CONNECTION_REFUSED|Failed to fetch)|net::ERR_CONNECTION_REFUSED/.test(e));
  check('no page errors from the front door', doorErrors.length === 0, doorErrors.join(' | '));
} catch (err) {
  failures++;
  console.log('  ✗ ' + (err?.message || err));
  await shot('error').catch(() => {});
  if (errors.length) console.log('  console:', errors.slice(0, 8).join('\n    '));
  if (process.env.SMOKE_VERBOSE) console.log(serverLog.slice(-3000));
} finally {
  await browser.close().catch(() => {});
  engine.shutdown();
  await http.close();
  server.kill('SIGTERM');
  rmSync(tmp, { recursive: true, force: true });
  rmSync(repo, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll smoke checks passed.');
process.exit(failures ? 1 : 0);
