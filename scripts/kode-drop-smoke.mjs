#!/usr/bin/env node
// A PICTURE DROPPED ON KODE, in a real browser (Colin, 29 Nov 2026: "diagnose
// and fix why my images aren't able to be dragged into the screen, and i
// noticed once that you could only upload 4 images at a time -- there should
// not be a limit at all"). The site (a throwaway server, an ordinary account),
// the engine in this process with the stand-in `claude` (test/fakes/claude.mjs)
// and Chromium, paired with it as a browser that paired before is.
//
// A picture is dropped the way the Finder hands one over: a real drag of
// files on disk, through Chromium's own drag machinery (the DevTools
// protocol's Input.dispatchDragEvent: dragEnter, dragOver, drop at a point),
// so the page meets it as types ["Files"] and a File, and the browser — not
// this script — decides whether the drop is delivered: only when a dragover
// was cancelled and left a drop effect other than "none". (A DataTransfer made
// by a script cannot say that: Chromium ignores a drop effect set on one, and
// every drop reads as refused.) What the page answered is read by a listener
// of the window's own, put on after kode's. Three states, as the person meets them:
//   none   no conversation yet (the folders): it waits for the first message
//   live   a conversation on screen: it joins the composer wherever it lands,
//          the chat bar included (the composer IS the bar then)
//   ended  the conversation has ended (as /exit leaves it): taken all the same,
//          as a typed line is, and the next line continues it with the picture
// and then six pictures at once, which all go (no count), and the composer
// naming the model chosen, not the one that answered last.
//
//   node scripts/kode-drop-smoke.mjs [--shots <dir>] [--size 1440x900]
//   (PORT=<n> serves the site on that port; SMOKE_SLOW=<n> makes every wait n
//   times as long; PW_CORE=<folder> finds a playwright-core there)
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
const [W, H] = (argv.includes('--size') ? argv[argv.indexOf('--size') + 1] : '1440x900').split('x').map(Number);
const SLOW = Math.max(1, Number(process.env.SMOKE_SLOW) || 1);
const T = (ms) => ms * SLOW;

let failures = 0;
const check = (name, cond, detail = '') => { console.log(`${cond ? '  ✓' : '  ✗'} ${name}${!cond && detail ? ` — ${detail}` : ''}`); if (!cond) failures++; };

// Playwright where it is installed; failing that, a playwright-core in the
// folder PW_CORE names, with the headless Chromium already in this computer's
// cache (a core newer than the cache asks for a build that is not there, so
// it is handed the path).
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
// (found before anything is started: a run that cannot find its browser leaves nothing behind)
const { chromium } = await loadPlaywright();

const tmp = mkdtempSync(join(tmpdir(), 'y3k-drop-smoke-'));
const repo = realpathSync(mkdtempSync(join(homedir(), 'y3k-drop-smoke-repo-')));
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
execSync('git init -q && git -c user.email=s@s -c user.name=s add . && git -c user.email=s@s -c user.name=s commit -qm first', { cwd: repo });
mkdirSync(join(tmp, 'data'));
const sitePort = Number(process.env.PORT) || await freePort();
const SITE = `http://localhost:${sitePort}`;

// --- the site: no key of its own, a stand-in for Anthropic's API -------------------
let serverLog = '';
const server = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], {
  cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, PORT: String(sitePort), DATA_DIR: join(tmp, 'data'), FOUNDER_PASSWORD: 'drop-smoke-' + Math.random().toString(36).slice(2),
    CODE_ROLLOUT: 'all', ANTHROPIC_API_KEY: '', FAKE_BRAIN_SCRIPT: 'handoff', RENDER: '' },
});
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
let browser = null, engine = null;
const cleanup = async () => {
  await browser?.close().catch(() => {});
  engine?.shutdown?.();
  server.kill('SIGTERM');
  rmSync(tmp, { recursive: true, force: true });
  rmSync(repo, { recursive: true, force: true });
};
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${SITE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
  // the person: an account like any other, made the way the entrance makes one
  const who = 'drop' + Math.random().toString(36).slice(2, 7);
  const ACCOUNT = { email: `${who}@example.com`, password: 'a-long-password-' + who };
  const made = await fetch(`${SITE}/api/auth/signup`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...ACCOUNT, username: who, age17: true, terms: true }) });
  if (!made.ok) throw new Error('could not make an account: ' + made.status);
  const ME = (await made.json()).user.id;

  // --- the engine, with the stand-in claude, this browser already paired -------------
  const store = createStore(join(tmp, 'engine'));
  store.setConfig({ signIn: true });
  store.setFolder(repo, { trusted: true, trustedAt: Date.now(), lastUsed: Date.now(), name: repo.split('/').pop(), isGit: true });
  // (a settings folder of the run's own: the stand-in keeps its transcripts there, so a conversation that has
  // ended can be continued, and the engine never looks in the person's own ~/.claude for one)
  engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(tmp, 'fake.log'), CLAUDE_CONFIG_DIR: join(tmp, 'claude') },
    bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') }, door: () => null });
  // every command the page sends, as the engine is handed it
  const heard = [];
  const handle = engine.handle.bind(engine);
  engine.handle = (o, meta) => { heard.push(o); return handle(o, meta); };
  const pairing = createPairing({ load: store.tokens, save: store.setTokens });
  const http = createHttp({ engine, pairing, origins: [SITE] });
  const enginePort = await http.listen(0);
  const token = pairing.mint({ origin: SITE, agent: 'drop-smoke', preapproved: true });

  // --- the browser -------------------------------------------------------------------
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const view = { viewport: { width: W, height: H }, deviceScaleFactor: 1 };
  const ctx = await browser.newContext({ ...view, permissions: ['local-network-access'] }).catch(() => browser.newContext(view));
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
  // A y3kode of the person's own may be running on this computer, on one of
  // its ten ports: the front door must find none there, and never knock.
  await ctx.route(/^http:\/\/127\.0\.0\.1:478(2\d|30)\//, (route) => route.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(T(30000));
  page.setDefaultNavigationTimeout(T(120000));
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.addInitScript(([port, tok, by]) => {
    if (window !== window.top) return;   // the page's own sandboxed frames have no storage
    localStorage.setItem('y3k-code:pair', JSON.stringify({ port, token: tok, by }));
    // every toast, as it is shown
    window.__toasts = [];
    addEventListener('DOMContentLoaded', () => {
      const t = document.getElementById('toast');
      if (t) new MutationObserver(() => { if (t.classList.contains('show') && t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    });
  }, [enginePort, token, ME]);
  const shot = async (name) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}.png`) }); } };
  const until = async (fn, ms) => { for (const end = Date.now() + T(ms); Date.now() < end;) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };

  // A DROP, AS THE FINDER MAKES ONE. `where` names a place on the page; `n`
  // pictures (PNGs drawn in the page, each a colour and its number, saved to
  // disk) are dragged there and let go.
  // → { at, over: { prevented, effect }, delivered, lit, chatLit, kode, chat, toasts }
  const cdp = await ctx.newCDPSession(page);
  let pictures = null;
  const picturesOnDisk = async () => {
    if (pictures) return pictures;
    const b64 = await page.evaluate(async () => {
      const out = [];
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas'); c.width = 160; c.height = 100;
        const g = c.getContext('2d');
        g.fillStyle = `hsl(${(i * 67 + 200) % 360} 70% 55%)`; g.fillRect(0, 0, 160, 100);
        g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.fillText(String(i + 1), 62, 70);
        out.push(c.toDataURL('image/png').split(',')[1]);
      }
      return out;
    });
    mkdirSync(join(tmp, 'pictures'), { recursive: true });
    pictures = b64.map((d, i) => { const p = join(tmp, 'pictures', `screenshot-${i + 1}.png`); writeFileSync(p, Buffer.from(d, 'base64')); return p; });
    return pictures;
  };
  const dropAt = async (where, n = 1) => {
    const files = (await picturesOnDisk()).slice(0, n);
    const pt = await page.evaluate(pointFor, where);
    if (!pt) return { at: null };
    await page.evaluate(() => {
      // what the page answered: a listener of the window's, put on after kode's (listeners run in the order they were added)
      if (window.__dragSpy) for (const [t, fn] of window.__dragSpy) removeEventListener(t, fn);
      const d = window.__drag = { over: null, dropped: false };
      window.__dragSpy = [['dragover', (e) => { d.over = { prevented: e.defaultPrevented, effect: e.dataTransfer?.dropEffect, types: [...(e.dataTransfer?.types || [])] }; d.lit = !!document.querySelector('.code-root.cv-dropping'); d.chatLit = !!document.querySelector('#chat.drag'); }],
        ['drop', () => { d.dropped = true; }]];
      for (const [t, fn] of window.__dragSpy) addEventListener(t, fn);
      d.k0 = document.querySelectorAll('.code-root:not(.leaving) .cv-dock .cv-att, .code-root:not(.leaving) .cv-home:not([hidden]) .cv-waitpics .cv-att').length;
      d.c0 = !!document.getElementById('chat-thumb')?.getAttribute('src');
      d.t0 = window.__toasts.length;
    });
    const data = { items: [], files, dragOperationsMask: 1 | 2 | 16 };   // copy, link, move: what the Finder offers
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', { type, x: pt.x, y: pt.y, data });
    await page.waitForTimeout(T(900));   // the pictures read, the composer drawn
    return { at: pt.at, ...(await page.evaluate(() => {
      const d = window.__drag;
      const k = document.querySelectorAll('.code-root:not(.leaving) .cv-dock .cv-att, .code-root:not(.leaving) .cv-home:not([hidden]) .cv-waitpics .cv-att').length;
      const c = !!document.getElementById('chat-thumb')?.getAttribute('src');
      return { over: d.over, delivered: d.dropped, opened: !!d.over && !d.over.prevented, lit: !!d.lit, chatLit: !!d.chatLit, kode: k - d.k0, chat: c && !d.c0, toasts: window.__toasts.slice(d.t0) };
    })) };
  };
  // where each place is: its middle, and what is under it there
  const pointFor = (where) => {
    const box = (sel) => { const el = document.querySelector(sel); const r = el?.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
    const mid = (r) => (r ? [r.left + r.width / 2, r.top + r.height / 2] : null);
    let pt = null;
    if (where === 'home') pt = mid(box('.code-root:not(.leaving) .cv-home'));
    else if (where === 'list') pt = mid(box('.code-root:not(.leaving) .cv-scroll'));
    else if (where === 'composer') pt = mid(box('.cv-composer .cv-input'));
    else if (where === 'toolbar') pt = mid(box('.code-root:not(.leaving) .cv-bar'));
    else if (where === 'chat') pt = mid(box('#chat-input')) || mid(box('#chat'));
    else if (where === 'bar-edge') {
      // a point in the chat bar that is not the composer: its frame, round the composer
      const r = box('#chat');
      if (r) {
        const tries = [];
        for (let d = 1; d < 40; d += 2) tries.push([r.left + d, r.top + r.height / 2], [r.right - d, r.top + r.height / 2], [r.left + r.width / 2, r.top + d], [r.left + r.width / 2, r.bottom - d]);
        pt = tries.find(([x, y]) => { const el = document.elementFromPoint(x, y); return el && el.closest('#chat') && !el.closest('.cv-composer'); }) || null;
      }
    } else if (where === 'middle') pt = [innerWidth / 2, innerHeight / 2];
    if (!pt) return { at: null };
    const [x, y] = pt;
    const el = document.elementFromPoint(x, y);
    const said = (e) => (e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...(e.classList || [])].slice(0, 2).map((c) => '.' + c).join('') : 'nothing');
    return { x: Math.round(x), y: Math.round(y), at: said(el) };
  };
  const clearAll = () => page.evaluate(() => {
    for (let i = 0; i < 50; i++) { const b = document.querySelector('.code-root:not(.leaving) .cv-att button, .cv-waitpics .cv-att button'); if (!b) break; b.click(); }
    document.getElementById('chat-thumb')?.getAttribute('src') && document.getElementById('chat-thumb').click();
  });
  const report = (name, r) => console.log(`    ${name}: at ${r.at}; types ${JSON.stringify(r.over?.types || [])}; dragover ${r.over ? (r.over.prevented ? 'cancelled' : 'NOT cancelled') + ', effect ' + r.over.effect : 'never heard'}; ${r.delivered ? 'drop delivered' : r.opened ? 'NO DROP: the browser opens the file over the page' : 'NO DROP: refused (the no-entry pointer)'}; kode +${r.kode}${r.chat ? '; the presence\'s chat took it' : ''}${r.toasts?.length ? '; toast: ' + r.toasts.join(' / ') : ''}`);

  await page.goto(SITE);
  await page.waitForSelector('#login-email', { state: 'visible', timeout: T(30000) });
  if (await page.getAttribute('#login-form', 'data-mode') === 'signup') await page.click('#login-toggle');
  await page.fill('#login-email', ACCOUNT.email);
  await page.fill('#login-pass', ACCOUNT.password);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.body.classList.contains('in-home'), null, { timeout: T(30000) });
  await page.waitForSelector('#nav-code:not([hidden])', { timeout: T(30000) });
  await page.click('#nav-code');
  await page.waitForSelector('.cv-folderrow', { timeout: T(30000) });
  await page.waitForTimeout(T(800));

  // --- NONE: no conversation yet --------------------------------------------------------
  console.log('\nno conversation yet (the folders):');
  let r = await dropAt('home'); report('on the room', r);
  check('a picture let go on the room waits for the first message', r.delivered && r.kode === 1 && !r.chat, JSON.stringify(r));
  await shot('1-none-waiting');
  r = await dropAt('chat'); report('on the presence\'s chat bar', r);
  check('on the presence\'s own chat bar (no composer in it yet) it is the presence\'s, as Colin asked on 25 Oct', r.delivered && r.chat && r.kode === 0, JSON.stringify(r));
  await clearAll();

  // --- LIVE: a conversation on screen ---------------------------------------------------
  await page.click('.cv-folderrow');
  await page.click('.cv-modecard.m-ask', { timeout: T(15000) });
  await page.waitForSelector('#chat .cv-composer .cv-input', { timeout: T(20000) });
  await page.waitForTimeout(T(800));
  await clearAll();
  console.log('\na conversation on screen:');
  for (const where of ['list', 'composer', 'toolbar', 'middle', 'bar-edge']) {
    r = await dropAt(where); report(where, r);
    if (r.at === null) { check(`${where}: there is such a place`, where === 'bar-edge', 'nowhere to drop'); continue; }
    check(`live, on the ${where}: it joins the composer`, r.delivered && r.kode === 1 && !r.chat, JSON.stringify(r));
    await clearAll();
  }
  r = await dropAt('composer'); await shot('2-live-taken');
  await clearAll();
  // a picture's address from another page, with no file (as Firefox, or Safari from another site, hands one
  // over): into the composer as words, for the coder to fetch (the page cannot)
  await page.fill('#chat .cv-input', '');
  const ap = await page.evaluate(pointFor, 'list');
  const items = [{ mimeType: 'text/uri-list', data: 'https://example.com/page' },
    { mimeType: 'text/html', data: '<a href="https://example.com/page"><img src="https://cdn.example.com/cat.png"></a>' }];
  for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', { type, x: ap.x, y: ap.y, data: { items, dragOperationsMask: 1 | 2 | 16 } });
  await page.waitForTimeout(T(500));
  const words = await page.inputValue('#chat .cv-input');
  console.log(`    a picture's address, no file: the composer says ${JSON.stringify(words)}`);
  check('a picture\'s address from another page goes into the composer as words', words === 'a picture from https://cdn.example.com/cat.png', words);
  check('…and the page stays where it was', new URL(page.url()).origin === new URL(SITE).origin, page.url());
  await page.fill('#chat .cv-input', '');

  // the composer names the model CHOSEN (Colin: "i have opus 5.5 selected rn but the chat name is still 'Fable 5.2'")
  await page.fill('#chat .cv-input', 'hello there');
  await page.keyboard.press('Enter');
  await until(() => page.evaluate(() => document.querySelectorAll('.cv-list .it.as, .cv-list .it.assistant, .cv-list .it').length > 1), 15000);
  await until(() => page.evaluate(() => !document.querySelector('.cv-working')), 15000);
  const nameNow = () => page.evaluate(() => ({ name: document.querySelector('#chat .cv-whoname')?.textContent || '', title: document.querySelector('#chat .cv-who')?.title || '' }));
  const before = await nameNow();
  console.log(`    the composer's name after a reply: ${before.name} (${before.title})`);
  await page.click('.cv-bar .cv-sel .gs-btn');
  await page.waitForSelector('.gs-opt .gs-label', { timeout: T(10000) });
  const opus = await page.evaluate(() => [...document.querySelectorAll('.gs-opt .gs-label')].map((e) => e.textContent).find((t) => /Opus 5\.5/.test(t)) || null);
  check('the picker offers Opus 5.5', !!opus, String(opus));
  if (opus) {
    await page.click(`.gs-opt:has(.gs-label:text-is("${opus}"))`);
    // mid-session it asks first: continue
    if (await page.waitForSelector('.cv-dlg-yes', { timeout: T(4000) }).catch(() => null)) await page.click('.cv-dlg-yes');
    await until(() => page.evaluate(() => /Opus 5\.5/.test(document.querySelector('#chat .cv-whoname')?.textContent || '')), 8000);
    const after = await nameNow();
    console.log(`    the composer's name once Opus 5.5 is chosen: ${after.name} (${after.title})`);
    check('the composer names the model chosen, in full, at once: Opus 5.5', after.name === 'Opus 5.5', JSON.stringify(after));
    check('the last reply\'s model is still said, in its title', /Haiku 4\.5/.test(after.title), after.title);
    await shot('3-model-named');
  }

  // --- MANY: six at once ----------------------------------------------------------------
  console.log('\nsix pictures at once:');
  heard.length = 0;
  r = await dropAt('composer', 6); report('six on the composer', r);
  check('six pictures at once: all six join the composer (no count)', r.delivered && r.kode === 6 && !(r.toasts || []).some((t) => /at most/.test(t)), JSON.stringify(r));
  await shot('4-six-pictures');
  await page.fill('#chat .cv-input', 'what do these six show?');
  await page.keyboard.press('Enter');
  await until(() => heard.some((o) => o.cmd === 'session.send'), 15000);
  const six = heard.find((o) => o.cmd === 'session.send');
  const put = heard.filter((o) => o.cmd === 'files.put');
  console.log(`    sent: ${six ? `${(six.attachments || []).length} as pictures in the message, ${put.length} saved in the folder` : 'nothing'}; text: ${JSON.stringify(six?.text || '').slice(0, 300)}`);
  // (y3kode 0.3.25 takes a hundred in one message, within its door: all six go in the message itself; past the
  // hundred, or the door's budget, the rest are saved in the folder and named, test/kode-drop.test.mjs splitPictures)
  check('all six go to the coder, in the message itself (y3kode 0.3.25 takes a hundred), none left behind',
    !!six && (six.attachments || []).length === 6 && put.length === 0, JSON.stringify({ inline: six?.attachments?.length, put: put.map((p) => p.name) }));
  check('the composer is empty once they are sent', await until(() => page.evaluate(() => !document.querySelector('.code-root .cv-dock .cv-att')), 8000));
  await until(() => page.evaluate(() => !document.querySelector('.cv-working')), 15000);

  // --- ENDED: the conversation has ended --------------------------------------------------
  await page.fill('#chat .cv-input', '/exit');
  await page.keyboard.press('Enter');
  const ended = await until(() => page.evaluate(() => /goes on from here/.test(document.querySelector('#chat .cv-input')?.placeholder || '')), 15000);
  check('/exit ends the conversation, and the composer says a line goes on from here', ended);
  console.log('\nthe conversation has ended:');
  await page.waitForTimeout(T(600));
  for (const where of ['list', 'composer']) {
    r = await dropAt(where); report(where, r);
    check(`ended, on the ${where}: taken as a typed line would be`, r.delivered && r.kode === 1 && !r.chat, JSON.stringify(r));
    if (where === 'list') await clearAll();
  }
  await shot('5-ended-taken');
  heard.length = 0;
  await page.fill('#chat .cv-input', 'and what is in this one?');
  await page.keyboard.press('Enter');
  await until(() => heard.some((o) => o.cmd === 'session.send'), 20000);
  const res = heard.find((o) => o.cmd === 'session.resume'), went = heard.find((o) => o.cmd === 'session.send');
  check('the line continues the conversation, and the picture goes with it', !!res && !!went && (went.attachments || []).length === 1 && heard.indexOf(res) < heard.indexOf(went),
    JSON.stringify(heard.map((o) => [o.cmd, (o.attachments || []).length])));
  await until(() => page.evaluate(() => !document.querySelector('.cv-working')), 15000);
  await shot('6-ended-sent');

  check('no page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
} catch (err) {
  check(String(err?.message || err).split('\n')[0], false);
  if (process.env.SMOKE_VERBOSE) console.log(serverLog.slice(-3000));
} finally {
  await cleanup();
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll drop checks passed.');
process.exit(failures ? 1 : 0);
