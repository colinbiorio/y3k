// A PAGE IN THE PERSON'S OWN BROWSER (0.3.27). Colin, 6 Dec 2026: "i asked orion to open up my instagram and tiktok
// from komputer but it wasn't able to -- the ai should be able to browse the web right from the home screen." Those
// two are behind the person's own sign-in, which only their own browser has: so the page is opened there, in their
// default browser, where they see it and are signed in (`browser.open`, and computer use's `open`, computer.mjs).
//
// THE LINES IT KEEPS.
//  - Only a public http(s) address (look.mjs checkLookUrl): never this computer, its network or y3kode's own ports,
//    by address or by a name that stands for one (nearbyName below: asked for once before the page is opened; the
//    browser asks again by itself, so this keeps the plain case and is not a lock).
//  - At most three in ten seconds, however they are asked for.
//  - Started without a shell, so nothing in an address is ever read as a command: macOS `open -u`, Linux
//    `xdg-open`, Windows rundll32's FileProtocolHandler (never `cmd /c start`, which reads & | ^ in an address).
//  - The browser is the person's, not the engine's: it is started in a group of its own and never counted among
//    the engine's children (proc.mjs), so an engine that stops or restarts never closes it.
//  - The audit keeps the host, never the rest of the address (a path can carry a token).

import { spawn } from 'node:child_process';
import { lookup as dnsLookup } from 'node:dns/promises';
import { platform as osPlatform } from 'node:os';
import { checkLookUrl, isPrivateAddr } from './look.mjs';

export const OPEN_MAX = 3;
export const OPEN_WINDOW_MS = 10_000;
const EXIT_WAIT_MS = 2000;   // an opener that fails says so at once; one still running after this is taken as done
export const NAME_MS = 3000;   // a name's addresses: this long to be found

// A NAME THAT STANDS FOR THIS COMPUTER OR ITS NETWORK (9 Dec 2026, a reader's find). checkLookUrl reads an address as
// it is written, and a name that looks public can stand for one that is not: 127.0.0.1.nip.io is this computer, and
// anyone can give a name of theirs a router's address. So the name is asked for before the page is opened, and one
// with any address on this computer or its own network is not opened.
// A name that cannot be found, or is not found in time, is opened: the person's browser asks for itself, through
// whatever resolver or proxy their own setup uses, and shows what it finds.
// THIS IS NOT A LOCK. The browser asks for the name again by itself, and a name can answer differently the second
// time. What decides whether a page is opened at all is on the page's side: the person's own words, or their tap on
// the whole address (src/open-sites.js).
export async function nearbyName(hostname, lookup = dnsLookup, ms = NAME_MS) {
  const name = String(hostname || '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(name) || name.includes(':')) return false;   // an address as written: checkLookUrl has read it
  let timer = null;
  try {
    const addrs = await Promise.race([lookup(name, { all: true, verbatim: true }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), ms); timer.unref?.(); })]);
    return Array.isArray(addrs) && addrs.some((a) => isPrivateAddr(a.address, a.family));
  } catch { return false; } finally { if (timer) clearTimeout(timer); }
}

// The command for this system: [program, the arguments before the address].
export function openCommand(os = osPlatform()) {
  if (os === 'darwin') return ['/usr/bin/open', ['-u']];
  if (os === 'win32') return ['rundll32', ['url.dll,FileProtocolHandler']];
  return ['xdg-open', []];
}

// opener(url) → Promise<{ ok } | { ok: false, error }>. `spawnFn` for tests.
export function openerFor(os = osPlatform(), { spawnFn = spawn, exitWaitMs = EXIT_WAIT_MS } = {}) {
  const [cmd, pre] = openCommand(os);
  return (url) => new Promise((resolve) => {
    let child, done = false;
    const end = (r) => { if (!done) { done = true; resolve(r); } };
    try {
      child = spawnFn(cmd, [...pre, url], { stdio: 'ignore', detached: os !== 'win32', windowsHide: true, shell: false });
      child.unref?.();   // the engine never waits on it, nor keeps it
    } catch (err) { return end({ ok: false, error: `The browser could not be opened: ${String(err?.message || err).slice(0, 160)}` }); }
    const timer = setTimeout(() => end({ ok: true }), exitWaitMs);
    child.once?.('error', (err) => { clearTimeout(timer); end({ ok: false, error: `The browser could not be opened: ${String(err?.message || err).slice(0, 160)}` }); });
    child.once?.('exit', (code) => { clearTimeout(timer); end(code === 0 ? { ok: true } : { ok: false, error: `The browser could not be opened (${cmd} ended with ${code}).` }); });
  });
}

// open(url, { via }) → { ok: true, host } | { ok: false, code, error }
//   open: the opener (openerFor, or a test's); refusePorts(): the ports this engine really listens on.
//   lookup: how a name's addresses are found (node:dns lookup; a test's own); nameMs: how long that may take.
export function createBrowserOpen({ open = openerFor(), refusePorts = () => [], now = () => Date.now(), audit = null, emit = () => {}, lookup = dnsLookup, nameMs = NAME_MS } = {}) {
  const recent = [];   // when each of the last openings was asked for
  return {
    // `ownerH`: the account whose page asked; 'browser.opened' goes to that account's pages only (http.mjs, ipc-host.mjs)
    // `last()`: the caller's last word, asked just before the page opens, after the name's lookup (which can take a few
    // seconds): komputer's says whether it was stopped or a question came for the person meanwhile (0.3.36). What it
    // says is the answer, and nothing opens.
    async open(raw, { via = 'page', ownerH = null, last = null } = {}) {
      const c = checkLookUrl(raw, { refusePorts: refusePorts() });
      if (c.error) return { ok: false, code: 'refused', error: c.error };
      const t = now();
      while (recent.length && t - recent[0] >= OPEN_WINDOW_MS) recent.shift();
      if (recent.length >= OPEN_MAX) return { ok: false, code: 'too-many', error: `At most ${OPEN_MAX} pages in ${OPEN_WINDOW_MS / 1000} seconds: try again in a moment.` };
      recent.push(t);
      // (asked for after the count, so that a flood of names is no more than a flood of pages would be)
      if (await nearbyName(c.hostname, lookup, nameMs)) {
        audit?.write('browser.open', { host: c.host, ok: false, via, why: 'nearby' });
        return { ok: false, code: 'refused', error: 'Only public pages: that name stands for this computer or its own network.' };
      }
      const held = typeof last === 'function' ? last() : null;
      if (held) { audit?.write('browser.open', { host: c.host, ok: false, via, why: String(held.code || 'held') }); return held; }
      let r;
      try { r = await open(c.href); } catch (err) { r = { ok: false, error: String(err?.message || err).slice(0, 200) }; }
      audit?.write('browser.open', { host: c.host, ok: !!r?.ok, via });
      if (!r?.ok) return { ok: false, code: 'failed', error: r?.error || 'The browser did not open.' };
      emit({ type: 'browser.opened', host: c.host, ...(ownerH ? { ownerH } : {}) });
      return { ok: true, host: c.host };
    },
  };
}
