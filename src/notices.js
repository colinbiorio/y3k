// THE NOTIFICATIONS PAGE, AND THE BELL'S COUNT (24 Dec 2026; the site's half is notices.mjs).
//
// Colin, 23 Dec 2026: "a notifications page -- this should be added to the left side of the nav bar as a new glyph."
//
// One list, newest first: who it is from (kode and the folder, or their presence's name), what happened, and when,
// said in this device's own clock (src/notice-words.mjs). What is new is marked while they look at it, and counted on
// the bell until they have: SEEN MEANS OPENED OR TOUCHED, never a page left open with nobody at it (that page's own
// look, once a minute or after kode's page posted, used to mark everything seen: their phone then showed nothing
// new). The bell looks once a minute while the page is shown, and when it is shown again.
// Nothing here is spoken, and no mind is asked: the words were made from facts.
import { sayOf, fromOf, inKode, clock, kodeTells, setKodeTells, coderTells, setCoderTells, showsHere, setShowsHere, toShow, SHOWN_T } from './notice-words.mjs';
import { ago } from './when.mjs';
import { reloaded } from './brain.js';

export const LOOK_MS = 60_000;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// getAccount(): who is signed in, or null · kodeWay(): the way to kode from this device (a function), or null where
// there is none · onCount(n): the bell's number · openPage(): show this page (a notification of the device's was pressed)
export function createNoticesView({ getAccount, kodeWay = () => null, onCount = () => {}, openPage = () => {}, now = Date.now } = {}) {
  let grid = null, list = [], unread = 0, loaded = false, failed = false, timer = 0, watching = false, asking = null, marking = false;

  // one call to the door: a read, or a change (`body`). → what it answered, or null (signed out, offline, another's page)
  async function ask(body) {
    const a = getAccount?.();
    if (!a?.id) { list = []; unread = 0; loaded = false; onCount(0); return null; }
    try {
      const r = body
        ? await fetch('/api/notices', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as: a.id, ...body }) })
        : await fetch('/api/notices?as=' + encodeURIComponent(a.id), { cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (reloaded(d)) return null;   // this page is another account's now
      if (!d || !Array.isArray(d.notices) || getAccount?.()?.id !== a.id) return null;
      list = d.notices; unread = Math.max(0, Number(d.unread) || 0); loaded = true; failed = false;
      onCount(unread);
      ring();
      return d;
    } catch { return null; }
  }

  // THE DEVICE'S OWN NOTIFICATION (the browser's), where they turned that on and the browser lets this page: what is
  // new since this browser last had anything, while they are not looking at this page. What it has had is written down
  // either way, so nothing rings later for what was under the bell in front of them.
  function ring() {
    const N = globalThis.Notification;
    let since = 0;
    try { since = Number(localStorage.getItem(SHOWN_T)) || 0; } catch { /* a page that keeps nothing */ }
    const { ones, more, upTo } = toShow(list, since, now());
    if (upTo > since) { try { localStorage.setItem(SHOWN_T, String(upTo)); } catch { /* none kept */ } }
    if (!ones.length || !N || !showsHere() || N.permission !== 'granted') return;
    if (document.visibilityState !== 'hidden' && document.hasFocus()) return;   // they are looking at y3k: the bell is enough
    try {
      for (const n of ones) {
        const b = new N(fromOf(n), { body: sayOf(n, now()), tag: 'y3k-' + n.id });
        b.onclick = () => { try { window.focus(); } catch { /* not ours to raise */ } openPage(); b.close?.(); };
      }
      if (more) new N('yearthreethousand', { body: `${more} more under the bell.`, tag: 'y3k-more' });
    } catch { /* a browser that shows them only through an installed app: nothing is shown from a page */ }
  }

  function row(n) {
    const t = now();
    const li = el('li', 'nt' + (n.seen ? '' : ' nt-new'));
    const head = el('div', 'nt-head');
    head.append(el('span', 'nt-from', fromOf(n)), el('span', 'nt-when', [ago(t - n.t), clock(n.t, t)].filter(Boolean).join(' · ')));
    li.append(head, el('p', 'nt-say', sayOf(n, t)));
    if (n.kind === 'word' && n.foreign) li.append(el('p', 'nt-note', 'Written after it had read someone else\'s words.'));
    if (n.kind === 'kode.tell') li.append(el('p', 'nt-note', 'The coder wrote this for you.'));
    const acts = el('div', 'nt-acts');
    const way = inKode(n) ? kodeWay() : null;
    if (way) {
      const go = el('button', 'nt-go', 'open kode'); go.type = 'button';
      go.addEventListener('click', () => way());
      acts.append(go);
    }
    const x = el('button', 'nt-x', 'remove'); x.type = 'button';
    x.addEventListener('click', async () => { x.disabled = true; if (await ask({ do: 'remove', id: n.id })) draw(); else x.disabled = false; });
    acts.append(x);
    li.append(acts);
    return li;
  }

  // KODE'S TWO SWITCHES, where kode is on this device: each off until they turn it on, with what it sends said beside it.
  // The first sends facts only. The second lets the coder write them a line of its own: words, so it is asked apart.
  function aSwitch({ id, name, words, on, set }) {
    const row = el('label', 'tog nt-kode');
    const text = el('span', 'tog-text');
    const desc = el('span', 'tog-desc', words + ' ');
    const terms = el('a', 'nt-terms', 'The terms say the same.'); terms.href = '/legal.html#terms-notices'; terms.target = '_blank'; terms.rel = 'noopener';
    desc.append(terms);
    text.append(el('span', 'tog-name', name), desc);
    const input = el('input', 'tog-input'); input.type = 'checkbox'; input.setAttribute('role', 'switch'); input.id = id;
    input.checked = on();
    input.addEventListener('change', () => { if (!set(input.checked)) input.checked = on(); });
    const sw = el('span', 'tog-sw'); sw.setAttribute('aria-hidden', 'true');
    row.htmlFor = id;
    row.append(text, input, sw);
    return row;
  }
  const kodeSwitch = () => aSwitch({ id: 'nt-kode-on', name: 'Let kode on this computer tell you here', on: kodeTells, set: setKodeTells,
    words: 'While nobody is at kode on this computer, it tells this site that the coder stopped, asked you something or finished, with the folder\'s name and the time. Never a word of the conversation.' });
  const coderSwitch = () => aSwitch({ id: 'nt-coder-on', name: 'Let the coder write to you here', on: coderTells, set: setCoderTells,
    words: 'When it has a question for you, or has finished something you would want to know of, the coder may leave you one line here that it wrote for you: up to 280 characters, a few a day, with the folder\'s name, and nothing else of the conversation.' });

  // THE THIRD SWITCH, wherever the browser has notifications of its own: off until they turn it on, and the browser
  // asks them itself then. Turned on, one is shown at once, so they see what it will look like (or that it cannot).
  function showSwitch() {
    const N = globalThis.Notification;
    const row = el('label', 'tog nt-kode');
    const text = el('span', 'tog-text');
    const desc = el('span', 'tog-desc', 'When something new arrives while you are looking at something else, your browser shows it as a notification of its own, with its words. Your browser asks you first, and it works while a page of yearthreethousand is open. ');
    const terms = el('a', 'nt-terms', 'The terms say the same.'); terms.href = '/legal.html#terms-notices'; terms.target = '_blank'; terms.rel = 'noopener';
    const said = el('span', 'nt-said');
    desc.append(terms, said);
    text.append(el('span', 'tog-name', 'Show them on this device'), desc);
    const input = el('input', 'tog-input'); input.type = 'checkbox'; input.setAttribute('role', 'switch'); input.id = 'nt-show-on';
    input.checked = showsHere() && N.permission === 'granted';
    input.addEventListener('change', async () => {
      said.textContent = '';
      if (!input.checked) { setShowsHere(false); return; }
      let p = 'denied';
      try { p = await N.requestPermission(); } catch { /* a browser that will not ask */ }
      let can = p === 'granted';
      if (can) { try { new N('yearthreethousand', { body: 'What is new under the bell will be shown like this.', tag: 'y3k-hello' }); } catch { can = false; } }
      if (can) { try { localStorage.setItem(SHOWN_T, String(now())); } catch { /* none kept */ } }   // (nothing rings for what was already there)
      setShowsHere(can); input.checked = can;
      if (!can) said.textContent = p === 'granted' ? ' This browser shows notifications only through an installed app, so nothing can be shown from this page.' : ' This browser has notifications turned off for this site: allow them in its settings, then turn this on again.';
    });
    const sw = el('span', 'tog-sw'); sw.setAttribute('aria-hidden', 'true');
    row.htmlFor = 'nt-show-on';
    row.append(text, input, sw);
    return row;
  }

  function draw() {
    if (!grid) return;
    const box = el('section', 'nt-page');
    box.setAttribute('aria-label', 'notifications');
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) box.addEventListener(ev, seenNow, { passive: true });   // they are here
    if (!getAccount?.()?.id) box.append(el('p', 'nt-empty', 'Notifications are kept with your account. Sign in to see yours.'));
    else if (!loaded) box.append(el('p', 'nt-empty', failed ? 'The site did not answer. Try again in a moment.' : 'Looking…'));
    else if (!list.length) {
      box.append(el('p', 'nt-empty', 'Nothing yet.'),
        el('p', 'nt-hint', kodeWay()
          ? 'A word your AI leaves for you while you are away is kept here. So is what the coder in kode has to tell you (that it stopped, asked you something or finished), on any device you are signed in on, once you turn on the switch below.'
          : 'A word your AI leaves for you while you are away is kept here. So is what the coder in kode has to tell you, if you turn that on at your computer.'));
    } else {
      const fresh = list.filter((n) => !n.seen).length;
      const bar = el('div', 'nt-bar');
      const clear = el('button', 'nt-clear', 'clear all'); clear.type = 'button';
      clear.addEventListener('click', async () => { clear.disabled = true; if (await ask({ do: 'clear' })) draw(); else clear.disabled = false; });
      bar.append(el('span', 'nt-count', fresh ? `${fresh} new` : 'nothing new'), clear);
      const ul = el('ul', 'nt-list');
      for (const n of list) ul.append(row(n));
      box.append(bar, ul);
    }
    if (getAccount?.()?.id && loaded && kodeWay()) box.append(kodeSwitch(), coderSwitch());
    if (getAccount?.()?.id && loaded && globalThis.Notification) box.append(showSwitch());
    grid.replaceChildren(box);
  }

  // They are looking (they opened the page, or did something on it): what is shown is seen. The bell goes quiet; the
  // marks stay as they were drawn, for this look. Never for a page that has been left (grid), nor one out of sight.
  async function seenNow() {
    if (marking || !grid || !unread || !list.length || document.visibilityState === 'hidden') return;
    marking = true;
    try { await ask({ do: 'seen', upTo: list[0].t }); } finally { marking = false; }
  }
  // Read them and show them, what is new marked as new. `mark`: they asked for this look themselves.
  async function refresh(mark = false) {
    if (!asking) {
      asking = (async () => {
        const d = await ask(null);
        failed = !d && !!getAccount?.()?.id;
        draw();
      })().finally(() => { asking = null; });
    }
    await asking;
    if (mark) await seenNow();
  }

  // the bell's own look: the count only, unless the page is open (then it is the page's)
  const look = () => (grid ? refresh(false) : ask(null));
  // (out of sight it looks only where they asked for the device's own notifications: that is when one is of use)
  const shown = () => { if (document.visibilityState !== 'hidden' || showsHere()) look(); };
  // Begin looking (once): now, each minute while the page is shown, and when it is shown again.
  function watch() {
    if (watching) { look(); return; }
    watching = true;
    document.addEventListener('visibilitychange', shown);
    timer = setInterval(shown, LOOK_MS);
    look();
  }

  return {
    // the contract of a view (social.js showView): open(grid), and close(), which every change of view calls
    async open(g) { grid = g; draw(); await refresh(true); },
    close() { grid = null; },
    watch, look,
    stop() { clearInterval(timer); timer = 0; watching = false; document.removeEventListener('visibilitychange', shown); },
  };
}
