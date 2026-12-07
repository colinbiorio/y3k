// SITES IN THE PERSON'S OWN BROWSER (6 Dec 2026). Colin asked Orion to "open
// up my instagram and tiktok from komputer", and it could not: the reading
// window reads a page through the site, with nobody's sign-in, so those two
// come back as login pages. A reply on its person's own home screen may say
// <<open: https://...>> (tags.mjs parseOpen, up to three), and the page opens
// each one where the person is signed in, the best way it has:
//   - y3kode answering browser.open (0.3.27 and later): their default browser,
//     opened on their own computer;
//   - the y3k app: window.open there goes to their browser (desktop/main.cjs
//     setWindowOpenHandler, shell.openExternal);
//   - a browser tab: a popup opened outside a click is blocked, so a chip says
//     where it would go, and their tap opens it.
// A turn whose context held someone else's words (a page it had just read)
// opens nothing on its own: a page could have asked for the address. Its
// sites wait for the person's tap, every time.

import { openableUrl } from './tags.mjs';

export const ENGINE_OPENS = '0.3.27';   // the first y3kode that answers browser.open
const CHIP_MS = 12000;                  // how long a chip waits for a tap before the next one shows

// whether `version` ('0.3.27') is `min` or later; anything unreadable is not
export function atLeast(version, min) {
  const a = String(version || '').split('.').map((x) => parseInt(x, 10));
  const b = String(min).split('.').map((x) => parseInt(x, 10));
  if (a.some((x) => Number.isNaN(x))) return false;
  for (let i = 0; i < b.length; i++) {
    const x = a[i] || 0;
    if (x !== b[i]) return x > b[i];
  }
  return true;
}
export const hostOf = (u) => { try { return new URL(u).host; } catch { return String(u || '').slice(0, 60); } };

// cmd: y3kode's command door (own-brain.js engineCmd). desktop(): this is the
// y3k app. openWindow(url): window.open. chip(label, go): a tap-to-open chip
// (main.js toastTo), go() run on the tap. wait: a timer, for tests.
export function createOpenSites({ cmd, desktop = () => false, openWindow, chip, wait = (fn, ms) => setTimeout(fn, ms) }) {
  async function engineOpens() {
    const h = await Promise.resolve().then(() => cmd({ cmd: 'engine.hello' })).catch(() => null);
    return !!h?.ok && atLeast(h.version, ENGINE_OPENS);
  }
  // one chip at a time: the next shows on a tap, or when this one has waited long enough
  function chips(list, i = 0) {
    if (i >= list.length) return;
    let moved = false;
    const next = () => { if (!moved) { moved = true; chips(list, i + 1); } };
    const of = list.length > 1 ? ` (${i + 1} of ${list.length})` : '';
    chip(`Tap to open ${hostOf(list[i])}${of}`, () => { openWindow(list[i]); next(); });
    wait(next, CHIP_MS);
  }
  // urls: what the reply asked for (checked again here). tap: only on the
  // person's tap. → how each went: 'engine', 'app' or 'chip', in order.
  async function open(urls, { tap = false } = {}) {
    const list = [...new Set((Array.isArray(urls) ? urls : []).map(openableUrl).filter(Boolean))].slice(0, 3);
    const how = [];
    const toTap = [];
    const engine = !tap && list.length ? await engineOpens() : false;
    for (const u of list) {
      if (!tap && engine) {
        const r = await Promise.resolve().then(() => cmd({ cmd: 'browser.open', url: u })).catch(() => null);
        if (r?.ok) { how.push('engine'); continue; }
      }
      if (!tap && desktop()) { openWindow(u); how.push('app'); continue; }
      toTap.push(u); how.push('chip');
    }
    chips(toTap);
    return how;
  }
  return { open };
}
