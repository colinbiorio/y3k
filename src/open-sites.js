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
// A site opens without their tap only when what they said this turn names that
// very address, or a site's front page by its name (namedIn, below). Any other site, whatever asked
// for it (a page it read, its memory, a letter, its own choosing), waits for
// their tap, every time (main.js handle, `said`).

import { openableUrl } from './tags.mjs';
import { versionAtLeast } from './version.mjs';   // the one comparison of y3kode's versions

export const ENGINE_OPENS = '0.3.27';   // the first y3kode that answers browser.open
const CHIP_MS = 12000;                  // how long a chip waits for a tap before the next one shows

export const hostOf = (u) => { try { return new URL(u).host; } catch { return String(u || '').slice(0, 60); } };
// WHERE, AS A CHIP SAYS IT (7 Dec 2026, the review of the hands): the place
// and what the address carries, its path and its query, since that is the
// part that can take what Orion knows with it ("x.example/collect?q=..."),
// held to about `n` characters. One line, no block or fence markers. The
// place itself is always whole: the end of a name says whose it is
// ("www.instagram.com.aaaa.evil.example"), so a long address loses its tail
// and never its place, and says how much of its tail it lost ("… (+132 more)"). Anything that is not a web address is said as written.
const oneLine = (s) => String(s ?? '').replace(/<<|>>|```|"""/g, ' ').replace(/\s+/g, ' ').trim();
const cutTo = (s, n) => (s.length > n ? `${s.slice(0, Math.max(1, n) - 1)}…` : s);
export function addressOf(u, n = 80) {
  let x = null;
  try { x = new URL(String(u)); } catch { /* not an address */ }
  if (!x || !/^https?:$/.test(x.protocol)) return cutTo(oneLine(u), n);
  const place = oneLine(x.host);
  const carries = oneLine(`${x.pathname}${x.search}${x.hash}`);
  // a bare place stays bare: "www.instagram.com", not "www.instagram.com/"
  if (carries === '/') return place;
  // a cut tail says how much it hides, so padding cannot hide a query behind it
  const room = Math.max(2, n - place.length);
  if (carries.length <= room) return place + carries;
  const keep = room - 1;
  return `${place}${carries.slice(0, keep)}… (+${carries.length - keep} more)`;
}

// A SITE THEIR OWN WORDS NAME (7-8 Dec 2026, the review of the hands). Without
// their tap, only what their own words decide: an address Orion writes itself
// could carry what it knows (their words, its memory) to whoever runs that
// place, and a page it read, a letter or its memory could have asked it to.
// Their words name an address in two ways, and in no other:
//   - WRITTEN OUT: they wrote this very address ("news.ycombinator.com/item?id=1",
//     with or without https://). Compared whole: https when they wrote no
//     scheme, the place in lowercase with no dot at its end and no www. in
//     front, a slash at the end of the path ignored, the query and what follows
//     # exactly as written, a port only if they wrote one. A place they wrote
//     alone ("example.com") is its front page and nothing under it.
//   - BY NAME, for a site people ask for by name ("open my instagram and
//     tiktok"): that site's front page and nothing else (FRONT, below: no
//     other place under it, no path, no query, no port).
// Anything more specific than they said waits for their tap.
const FRONT = {
  instagram: ['instagram.com'], insta: ['instagram.com'], tiktok: ['tiktok.com'], youtube: ['youtube.com'],
  facebook: ['facebook.com'], twitter: ['twitter.com', 'x.com'], bluesky: ['bsky.app'], linkedin: ['linkedin.com'],
  reddit: ['reddit.com'], pinterest: ['pinterest.com'], snapchat: ['snapchat.com'], whatsapp: ['web.whatsapp.com', 'whatsapp.com'],
  discord: ['discord.com'], twitch: ['twitch.tv'], spotify: ['open.spotify.com', 'spotify.com'], soundcloud: ['soundcloud.com'],
  netflix: ['netflix.com'], gmail: ['mail.google.com', 'gmail.com'], google: ['google.com'], github: ['github.com'],
  wikipedia: ['wikipedia.org'], amazon: ['amazon.com'],
};
// an address as compared: { scheme, place, port, path, rest } or null
function addressParts(raw) {
  let t = String(raw ?? '').trim();
  if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
  let u;
  try { u = new URL(t); } catch { return null; }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) return null;
  const place = u.hostname.toLowerCase().replace(/\.+$/, '').replace(/^www\./, '');
  if (!place.includes('.')) return null;
  // a place their words can name ends in a name, not a number: "3.5" written in a line reads as an address of
  // numbers (3.0.0.5), and an address of numbers is never one they named; it waits for their tap like any other
  if (!/\.[a-z][a-z0-9-]+$/.test(place)) return null;
  return { scheme: u.protocol, place, port: u.port, path: u.pathname.replace(/\/+$/, ''), rest: u.search + u.hash };
}
export const sameAddress = (a, b) => same(addressParts(a), addressParts(b));
const same = (a, b) => !!a && !!b && a.scheme === b.scheme && a.place === b.place && a.port === b.port && a.path === b.path && a.rest === b.rest;
// the addresses written out in a line: a place with a dot, and the path and
// query after it, up to a space (the closing marks of a sentence left off)
const WRITTEN = /(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d+)?(?:[/?#][^\s<>"'`]*)?/gi;
// words: what they said this turn (never a note the room wrote). url: the site.
// (only the first SAID_MAX characters of a line are read for addresses: a paste of a hundred thousand letters with no
// dot in it would otherwise hold the page for seconds, and an address past that waits for a tap, which is the safe way)
const SAID_MAX = 8000;
export function namedIn(words, url) {
  const said = String(words || '').slice(0, SAID_MAX);
  if (!said.trim()) return false;
  const want = addressParts(url);
  if (!want) return false;
  // written out, whole
  for (const m of said.matchAll(WRITTEN)) {
    if (same(addressParts(m[0].replace(/[.,;:!?)\]}]+$/, '')), want)) return true;
  }
  // by name: the front page alone
  if (want.scheme !== 'https:' || want.port || want.path || want.rest) return false;
  for (const w of new Set(said.toLowerCase().split(/[^a-z0-9]+/))) {
    if (Object.hasOwn(FRONT, w) && FRONT[w].includes(want.place)) return true;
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
