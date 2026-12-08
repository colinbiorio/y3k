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
// A site opens without their tap only when what they said this turn names it
// (namedIn, below): their asking is the yes. Any other site, whatever asked
// for it (a page it read, its memory, a letter, its own choosing), waits for
// their tap, every time (main.js handle, `said`).

import { openableUrl } from './tags.mjs';
import { versionAtLeast } from './life.js';   // the one comparison of y3kode's versions

export const ENGINE_OPENS = '0.3.27';   // the first y3kode that answers browser.open
const CHIP_MS = 12000;                  // how long a chip waits for a tap before the next one shows

export const hostOf = (u) => { try { return new URL(u).host; } catch { return String(u || '').slice(0, 60); } };
// WHERE, AS A CHIP SAYS IT (7 Dec 2026, the review of the hands): the place
// and what the address carries, its path and its query, since that is the
// part that can take what Orion knows with it ("x.example/collect?q=..."),
// held to about `n` characters. One line, no block or fence markers. The
// place itself is always whole: the end of a name says whose it is
// ("www.instagram.com.aaaa.evil.example"), so a long address loses its tail
// and never its place. Anything that is not a web address is said as written.
const oneLine = (s) => String(s ?? '').replace(/<<|>>|```|"""/g, ' ').replace(/\s+/g, ' ').trim();
const cutTo = (s, n) => (s.length > n ? `${s.slice(0, Math.max(1, n) - 1)}…` : s);
export function addressOf(u, n = 80) {
  let x = null;
  try { x = new URL(String(u)); } catch { /* not an address */ }
  if (!x || !/^https?:$/.test(x.protocol)) return cutTo(oneLine(u), n);
  const place = oneLine(x.host);
  const carries = oneLine(`${x.pathname}${x.search}${x.hash}`);
  // a bare place stays bare: "www.instagram.com", not "www.instagram.com/"
  return carries === '/' ? place : place + cutTo(carries, Math.max(2, n - place.length));
}

// A SITE THEIR OWN WORDS NAME (7 Dec 2026, the review of the hands). Their
// words this turn name a site when they hold its address ("instagram.com",
// "news.ycombinator.com/item?id=1"), or, for a site people ask for by its
// name, that name ("open my instagram and tiktok"). Not any word that happens
// to be some address's first part: anyone can buy thanks.example or a name
// they say every day, and a page or a letter could have planted it in what
// Orion remembers. So a name counts only for the sites below (and the places
// under them, www.instagram.com and music.youtube.com), and an address they
// write out counts only as written. Every other site waits for their tap.
const BY_NAME = {
  instagram: ['instagram.com'], insta: ['instagram.com'], tiktok: ['tiktok.com'], youtube: ['youtube.com', 'youtu.be'],
  facebook: ['facebook.com'], twitter: ['twitter.com', 'x.com'], bluesky: ['bsky.app'], linkedin: ['linkedin.com'],
  reddit: ['reddit.com'], pinterest: ['pinterest.com'], snapchat: ['snapchat.com'], whatsapp: ['whatsapp.com'],
  discord: ['discord.com'], twitch: ['twitch.tv'], spotify: ['spotify.com'], soundcloud: ['soundcloud.com'],
  netflix: ['netflix.com'], gmail: ['gmail.com', 'mail.google.com'], google: ['google.com'], github: ['github.com'],
  wikipedia: ['wikipedia.org'], amazon: ['amazon.com'],
};
// a name as an address is compared: lowercase, no dot at its end, no www. or m. in front
const bare = (h) => String(h || '').toLowerCase().replace(/\.+$/, '').replace(/^(www|m)\./, '');
// words: what they said this turn (never a note the room wrote). url: the site.
export function namedIn(words, url) {
  const said = String(words || '').toLowerCase();
  if (!said.trim()) return false;
  let host = '';
  try { host = bare(new URL(String(url)).hostname); } catch { return false; }
  if (!host) return false;
  // its address, written out
  for (const m of said.matchAll(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/g)) if (bare(m[0]) === host) return true;
  // its name, for a site people ask for by name
  for (const w of new Set(said.split(/[^a-z0-9]+/))) {
    if (!Object.hasOwn(BY_NAME, w)) continue;
    if (BY_NAME[w].some((d) => host === d || host.endsWith('.' + d))) return true;
  }
  return false;
}

// cmd: y3kode's command door (own-brain.js engineCmd). desktop(): this is the
// y3k app. openWindow(url): window.open. chip(label, go): a tap-to-open chip
// (main.js chipLine), go() run on the tap. wait: a timer, for tests.
export function createOpenSites({ cmd, desktop = () => false, openWindow, chip, wait = (fn, ms) => setTimeout(fn, ms) }) {
  async function engineOpens() {
    const h = await Promise.resolve().then(() => cmd({ cmd: 'engine.hello' })).catch(() => null);
    return !!h?.ok && versionAtLeast(h.version, ENGINE_OPENS);
  }
  // one chip at a time: the next shows on a tap, or when this one has waited long enough
  function chips(list, i = 0) {
    if (i >= list.length) return;
    let moved = false;
    const next = () => { if (!moved) { moved = true; chips(list, i + 1); } };
    const of = list.length > 1 ? ` (${i + 1} of ${list.length})` : '';
    chip(`Tap to open ${addressOf(list[i])}${of}`, () => { openWindow(list[i]); next(); });
    wait(next, CHIP_MS);
  }
  // urls: what the reply asked for (checked again here). said: what the
  // person said this turn, in their own words: a site it names opens
  // straight away, and every other only on their tap (namedIn).
  // → how each went: 'engine', 'app' or 'chip', in order.
  async function open(urls, { said = '' } = {}) {
    const list = [...new Set((Array.isArray(urls) ? urls : []).map(openableUrl).filter(Boolean))].slice(0, 3);
    const how = [];
    const toTap = [];
    const asked = list.filter((u) => namedIn(said, u));
    const engine = asked.length ? await engineOpens() : false;
    for (const u of list) {
      const theirs = asked.includes(u);
      if (theirs && engine) {
        const r = await Promise.resolve().then(() => cmd({ cmd: 'browser.open', url: u })).catch(() => null);
        if (r?.ok) { how.push('engine'); continue; }
      }
      if (theirs && desktop()) { openWindow(u); how.push('app'); continue; }
      toTap.push(u); how.push('chip');
    }
    chips(toTap);
    return how;
  }
  return { open };
}
