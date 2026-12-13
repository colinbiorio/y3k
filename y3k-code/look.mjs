// LOOKING AT A PAGE (0.3.27). Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode, so that
// mid-conversation ... Orion can browse the web, open and look at pages of the y3k site itself as screenshots".
//
// What this file is: which web addresses the engine will open for a presence at all (checkLookUrl), used by every
// door that opens one — a page in the person's own browser (browser.mjs, and computer use's `open`) and a page
// looked at as a picture (createLook, below: the `look` tool of a hands conversation, orb.mjs).
//
// THE LINES IT KEEPS.
//  - Only public pages: http or https, no name or password in the address, at most 2048 characters. Never this
//    computer or its own network: localhost and its names (*.localhost, *.local, *.internal, *.home.arpa, *.lan, a
//    name with no dot in it), and no private, loopback, link-local or metadata address written as a number (the guards
//    are a copy of fetchproxy.mjs's: the engine ships alone, apart from the site's code).
//  - Never the engine's own ports, whatever the host is called: y3kode's door listens on one of them, and a page
//    opened there could reach its approval page.
//
// A LOOK (createLook). A Chromium-family browser already on the computer (Google Chrome, Chromium, Microsoft Edge,
// Brave, or the chrome-headless-shell Playwright keeps), started headless with a throwaway profile in the engine's
// own tmp folder and nobody's sign-in, driven over its debugging pipe (--remote-debugging-pipe: no port is opened).
//  - Every request the page makes, its own and its frames' and workers', is paused and checked first: the same
//    public-only rules, and the name looked up so that every address it has is public; anything else is refused
//    before a connection is made. What the browser does not pause, a WebSocket, meets Chrome's own Local Network
//    Access checks, with every permission denied. No popups, no downloads, no dialogs.
//  - And every connection the browser makes goes through a way out of the engine's own (createPinProxy, on
//    127.0.0.1, for that one look): the name is looked up there, once, and the connection is made to the very
//    address that was checked. A name whose answer changes between a check and the browser's own lookup (DNS
//    rebinding) cannot take a look, its top-level page, a form it sends or a WebSocket, to this computer or its
//    network: the browser never looks a name up itself. UDP (QUIC, WebRTC) is off, so nothing goes around it.
//  - One look at a time (two may wait), 25 seconds at most, then the whole process tree is killed and the profile
//    removed, whatever happened (at once when y3kode stops, and anything an engine that crashed left is removed
//    when the next one starts). The picture stays in memory: it goes to the coder, and a small copy to the room.
//  - On macOS a browser that names its maker (Google Chrome, Microsoft Edge, Brave) is run only if its signature
//    checks and is that maker's: one written into a folder the person can write to is not run in its place.
//  - WebGL draws on SwiftShader, so a page like y3k's own room renders without a graphics card.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { lookup as dnsLookup } from 'node:dns/promises';
import { createServer, request as httpRequest } from 'node:http';
import { connect as netConnect, isIP } from 'node:net';
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { PORTS } from './http.mjs';
import { spawnChild, killTree, childEnv, resolveBin } from './proc.mjs';

export const URL_MAX = 2048;
export const ENGINE_PORTS = PORTS;   // 47821-47830 (http.mjs): wherever the companion's door may listen

export function isPrivateV4(ip) {
  const p = String(ip).split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true; // malformed → treat as unsafe
  return p[0] === 0 || p[0] === 10 || p[0] === 127
    || (p[0] === 100 && p[1] >= 64 && p[1] <= 127)       // CGNAT
    || (p[0] === 169 && p[1] === 254)                     // link-local + cloud metadata
    || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
    || (p[0] === 192 && p[1] === 168)
    || p[0] >= 224;                                       // multicast/reserved
}
export function isPrivateAddr(addr, family) {
  const a = String(addr).toLowerCase().replace(/^\[|\]$/g, '');
  if (family === 4 || /^\d+\.\d+\.\d+\.\d+$/.test(a)) return isPrivateV4(a);
  if (a === '::' || a === '::1') return true;
  if (/^f[cd]/.test(a)) return true;     // fc00::/7 unique-local
  if (/^fe[89a-f]/.test(a)) return true; // fe80::/10 link-local, and the old site-local fec0::/10
  if (/^ff/.test(a)) return true;        // ff00::/8 multicast
  // An IPv6 that embeds an IPv4 (v4-mapped, v4-compatible, NAT64) is only as safe as that inner v4.
  const embedded = embeddedV4(a);
  if (embedded) return isPrivateV4(embedded);
  return false;
}
// The IPv4 inside an IPv6 address, dotted or as a hex tail, for ::/96, ::ffff:/96 and the NAT64 prefixes 64:ff9b::/96
// and 64:ff9b:1::/48.
export function embeddedV4(a) {
  const dotted = a.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dotted && /^(::ffff:|::|64:ff9b:)/.test(a)) return dotted[1];
  const hexTail = a.match(/^(?:::ffff:|::|64:ff9b::|64:ff9b:1:[0-9a-f:]*:)(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexTail) {
    const hi = parseInt(hexTail[1], 16), lo = parseInt(hexTail[2], 16);
    if (Number.isFinite(hi) && Number.isFinite(lo)) return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return null;
}

// Names that are this computer or the network it sits on, never somewhere public.
export const NEARBY = /(^|\.)(localhost|local|internal|lan|home\.arpa)$/;

// → { href, host, hostname, port } | { error } — each error a plain sentence the presence can say.
// refusePorts: more ports to refuse beside ENGINE_PORTS (the one the door really listens on, the desktop's orb door).
// max: the longest address taken (a page's own requests may be longer than an address anyone types).
export function checkLookUrl(raw, { refusePorts = [], max = URL_MAX } = {}) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return { error: 'Say which page: a web address.' };
  if (s.length > max) return { error: `A web address of at most ${max} characters.` };
  let u;
  try { u = new URL(s); } catch { return { error: 'That is not a web address.' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { error: 'Only http and https pages are opened.' };
  if (u.username || u.password) return { error: 'An address with a name or password in it is not opened.' };
  if (u.href.length > max) return { error: `A web address of at most ${max} characters.` };
  const hostname = u.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  const literal = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':');
  if (literal ? isPrivateAddr(hostname) : (!hostname.includes('.') || NEARBY.test(hostname))) {
    return { error: 'Only public pages: that address is this computer or its own network.' };
  }
  const port = u.port ? Number(u.port) : (u.protocol === 'https:' ? 443 : 80);
  if (ENGINE_PORTS.includes(port) || (Array.isArray(refusePorts) && refusePorts.includes(port))) {
    return { error: 'That port is y3kode\'s own, and it is never opened.' };
  }
  return { href: u.href, host: u.host, hostname, port };
}

// --- a browser to look with -------------------------------------------------------------------------------------------
// The browsers a person keeps up to date come first; then the chrome-headless-shell (or Chromium) Playwright keeps in
// its cache, newest first. Never Firefox or Safari: they have no debugging pipe of this kind. Y3K_BROWSER, set by the
// person, names one of their own.
export function browserCandidates({ platform = process.platform, home = homedir(), env = process.env } = {}) {
  const out = [];
  if (platform === 'darwin') {
    for (const root of ['/Applications', join(home, 'Applications')]) {
      out.push({ path: join(root, 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'), kind: 'Google Chrome' },
        { path: join(root, 'Chromium.app', 'Contents', 'MacOS', 'Chromium'), kind: 'Chromium' },
        { path: join(root, 'Microsoft Edge.app', 'Contents', 'MacOS', 'Microsoft Edge'), kind: 'Microsoft Edge' },
        { path: join(root, 'Brave Browser.app', 'Contents', 'MacOS', 'Brave Browser'), kind: 'Brave' });
    }
  } else if (platform === 'win32') {
    for (const root of [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean)) {
      out.push({ path: join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'), kind: 'Google Chrome' },
        { path: join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), kind: 'Microsoft Edge' },
        { path: join(root, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'), kind: 'Brave' },
        { path: join(root, 'Chromium', 'Application', 'chrome.exe'), kind: 'Chromium' });
    }
  } else {
    for (const [bin, kind] of [['google-chrome', 'Google Chrome'], ['google-chrome-stable', 'Google Chrome'], ['chromium', 'Chromium'], ['chromium-browser', 'Chromium'],
      ['microsoft-edge', 'Microsoft Edge'], ['microsoft-edge-stable', 'Microsoft Edge'], ['brave-browser', 'Brave']]) out.push({ bin, kind });
  }
  return out;
}
export function playwrightCaches({ platform = process.platform, home = homedir(), env = process.env } = {}) {
  return [env.PLAYWRIGHT_BROWSERS_PATH, platform === 'darwin' ? join(home, 'Library', 'Caches', 'ms-playwright')
    : platform === 'win32' ? (env.LOCALAPPDATA ? join(env.LOCALAPPDATA, 'ms-playwright') : null) : join(home, '.cache', 'ms-playwright')].filter(Boolean);
}
const listDir = (d) => { try { return readdirSync(d); } catch { return []; } };
// → { path, kind } | null. exists/list/which: for tests, which never look at the real disk.
// skip: paths not to return (a maker's browser whose signature did not check, createLook).
export function findBrowser({ platform = process.platform, home = homedir(), env = process.env, exists = existsSync, list = listDir, which = (bin) => resolveBin(bin, { env }), skip = new Set() } = {}) {
  if (env.Y3K_BROWSER) return exists(env.Y3K_BROWSER) ? { path: env.Y3K_BROWSER, kind: 'Y3K_BROWSER' } : null;
  const exists0 = exists;
  exists = (p) => !skip.has(p) && exists0(p);
  for (const c of browserCandidates({ platform, home, env })) {
    const p = c.bin ? which(c.bin) : (exists(c.path) ? c.path : null);
    if (p && !skip.has(p)) return { path: p, kind: c.kind };
  }
  const rev = (d) => Number(/-(\d+)$/.exec(d)?.[1]) || 0;
  const win = platform === 'win32';
  for (const cache of playwrightCaches({ platform, home, env })) {
    const dirs = list(cache);
    for (const d of dirs.filter((x) => /^chromium_headless_shell-\d+$/.test(x)).sort((a, b) => rev(b) - rev(a))) {
      for (const sub of list(join(cache, d)).filter((x) => /^chrome-headless-shell-/.test(x))) {
        const p = join(cache, d, sub, win ? 'chrome-headless-shell.exe' : 'chrome-headless-shell');
        if (exists(p)) return { path: p, kind: 'chrome-headless-shell' };
      }
    }
    const tails = platform === 'darwin' ? [join('Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'), join('Chromium.app', 'Contents', 'MacOS', 'Chromium')] : [win ? 'chrome.exe' : 'chrome'];
    for (const d of dirs.filter((x) => /^chromium-\d+$/.test(x)).sort((a, b) => rev(b) - rev(a))) {
      for (const sub of list(join(cache, d)).filter((x) => /^chrome-/.test(x))) {
        for (const tail of tails) { const p = join(cache, d, sub, tail); if (exists(p)) return { path: p, kind: 'Chromium' }; }
      }
    }
  }
  return null;
}

// A MAKER'S BROWSER IS THE MAKER'S (macOS). Google Chrome, Microsoft Edge and Brave are signed by their makers, and
// one is run only if its signature checks and carries that maker's Team ID (codesign: the bundle's seal and its
// main program). Chromium and Playwright's builds are signed by nobody in particular, so there is nothing to check
// them against; the hands may not change the folders they are kept in (adapters/claude.mjs browserHomes).
export const MAKERS = { 'Google Chrome': 'EQHXZ8M8AV', 'Microsoft Edge': 'UBF8T346G9', Brave: 'KL8N8XSYF4' };
export const appOf = (path) => (/^(.*?\.app)(?:\/|$)/.exec(String(path || '')) || [])[1] || null;
const run = (cmd, args) => new Promise((resolve) => {
  execFile(cmd, args, { timeout: 30_000, maxBuffer: 1 << 20 }, (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') }));
});
// → the Team ID the app is signed with, when its signature checks; null otherwise
export async function signedTeam(app, { exec = run } = {}) {
  if (!app) return null;
  const v = await exec('/usr/bin/codesign', ['--verify', '--strict', app]);
  if (v.code !== 0) return null;
  const d = await exec('/usr/bin/codesign', ['-dv', '--verbose=2', app]);
  if (d.code !== 0) return null;
  const m = /^TeamIdentifier=([A-Z0-9]{10})$/m.exec(d.stderr + '\n' + d.stdout);
  return m ? m[1] : null;
}

// How it is started: headless, its own throwaway profile, the debugging pipe and never a port, nothing of its own
// running in the background (sync, updates, reporting), no popups, every permission prompt denied, frames kept in the
// page's own process (so the page's request checks cover them), and WebGL on SwiftShader. And Chrome's own Local
// Network Access checks, on: a public page reaching into this computer or its network needs a permission, and every
// permission is denied here. That covers what the request checks cannot pause, a WebSocket among them (a name it
// does not know is passed over by an older Chrome).
// proxyPort: the look's own way out (createPinProxy): every connection through it, loopback included, and no UDP.
export function chromeArgs(profile, { proxyPort = null } = {}) {
  return ['--headless', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    ...(proxyPort ? [`--proxy-server=http://127.0.0.1:${proxyPort}`, '--proxy-bypass-list=<-loopback>'] : []),
    '--disable-quic', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
    '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
    '--disable-domain-reliability', '--disable-client-side-phishing-detection', '--disable-breakpad', '--no-pings',
    '--disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication,IsolateOrigins,site-per-process',
    '--enable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets,LocalNetworkAccessChecksWebRTC,LocalNetworkAccessChecksWebTransport,LocalNetworkAccessForWorkers,LocalNetworkAccessForSubframeNavigations',
    '--disable-site-isolation-trials', '--block-new-web-contents', '--deny-permission-prompts', '--mute-audio', '--hide-scrollbars',
    '--use-mock-keychain', '--password-store=basic', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'];
}

// Chrome DevTools Protocol over the pipe: JSON messages, each ended by a NUL, to fd 3 and from fd 4.
export function cdpOver(toBrowser, fromBrowser) {
  let n = 0, buf = '', closed = false;
  const pending = new Map();
  const listeners = new Set();
  fromBrowser.setEncoding('utf8');
  fromBrowser.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let m;
      try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) p.reject(new Error(String(m.error.message || 'protocol error'))); else p.resolve(m.result || {});
      } else if (m.method) for (const fn of listeners) { try { fn(m); } catch { /* one listener's trouble */ } }
    }
  });
  fromBrowser.on('error', () => {});
  toBrowser.on('error', () => {});
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (closed) return reject(new Error('closed'));
    const id = ++n;
    pending.set(id, { resolve, reject });
    try { toBrowser.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0'); } catch (err) { pending.delete(id); reject(err); }
  });
  const close = () => { closed = true; for (const p of pending.values()) p.reject(new Error('closed')); pending.clear(); };
  return { send, on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, close };
}

// The size a JPEG says it is (its frame header), so the picture is described as it is.
export function jpegSize(buf) {
  for (let i = 2; i + 9 < buf.length;) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

export const LOOK_MS = 25_000;        // the whole look, start to finish
export const LOAD_MS = 15_000;        // waiting for the page's load event
export const WAIT_MAX = 8000;         // the most a look may wait after the page has loaded
export const SETTLE_MS = 500;         // and how long it waits when not told
export const SHOT_MAX_W = 1600;       // no picture wider than this
export const FULL_MAX_PX = 2400;      // nor, of a whole page, taller
export const THUMB_W = 320;           // the room's small copy
export const THUMB_MAX = 200_000;     // as a data URL, at most
const SUB_URL_MAX = 65536;            // a page's own requests may be long
export const VIEWS = { desktop: { width: 1280, height: 800, scale: 1, mobile: false }, phone: { width: 390, height: 844, scale: 2, mobile: true } };
export const NO_BROWSER = 'There is no Chrome-family browser on this computer to look with (Google Chrome, Chromium, Microsoft Edge or Brave). With one installed, pages can be looked at.';
// (a variable named like a secret is not handed to the browser: it has no use for one. A hands conversation's own
// environment is read the same way, adapters/claude.mjs handsEnv.)
export const SECRETISH = /(_KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL)/i;

// A name's address, when every address it has is public: the first, which is the one connected to (pinned for one
// look). Null when any is private, or the name cannot be found.
async function pinName(hostname, lookup) {
  try {
    const addrs = await lookup(hostname, { all: true, verbatim: true });
    if (!addrs.length || !addrs.every((a) => !isPrivateAddr(a.address, a.family))) return null;
    return { address: addrs[0].address, family: addrs[0].family };
  } catch { return null; }
}

export const CONNECT_MS = 10_000;   // a connection the way out makes: this long to be made
// what a refused or unreached page shows in the picture, so the look says why
const SAID = {
  refused: '<!doctype html><title>Not opened</title><p style="font:20px sans-serif;margin:40px">Not opened: only public pages are looked at.</p>',
  unreached: '<!doctype html><title>Not reached</title><p style="font:20px sans-serif;margin:40px">The page could not be reached.</p>',
};

// THE LOOK'S OWN WAY OUT. An HTTP proxy on 127.0.0.1, on a port of its own, for one look: the browser's every
// connection comes here (--proxy-server, loopback included: chromeArgs). `check(host, port, url)` →
// { address, family } | null: the address to connect to, checked, or a refusal. A CONNECT (https, and every
// WebSocket) is tunnelled to that address; a plain http request is sent on to it, with its own Host. Nothing else
// is served, and closing it ends every connection it made.
export function createPinProxy({ check, connect = netConnect, request = httpRequest, connectMs = CONNECT_MS } = {}) {
  const sockets = new Set();
  const track = (sk) => { sockets.add(sk); sk.once('close', () => sockets.delete(sk)); return sk; };
  const server = createServer();
  server.on('connection', track);
  const refuse = (sk, code) => { try { sk.end(`HTTP/1.1 ${code} ${code === 403 ? 'Forbidden' : 'Bad Request'}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`); } catch { /* gone */ } };
  const checked = async (host, port, url) => { try { return (await check(host, port, url)) || null; } catch { return null; } };
  server.on('connect', async (req, client, head) => {
    client.on('error', () => {});
    const m = /^\[?([^\]\s]+?)\]?:(\d{1,5})$/.exec(String(req.url || ''));
    if (!m) return refuse(client, 400);
    const port = Number(m[2]);
    const to = await checked(m[1].toLowerCase(), port, null);
    if (!to) return refuse(client, 403);
    const up = track(connect({ host: to.address, port, family: to.family || undefined }));
    const t = setTimeout(() => up.destroy(new Error('timeout')), connectMs);
    const done = () => { clearTimeout(t); up.destroy(); client.destroy(); };
    up.once('connect', () => {
      clearTimeout(t);
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head?.length) up.write(head);
      up.pipe(client); client.pipe(up);
    });
    up.once('error', done); up.once('close', done); client.once('close', done);
  });
  server.on('request', async (req, res) => {
    let u = null;
    try { u = new URL(String(req.url || '')); } catch { /* not an address */ }
    if (!u || u.protocol !== 'http:') { res.writeHead(400, { connection: 'close' }); return res.end(); }
    const port = u.port ? Number(u.port) : 80;
    const to = await checked(u.hostname.toLowerCase().replace(/^\[|\]$/g, ''), port, u.href);
    if (!to) { res.writeHead(403, { connection: 'close', 'content-type': 'text/html; charset=utf-8' }); return res.end(SAID.refused); }
    const headers = { ...req.headers, host: u.host };
    delete headers['proxy-connection']; delete headers['proxy-authorization'];
    const up = request({ host: to.address, family: to.family || undefined, port, method: req.method, path: `${u.pathname}${u.search}`, headers, setHost: false });
    up.on('socket', (sk) => { track(sk); const t = setTimeout(() => up.destroy(new Error('timeout')), connectMs); sk.once('connect', () => clearTimeout(t)); sk.once('close', () => clearTimeout(t)); });
    up.on('response', (r) => { res.writeHead(r.statusCode || 502, r.headers); r.pipe(res); });
    up.on('error', () => { if (!res.headersSent) { res.writeHead(502, { connection: 'close', 'content-type': 'text/html; charset=utf-8' }); res.end(SAID.unreached); } else res.destroy(); });
    req.pipe(up);
  });
  server.on('upgrade', (req, sk) => refuse(sk, 400));   // (a WebSocket comes as a CONNECT)
  return {
    listen: () => new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server.address().port)); }),
    close: () => { for (const sk of sockets) sk.destroy(); sockets.clear(); try { server.close(); } catch { /* closed */ } },
  };
}

// createLook → { shoot({ sid, url, view, wait, full }), status(), dispose() }
//   shoot → { ok: true, image (base64 JPEG), mediaType, width, height, title, url (where it ended), host, thumb, ms }
//         | { ok: false, code, error }
// testAllow(url): for tests only, never given by the engine and out of the tool's reach: an address it says yes to
// (a local test page) skips the public-only checks.
// find(skip): the browser to use, passing over the paths in skip; verify(app): its maker's Team ID, or null.
export function createLook({ tmpDir, audit = null, emit = () => {}, refusePorts = () => [], env = process.env, find = (skip) => findBrowser({ env, skip }),
  spawn = spawnChild, kill = (c) => killTree(c, 'SIGKILL'), lookup = dnsLookup, now = () => Date.now(), limitMs = LOOK_MS, testAllow = null,
  platform = process.platform, verify = (app) => signedTeam(app), connectMs = CONNECT_MS } = {}) {
  let chain = Promise.resolve();
  let queued = 0;                  // the look under way and those waiting for it
  let current = null;              // { stop, child, profile } for the look under way
  let disposed = false;
  let found = null, foundAt = -Infinity;
  const bad = new Set();           // a maker's browser whose signature did not check: passed over
  const checkedApps = new Map();   // app path → Promise<boolean>, once for each
  const browser = () => { if (!found || now() - foundAt > 60_000) { found = find(bad) || null; foundAt = now(); } return found; };
  // the browser to run: a maker's own only once its signature is that maker's (macOS); else the next one found
  async function usable() {
    for (let n = 0; n < 8; n++) {
      const b = browser();
      if (!b) return null;
      const team = platform === 'darwin' && Object.hasOwn(MAKERS, b.kind) ? MAKERS[b.kind] : null;
      if (!team) return b;
      const app = appOf(b.path);
      if (!checkedApps.has(app)) checkedApps.set(app, Promise.resolve(app ? verify(app) : null).then((t) => t === team, () => false));
      if (await checkedApps.get(app)) return b;
      bad.add(b.path); found = null;
      audit?.write('look.browser', { refused: b.kind, why: 'signature' });
    }
    return null;
  }
  // what an engine that stopped mid-look left behind (a crash, a kill): removed before anything else is done here
  try { for (const d of readdirSync(tmpDir)) if (/^look-/.test(d)) rmSync(join(tmpDir, d), { recursive: true, force: true }); } catch { /* none yet */ }

  async function shoot({ sid = null, url, view = 'desktop', wait = null, full = false } = {}) {
    if (disposed) return { ok: false, code: 'stopped', error: 'y3kode is stopping.' };
    if (!Object.hasOwn(VIEWS, view)) return { ok: false, code: 'invalid', error: 'A view is desktop or phone.' };
    const settle = wait == null ? SETTLE_MS : Number(wait);
    if (!Number.isInteger(settle) || settle < 0 || settle > WAIT_MAX) return { ok: false, code: 'invalid', error: `Wait from 0 to ${WAIT_MAX} milliseconds.` };
    const testing = typeof testAllow === 'function' && typeof url === 'string' && testAllow(url) === true;
    const ports = refusePorts();
    const c = testing ? (() => { const u = new URL(url); return { href: u.href, host: u.host, hostname: u.hostname }; })() : checkLookUrl(url, { refusePorts: ports });
    if (c.error) return { ok: false, code: 'refused', error: c.error };
    const names = new Map();   // name → Promise<{ address, family } | null>, for this look: looked up once, and pinned
    const pinOnce = (h) => { if (!names.has(h)) names.set(h, pinName(h, lookup)); return names.get(h); };
    const publicOnce = (h) => pinOnce(h).then(Boolean);
    const literal = (h) => /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':');
    if (!testing && !literal(c.hostname) && !(await publicOnce(c.hostname))) return { ok: false, code: 'refused', error: 'Only public pages: that name leads to this computer or its own network, or it could not be found.' };
    const b = await usable();
    if (!b) return { ok: false, code: 'no-browser', error: NO_BROWSER };
    if (queued >= 3) return { ok: false, code: 'busy', error: 'Two looks are already waiting for this one: try again in a moment.' };
    queued++;
    // each of the page's requests, checked as it is made
    const allowed = async (raw) => {
      if (typeof testAllow === 'function' && testAllow(raw) === true) return true;
      if (/^(data|blob):/i.test(raw)) return true;   // made in the page itself: nothing leaves the browser
      const u = checkLookUrl(raw, { refusePorts: ports, max: SUB_URL_MAX });
      if (u.error) return false;
      return literal(u.hostname) ? true : publicOnce(u.hostname);
    };
    // each connection the browser makes, through the look's own way out: to the address that was checked, or none
    const pinned = async (host, port, url) => {
      if (url && typeof testAllow === 'function' && testAllow(url) === true) return { address: host, family: isIP(host) || undefined };
      if (ENGINE_PORTS.includes(port) || ports.includes(port)) return null;
      const h = String(host).replace(/\.$/, '');
      if (isIP(h)) return isPrivateAddr(h) ? null : { address: h, family: isIP(h) };
      if (!h.includes('.') || NEARBY.test(h)) return null;
      return pinOnce(h);
    };
    const job = chain.then(() => run({ sid, href: c.href, host: c.host, view, settle, full: full === true, allowed, pinned, b }));
    chain = job.catch(() => {});
    try { return await job; } finally { queued--; }
  }

  async function run({ sid, href, host, view, settle, full, allowed, pinned, b }) {
    const t0 = now();
    if (disposed) return { ok: false, code: 'stopped', error: 'y3kode is stopping.' };
    mkdirSync(tmpDir, { recursive: true, mode: 0o700 });
    const profile = mkdtempSync(join(tmpDir, 'look-'));
    const V = VIEWS[view];
    let child = null, cdp = null, timer = null, stderr = '', way = null;
    const gone = () => new Promise((r) => { if (!child || child.exitCode != null || child.signalCode != null) return r(); const t = setTimeout(r, 2000); child.once('exit', () => { clearTimeout(t); r(); }); });
    let fail = null;
    const stopped = new Promise((_, reject) => { current = { stop: () => reject(Object.assign(new Error('stopped'), { code: 'stopped' })), child: null, profile }; });
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), limitMs); });
    stopped.catch(() => {}); deadline.catch(() => {});
    const work = (async () => {
      way = createPinProxy({ check: pinned, connectMs });
      const proxyPort = await way.listen();
      if (disposed) throw Object.assign(new Error('stopped'), { code: 'stopped' });
      child = spawn(b.path, chromeArgs(profile, { proxyPort }), { env: childEnv(env, { dropPattern: SECRETISH }), stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
      if (current) current.child = child;
      child.stdio[2]?.setEncoding('utf8').on('data', (d) => { if (stderr.length < 4000) stderr += d; });
      const exited = new Promise((_, reject) => { child.once('error', (e) => reject(Object.assign(new Error(String(e?.message || e)), { code: 'no-start' }))); child.once('exit', () => reject(Object.assign(new Error('exited'), { code: 'no-start' }))); });
      exited.catch(() => {});
      cdp = cdpOver(child.stdio[3], child.stdio[4]);
      child.once('exit', () => cdp.close());
      const pages = new Map();   // a page the browser attached to: targetId → sessionId
      let ours = null, oursSession = null, haveOurs = null;
      const oursReady = new Promise((r) => { haveOurs = r; });
      const take = (sessionId) => { if (!oursSession && sessionId) { oursSession = sessionId; haveOurs(); } };   // the first session for it, and only that
      let loaded = null;
      const loadedP = new Promise((r) => { loaded = r; });
      // a frame or a worker of the page: its requests checked too, then let run; one that cannot be checked never runs
      const guard = async (sessionId) => {
        try { await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, sessionId); } catch { return; }
        await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sessionId).catch(() => {});
        await cdp.send('Runtime.runIfWaitingForDebugger', {}, sessionId).catch(() => {});
      };
      cdp.on((m) => {
        const p = m.params || {};
        if (m.method === 'Target.attachedToTarget') {
          const t = p.targetInfo || {};
          if (t.type === 'page' && !m.sessionId) {
            if (ours && t.targetId === ours) take(p.sessionId);
            else if (ours) cdp.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {});   // a page of its own: not the one looked at
            else pages.set(t.targetId, p.sessionId);
            return;
          }
          guard(p.sessionId).catch(() => {});
          return;
        }
        if (m.method === 'Fetch.requestPaused') {
          const req = p.requestId;
          Promise.resolve(allowed(String(p.request?.url || ''))).catch(() => false).then((ok) => cdp.send(ok ? 'Fetch.continueRequest' : 'Fetch.failRequest', ok ? { requestId: req } : { requestId: req, errorReason: 'BlockedByClient' }, m.sessionId)).catch(() => {});
          return;
        }
        if (m.method === 'Page.javascriptDialogOpening') { cdp.send('Page.handleJavaScriptDialog', { accept: false }, m.sessionId).catch(() => {}); return; }
        if (m.method === 'Page.loadEventFired' && m.sessionId && m.sessionId === oursSession) loaded();
      });
      const go = (async () => {
        await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
        // (a browser that cannot attach to its new targets by itself still looks: its pages are attached to below, and
        // what its workers reach for meets the Local Network Access checks)
        await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }).catch(() => {});
        ours = (await cdp.send('Target.createTarget', { url: 'about:blank' })).targetId;
        if (pages.has(ours)) take(pages.get(ours));
        for (const id of pages.keys()) if (id !== ours) cdp.send('Target.closeTarget', { targetId: id }).catch(() => {});
        // a browser that does not attach to a new page by itself (an older one, another make) is attached to it here:
        // nothing has run in it yet, since it is navigated only below
        if (!(await Promise.race([oursReady.then(() => true), new Promise((r) => setTimeout(() => r(false), 2000))]))) {
          take((await cdp.send('Target.attachToTarget', { targetId: ours, flatten: true })).sessionId);
        }
        const s = oursSession;
        await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, s);
        await cdp.send('Page.enable', {}, s);
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: V.width, height: V.height, deviceScaleFactor: V.scale, mobile: V.mobile }, s);
        if (V.mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s).catch(() => {});
        await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, s).catch(() => {});
        await cdp.send('Runtime.runIfWaitingForDebugger', {}, s).catch(() => {});
        const nav = await cdp.send('Page.navigate', { url: href }, s);
        if (nav.errorText) {
          const blocked = /BLOCKED_BY_CLIENT/.test(nav.errorText);
          throw Object.assign(new Error(nav.errorText), { code: blocked ? 'refused' : 'not-opened', said: blocked ? 'That page leads somewhere only public pages may go, so it was not opened.' : `That page could not be opened (${String(nav.errorText).slice(0, 80)}).` });
        }
        await Promise.race([loadedP, new Promise((r) => setTimeout(r, LOAD_MS))]);
        if (settle) await new Promise((r) => setTimeout(r, settle));
        const info = (await cdp.send('Target.getTargetInfo', { targetId: ours })).targetInfo || {};
        let params = { format: 'jpeg', quality: 80 };
        if (full) {
          const lm = await cdp.send('Page.getLayoutMetrics', {}, s);
          const cs = lm.cssContentSize || lm.contentSize || { width: V.width, height: V.height };
          const w = Math.max(1, Math.ceil(cs.width || V.width));
          const k = Math.min(1, SHOT_MAX_W / (w * V.scale));
          const h = Math.max(1, Math.min(Math.ceil(cs.height || V.height), Math.floor(FULL_MAX_PX / (V.scale * k))));
          params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: k } };
        }
        const shot = await cdp.send('Page.captureScreenshot', params, s);
        const small = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 60, clip: { x: 0, y: 0, width: V.width, height: V.height, scale: THUMB_W / (V.width * V.scale) } }, s).catch(() => null);
        await cdp.send('Browser.close').catch(() => {});
        const image = String(shot.data || '');
        const size = jpegSize(Buffer.from(image.slice(0, 4096), 'base64')) || { width: null, height: null };
        const thumb = small?.data && small.data.length + 23 <= THUMB_MAX ? `data:image/jpeg;base64,${small.data}` : null;
        return { image, size, thumb, title: String(info.title || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200), url: String(info.url || href).slice(0, 2048) };
      })();
      return Promise.race([go, exited]);
    })();
    try {
      const r = await Promise.race([work, deadline, stopped]);
      if (!r.image) throw Object.assign(new Error('no picture'), { code: 'no-picture' });
      const ms = now() - t0;
      audit?.write('look', { sid, host, ms, ok: true, view, full });
      if (r.thumb) emit({ type: 'look.shot', sid, host, title: r.title, thumb: r.thumb });
      return { ok: true, image: r.image, mediaType: 'image/jpeg', width: r.size.width, height: r.size.height, title: r.title, url: r.url, host, thumb: r.thumb, ms };
    } catch (err) {
      fail = err;
      const code = err?.code || 'failed';
      audit?.write('look', { sid, host, ms: now() - t0, ok: false, code });
      const said = err?.said || (code === 'timeout' ? `The page took longer than ${Math.round(limitMs / 1000)} seconds, so the look was stopped.`
        : code === 'stopped' ? 'The look was stopped.'
        : code === 'no-start' ? 'The browser to look with did not start.'
        : 'The page could not be looked at.');
      return { ok: false, code, error: said };
    } finally {
      clearTimeout(timer);
      current = null;
      cdp?.close();
      way?.close();
      if (child) { try { kill(child); } catch { /* gone */ } await gone(); }
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* gone */ }
      void fail;
    }
  }

  return {
    shoot,
    status: () => { const b = browser(); return { able: !!b, browser: b?.kind || null }; },
    // y3kode stopping: the look under way is stopped, its browser killed and its profile removed now, before the
    // engine is gone (the rest of its cleanup still runs, if there is time)
    dispose() {
      disposed = true;
      const c = current;
      if (!c) return;
      c.stop();
      if (c.child) { try { kill(c.child); } catch { /* gone */ } }
      try { rmSync(c.profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* gone */ }
    },
    get busy() { return queued; },
  };
}
