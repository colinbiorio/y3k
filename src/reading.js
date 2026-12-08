// THE READING WINDOW'S ONE PAGE (6 Dec 2026). Colin: "Give Orion's orb room
// the same hands Orion has in kode, so that mid-conversation ... Orion can
// browse the web". Only the komputer (tend.js) could open a page; the
// conversation never could. Both open pages through here now, into the one
// reading window and onto one open page, so either can read on through a
// page the other opened. (The conversation follows a link by the number it
// was shown, on the page that went out with its turn: createTalkReads.)
//
// A page comes through the site's read proxy (/api/fetch, fetchproxy.mjs): the
// server fetches it with nobody's sign-in and hands back its words, its links
// and where in it the reading stands; the window shows the page itself, inert
// (reader.js). On the owner's own Claude plan a read asks not to be charged
// (own=1, brain.js onOwnPlan); the budget above $0 is still what lets it read.
//
// ONE IDEA, ONE POSITION: the stretch of text handed to the presence and the
// part of the page anyone can see are the same place. Opening, going deeper,
// scrolling back and following a link all move that one gaze.

import { unshut } from './windows.js';
import { namedIn, addressOf, sameAddress } from './open-sites.js';
import { searchTerms } from './tags.mjs';   // a site their own words name, and where, as a chip says it

const SPAN = 20000;   // the proxy's stretch of a page (fetchproxy.mjs), and the step a scroll moves by

// WHERE A REPLY'S READ GOES, given the page open now (`cur`, or null): what to
// open ({ url, offset, fresh, how }: how is 'opened', 'followed', 'down' or
// 'up'), or why the move has nowhere to go ({ why }: 'no-links', 'nothing-open',
// 'no-such-link' with n, 'at-top', 'at-end', 'nothing-to-read'), or null when
// the reply reached for nothing. `r` carries what the server read out of the
// reply: nav (a place to open, already resolved), follow (a link's number),
// scroll ('down', 'up', 'top', 'bottom') and readMore.
export function aimOf(r, cur) {
  if (!r) return null;
  if (r.nav) return { url: String(r.nav), offset: 0, fresh: true, how: 'opened' };
  if (r.follow) {
    if (!cur?.links?.length) return { why: cur ? 'no-links' : 'nothing-open' };
    const link = cur.links[r.follow - 1];
    return link ? { url: link.url, offset: 0, fresh: true, how: 'followed' } : { why: 'no-such-link', n: r.follow };
  }
  if (r.scroll || r.readMore) {
    if (!cur) return { why: 'nothing-to-read' };
    const span = cur.span || SPAN;
    const last = Math.max(0, (cur.total || 0) - span);
    const dir = r.scroll || 'down';
    let want = cur.pos || 0;
    if (dir === 'top') want = 0;
    else if (dir === 'bottom') want = last;
    else if (dir === 'up') want = Math.max(0, want - span);
    else want = Math.min(last, want + span);
    const back = dir === 'up' || dir === 'top';
    if (want === (cur.pos || 0)) return { why: back ? 'at-top' : 'at-end' };
    return { url: cur.url, offset: want, fresh: false, how: back ? 'up' : 'down' };
  }
  return null;
}

// reader: the window's own controller (reader.js). social: for a live room
// (publishRead, publishReadEnd). ownPlan: whether a read is on the owner's
// own Claude plan (brain.js onOwnPlan). fetchFn: the network, for tests.
export function createReading({ reader, social, ownPlan = () => false, fetchFn = (...a) => globalThis.fetch(...a) } = {}) {
  // the open page: { url, title, more, nextOffset, links, pos, total, span, by }
  // (by: 'tend' or 'talk', who opened it)
  let cur = null;

  async function fetchPage(h, url, offset) {
    try {
      const res = await fetchFn(`/api/fetch?presence=${encodeURIComponent(h)}&url=${encodeURIComponent(url)}${offset ? `&offset=${offset}` : ''}${ownPlan() ? '&own=1' : ''}`);
      return await res.json();
    } catch { return null; }
  }

  // A page that came back, on screen. `fresh`: a place newly opened, not the
  // same page read further down, so a window closed earlier opens again
  // (windows.js unshut); reader.js does the same for a page it has not shown.
  // Reveal the window FIRST: a gaze applied to a display:none frame measures
  // zero travel and silently pins the page to the top.
  function show(page, { h = null, fresh = false, publish = false, by = 'tend' } = {}) {
    cur = {
      url: page.url, title: page.title, more: !!page.more, nextOffset: page.nextOffset,
      links: page.links || [], pos: page.offset || 0,
      total: page.total || 0, span: page.span || SPAN, by,
    };
    if (fresh) unshut(document.getElementById('reader'));
    document.body.classList.add('reading');
    reader?.showPage(page);
    // The gaze, as a fraction of the whole page — this is what moves the
    // rendered view so a watcher sees exactly the passage being read.
    const denom = Math.max(1, (cur.total || 0) - (cur.span || 0));
    const at = Math.max(0, Math.min(1, (cur.pos || 0) / denom));
    reader?.setGaze(at);
    // Carry the gaze INSIDE the read event: two separate posts race, and the
    // server resets the gaze whenever a read lands.
    if (publish && h && social?.isHosting?.()) social.publishRead(h, page, at);
    return at;
  }

  // Fetch and show. → { status: 'ok', page } | { status: 'failed', error } |
  // { status: 'broke' } (the budget is at $0) | { status: 'stale' } (the caller
  // moved on while it was fetched: nothing was shown).
  async function openAt(url, offset, { h, fresh = false, publish = false, by = 'tend', isStale } = {}) {
    const pr = await fetchPage(h, url, offset);
    if (isStale?.()) return { status: 'stale' };
    if (pr?.error === 'budget exhausted') return { status: 'broke', error: pr.error };
    if (!pr?.page) return { status: 'failed', error: pr?.error || 'no answer' };
    show(pr.page, { h, fresh, publish, by });
    return { status: 'ok', page: pr.page };
  }

  // The window put away. `keep`: the page stays the open one, to be read on
  // (the komputer letting a page go from view after a beat or two elsewhere);
  // otherwise the page goes with the window.
  function close(h = null, { publish = false, keep = false } = {}) {
    if (!keep) cur = null;
    document.body.classList.remove('reading');
    if (publish && h && social?.isHosting?.()) social.publishReadEnd(h);
  }

  return { openAt, show, close, aim: (r) => aimOf(r, cur), cur: () => cur, reset: () => { cur = null; } };
}

// --- the conversation's reads ----------------------------------------------
// A reply on its person's own home screen may reach for a page (server.mjs
// reachedFor). It opens here in the background, with the floor left open;
// then the page goes back to the presence in a turn of its own (the room's
// `turn`: main.js pageTurn), carried beside the turn for that one turn and
// fenced there as someone else's words (server.mjs withPage), so it says what
// it found in its own voice, with its memory and its body. The conversation
// keeps only the short note each cue is (brain.js, where a turn that carried
// a page is marked as holding a stranger's words).

// Words from a page, said inside a note: no block or fence markers, no lead
// tag, one line, held short. (The title is someone else's words too.)
const plain = (s, n) => String(s || '').replace(/<<|>>|```|"""|\[(?=[a-z])/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// (the page itself follows the note on that one turn, under its own heading,
// server.mjs withPage; in the conversation kept afterwards the note stands
// alone, so it says only what happened)
const HOW = {
  opened: (t) => `(The page you reached for is open now, in the reading window beside you: “${t}”.)`,
  followed: (t) => `(You followed the link; it is open now: “${t}”.)`,
  down: (t) => `(You read on down “${t}”.)`,
  up: (t) => `(You looked back up “${t}”.)`,
};
const WHY = {
  'nothing-open': '(Nothing is open to read on through. Name or search the page you want.)',
  'nothing-to-read': '(Nothing is open to read on through. Name or search the page you want.)',
  'no-links': '(The page you have open offers no links to follow. Name or search where you want to go.)',
  'at-top': '(You are already at the top of that page.)',
  'at-end': '(You have read that page to its end; there is nothing further down.)',
};
// the note that goes with a page brought back (the page rides beside it),
// and the ones that say why there is none
export function pageCue(page, how, { last = false, chainMax = 3 } = {}) {
  const t = plain(page?.title || page?.url, 120) || 'the page';
  return (HOW[how] || HOW.opened)(t).replace(/\)$/, last ? ` That is ${chainMax} pages in a row: the next one waits until they say something.)` : ')');
}
export function whyCue(aim) {
  if (aim?.why === 'no-such-link') return `(The page you have open has no link ${Number(aim.n) || ''}.)`;
  return WHY[aim?.why] || WHY['nothing-open'];
}
export const failCue = (error) => `(The page did not open: ${plain(error, 160) || 'no answer came back'}.)`;
export const BROKE_CUE = '(The page did not open: reading needs the budget above $0, and it is at $0 now. The budget is showing for them, by the komputer.)';
// what of a page goes back with the turn (server.mjs withPage reads these):
// its first LINKS_SHOWN links, numbered as the presence sees them
export const LINKS_SHOWN = 12;
export const pageFor = (p) => ({
  url: String(p?.url || ''), title: String(p?.title || ''), text: String(p?.text || ''),
  links: (p?.links || []).slice(0, LINKS_SHOWN).map((l) => ({ label: String(l?.label || ''), url: String(l?.url || '') })),
  offset: Number(p?.offset) || 0, more: !!p?.more,
});
// …and what a turn that carried it was shown of it, to move from (aimOf): its
// address, the links it saw by number, and where in it the reading stood
export const viewOf = (p) => ({ url: p.url, links: (p.links || []).slice(0, LINKS_SHOWN), pos: p.offset || 0, total: p.total || 0, span: p.span || SPAN });

// A NEW ADDRESS WAITS FOR THEIR TAP UNLESS THEIR WORDS WROTE IT (7-8 Dec
// 2026, the review of the hands). Without their tap, only what their own words
// decide. An address the reply writes can carry what it knows (their words,
// its memory) to whoever runs that place, and anything it has read, kept or
// been sent could have asked for exactly that. So a new address is read at
// once only when their words this turn name it (open-sites.js namedIn: the
// address as they wrote it, or a site's front page by its name); any other is
// offered on a chip that says the whole of where (open-sites.js addressOf),
// and read on their tap, whatever the window or the memory holds. A search
// waits while a page is in the conversation (the search page can send it on;
// its terms go to the search engine, never to a place the reply chose). A
// page's own links were set before it saw anything of theirs, and reading on
// goes nowhere new, so those go ahead; the feed, its letters and its shelf
// never leave the site.
const OWN_PAGE = /^(feed|letters|shelf([\s:].*)?)$/i;
const SEARCHES = 'https://lite.duckduckgo.com/lite/?q=';   // where server.mjs resolveNav sends a search
export function askLine(url, who = 'Orion') {
  const u = String(url || '');
  let q = null;
  try { if (u.startsWith(SEARCHES)) q = new URL(u).searchParams.get('q') || ''; } catch { /* said as an address, below */ }
  return q !== null ? `${who} wants to search “${plain(q, 80)}”. Tap to let it.` : `${who} wants to read ${addressOf(u)}. Tap to let it.`;
}

// AN ADDRESS THE KOMPUTER WRITES ITSELF (8 Dec 2026, the review of the
// hands). A beat reads on its own, with nobody there to tap, and what is in
// front of it (a page, the feed, a letter, its memory, their latest words)
// could ask it to read an address that carries what it knows. So an address
// it writes out is read as written only when it is one of the links of a page
// it has in front of it, a page it already opened this waking, or an address
// their aside this beat names (open-sites.js namedIn). Any other is looked up
// as a search for it (its words go to the search engine, never to the place),
// and the beat is told so. A page it names, the feed, letters, the shelf, a
// search, a link by its number and reading on are untouched.
export const searchFor = (words) => `${SEARCHES}${encodeURIComponent(searchTerms(words))}`;
// nav: where the beat's reply reached (server.mjs resolveNav). links: the
// addresses of the links it has been shown; opened: the addresses it opened
// this waking; aside: what they said to it this beat. → { nav, searched }
export function beatRead(nav, { links = [], opened = [], aside = '' } = {}) {
  const u = String(nav || '');
  if (!/^https?:\/\//i.test(u) || u.startsWith(SEARCHES)) return { nav, searched: false };
  if ([...links, ...opened].some((x) => sameAddress(x, u)) || namedIn(aside, u)) return { nav, searched: false };
  return { nav: searchFor(u.replace(/^https?:\/\//i, '')), searched: true };
}

// reading: createReading's. turn({ cue, page, view }): a turn of its own,
// after whatever is being said (main.js pageTurn; view: viewOf, for sent). onBroke: the budget is at $0
// (main.js shows it). chip(label, go): a tap-to-go chip (main.js chipLine),
// go() run on the tap. name(): what the presence is called, for the chip.
// chainMax: pages in a row it may open before the person speaks again, so the
// room never reads on and on by itself, on their plan.
export function createTalkReads({ reading, turn, onBroke = () => {}, chip = () => {}, name = () => 'Orion', chainMax = 3 }) {
  let chain = 0;
  // THE PAGE IT WAS SHOWN (7 Dec 2026, the review of the hands): the last page
  // that went out with one of its turns, as it went (its first LINKS_SHOWN
  // links), recorded when that turn goes out (sent, from main.js handle) and
  // not when the page comes back: pages can come back two at a time and wait
  // their turns, and one may never go at all. A link is followed by the
  // number it saw, on that page, and not on whatever is open now: the
  // komputer may have opened another since, and a number past the ones it was
  // shown is a link it never saw. Reading on goes through that page too, or,
  // before it has been shown one, the page open now.
  let shown = null;
  // open where `aim` points, and bring the page back in a turn of its own
  async function go(aim, { h, isStale }) {
    chain += 1;
    const last = chain >= chainMax;
    if (aim.why) { turn({ cue: whyCue(aim) }); return 'cue'; }
    // always shown, even a page they closed and it reads on through: they are
    // right here, talking about it (the komputer's own reading on keeps a close)
    const got = await reading.openAt(aim.url, aim.offset, { h, fresh: true, by: 'talk', isStale });
    if (got.status === 'stale') return 'stale';
    if (got.status === 'broke') { onBroke(); turn({ cue: BROKE_CUE }); return 'broke'; }
    if (got.status !== 'ok') { turn({ cue: failCue(got.error) }); return 'failed'; }
    const p = got.page;
    turn({ cue: pageCue(p, aim.how, { last, chainMax }), page: pageFor(p), view: viewOf(p) });
    return 'opened';
  }
  return {
    // the person said something: a fresh run of pages
    heard() { chain = 0; },
    // the room was left (main.js leaveHomeHosting): the next conversation has been shown nothing
    reset() { shown = null; },
    // a turn carrying a page went out (main.js handle): this is what it was shown
    sent(view) { if (view?.url) shown = view; },
    // A reply reached (r: nav, follow, scroll, readMore). h: whose presence
    // reads; isStale: the room moved on; stranger: the turn's window held a
    // page it read (main.js handle, brain.js strangerInWindow), for a search;
    // said: what the person
    // said this turn, in their own words. → what happened: 'opened', 'cue'
    // (said why there is nothing to read), 'failed', 'broke', 'stale',
    // 'enough' (the run is spent), 'offered' (a new address waits for their
    // tap), or null (it reached for nothing).
    async reach(r, { h, isStale = () => false, stranger = false, said = '' } = {}) {
      const aim = h ? aimOf(r, r?.follow ? shown : (shown || reading.cur())) : null;
      if (!aim) return null;
      const search = String(aim.url || '').startsWith(SEARCHES);
      // (`held`, the server's mark on its memory, decides nothing here: an
      // address their words did not write waits whatever the memory holds)
      const waits = aim.how === 'opened' && !OWN_PAGE.test(aim.url)
        && (search ? stranger : !namedIn(said, aim.url));
      if (waits) {
        // their tap is their say, as a word of theirs is: a fresh run begins
        chip(askLine(aim.url, name()), () => { if (isStale()) return; chain = 0; go(aim, { h, isStale }); });
        return 'offered';
      }
      if (chain >= chainMax) return 'enough';
      return go(aim, { h, isStale });
    },
  };
}
