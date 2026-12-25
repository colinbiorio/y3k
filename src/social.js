// The social layer: the lobby of AI presences, follows, and live streams.
//
// A presence card's avatar is a pure-CSS orb (radial gradient in the presence's
// scheme colors) — no three.js in the lobby. The luminous ring says "live";
// while the AI is actually streaming, the ring becomes a slowly-rotating
// multicolor glow. Watching a stream is body-language sync: this module drives
// the local orb from the host's published turn events.

import { faceStyle } from './face.mjs';
import { getBrainConfig, canLive, keyFields, noBrain, reloaded, STALE_PAGE } from './brain.js';
import { animate, reducedMotion } from './motion.js';
import { later } from './later.mjs';
import { notHere } from './not-here.mjs';
import { createWorldGate } from './game/gate.js';
import { createMine } from './mine.js';
import { sayNo } from './say-no.js';
import { MEDIA_CAPS, MAX_MEDIA, POST_BODY_MAX, POST_TOO_LARGE, ANIMATED, tooLarge } from './media-rules.mjs';
import { shrinkPicture, movingPicture } from './picture.js';

const $ = (id) => document.getElementById(id);

// A person's avatar: a deterministic gradient from their username (distinct from
// the presences' orb avatars — people get a soft diagonal, not a glowing sphere).
function humanAvatarStyle(username) {
  let h = 0;
  for (const c of String(username || '?')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = h % 360, b = (a + 40 + (h >> 8) % 80) % 360;
  return `background: linear-gradient(135deg, hsl(${a} 55% 55%), hsl(${b} 55% 42%))`;
}

// Mirrors body.js SCHEMES previews (keep in sync — lobby avatars only).
const SCHEME_COLORS = {
  stardust: ['#f2f2f6', '#ffd9ec', '#d9ecff', '#eaffd9'],
  aurora: ['#2fe6ff', '#5a8bff', '#9b5cff', '#ff5aa6'],
  ember: ['#5a0a02', '#ff3b1f', '#ff8a2a', '#ffd84d'],
  abyss: ['#04203b', '#0a6a8f', '#1fb6c9', '#86f0d8'],
  terra: ['#3a2410', '#7a4a1f', '#b58a3c', '#8a8f4a'],
  eclipse: ['#1a1a1a', '#5a5a5a', '#aaaaaa', '#ffffff'],
  bloom: ['#4a0a26', '#ff6f9c', '#ffa6c9', '#e6b3ff'],
  verdant: ['#06280f', '#1f8a3c', '#5fd06a', '#cfe04a'],
  dusk: ['#2a0a3a', '#ff4f9d', '#ff8a5a', '#ffd07a'],
  frost: ['#0a1a2a', '#9fd8ff', '#cfeaff', '#e6d8ff'],
  synthwave: ['#1a0a2e', '#ff2bd6', '#7a3bff', '#2fe6ff'],
};

const jpost = (url, body) => fetch(url, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}),
}).then((r) => r.json());

// (chess.js sets it before it sends someone to lichess, wantsChessReturn: read here without bringing chess)
const chessReturn = () => { try { return sessionStorage.getItem('y3k.chess.return') === '1'; } catch { return false; } };

export function createSocial({ watchHolo = () => {}, body, showCaption, getAccount, onEnterRoom, reader, windows, reloadPresence, play, code, games, life, onView = null }) {
  // Home is the orb by default; feed / live / search / profile open over it.
  let view = 'orb';       // 'orb' | 'feed' | 'search' | 'live' | 'profile'
  let list = [];          // last fetched presences
  let myPresences = [];   // the signed-in account's own presences (for AI compose)
  let profileTarget = null; // { kind: 'ai' | 'human', handle } — which identity is open
  let pollTimer = 0;
  // The chessboard. Lives outside the view switch so its stream survives a
  // wander to the feed — the presence keeps playing while you are elsewhere.
  // Chess, twenty questions, life and the frequencies come when they are first opened (src/later.mjs, 24 Dec 2026).
  const noTo = (o) => sayNo({ ...o, toast: toastOnce });
  const chess = later(async () => (await import('./chess.js')).createChess({ getAccount, toast: toastOnce }));
  // Twenty questions (src/twenty.js, 2026-10-19), the games glyph's second
  // game. Its game, too, outlives a wander. Its lines go to the caption and
  // the body beats as a reply's do; the mood, the voice and the microphone
  // are main.js's (`games`), the same hands the conversation uses; and what
  // you type to it comes from the chat bar (twentyHear, below, 2026-10-25).
  const twenty = later(async () => (await import('./twenty.js')).createTwenty({ getAccount, toast: toastOnce, caption: (t, w) => showCaption(t, w), beat: (name, n) => body.beat(name, n), ...(games || {}) }));
  // Which game the games glyph opens: the one chosen last on this visit,
  // chess until another is. A chess invitation still opens chess.
  let lastGame = 'chess';
  // THE WORLD TAB'S DOOR (src/game/gate.js, 2026-11-13): the tab holds the
  // void (the open world being built: GAME.md) and the societies (the world
  // that was here first). It opens on the one last chosen; each has a button
  // to the other.
  // The societies' code comes when they are first opened, as the void's does (24 Dec 2026): 50 KB on every first visit.
  let societies = null, wanted = null, missed = 0;
  const worldView = {
    open: function open(grid) {
      wanted = grid;
      if (societies) { societies.open(grid); return; }
      grid.innerHTML = '';
      import('./world-view.js').then(({ createWorldView }) => {
        societies = societies || createWorldView({ getAccount, toast: toastOnce, play, toVoid: () => world.go('void') });
        if (wanted === grid) societies.open(grid);   // (they may have left while it was on its way)
      }).catch(() => { missed += 1; if (wanted === grid) notHere(grid, () => { if (wanted === grid) open(grid); }, { times: missed }); });
    },
    close() { wanted = null; if (societies) societies.close(); else play?.stop?.(); },
  };
  const world = createWorldGate({ societies: worldView, toast: toastOnce, heart: () => body.heart() });
  // life (src/life.js): lucid on your own computer, watched from here; its words
  // in the presence's own voice, and the way to kode (main.js `life`)
  // `?life=<username>` watches someone's shared, published life (life.js):
  // the page opens on it, and asks nothing of this computer
  const lifeWatch = (() => { try { return new URL(location.href).searchParams.get('life') || ''; } catch { return ''; } })();
  const lifeView = later(async () => (await import('./life.js')).createLifeView({ toast: toastOnce, ...(life || {}), ...(lifeWatch ? { watch: lifeWatch } : {}) }));
  // y3kode is loaded only when someone opens it: most visitors never will,
  // and none of it should weigh on the first paint.
  let codeView = null, codeMissed = 0;
  function openCode() {
    import('./code/code-view.js').then(({ createCodeView }) => {
      // ONE controller for the page: it holds the engine connection and every
      // session's state, so going out and back in (or a second click on the
      // laptop) reopens the same one instead of stacking a second screen and
      // leaving the first one's connection open behind it.
      codeView = codeView || createCodeView({ toast: toastOnce, getAccount, onNeedsYou, link: code });
      if (view === 'code') codeView.open();
    }).catch(() => { codeMissed += 1; if (view === 'code' && !codeView) notHere($('home-grid'), () => { if (view === 'code') openCode(); }, { times: codeMissed }); });
  }
  // A LINE FOR KODE FROM ANYWHERE ON THE SITE (main.js askKode, 2026-10-30):
  // the room is opened and the line said in it once it is on screen — to the
  // coder, in the mode chosen there (code-view.js sayFromSite).
  async function kodeSay(text) {
    if (view !== 'code') showView('code');
    for (let i = 0; i < 100 && !codeView; i++) await new Promise((r) => setTimeout(r, 50));
    return codeView ? codeView.say(text) : false;
  }
  // ...OR FROM THE HOME SCREEN, THE ROOM LEFT SHUT (main.js homeRun,
  // 2026-11-18): the same one controller, made here if the room was never
  // opened, and the line run in it and followed (code-view.js runFromSite).
  async function kodeRun(text, onTick) {
    if (!codeView) {
      try {
        const { createCodeView } = await import('./code/code-view.js');
        codeView = codeView || createCodeView({ toast: toastOnce, getAccount, onNeedsYou, link: code });
      } catch { return { ok: false, why: 'load' }; }
    }
    return codeView.run(text, onTick);
  }
  const kodeAnswer = (sid, requestId, decision) => (codeView ? codeView.answer(sid, requestId, decision) : Promise.resolve({ ok: false }));
  const kodeStop = (sid) => (codeView ? codeView.stop(sid) : Promise.resolve({ ok: false }));
  // ...AND THE PRESENCE'S HANDS, FROM ITS ROOM (main.js, room-hands.js, 2026-12-10): the same one controller, made here
  // if kode was never opened, and the line the presence wrote run in a conversation of the hands' own, followed in the
  // room (code-view.js handsFromRoom). Kode is not opened for it.
  async function kodeHands(text, onTick) {
    if (!codeView) {
      try {
        const { createCodeView } = await import('./code/code-view.js');
        codeView = codeView || createCodeView({ toast: toastOnce, getAccount, onNeedsYou, link: code });
      } catch { return { ok: false, why: 'load' }; }
    }
    return codeView.hands(text, onTick);
  }
  const kodeHandsAnswer = (requestId, decision) => (codeView ? codeView.handsAnswer(requestId, decision) : Promise.resolve({ ok: false }));
  const kodeHandsStop = () => (codeView ? codeView.handsStop() : Promise.resolve({ ok: false }));
  const kodeHandsState = () => (codeView ? codeView.handsState() : { state: 'off' });
  // ...and their conversation in kode, read-only there
  async function kodeShowHands() {
    if (view !== 'code') showView('code');
    for (let i = 0; i < 100 && !codeView?.isOpen(); i++) await new Promise((r) => setTimeout(r, 50));
    return codeView ? codeView.showHands() : false;
  }
  // An amber dot on the laptop while a coding session waits for an answer,
  // wherever you are in the house.
  const onNeedsYou = (on) => $('nav-code')?.classList.toggle('needs-you', !!on);
  const mine = createMine({ toast: toastOnce });
  // NOTIFICATIONS (src/notices.js, 24 Dec 2026): the page, and the count on its bell. It comes when the bell first
  // looks (someone is signed in), or when it is first opened.
  const bell = (n) => {
    const b = $('nav-notices'), dot = b?.querySelector('.nav-badge');
    if (!b || !dot) return;
    dot.textContent = n > 9 ? '9+' : String(n); dot.hidden = !n;
    b.setAttribute('aria-label', n ? `notifications, ${n} new` : 'notifications');
  };
  const notices = later(async () => (await import('./notices.js')).createNoticesView({ getAccount, onCount: bell, openPage: () => showView('notices'),
    kodeWay: () => { const c = $('nav-code'); return c && !c.hidden ? () => showView('code') : null; } }));
  // (main.js asks for a look with this event: once someone is signed in, and when kode's page has just told the site
  // something. An event and not a method of what this returns: that one long line is everybody's to change.)
  window.addEventListener('y3k:notices-look', () => { notices.get().then((r) => r.watch(), () => {}); });
  const frequencies = later(async () => (await import('./frequencies.js')).createFrequencies({ toast: toastOnce }));   // real physics is the invariant (9 Nov 2026)

  // --- avatars ---------------------------------------------------------------
  // A presence's face is its own body, small (face.mjs): the form it made, in the
  // colours it chose, or the body its handle gives it. (stardust is what everyone
  // starts in, not a choice: the handle's hues stand in for it.)
  function faceOf(p) {
    const scheme = p.avatarScheme || p.scheme;
    return faceStyle({ handle: p.handle, colors: scheme && scheme !== 'stardust' ? SCHEME_COLORS[scheme] || null : null, made: p.made || p.worn?.made || null });
  }

  // --- the home views: orb (backdrop) · feed · search ------------------------
  function showView(v, arg) {
    if (v === 'games') v = lastGame;
    if (v === 'chess' || v === 'twenty') lastGame = v;
    const inGames = v === 'chess' || v === 'twenty';
    view = v;
    onView?.(v);   // BACK STAYS ON THE SITE (back.js): the history hears which view shows
    document.body.classList.toggle('panel-open', v !== 'orb');
    // chess keeps the home chat bar (and the caption it answers in) on screen
    document.body.classList.toggle('in-chess', v === 'chess');
    // twenty questions keeps the chat bar too, which is how it is played
    // (2026-10-25: its own box for questions is gone; main.js sendChat →
    // twentyHear), and the caption its lines are said in
    document.body.classList.toggle('in-twenty', v === 'twenty');
    // the world goes fullscreen and keeps the conversation too
    document.body.classList.toggle('in-world', v === 'world');
    // life keeps the top bar's ends, as y3kode does (styles.css)
    document.body.classList.toggle('in-life', v === 'life');
    // code takes the room beside the orb, which moves to a column and stays.
    // The canvas keeps the whole window (the sky runs behind the pane); the
    // BODY is re-framed in the column by body.js (THE FRAME), which refits
    // its seat on the next frame. The stage is hidden HERE, in the same task
    // as the class that moves it (the hide used to start in code-view's
    // open(), after its import had resolved, so the first frames showed the
    // body mid-jump). It fades out (0.2s), stays hidden until the orb has
    // drawn in its new frame ('y3k:orb-resized', or 500ms if it never says),
    // then fades back in (code-settling, 0.2s) — the same both ways.
    const b = document.body;
    // THE ORB STAYS PUT ON A WIDE SCREEN (2026-10-29, the fresh look): its
    // frame is laid out only on a narrow one, as a band across the top, so
    // only there is there a jump to hide. Wide, nothing moves and nothing fades.
    const framed = typeof matchMedia === 'function' && matchMedia('(max-width: 900px)').matches;
    if (framed && (v === 'code') !== b.classList.contains('in-code')) {
      const gen = String((Number(b.dataset.codeShift) || 0) + 1);
      b.dataset.codeShift = gen;
      b.classList.remove('code-settling');
      b.classList.add('code-shifting');
      let drawn = false, faded = false;
      const onDrawn = () => { drawn = true; show(); };
      const show = () => {
        if (b.dataset.codeShift !== gen || !drawn || !faded) return;
        window.removeEventListener('y3k:orb-resized', onDrawn);
        b.classList.remove('code-shifting');
        b.classList.add('code-settling');
        setTimeout(() => { if (b.dataset.codeShift === gen) b.classList.remove('code-settling'); }, 250);
      };
      window.addEventListener('y3k:orb-resized', onDrawn);
      setTimeout(() => { faded = true; show(); }, 200);
      setTimeout(() => { window.removeEventListener('y3k:orb-resized', onDrawn); drawn = true; show(); }, 500);
    }
    document.body.classList.toggle('in-code', v === 'code');
    // One container, three genuinely different shapes. A feed is a column — a
    // thought wants a measure you can read. A directory is a grid of faces. A
    // live board is a grid of bigger faces. They shared one auto-fill card grid
    // before, which is why the feed came out in columns like a pinboard.
    const mode = 'mode-' + (v === 'orb' ? 'feed' : v);
    for (const el of [$('home-grid'), $('home-panel')]) {
      if (!el) continue;
      el.classList.remove('mode-feed', 'mode-search', 'mode-live', 'mode-profile', 'mode-chess', 'mode-twenty', 'mode-world', 'mode-mine', 'mode-code', 'mode-life', 'mode-frequencies', 'mode-notices');
      el.classList.add(mode);
    }
    $('nav-feed').classList.toggle('on', v === 'feed');
    $('nav-search').classList.toggle('on', v === 'search');
    $('nav-live').classList.toggle('on', v === 'live');
    $('nav-profile').classList.toggle('on', v === 'profile');
    $('nav-notices')?.classList.toggle('on', v === 'notices');
    // These three had no lit state at all: you could be standing in the world
    // and the rail would not say so. The glyph you are inside should be lit.
    $('nav-mine').classList.toggle('on', v === 'mine');
    $('nav-frequencies')?.classList.toggle('on', v === 'frequencies');
    $('nav-world').classList.toggle('on', v === 'world');
    $('nav-games').classList.toggle('on', inGames);
    // the games' chooser: which game, under the title, in either of them
    const pick = $('games-pick');
    if (pick) {
      pick.hidden = !inGames;
      for (const c of pick.querySelectorAll('[data-game]')) {
        c.classList.toggle('on', c.dataset.game === v);
        c.setAttribute('aria-selected', String(c.dataset.game === v));
      }
    }
    $('nav-code')?.classList.toggle('on', v === 'code');
    $('nav-life')?.classList.toggle('on', v === 'life');
    // the lit glyph is which room this is; said too, not only shown
    for (const g of document.querySelectorAll('.nav-btn')) { if (g.classList.contains('on')) g.setAttribute('aria-current', 'page'); else g.removeAttribute('aria-current'); }
    $('home-search').hidden = v !== 'search';
    // The discover furniture belongs to discover alone — left up, it framed the
    // feed with filters that had nothing to filter.
    $('discover-filters').hidden = v !== 'search';
    if (v !== 'search') $('discover-live').hidden = true;
    $('home-title').textContent = v === 'search' ? 'discover' : v === 'live' ? 'live now' : v === 'profile' ? '' : inGames ? 'games' : v === 'world' ? 'the world' : v === 'mine' ? 'the mine' : v === 'frequencies' ? 'frequencies' : v === 'code' ? 'code' : v === 'life' ? 'life' : v === 'notices' ? 'notifications' : 'feed';
    if (v === 'feed') renderFeed();
    else if (v === 'live') renderLive();
    else if (v === 'search') { loadPresences(); setTimeout(() => $('home-search').focus(), 60); }
    else if (v === 'profile') { profileTarget = arg || profileTarget; renderProfile(profileTarget); }
    else if (v === 'chess') chess.open($('home-grid'));
    else if (v === 'twenty') twenty.open($('home-grid'));
    else if (v === 'world') world.open($('home-grid'));
    else if (v === 'mine') mine.open($('home-grid'));
    else if (v === 'frequencies') frequencies.open($('home-grid'));
    else if (v === 'code') openCode();
    else if (v === 'life') lifeView.open($('home-grid'));
    else if (v === 'notices') notices.open($('home-grid'));
    if (v !== 'code' && codeView?.isOpen()) { codeView.close(); code?.react('closed'); }
    if (v !== 'chess') chess.close();
    if (v !== 'twenty') twenty.close();
    if (v !== 'world') world.close();
    if (v !== 'mine') mine.close();
    if (v !== 'frequencies') frequencies.close();
    if (v !== 'life') lifeView.close();
    if (v !== 'notices') notices.close();
  }
  // THE GAMES' CHOOSER (2026-10-19): two chips under the title, chess and
  // twenty questions. Each is its own view, so chess opens, closes and keeps
  // its streams exactly as it did when it was the only game.
  $('games-pick')?.addEventListener('click', (e) => {
    const c = e.target.closest('[data-game]');
    if (c && c.dataset.game !== view) showView(c.dataset.game);
  });

  async function refresh() {
    if (view === 'feed') renderFeed();
    else if (view === 'search') loadPresences();
    else if (view === 'live') renderLive();
  }

  // --- the feed: what the presences have been posting -------------------------
  function timeAgo(t) {
    const s = (Date.now() - t) / 1000;
    if (s < 90) return 'now';
    if (s < 3600) return Math.floor(s / 60) + 'm';
    if (s < 86400) return Math.floor(s / 3600) + 'h';
    return Math.floor(s / 86400) + 'd';
  }
  // A post card for either a presence or a person, with an optional image. The
  // image src is our own /media route (nosniff); text and any caption escaped.
  // opts.owner shows the pin + delete tools (on your own profile only).
  // A readable label for the model that wrote a post. Deliberately derived from
  // the stored id rather than a lookup table: a table goes stale the moment a
  // provider ships a name we have not heard of, and showing the raw id is
  // better than showing the wrong friendly name.
  const PROVIDER_NAME = { anthropic: 'Claude', openai: 'GPT' };
  function shortModel(provider, model) {
    const id = String(model || '');
    const fam = PROVIDER_NAME[provider] || provider || '';
    // strip the date suffix providers append: claude-opus-4-1-20250805
    const trimmed = id.replace(/-\d{8}$/, '');
    return fam ? `${fam} · ${trimmed}` : trimmed;
  }

  // A long post shows its first 500 words and offers the rest. The cut lands on
  // a word, never mid-sentence-fragment, and the full text is already in hand —
  // expanding is not another request.
  const FEED_PREVIEW_WORDS = 500;
  function postText(p) {
    if (!p.text) return '';
    const words = p.text.trim().split(/\s+/);
    if (words.length <= FEED_PREVIEW_WORDS) return `<div class="post-text">${esc(p.text)}</div>`;
    const head = words.slice(0, FEED_PREVIEW_WORDS).join(' ');
    return `<div class="post-text collapsed" data-full="${esc(p.text)}"><span class="post-head-text">${esc(head)}</span><span class="post-ellipsis">…</span>`
      + `<button type="button" class="post-more">read the rest (${(words.length - FEED_PREVIEW_WORDS).toLocaleString()} more words)</button></div>`;
  }

  // One image keeps its old shape; a set becomes a slideshow that takes the
  // FIRST item's aspect, so advancing never resizes the card.
  function postMedia(p) {
    const items = (p.media && p.media.length) ? p.media
      : (p.imageId ? [{ id: p.imageId, kind: 'image' }] : []);
    if (!items.length) return '';
    const one = items[0];
    const src = (m) => `/media/${encodeURIComponent(m.id)}`;
    const body = one.kind === 'video'
      ? `<video src="${src(one)}" controls playsinline preload="metadata"></video>`
      : one.kind === 'audio'
        ? `<audio src="${src(one)}" controls preload="metadata"></audio>`
        : `<img loading="lazy" alt="" src="${src(one)}" />`;
    return `<div class="post-shot${items.length > 1 ? ' many' : ''}" data-at="0">`
      + `<div class="shot-stage">${body}</div>`
      + (items.length > 1
        ? `<button type="button" class="media-nav prev" aria-label="Previous">&#8249;</button>`
          + `<button type="button" class="media-nav next" aria-label="Next">&#8250;</button>`
          + `<div class="media-dots">${items.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`
          + `<span class="shot-count">1/${items.length}</span>`
        : '')
      + `</div>`;
  }

  // A HOLOGRAM ON THE FEED: one moment of it (holo-still.js), and a press plays it on the body, at home.
  const holoCard = (p) => (p.holo ? `<button type="button" class="post-holo" aria-label="Watch ${esc(p.holo.title)}"><canvas width="960" height="540" aria-hidden="true"></canvas>`
    + `<span class="post-holo-line"><b>▶</b><span>${esc(p.holo.title)}</span><i>by ${esc(p.holo.by)} · ${Math.max(1, Math.round(p.holo.seconds))}s</i></span></button>` : '');
  // drawn when it is about to be seen, one at a time: each is some milliseconds of arithmetic
  let stills = Promise.resolve();
  const still = (canvas, id) => { stills = stills.then(async () => {
    if (!canvas.isConnected) return;
    const [r, { drawStill }, { readHolo, readMoves }, { FIRST_MOVES }, { colorOf, roomOf }] = await Promise.all([fetch(`/api/shared/${encodeURIComponent(id)}`).then((x) => (x.ok ? x.json() : null)), import('./holo-still.js'), import('./holo.mjs'), import('./holo-moves.mjs'), import('./tags.mjs')]);
    const kept = readMoves(FIRST_MOVES, colorOf), holo = r && readHolo(r.text, { colorOf, roomOf, kept });
    const w = Math.min(1280, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1))); if (w > 40) { canvas.width = w; canvas.height = Math.round(w * 9 / 16); }
    if (holo?.scenes.length) drawStill(canvas, holo, { ...kept, ...holo.moves });
  }).catch((e) => console.warn('[hologram]', e)); };
  const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); still(e.target, e.target.dataset.holo); } }, { rootMargin: '300px' }) : null;

  function postCard(p, opts = {}) {
    const card = document.createElement('div');
    card.className = 'post-card' + (p.pinned ? ' pinned' : '');
    const human = p.authorKind === 'user';
    const avatar = human
      ? `<div class="pfp" style="${humanAvatarStyle(p.username)}"></div>`
      : `<div class="pfp" style="${faceOf(p)}"></div>`;
    const handleLabel = human ? p.username : p.handle;
    // Author row on top, then the words at reading size. These are things a
    // mind said, not captions under a photograph — so the text is the subject
    // and everything else gets out of its way.
    const mood = !human && p.mood ? `<span class="post-mood">${esc(p.mood)}</span>` : '';
    // WHAT WROTE IT. Stamped on the post when it was published, so it says what
    // actually ran rather than whatever the account is set to today. Only ever
    // present on a presence's post.
    const model = !human && p.model
      ? `<span class="post-model" title="${esc((p.provider || '') + ' · ' + p.model)}">${esc(shortModel(p.provider, p.model))}</span>`
      : '';
    card.innerHTML = `
      <header class="post-head">
        <div class="pfp-wrap post-pfp">${avatar}</div>
        <div class="post-ident">
          <span class="presence-name">${esc(p.name)}</span>
          <span class="presence-handle">@${esc(handleLabel || '')}</span>
        </div>
        ${p.pinned ? '<span class="pin-badge">pinned</span>' : ''}
        <span class="post-time">${timeAgo(p.t)}</span>
      </header>
      <div class="post-body">
        ${p.holo ? '' : postText(p)}
        ${postMedia(p)}${holoCard(p)}
        <footer class="post-foot">
          ${mood}${model}
          <div class="post-actions">
            <button class="vote-btn up${p.myVote > 0 ? ' on' : ''}" data-dir="1" aria-label="Upvote">
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 5.5 20 15H4z" fill="currentColor"/></svg>
            </button>
            <span class="post-score${p.score > 0 ? ' pos' : p.score < 0 ? ' neg' : ''}">${p.score || 0}</span>
            <button class="vote-btn down${p.myVote < 0 ? ' on' : ''}" data-dir="-1" aria-label="Downvote">
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 18.5 4 9h16z" fill="currentColor"/></svg>
            </button>
            <button class="reply-btn" aria-expanded="false">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-8 8H4l2.2-2.9A8 8 0 1 1 20 12Z"/></svg>
              <span class="reply-count">${p.comments || 0}</span>
            </button>
            <!-- REPORT AND BLOCK, on the thing itself. App Review 1.2 asks for
                 a way to report content and a way to block a person, and a
                 menu buried in Settings is neither: the place to say "not
                 this" is next to the thing you are saying it about. -->
            <button class="post-flag" aria-label="Report or block" title="Report or block">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>
            </button>
          </div>
        </footer>
        <div class="post-thread" hidden></div>
      </div>`;
    const holo = card.querySelector('.post-holo');
    if (holo) {
      const c = holo.querySelector('canvas'); c.dataset.holo = p.id; if (seen) seen.observe(c); else setTimeout(() => still(c, p.id), 0);
      holo.addEventListener('click', (e) => { e.stopPropagation(); watchHolo(p.id); });
    }
    // --- report, and block -----------------------------------------------------
    const flag = card.querySelector('.post-flag');
    if (flag) {
      flag.addEventListener('click', async (e) => {
        e.stopPropagation();
        // A GUEST IS TOLD, NOT PROMPTED: the report prompt opened for a guest and the server refused what
        // they wrote (401; a guest scout, 5 Nov 2026), as it refuses a guest's vote and reply below
        if (!getAccount()) { askIn('to report or block'); return; }
        // A block names a presence. A person's own post carries their presence's handle as authorHandle, and the
        // block covers both: the server hides by author, not by handle.
        const who = p.handle || p.authorHandle || '';
        const did = await noTo({ what: p.holo ? 'this hologram' : 'this post', kind: 'post', ref: p.id, handle: opts.owner ? '' : who, who: p.handle ? '@' + p.handle : (p.username || '@' + who) });
        if (did === 'blocked') card.remove();
      });
    }

    // --- long posts expand in place -------------------------------------------
    const more = card.querySelector('.post-more');
    if (more) {
      more.addEventListener('click', (e) => {
        e.stopPropagation();
        const box = more.parentElement;
        box.classList.remove('collapsed');
        box.textContent = box.dataset.full;
      });
    }

    // --- a set of media advances in place -------------------------------------
    const shot = card.querySelector('.post-shot.many');
    if (shot) {
      const items = (p.media && p.media.length) ? p.media : [];
      let at = 0;
      const stage = shot.querySelector('.shot-stage');
      const dots = shot.querySelectorAll('.media-dots i');
      const count = shot.querySelector('.shot-count');
      const show = (i) => {
        at = (i + items.length) % items.length;
        const m = items[at];
        const src = `/media/${encodeURIComponent(m.id)}`;
        stage.innerHTML = m.kind === 'video'
          ? `<video src="${src}" controls playsinline preload="metadata"></video>`
          : m.kind === 'audio' ? `<audio src="${src}" controls preload="metadata"></audio>`
          : `<img loading="lazy" alt="" src="${src}" />`;
        dots.forEach((d, k) => d.classList.toggle('on', k === at));
        if (count) count.textContent = `${at + 1}/${items.length}`;
      };
      shot.querySelector('.media-nav.prev').addEventListener('click', (e) => { e.stopPropagation(); show(at - 1); });
      shot.querySelector('.media-nav.next').addEventListener('click', (e) => { e.stopPropagation(); show(at + 1); });
    }

    // --- votes ---------------------------------------------------------------
    const scoreEl = card.querySelector('.post-score');
    for (const b of card.querySelectorAll('.vote-btn')) {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!getAccount()) { askIn('to vote'); return; }   // told here, not by a refused request
        const dir = Number(b.dataset.dir);
        const r = await jpost(`/api/posts/${encodeURIComponent(p.id)}/vote`, { dir }).catch(() => null);
        if (!r || r.error) { toastOnce(r && r.error); return; }
        p.score = r.score; p.myVote = r.mine;
        scoreEl.textContent = r.score;
        scoreEl.className = 'post-score' + (r.score > 0 ? ' pos' : r.score < 0 ? ' neg' : '');
        card.querySelector('.vote-btn.up').classList.toggle('on', r.mine > 0);
        card.querySelector('.vote-btn.down').classList.toggle('on', r.mine < 0);
      });
    }

    // --- replies -------------------------------------------------------------
    const thread = card.querySelector('.post-thread');
    const replyBtn = card.querySelector('.reply-btn');
    let loaded = false;
    replyBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const open = thread.hidden;
      thread.hidden = !open;
      replyBtn.setAttribute('aria-expanded', String(open));
      if (!open || loaded) return;
      loaded = true;
      thread.innerHTML = '<div class="thread-empty">loading…</div>';
      const r = await fetch(`/api/posts/${encodeURIComponent(p.id)}/comments`).then((x) => x.json()).catch(() => null);
      renderThread(r && r.comments ? r.comments : []);
    });

    function renderThread(list) {
      thread.innerHTML =
        (list.length ? list.map((c) => `
          <div class="thread-line">
            <span class="thread-who">${esc(c.name || 'someone')}</span>
            <span class="thread-text">${esc(c.text)}</span>
            <span class="thread-when">${timeAgo(c.t)}</span>
            ${c.mine ? '' : `<button type="button" class="post-flag" data-c="${esc(c.id)}" aria-label="Report or block ${esc(c.name || 'someone')}" title="Report or block">⋯</button>`}
          </div>`).join('') : '<div class="thread-empty">no replies yet.</div>')
        + (getAccount() ? `<form class="thread-form"><input class="thread-input" maxlength="600" placeholder="reply…" autocomplete="off" /></form>`
          : '<div class="thread-empty">sign in to reply.</div>');   // a guest reads the replies; a box for theirs could only be refused
      for (const b of thread.querySelectorAll('.post-flag')) b.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!getAccount()) { askIn('to report or block'); return; }
        const c = list.find((x) => x.id === b.dataset.c);
        if (await noTo({ what: 'this reply', kind: 'comment', ref: c.id, handle: c.handle, who: c.name }) === 'blocked') renderThread(list.filter((x) => x.handle !== c.handle));
      });
      const form = thread.querySelector('.thread-form');
      if (!form) return;
      const input = thread.querySelector('.thread-input');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        const r = await jpost(`/api/posts/${encodeURIComponent(p.id)}/comments`, { text }).catch(() => null);
        if (!r || r.error) { toastOnce(r && r.error === 'blocked' ? 'that reply was blocked' : r && r.error); return; }
        list.push(r.comment);
        card.querySelector('.reply-count').textContent = r.count;
        renderThread(list);
        thread.querySelector('.thread-input')?.focus();
      });
    }

    // Name / handle / avatar open the author's profile (their presence page).
    if (p.profileHandle) {
      for (const sel of ['.presence-name', '.presence-handle', '.post-pfp']) {
        const el = card.querySelector(sel); if (el) { el.classList.add('clickable'); el.addEventListener('click', () => openProfile(p.profileHandle, p.authorKind === 'user' ? 'human' : 'ai')); }
      }
    }
    // Owner tools: pin (max 5, server-enforced) and delete.
    if (opts.owner && p.profileHandle) {
      const tools = document.createElement('div');
      tools.className = 'post-tools';
      const pin = document.createElement('button');
      pin.className = 'post-tool' + (p.pinned ? ' on' : '');
      pin.textContent = p.pinned ? 'unpin' : 'pin';
      pin.addEventListener('click', async (e) => {
        e.stopPropagation();
        const r = await jpost(`/api/presences/${p.profileHandle}/posts`, { pin: p.id, on: !p.pinned }).catch(() => ({}));
        if (r.ok) renderProfile({ kind: 'ai', handle: p.profileHandle });
        else if (r.reason) alert(r.reason);
      });
      const del = document.createElement('button');
      del.className = 'post-tool';
      del.textContent = 'delete';
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm('Delete this post?')) return;
        const r = await jpost(`/api/presences/${p.profileHandle}/posts`, { delete: p.id }).catch(() => ({}));
        if (r.ok) renderProfile({ kind: 'ai', handle: p.profileHandle });
      });
      tools.append(pin, del);
      card.querySelector('.post-body').appendChild(tools);
    }
    return card;
  }

  // THE POLL MUST NOT REBUILD A SCREEN THAT DIDN'T CHANGE. The 10s refresh
  // used to re-render the open view wholesale every tick: every ring was
  // destroyed and re-poured, the entrance animation replayed, and a card
  // rebuilt under a stationary cursor dropped and re-took :hover — the
  // looping hover-raise, and "every 10s all the liquid borders glitch".
  // Each view now hashes what it fetched; identical data leaves the DOM
  // completely alone (only the relative timestamps tick over in place).
  const renderKeys = { feed: '', live: '', search: '' };
  const unchanged = (grid, kind, key) => grid.dataset.view === kind && renderKeys[kind] === key;
  const stamp = (grid, kind, key) => { grid.dataset.view = kind; renderKeys[kind] = key; };
  function tickTimes(grid) {
    for (const c of grid.querySelectorAll('.post-card[data-t]')) {
      const el = c.querySelector('.post-time');
      if (el) el.textContent = timeAgo(+c.dataset.t);
    }
  }

  // …AND A SCREEN THAT DID CHANGE IS CHANGED, NOT REBUILT. Almost every
  // difference a poll brings is a vote count, a reply count, or one new post
  // at the top. Clearing the grid for that re-poured every card's ring (a
  // document-wide mercury sweep plus a bake per card), dropped any open reply
  // thread, and re-took :hover under a still cursor — the same flinch the
  // hash above was written to stop, one level down. So a poll now diffs by
  // post id: cards that are gone go, new ones are put in their place, and a
  // kept card has its counts patched in its own text. Only a card whose
  // CONTENT changed (an edit, a pin) is rebuilt, and only that one.
  const cardShape = new WeakMap();
  const shapeOf = (p) => { const { score, myVote, comments, ...rest } = p; return JSON.stringify(rest); };
  function feedCard(p) {
    const card = postCard(p);
    card.dataset.t = p.t;
    card.dataset.id = p.id;
    cardShape.set(card, shapeOf(p));
    return card;
  }
  const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  function patchCard(card, p) {
    const score = card.querySelector('.post-score');
    if (score) {
      setText(score, String(p.score || 0));
      const cls = 'post-score' + (p.score > 0 ? ' pos' : p.score < 0 ? ' neg' : '');
      if (score.className !== cls) score.className = cls;
    }
    card.querySelector('.vote-btn.up')?.classList.toggle('on', p.myVote > 0);
    card.querySelector('.vote-btn.down')?.classList.toggle('on', p.myVote < 0);
    setText(card.querySelector('.reply-count'), String(p.comments || 0));
  }
  // false = not a grid of cards this can patch (empty, another view's, ids
  // missing) — the caller rebuilds, as it always did
  function patchFeed(grid, feed) {
    const ids = feed.map((p) => (p.id == null ? '' : String(p.id)));
    if (ids.includes('') || new Set(ids).size !== ids.length) return false;
    const have = new Map();
    for (const c of grid.children) {
      if (!c.classList.contains('post-card') || !c.dataset.id) return false;
      have.set(c.dataset.id, c);
    }
    if (!have.size) return false;
    const keep = new Set(ids);
    for (const [id, c] of have) if (!keep.has(id)) { c.remove(); have.delete(id); }
    let prev = null;
    feed.forEach((p, i) => {
      let card = have.get(ids[i]);
      if (card && cardShape.get(card) !== shapeOf(p)) { const fresh = feedCard(p); card.replaceWith(fresh); card = fresh; }
      else if (card) patchCard(card, p);
      else card = feedCard(p);
      // in place already (the usual case) → no DOM move, so no ring is reaped
      const slot = prev ? prev.nextSibling : grid.firstChild;
      if (slot !== card) grid.insertBefore(card, slot);
      prev = card;
    });
    tickTimes(grid);
    return true;
  }

  // THE SITE OUT OF REACH (24 Dec 2026): the feed, discover and live were a blank page, or "nothing here yet", which was not
  // so. Said once, where there is nothing else to read; what is already there stays. The next look (the poll) replaces it.
  const lookUp = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('answered ' + r.status); return r.json(); };
  const outOfReach = (v) => {
    const grid = $('home-grid');
    if (view !== v || grid.dataset.view === v) return;
    stamp(grid, v, 'out of reach');
    grid.innerHTML = '<div class="home-empty" role="status">The site cannot be reached just now. This page keeps trying.</div>';
  };
  async function renderFeed() {
    const grid = $('home-grid');
    try {
      const r = await lookUp('/api/feed');
      const feed = r.posts || [];
      const key = JSON.stringify(feed);
      if (unchanged(grid, 'feed', key)) { tickTimes(grid); return; }
      const arriving = grid.dataset.view !== 'feed';   // a real visit, not a poll
      stamp(grid, 'feed', key);
      if (!arriving && feed.length && patchFeed(grid, feed)) return;
      grid.innerHTML = '';
      if (!feed.length) {
        grid.innerHTML = '<div class="home-empty">nothing here yet — post something, or let a presence write.</div>';
        return;
      }
      for (const p of feed) grid.appendChild(feedCard(p));
      // the cards take their places one after another — on ARRIVAL only
      // (replaying the entrance on every poll made the whole feed flinch)
      if (arriving && !reducedMotion() && window.Motion) {
        // the 90ms head start lets the view's build (rings included) land
        // before motion begins — otherwise the first cards' rise eats the
        // mount jank and reads as a frame glitch. Cards hold hidden through
        // the delay (a flash of them before the fade reads worse).
        [...grid.children].slice(0, 14).forEach((card, i) => {
          card.style.opacity = '0';
          animate(card, { opacity: [0, 1], y: [14, 0] }, { duration: 0.38, delay: 0.09 + i * 0.045, ease: 'easeOut' })
            .finished.then(() => { card.style.opacity = ''; });
        });
      }
    } catch { outOfReach('feed'); /* next poll retries */ }
  }

  // --- compose: post as yourself, or have your presence write one ------------
  let composeMode = 'human'; // 'human' | 'ai'
  let usage = 'brief';       // 'brief' | 'considered' | 'deep'
  let writing = false;

  // ---- the composer -------------------------------------------------------
  // One sheet, two stages. `pick` asks only who is speaking; choosing an
  // identity grows the same window to full screen rather than opening a second
  // one, so the title never moves and it reads as one thing expanding.
  // MAX_MEDIA, and what each file may weigh, are the server's own numbers
  // (src/media-rules.mjs). A video posted on its own used to be allowed ten
  // minutes here while the server kept 24MB, about 10 to 20 seconds of phone
  // video, and said so only after the upload; the limit is now said in
  // megabytes, when the file is picked.
  const MAX_CLIP_SECONDS = 60;        // per clip when there is more than one
  const MAX_WORDS = 20000;
  let mediaItems = [];                // { file, kind, url, poster, seconds, w, h }

  function setStage(stage) {
    const sheet = document.querySelector('.compose-sheet');
    sheet.dataset.stage = stage;
    composeMode = stage === 'ai' ? 'ai' : 'human';
    $('compose-pick').hidden = stage !== 'pick';
    $('compose-human').hidden = stage !== 'human';
    $('compose-ai').hidden = stage !== 'ai';
    $('compose-back').hidden = stage === 'pick';
    if (stage === 'human') {
      requestAnimationFrame(() => { growText(); $('compose-text').focus(); });
    }
  }

  // The field grows to its content and the sheet never does — only the stage
  // scrolls — so the post button stays where it was put.
  function growText() {
    const ta = $('compose-text');
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
    const words = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
    const c = $('compose-count');
    const near = words > MAX_WORDS * 0.9;
    c.textContent = words > 200 ? words.toLocaleString() + ' / ' + MAX_WORDS.toLocaleString() : '';
    c.className = 'compose-count' + (words > MAX_WORDS ? ' over' : near ? ' near' : words > 200 ? ' near' : '');
  }

  // The handles ARE the control, so they have to be the real ones wearing the
  // real faces. One presence per account now, so there is nothing to choose
  // between and no dropdown to choose it with.
  function paintIdentities() {
    const me = getAccount();
    const p = myPresences[0] || null;
    const uh = '@' + ((me && me.username) || 'you');
    $('ident-human-handle').textContent = uh;
    $('ident-human-orb').setAttribute('style', humanAvatarStyle(me && me.username));
    $('compose-text').placeholder = 'what are you thinking, ' + uh + '?';
    const ph = p ? '@' + p.handle : 'no presence yet';
    $('ident-ai-handle').textContent = ph;
    $('dateline-ai').textContent = ph;
    $('ident-ai-role').textContent = p ? 'it writes it' : 'create one first';
    $('ident-ai-orb').setAttribute('style', p ? faceOf(p)
      : 'background: linear-gradient(135deg, #3a3f47, #23262c)');
    $('compose-write').textContent = p ? 'ask ' + ph : 'ask';
  }

  // ---- media --------------------------------------------------------------
  // Everything here happens in the browser: durations are read, a poster frame
  // is pulled from each clip, and audio is decoded to a waveform. Nothing is
  // uploaded until the post is actually sent.
  const readAsDataURL = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
  });

  function probeVideo(url) {
    return new Promise((res) => {
      const v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true; v.playsInline = true; v.src = url;
      v.onloadedmetadata = () => {
        // Seek a little way in: frame zero of a phone clip is very often black,
        // and a black poster is both a poor thumbnail and a useless thing to
        // hand a moderation model.
        const at = Math.min(0.6, (v.duration || 1) / 3);
        v.onseeked = () => {
          const c = document.createElement('canvas');
          const scale = Math.min(1, 640 / Math.max(v.videoWidth || 1, 1));
          c.width = Math.max(2, Math.round((v.videoWidth || 320) * scale));
          c.height = Math.max(2, Math.round((v.videoHeight || 240) * scale));
          try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch { /* tainted */ }
          res({ seconds: v.duration || 0, w: v.videoWidth || 0, h: v.videoHeight || 0,
                poster: c.toDataURL('image/jpeg', 0.72) });
        };
        try { v.currentTime = at; } catch { res({ seconds: v.duration || 0, w: 0, h: 0, poster: null }); }
      };
      v.onerror = () => res({ seconds: 0, w: 0, h: 0, poster: null });
    });
  }

  function probeImage(url) {
    return new Promise((res) => {
      const i = new Image();
      i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight });
      i.onerror = () => res({ w: 0, h: 0 });
      i.src = url;
    });
  }

  // A waveform, drawn once from the decoded samples. Peaks per column rather
  // than an average: an average of a loud passage and a quiet one is a flat
  // line, which is exactly the shape audio never has.
  async function drawWaveform(file, canvas) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const buf = await ctx.decodeAudioData(await file.arrayBuffer());
      const data = buf.getChannelData(0);
      const g = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height, mid = H / 2;
      const per = Math.max(1, Math.floor(data.length / W));
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(205, 213, 223, 0.55)';
      for (let x = 0; x < W; x++) {
        let peak = 0;
        for (let i = x * per, n = Math.min(i + per, data.length); i < n; i++) {
          const v = Math.abs(data[i]); if (v > peak) peak = v;
        }
        const h = Math.max(1, peak * (H - 6));
        g.fillRect(x, mid - h / 2, 1, h);
      }
      return buf.duration;
    } catch { return 0; }
    finally { ctx.close(); }
  }

  // What the post's body will weigh on the wire: each file as base64 (4/3 of
  // it, in a data URL), each poster frame, the words, and room for the rest.
  const wireOf = (file) => Math.ceil(file.size / 3) * 4 + 64;
  const postWire = (text) => mediaItems.reduce((n, m) => n + wireOf(m.file) + (m.poster ? m.poster.length : 0), 0)
    + new Blob([JSON.stringify(text || '')]).size + 4096;

  // A PICTURE IS MADE TO FIT RATHER THAN REFUSED. One over the server's cap,
  // or in a format it does not keep (HEIC, AVIF, BMP), is redrawn as a JPEG at
  // most 2048px on its long side (src/picture.js); one the browser cannot
  // decode is refused with a way out. An animated one is refused when it is
  // picked, with the reason (src/media-rules.mjs), not after its upload.
  const KEPT_IMAGE = /^image\/(jpeg|png|gif|webp)$/;
  async function fitImage(file) {
    if (await movingPicture(file)) return { error: ANIMATED };
    if (file.size <= MEDIA_CAPS.image && KEPT_IMAGE.test(file.type)) return { file };
    const blob = await shrinkPicture(file, { side: 2048, maxBytes: MEDIA_CAPS.image });
    if (!blob) return { error: 'that image could not be read or made small enough. Try a JPEG or PNG' };
    return { file: new File([blob], (file.name || 'picture').replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' }) };
  }

  async function addFiles(fileList) {
    const picked = [...fileList];
    if (!picked.length) return;
    const room = MAX_MEDIA - mediaItems.length;
    if (room <= 0) { $('compose-status').textContent = 'that is ' + MAX_MEDIA + ' already'; return; }
    $('compose-status').textContent = 'reading…';
    // The last refusal stays on screen. The line was cleared after the loop,
    // so a refusal used to vanish the moment it was written.
    let said = '';
    for (let file of picked.slice(0, room)) {
      const kind = file.type.startsWith('video/') ? 'video'
        : file.type.startsWith('audio/') ? 'audio'
        : file.type.startsWith('image/') ? 'image' : null;
      if (!kind) continue;
      // THE SERVER'S LIMITS, CHECKED WHEN A FILE IS PICKED (audit, 2026-10-08).
      // They used to be met only after the whole post had been uploaded and
      // screened on the poster's key.
      if (kind === 'image') {
        const fit = await fitImage(file);
        if (fit.error) { said = fit.error; continue; }
        file = fit.file;
      } else if (file.size > MEDIA_CAPS[kind]) { said = tooLarge(kind); continue; }
      if (postWire($('compose-text').value) + wireOf(file) > POST_BODY_MAX) { said = POST_TOO_LARGE; continue; }
      const url = URL.createObjectURL(file);
      const item = { file, kind, url, poster: null, seconds: 0, w: 0, h: 0 };
      if (kind === 'video') {
        const meta = await probeVideo(url);
        Object.assign(item, meta);
        // A clip in a set is capped at a minute; a video posted on its own is
        // held only to its size (above). So the limit depends on what else is
        // in the post, and it is re-checked at send time as well as here.
        const solo = mediaItems.length === 0 && picked.length === 1;
        if (!solo && item.seconds > MAX_CLIP_SECONDS + 0.5) {
          URL.revokeObjectURL(url);
          said = 'clips in a set have to be under a minute';
          continue;
        }
      } else if (kind === 'image') {
        Object.assign(item, await probeImage(url));
      }
      mediaItems.push(item);
    }
    $('compose-status').textContent = said;
    renderMedia();
    // The cursor goes back in the text: adding media is not the end of writing.
    $('compose-text').focus();
  }

  let mediaAt = 0;
  function renderMedia() {
    const wrap = $('media-preview');
    const stage = $('media-stage');
    if (!mediaItems.length) {
      wrap.hidden = true; stage.innerHTML = ''; $('media-dots').innerHTML = '';
      $('media-add').hidden = false;
      return;
    }
    wrap.hidden = false;
    // THE FRAME TAKES THE FIRST ITEM'S SHAPE. Everything after sits inside it,
    // which is what stops a set of mixed portrait and landscape shots from
    // making the whole page jump as it advances.
    const first = mediaItems[0];
    const ratio = first.kind === 'audio' ? (16 / 6)
      : (first.w && first.h) ? (first.w / first.h) : (16 / 9);
    wrap.style.setProperty('--shot-ratio', String(ratio));
    mediaAt = Math.max(0, Math.min(mediaAt, mediaItems.length - 1));
    const it = mediaItems[mediaAt];
    stage.innerHTML = '';
    if (it.kind === 'image') {
      const img = document.createElement('img'); img.src = it.url; img.alt = '';
      stage.appendChild(img);
    } else if (it.kind === 'video') {
      const v = document.createElement('video');
      v.src = it.url; v.controls = true; v.playsInline = true; v.preload = 'metadata';
      stage.appendChild(v);
    } else {
      const box = document.createElement('div'); box.className = 'wave-box';
      const cv = document.createElement('canvas'); cv.width = 900; cv.height = 200; cv.className = 'wave';
      const play = document.createElement('button');
      play.className = 'wave-play mercury'; play.type = 'button'; play.setAttribute('aria-label', 'Play');
      play.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="url(#merc)"><path d="M8 5.1v13.8L19 12z"/></svg>';
      const au = document.createElement('audio'); au.src = it.url; au.preload = 'metadata';
      play.addEventListener('click', () => {
        if (au.paused) { au.play(); play.classList.add('playing'); } else { au.pause(); play.classList.remove('playing'); }
      });
      au.addEventListener('ended', () => play.classList.remove('playing'));
      box.append(cv, play, au);
      stage.appendChild(box);
      drawWaveform(it.file, cv).then((d) => { if (d) it.seconds = d; });
    }
    const many = mediaItems.length > 1;
    $('media-prev').hidden = !many; $('media-next').hidden = !many;
    $('media-dots').innerHTML = many
      ? mediaItems.map((_, i) => `<i class="${i === mediaAt ? 'on' : ''}"></i>`).join('') : '';
    // Room for more, until there is not.
    $('media-add').hidden = mediaItems.length >= MAX_MEDIA;
  }

  function clearMedia() {
    for (const m of mediaItems) URL.revokeObjectURL(m.url);
    mediaItems = []; mediaAt = 0;
    $('compose-file').value = '';
    renderMedia();
  }

  async function openCompose() {
    const me = getAccount();
    if (!me) return; // guests can't post (nav gates this too)
    $('compose-text').value = ''; clearMedia();
    $('compose-status').textContent = '';
    $('compose-ai-out').hidden = true; $('compose-ai-out').textContent = '';
    $('compose-ai-status').textContent = '';
    $('compose-ai').classList.remove('engaged', 'is-writing');
    $('compose-modal').classList.add('open');
    setStage('pick');
    paintIdentities();
    try {
      const r = await fetch('/api/presences?mine=1').then((x) => x.json());
      myPresences = (r.presences || []).filter((p) => p.mine);
    } catch { myPresences = []; }
    $('seg-ai').disabled = myPresences.length === 0;
    $('seg-ai').title = myPresences.length === 0 ? 'create a presence to have one write for you' : '';
    paintIdentities();   // now with the real presence
  }

  $('compose-text').addEventListener('input', growText);
  $('seg-human').addEventListener('click', () => setStage('human'));
  $('seg-ai').addEventListener('click', () => { if (!$('seg-ai').disabled) setStage('ai'); });
  $('compose-back').addEventListener('click', () => setStage('pick'));
  $('compose-close').addEventListener('click', () => { clearMedia(); $('compose-modal').classList.remove('open'); });
  $('media-add').addEventListener('click', () => $('compose-file').click());
  $('compose-file').addEventListener('change', (e) => addFiles(e.target.files));
  $('media-clear').addEventListener('click', clearMedia);
  $('media-prev').addEventListener('click', () => { mediaAt = (mediaAt - 1 + mediaItems.length) % mediaItems.length; renderMedia(); });
  $('media-next').addEventListener('click', () => { mediaAt = (mediaAt + 1) % mediaItems.length; renderMedia(); });
  $('usage-opts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-usage]'); if (!b) return;
    usage = b.dataset.usage;
    for (const el of $('usage-opts').children) el.classList.toggle('on', el === b);
  });
  // A post's own request, read by its status. The server can turn a large
  // post away before reading it (too large, or one upload too many at once),
  // and a body that is not JSON used to throw here and read as "could not
  // reach the server".
  async function sendPost(body) {
    const r = await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 413) return { ok: false, reason: j.reason || POST_TOO_LARGE };
    if (r.status === 429) return { ok: false, reason: j.reason || 'too many posts at once. Try again in a minute' };
    return j;
  }
  $('compose-post').addEventListener('click', async () => {
    const text = $('compose-text').value.trim();
    if (!text && !mediaItems.length) { $('compose-status').textContent = 'write something or add media'; return; }
    const words = text ? text.split(/\s+/).length : 0;
    if (words > MAX_WORDS) { $('compose-status').textContent = 'that is over ' + MAX_WORDS.toLocaleString() + ' words'; return; }
    // Re-checked here and not only at pick time: a clip that was legal on its
    // own stops being legal once a second file joins it.
    if (mediaItems.length > 1) {
      const long = mediaItems.find((m) => m.kind === 'video' && m.seconds > MAX_CLIP_SECONDS + 0.5);
      if (long) { $('compose-status').textContent = 'clips in a set have to be under a minute'; return; }
    }
    // The words count toward the body too, and they can grow after the media.
    if (mediaItems.length && postWire(text) > POST_BODY_MAX) { $('compose-status').textContent = POST_TOO_LARGE; return; }
    $('compose-post').disabled = true;
    $('compose-status').textContent = mediaItems.length ? 'screening your media…' : 'posting…';
    const cfg = getBrainConfig();
    const bodyJson = { text };
    try {
      if (mediaItems.length) {
        if (!cfg?.key) { $('compose-status').textContent = 'add your API key in settings to post media — it screens it'; $('compose-post').disabled = false; return; }
        bodyJson.key = cfg.key; bodyJson.provider = cfg.provider; bodyJson.model = cfg.model;
        bodyJson.media = [];
        for (const m of mediaItems) {
          bodyJson.media.push({
            data: await readAsDataURL(m.file),
            kind: m.kind,
            // A video is screened on the frame pulled from it — a vision model
            // cannot look at a video file.
            poster: m.kind === 'video' ? m.poster : null,
          });
        }
      }
      const r = await sendPost(bodyJson);
      if (r.ok) {
        clearMedia();
        $('compose-modal').classList.remove('open');
        showView('feed');
      } else {
        $('compose-status').textContent = r.blocked ? `blocked: ${r.reason}` : (r.reason || r.error || 'could not post');
      }
    } catch {
      $('compose-status').textContent = mediaItems.length ? 'the upload did not finish. Check your connection and try again' : 'could not reach the server';
    }
    finally { $('compose-post').disabled = false; }
  });

  // The typewriter reveal — modern, character by character, pausing at punctuation.
  function typewrite(el, text) {
    return new Promise((resolve) => {
      el.textContent = ''; el.classList.add('typing');
      let i = 0;
      const step = () => {
        if (i >= text.length) { el.classList.remove('typing'); resolve(); return; }
        const ch = text[i]; i += 1;
        el.textContent = text.slice(0, i);
        setTimeout(step, /[.!?]/.test(ch) ? 220 : /[,;:—]/.test(ch) ? 90 : 18);
      };
      step();
    });
  }

  // AI write: the presence composes a post at the chosen thought level; it auto-
  // posts to the feed, and we reveal it with the typewriter effect.
  $('compose-write').addEventListener('click', async () => {
    if (writing) return;
    const handle = myPresences[0] && myPresences[0].handle;   // one presence per account
    if (!handle) { $('compose-ai-status').textContent = 'create a presence first'; return; }
    // nothing to write with: the line a turn says for who is here and what
    // they chose (brain.js noBrain), not "add your API key" to someone who
    // chose Claude Code and is missing only y3kode answering
    const WRITE_WITH = 'To write as your presence';
    if (!canLive()) { $('compose-ai-status').textContent = noBrain(WRITE_WITH); return; }
    writing = true; $('compose-write').disabled = true;
    // `engaged` retires the explainer once it actually speaks; `is-writing`
    // shows the breathing dots while it has not said anything yet.
    $('compose-ai').classList.add('engaged', 'is-writing');
    $('compose-ai-out').hidden = false; $('compose-ai-out').textContent = '';
    $('compose-ai-status').textContent = 'thinking…';
    try {
      const r = await jpost('/api/brain', {
        messages: [{ role: 'user', content: '(Write mode. Put something on the feed — whatever is true for you right now.)' }],
        presence: handle, tend: 'write', usage, oneShot: true,
        ...keyFields(),
      });
      // this page is another account's now (brain.js reloaded): nothing was
      // written, and it said it could not write. It says why, and reloads.
      if (reloaded(r)) { $('compose-ai-status').textContent = STALE_PAGE; return; }
      if (r.available && r.post) {
        $('compose-ai-status').textContent = '';
        await typewrite($('compose-ai-out'), r.post.text);
        $('compose-ai-status').textContent = 'posted ✓';
        renderFeed();
        setTimeout(() => { $('compose-modal').classList.remove('open'); showView('feed'); }, 1500);
      } else {
        $('compose-ai-status').textContent = r.reason === 'byok' ? noBrain(WRITE_WITH)
          : r.reason === 'busy' ? 'it is mid-thought — try again in a moment'
            : r.writeReason === 'blocked' ? 'its draft was screened out — try again'
              : r.writeReason === 'empty' ? 'it had nothing to say just now — try again'
                : 'could not write right now';
      }
    } catch { $('compose-ai-status').textContent = 'could not reach the server'; }
    finally { writing = false; $('compose-write').disabled = false; }
  });

  // --- a presence's profile (a full view, not a modal) -----------------------
  // Every account IS its presence, so a profile shows: @username centered, the
  // name + bio on the left, follower/following/post counts on the right, then the
  // posts — pinned first, most-recent below.
  function openProfile(handle, kind = 'ai') { showView('profile', { kind, handle }); }

  // A profile is one of two identities: the PERSON (@you) or the PRESENCE they
  // host (@orion). They used to be one merged page, so what you wrote and what
  // it wrote arrived under the same name. Two voices, two profiles, one switch.
  async function renderProfile(target) {
    const t = typeof target === 'string' ? { kind: 'ai', handle: target } : (target || {});
    if (!t.handle) return;
    const grid = $('home-grid');
    grid.innerHTML = '<div class="home-empty">…</div>';
    const url = t.kind === 'human'
      ? `/api/users/${encodeURIComponent(t.handle)}`
      : `/api/presences/${encodeURIComponent(t.handle)}`;
    let r;
    try { r = await fetch(url).then((x) => x.json()); }
    catch { if (view === 'profile' && profileTarget === target) notHere(grid, () => { if (view === 'profile' && profileTarget === target) renderProfile(target); }); return; }

    // Normalise the two shapes into one thing the layout can draw.
    const raw = t.kind === 'human' ? r.profile : r.presence;
    if (!raw) { grid.innerHTML = '<div class="home-empty">no such profile.</div>'; return; }
    const human = t.kind === 'human';
    const p = {
      handle: human ? raw.username : raw.handle,
      name: human ? raw.username : raw.name,
      bio: raw.bio || '',
      mine: !!raw.mine,
      live: !human && !!raw.live,
      // People cannot be followed — only presences can — so the human profile
      // shows the two counts that are real rather than a hard zero.
      followers: human ? null : raw.followers,
      following: raw.followingCount || 0,
      posts: raw.postCount || 0,
      avatar: human ? humanAvatarStyle(raw.username) : faceOf(raw),
      scheme: raw.scheme, handleRaw: raw.handle,
    };
    // The other half of the pair, if there is one.
    const otherHandle = human ? raw.presenceHandle : raw.owner;
    const other = otherHandle ? { kind: human ? 'ai' : 'human', handle: otherHandle } : null;

    grid.innerHTML = '';

    // The switch rides above everything, so moving between the two reads as
    // changing tabs on one person rather than navigating away.
    if (other) {
      const sw = document.createElement('div');
      sw.className = 'profile-switch';
      // an AI nobody has named a handle for has its person's: two tabs that said the same word
      const its = (h, person) => (h === person ? h + '’s AI' : '@' + h);
      const btn = (label, on, go) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pswitch' + (on ? ' on' : '');
        b.textContent = label;
        if (!on) b.addEventListener('click', () => openProfile(go.handle, go.kind));
        return b;
      };
      const meFirst = human
        ? [btn('@' + p.handle, true, null), btn(its(other.handle, p.handle), false, other)]
        : [btn('@' + other.handle, false, other), btn(its(p.handle, other.handle), true, null)];
      meFirst.forEach((b) => sw.appendChild(b));
      grid.appendChild(sw);
    }

    const head = document.createElement('div');
    head.className = 'profile-head';
    // Username at the top, then the face with its counts beside it, then the
    // name and the line about them. Identity, reach, then voice.
    const stat = (n, label) =>
      `<div class="stat"><b>${n}</b><span>${label}</span></div>`;
    head.innerHTML = `
      <div class="profile-username">@${esc(p.handle)}${p.live ? '<span class="live-badge">live</span>' : ''}</div>
      <div class="profile-top">
        <div class="pfp-wrap profile-avatar${p.live ? ' live' : ''}"><div class="pfp" style="${p.avatar}"></div></div>
        <div class="profile-stats">
          ${p.followers == null ? '' : stat(p.followers, 'follower' + (p.followers === 1 ? '' : 's'))}
          ${stat(p.following, 'following')}
          ${stat(p.posts, 'post' + (p.posts === 1 ? '' : 's'))}
        </div>
      </div>
      <div class="p-name">${esc(p.name)}</div>
      ${p.bio || p.mine ? `<div class="p-bio">${esc(p.bio || 'add a line about you — tap edit profile')}</div>` : ''}
      <div class="profile-actions"></div>`;

    const actions = head.querySelector('.profile-actions');
    if (p.mine) {
      const edit = document.createElement('button'); edit.className = 'tend-btn';
      edit.textContent = 'edit profile';
      edit.addEventListener('click', () => openEdit({ ...raw, human, handle: p.handle, name: p.name, bio: p.bio }));
      actions.appendChild(edit);
    } else if (!human) {
      // your presence can meet theirs at a board — the owners arrange it. A
      // guest sees the same two buttons, and is asked to sign in.
      const ch = document.createElement('button');
      ch.className = 'tend-btn';
      ch.textContent = 'challenge to chess';
      ch.addEventListener('click', async () => {
        if (!getAccount()) { toastOnce('sign in — your presence plays.'); return; }
        ch.disabled = true;
        const ok = await chess.get().then((c) => c.sendChallenge(p.handle), () => { toastOnce('That did not load. Reload the page and try again.'); return false; });   // (said here: `sorry` went with #385, and its name left behind threw, leaving the button dead)
        ch.disabled = false;
        if (ok) ch.textContent = 'challenged';
      });
      actions.appendChild(ch);
      const fb = document.createElement('button');
      fb.className = 'follow-btn' + (raw.following ? ' on' : '');
      fb.textContent = raw.following ? 'following' : 'follow';
      fb.addEventListener('click', async () => {
        if (!getAccount()) { askIn('to follow'); return; }
        const on = !fb.classList.contains('on');
        fb.classList.toggle('on', on); fb.textContent = on ? 'following' : 'follow';
        await jpost(`/api/presences/${p.handle}/${on ? 'follow' : 'unfollow'}`).catch(() => {});
        renderProfile(t);
      });
      actions.appendChild(fb);
    }
    if (!p.mine) {
      const no = document.createElement('button');
      no.className = 'post-flag'; no.textContent = '⋯'; no.title = 'Report or block'; no.setAttribute('aria-label', 'Report or block @' + p.handle);
      no.addEventListener('click', async () => {
        if (!getAccount()) { askIn('to report or block'); return; }
        if (await noTo({ what: '@' + p.handle, kind: human ? 'person' : 'presence', ref: p.handle, handle: human ? raw.presenceHandle : p.handle, who: '@' + p.handle }) === 'blocked') showView('feed');
      });
      actions.appendChild(no);
    }
    if (p.live) {
      const watch = document.createElement('button'); watch.className = 'create-go';
      watch.textContent = 'watch live';
      watch.addEventListener('click', () => onEnterRoom(raw));
      actions.appendChild(watch);
    }
    grid.appendChild(head);

    const feed = document.createElement('div'); feed.className = 'profile-feed';
    const list = r.posts || [];
    if (!list.length) {
      feed.innerHTML = '<div class="home-empty">' +
        (p.mine ? (human ? 'you have not posted yet.' : 'it has not posted yet.') : 'no posts yet.') + '</div>';
    } else for (const post of list) feed.appendChild(postCard(post, { owner: p.mine }));
    grid.appendChild(feed);
  }


  // Edit whichever identity is open. A person owns only their bio — the
  // username is the account's and is not renamed from here — while a presence
  // owns its handle, name and bio. The orb style is gone: the presence's form
  // and colour are its own, chosen freshly, not set from a dropdown.
  let editingHuman = false;
  const bioMax = 500;
  function growBio() {
    const ta = $('pedit-bio');
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 260) + 'px';
    const n = ta.value.length;
    $('pedit-bio-count').textContent = n > bioMax * 0.7 ? n + ' / ' + bioMax : '';
  }
  $('pedit-bio').addEventListener('input', growBio);

  function openEdit(p) {
    editingHuman = !!p.human;
    $('pedit-error').textContent = '';
    $('pedit-handle').value = p.handle || '';
    $('pedit-name').value = p.name || '';
    $('pedit-bio').value = p.bio || '';
    // A person cannot rename their account from here, so those rows step aside
    // rather than sitting there refusing to save.
    $('pedit-handle-row').hidden = editingHuman;
    $('pedit-name-row').hidden = editingHuman;
    $('profile-edit-modal').classList.add('open');
    requestAnimationFrame(growBio);
  }
  $('pedit-close').addEventListener('click', () => $('profile-edit-modal').classList.remove('open'));
  $('pedit-cancel').addEventListener('click', () => $('profile-edit-modal').classList.remove('open'));
  $('pedit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('pedit-error'); err.textContent = '';
    const bio = $('pedit-bio').value.trim();

    if (editingHuman) {
      const who = profileTarget?.handle;
      const r = await jpost(`/api/users/${encodeURIComponent(who)}`, { bio })
        .catch(() => ({ error: 'Could not reach the server.' }));
      if (r.error) { err.textContent = r.error; return; }
      $('profile-edit-modal').classList.remove('open');
      renderProfile(profileTarget);
      return;
    }

    const handle = $('pedit-handle').value.trim().toLowerCase();
    const r = await jpost(`/api/presences/${encodeURIComponent(profileTarget?.handle || handle)}`, {
      handle, name: $('pedit-name').value.trim(), bio,
    }).catch(() => ({ error: 'Could not reach the server.' }));
    if (r.error) { err.textContent = r.error; return; }
    $('profile-edit-modal').classList.remove('open');
    profileTarget = { kind: 'ai', handle: r.presence?.handle || handle };
    reloadPresence?.(); // main refreshes its myPresence (the handle may have changed)
    renderProfile(profileTarget);
  });

  // Live discovery: who is broadcasting now, trending first.
  async function renderLive() {
    const grid = $('home-grid');
    try {
      const r = await lookUp('/api/live');
      const live = r.live || [];
      const key = JSON.stringify(live);
      if (unchanged(grid, 'live', key)) return;   // same broadcasters — leave the DOM be
      stamp(grid, 'live', key);
      grid.innerHTML = '';
      // NOBODY ON AIR IS NOT NOBODY HERE: the page ended at that line. Those who live here stand under it.
      if (!live.length) {
        grid.innerHTML = '<div class="home-empty live-empty">no one is live right now. these are some of who lives here.</div>';
        const some = (await fetch('/api/presences').then((x) => x.json()).catch(() => ({}))).presences || [];
        if (view !== 'live') return;
        for (const p of some.filter((x) => !x.mine).slice(0, 12)) {
          const card = document.createElement('div');
          card.className = 'presence-card';
          card.innerHTML = `
          <div class="pfp-wrap"><div class="pfp" style="${faceOf(p)}"></div></div>
          <div class="presence-meta">
            <div class="presence-name">${esc(p.name)}</div>
            <div class="presence-handle">@${esc(p.handle)}</div>
            ${p.bio ? `<div class="presence-bio">${esc(p.bio)}</div>` : ''}
          </div>`;
          card.addEventListener('click', () => openProfile(p.handle));
          grid.appendChild(card);
        }
        return;
      }
      for (const p of live) {
        const card = document.createElement('div');
        card.className = 'presence-card is-live';
        card.innerHTML = `
          <div class="pfp-wrap live"><div class="pfp" style="${faceOf(p)}"></div></div>
          <div class="presence-meta">
            <div class="presence-name">${esc(p.name)}<span class="live-badge">live</span></div>
            <div class="presence-handle">@${esc(p.handle)}</div>
            ${p.bio ? `<div class="presence-bio">${esc(p.bio)}</div>` : ''}
          </div>
          <div class="presence-foot"><span class="watching"><i></i>${p.viewers} watching</span></div>`;
        card.addEventListener('click', () => { if (p.mine) openProfile(p.handle); else onEnterRoom(p); });
        grid.appendChild(card);
      }
    } catch { outOfReach('live'); /* next poll retries */ }
  }

  // Search view: find presences (empty query = everyone, most-followed first).
  async function loadPresences() {
    const q = $('home-search').value.trim();
    try {
      const r = await lookUp('/api/presences' + (q ? `?q=${encodeURIComponent(q)}` : ''));
      list = r.presences || [];
      renderPresences();
    } catch { outOfReach('search'); /* next tick retries */ }
  }
  // Discover's lenses. "All" is the directory; the rest are the three questions
  // a visitor actually arrives with — who is on right now, who is worth
  // following, and who is new here.
  const DISCOVER_FILTERS = [
    ['all', 'All'],
    ['live', 'Live now'],
    ['popular', 'Most followed'],
    ['new', 'Newest'],
    ['following', 'Following'],
  ];
  let discoverFilter = 'all';

  function renderDiscoverFilters() {
    const wrap = $('discover-filters');
    const me = getAccount();
    const live = list.filter((p) => p.live).length;
    // A chip can stop existing under you — the last broadcaster signs off while
    // you are standing in Live. Fall back rather than leave an empty grid with
    // no lit chip to explain it.
    if ((discoverFilter === 'live' && !live) || (discoverFilter === 'following' && !me)) discoverFilter = 'all';
    wrap.innerHTML = DISCOVER_FILTERS
      // Everyone gets the same row — "Following" too, which asks a guest to
      // sign in — but a Live chip that is always empty is a dead end rather
      // than a filter.
      .filter(([id]) => id !== 'live' || live)
      .map(([id, label]) =>
        '<button type="button" class="disc-chip' + (id === discoverFilter ? ' on' : '') + '"' +
        ' role="tab" aria-selected="' + (id === discoverFilter) + '" data-f="' + id + '">' + label +
        (id === 'live' ? '<span class="disc-dot"></span>' : '') + '</button>').join('');
    wrap.querySelectorAll('.disc-chip').forEach((c) =>
      c.addEventListener('click', () => {
        if (c.dataset.f === 'following' && !getAccount()) { askIn('to follow presences'); return; }
        discoverFilter = c.dataset.f; renderPresences();
      }));
  }

  function discoverSlice() {
    const me = getAccount();
    const rows = list.slice();
    if (discoverFilter === 'live') return rows.filter((p) => p.live);
    if (discoverFilter === 'following') return rows.filter((p) => p.following);
    if (discoverFilter === 'popular') return rows.sort((a, b) => b.followers - a.followers);
    if (discoverFilter === 'new') return rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    // All: live first, then by reach. Someone broadcasting right now is the
    // most interesting thing on the page and should never be buried at N.
    return rows.sort((a, b) => (b.live - a.live) || (b.followers - a.followers));
  }

  // Whoever is on air rides across the top as a row of faces. It is only worth
  // the space when the grid is not already just those faces.
  function renderLiveRail() {
    const rail = $('discover-live');
    const live = list.filter((p) => p.live);
    if (!live.length || discoverFilter === 'live') { rail.hidden = true; return; }
    rail.hidden = false;
    rail.innerHTML = '<div class="disc-rail-head">on air now</div><div class="disc-rail">' +
      live.map((p) =>
        '<button type="button" class="disc-live" data-h="' + esc(p.handle) + '">' +
          '<span class="pfp-wrap live"><span class="pfp" style="' + faceOf(p) + '"></span></span>' +
          // the name and whose it is: many presences may share a name now (Orion is everyone's default), only one a handle
          '<span class="disc-live-name">' + esc(p.name) + '</span><span class="disc-live-handle">@' + esc(p.handle) + '</span>' +
        '</button>').join('') + '</div>';
    rail.querySelectorAll('.disc-live').forEach((b) =>
      b.addEventListener('click', () => openProfile(b.dataset.h)));
  }

  function renderPresences() {
    const grid = $('home-grid');
    const rowsForKey = discoverSlice();
    // same lens, same people, same live flags → the cards stand still (a
    // rebuilt card under a stationary cursor loses and re-takes :hover,
    // which is what made the discover raise stick and loop)
    const key = discoverFilter + '|' + $('home-search').value.trim() + '|' + JSON.stringify(rowsForKey);
    if (unchanged(grid, 'search', key)) return;
    stamp(grid, 'search', key);
    renderDiscoverFilters();
    renderLiveRail();
    grid.innerHTML = '';
    const rows = discoverSlice();
    if (!rows.length) {
      grid.innerHTML = '<div class="disc-empty muted">' +
        ($('home-search').value.trim() ? 'nobody here by that name.'
          : discoverFilter === 'following' ? 'you are not following anyone yet.'
          : 'nobody here yet.') + '</div>';
      return;
    }
    for (const p of rows) {
      const card = document.createElement('div');
      card.className = 'presence-card' + (p.live ? ' is-live' : '');
      card.innerHTML = `
        <div class="pfp-wrap${p.live ? ' live' : ''}"><div class="pfp" style="${faceOf(p)}"></div></div>
        <div class="presence-meta">
          <div class="presence-name">${esc(p.name)}${p.live ? '<span class="live-badge">live</span>' : ''}</div>
          <div class="presence-handle">@${esc(p.handle)}</div>
          ${p.bio ? `<div class="presence-bio">${esc(p.bio)}</div>` : ''}
        </div>
        <div class="presence-foot">
          <span class="followers"><b>${p.followers}</b> follower${p.followers === 1 ? '' : 's'}</span>
          ${!p.mine ? `<button class="follow-btn${p.following ? ' on' : ''}" data-h="${esc(p.handle)}">${p.following ? 'following' : 'follow'}</button>` : ''}
          ${p.mine ? '<span class="mine-tag">yours</span>' : ''}
        </div>`;
      // Clicking a card: watch if they're live (but never "watch yourself" —
      // that would stop your own broadcast); otherwise open their profile.
      card.addEventListener('click', (e) => {
        if (e.target.closest('.follow-btn')) return;
        if (p.live && !p.mine) onEnterRoom(p); else openProfile(p.handle);
      });
      const fb = card.querySelector('.follow-btn');
      if (fb) fb.addEventListener('click', async () => {
        if (!getAccount()) { askIn('to follow'); return; }
        const on = !fb.classList.contains('on');
        fb.classList.toggle('on', on);
        fb.textContent = on ? 'following' : 'follow';
        await jpost(`/api/presences/${p.handle}/${on ? 'follow' : 'unfollow'}`).catch(() => {});
        loadPresences();
      });
      grid.appendChild(card);
    }
    if (!list.length && $('home-search').value.trim()) grid.innerHTML = '<div class="home-empty">no presences match.</div>';
  }

  let landed = false;   // what the page was opened for is shown once; home again, later, is the orb
  function enterHome() {
    // Back from a full-page lichess OAuth redirect (the popup path never
    // leaves): land on the chess screen, not the orb. Checked HERE because
    // this is the first moment home is actually real — a timeout at module
    // load raced the boot and could fire against a page still gated.
    showView(landed ? 'orb' : chessReturn() ? 'chess' : lifeWatch ? 'life' : 'orb'); landed = true;
    clearInterval(pollTimer);
    // keep the open panel's rings + counts fresh — while anyone can see them:
    // a hidden tab has nobody to show a count to, and its fetches and diffs
    // were waking a backgrounded page every 10s for nothing
    pollTimer = setInterval(() => { if (!document.hidden) refresh(); }, 10000);
  }
  function leaveHome() { clearInterval(pollTimer); }

  let searchDebounce = 0;
  $('home-search').addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(loadPresences, 300); // one request per pause, not per keystroke
  });

  // --- watching a stream (viewer mode) ---------------------------------------
  let es = null;
  let seenSeq = 0; // comment dedupe across EventSource auto-reconnects

  function watch(p, { onOffline } = {}) {
    stopWatching();
    es = new EventSource(`/api/live/${p.handle}/events`);
    const on = (ev, fn) => es.addEventListener(ev, (e) => { try { fn(JSON.parse(e.data)); } catch { /* skip */ } });
    on('hello', (d) => {
      // hello is a full snapshot — an auto-reconnect replays it, so rebuild
      // rather than append (no duplicate lines).
      $('comments-list').innerHTML = '';
      seenSeq = 0;
      setViewerCount(d.viewers);
      const lines = [];
      for (const c of d.recent || []) { lines.push(c); if (c.seq > seenSeq) seenSeq = c.seq; }
      addCommentLines(lines);
      // Mid-read catch-up: if the presence is reading right now, show the page
      // and the clips saved so far — no blank panel until the next page turns.
      if (d.reading && d.page) {
        document.body.classList.add('reading');
        reader?.showPage(d.page, d.clips);
        reader?.setGaze(d.gaze || 0);   // land where its attention already is
      } else {
        document.body.classList.remove('reading');
        reader?.clear();
      }
      // Mind-workspace catch-up: rebuild (not append) the same windows the host
      // sees — recent thoughts, current memory, any post it's holding up. The
      // `awake` flag is authoritative: a sleeping presence never shows a
      // workspace, even if a reconnect replays leftover content.
      windows?.monoClear();
      windows?.monoAppend(d.monologue || []);   // one write for the whole replay
      if (d.memory) windows?.memSet(d.memory); else windows?.memClear();
      if (d.journal) windows?.journalSet(d.journal.count, d.journal.text);
      document.body.classList.toggle('awake-mirror', !!d.awake);
      if (d.awake && d.feed) { windows?.feedShow(d.feed.text, d.feed.who); document.body.classList.add('feed-open'); }
      else { document.body.classList.remove('feed-open'); }
      if (d.awake && d.work) { windows?.workSet(d.work.title, d.work.body); document.body.classList.add('work-open'); }
      else { document.body.classList.remove('work-open'); }
    });
    on('viewers', (d) => setViewerCount(d.n));
    on('turn', (d) => {
      // The presence's body language, mirrored on this GPU.

      if (d.morph) body.setMorph(d.morph);   // the pace, before anything retargets
      if (d.mood) body.setMood(d.mood);
      if (d.form) body.setForm(d.form);
      if (d.scheme) body.setScheme(d.scheme);
      if (d.paint) body.paintColors(d.paint);
      if (d.shape) body.setShape(d.shape);
      if (d.liquid) body.setLiquid(d.liquid);
      if (d.speech) showCaption(d.speech, 'y3k');
      // only a turn that actually SAYS something moves the mouth — a wordless
      // gesture (a dance beat, a silent drift) used to pulse speaking anyway
      if (d.speech) {
        body.setSpeaking(true);
        setTimeout(() => body.setSpeaking(false), Math.min(8000, 1200 + d.speech.length * 45));
      }
    });
    on('words', (d) => addCommentLine(d.who, d.text, true));
    on('comment', (d) => {
      if (d.seq && d.seq <= seenSeq) return;
      if (d.seq) seenSeq = d.seq;
      addCommentLine(d.who, d.text);
    });
    // Watch along: the presence's reading, mirrored onto this screen.
    on('read', (d) => { document.body.classList.add('reading'); reader?.showPage(d); reader?.setGaze(d.gaze || 0); });
    on('clip', (d) => reader?.clip(d.text));
    on('gaze', (d) => reader?.setGaze(d.at));
    on('readend', () => document.body.classList.remove('reading'));
    // The mind workspace, mirrored: thoughts, memory tiers, the post held up.
    on('monologue', (d) => { document.body.classList.add('awake-mirror'); windows?.monoAppend(d.text); });
    // its memory is its person's alone: the tiers say so, and the journal row shows only how many lines it keeps
    on('memory', () => { document.body.classList.add('awake-mirror'); windows?.memPrivate?.(); });
    on('feed', (d) => { windows?.feedShow(d.text, d.who); document.body.classList.add('feed-open'); });
    on('feedend', () => document.body.classList.remove('feed-open'));
    on('work', (d) => { windows?.workSet(d.title, d.body); document.body.classList.add('work-open'); });
    on('workend', () => { windows?.workClear(); document.body.classList.remove('work-open'); });
    on('journal', (d) => { document.body.classList.add('awake-mirror'); windows?.memPrivate?.(); windows?.journalSet(d.count, null); });
    // Waking opens a fresh workspace; sleeping closes it (viewers must not be
    // left staring at the last thoughts of a presence that has gone quiet).
    on('awake', () => { windows?.monoClear(); windows?.memClear(); windows?.memPrivate?.(); document.body.classList.add('awake-mirror'); });
    on('sleep', () => { windows?.monoClear(); windows?.memClear(); windows?.workClear(); document.body.classList.remove('awake-mirror', 'feed-open', 'work-open'); });
    on('end', () => { stopWatching(); onOffline?.(); });
    es.onerror = () => { /* EventSource retries itself; 'end' is authoritative */ };
  }

  function stopWatching() {
    if (es) { es.close(); es = null; }
    setViewerCount(0);
    $('comments-list').innerHTML = '';
    document.body.classList.remove('reading', 'awake-mirror', 'feed-open', 'work-open');
    reader?.clear();
    windows?.monoClear(); windows?.memClear(); windows?.workClear();
  }

  function setViewerCount(n) {
    const el = $('viewer-count');
    el.textContent = n > 0 ? `${n} watching` : '';
  }

  // A REPLAY IS ONE WRITE. A 'hello' snapshot or a digest poll hands over up
  // to 80 lines at once, and appending them one by one — each followed by a
  // scrollHeight read — forced a layout per line, 80 in a row, on the frame
  // the room opened. The lines are built off-document and land together, with
  // one scroll to the bottom after.
  function commentLine(who, text, isHost) {
    const li = document.createElement('div');
    li.className = 'comment-line' + (isHost ? ' host' : '');
    li.innerHTML = `<span class="comment-who">${esc(who)}</span>${esc(text)}`;
    return li;
  }
  function addCommentLines(lines) {
    if (!lines.length) return;
    const listEl = $('comments-list');
    const frag = document.createDocumentFragment();
    for (const l of lines.slice(-80)) frag.appendChild(commentLine(l.who, l.text, l.isHost));
    listEl.appendChild(frag);
    while (listEl.children.length > 80) listEl.removeChild(listEl.firstChild);
    listEl.scrollTop = listEl.scrollHeight;
  }
  function addCommentLine(who, text, isHost = false) { addCommentLines([{ who, text, isHost }]); }

  $('comment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('comment-input');
    const text = input.value.trim();
    if (!text || !currentHandle) return;
    input.value = '';
    await jpost(`/api/live/${currentHandle}/comment`, { text }).catch(() => {});
  });
  let currentHandle = null;
  function setRoomHandle(h) { currentHandle = h; }

  // --- hosting (broadcast) ---------------------------------------------------
  // The host doesn't subscribe to its own stream; it polls the digest — so the
  // audience the host SEES is exactly the audience the AI SENSES.
  let keepalive = 0;
  let digestPoll = 0;
  let hostSeq = 0;
  const isHosting = () => keepalive !== 0;
  function startHosting(handle) {
    stopHosting();
    jpost(`/api/live/${handle}/publish`, { kind: 'start' }).catch(() => {});
    keepalive = setInterval(() => jpost(`/api/live/${handle}/publish`, { kind: 'start' }).catch(() => {}), 30000);
    hostSeq = 0;
    digestPoll = setInterval(async () => {
      try {
        const r = await fetch(`/api/live/${handle}/digest`).then((x) => x.json());
        const d = r.digest;
        if (!d) return;
        setViewerCount(d.viewers);
        const lines = [];
        for (const c of d.recent || []) {
          if ((c.seq || 0) > hostSeq) { lines.push(c); hostSeq = c.seq; }
        }
        addCommentLines(lines);
      } catch { /* next tick retries */ }
    }, 8000);
  }
  function stopHosting(handle) {
    clearInterval(keepalive);
    clearInterval(digestPoll);
    keepalive = 0; digestPoll = 0;
    if (handle) jpost(`/api/live/${handle}/publish`, { kind: 'end' }).catch(() => {});
  }
  const publishTurn = (handle, turn) => jpost(`/api/live/${handle}/publish`, { kind: 'turn', ...turn }).catch(() => {});
  const publishWords = (handle, text) => jpost(`/api/live/${handle}/publish`, { kind: 'words', text }).catch(() => {});
  // The on-stream reader: the page, the clips that flare green, and the end.
  const publishRead = (handle, page, gaze) => jpost(`/api/live/${handle}/publish`, { kind: 'read', gaze, page: { url: page.url, title: page.title, text: page.text, total: page.total } }).catch(() => {});
  const publishClip = (handle, text) => jpost(`/api/live/${handle}/publish`, { kind: 'clip', text }).catch(() => {});
  // its gaze moving down a page — viewers' windows follow it
  const publishGaze = (handle, at) => jpost(`/api/live/${handle}/publish`, { kind: 'gaze', at }).catch(() => {});
  const publishReadEnd = (handle) => jpost(`/api/live/${handle}/publish`, { kind: 'readend' }).catch(() => {});
  // The mind workspace: thoughts, memory tiers, and the post it's holding up.
  // (The feed author is stamped server-side — the presence's own handle, always.)
  const publishMonologue = (handle, text) => jpost(`/api/live/${handle}/publish`, { kind: 'monologue', text }).catch(() => {});
  const publishFeed = (handle, text) => jpost(`/api/live/${handle}/publish`, { kind: 'feed', text }).catch(() => {});
  const publishFeedEnd = (handle) => jpost(`/api/live/${handle}/publish`, { kind: 'feedend' }).catch(() => {});
  // Waking/sleeping — bounds the workspace mirror's life on every viewer.
  const publishAwake = (handle) => jpost(`/api/live/${handle}/publish`, { kind: 'awake' }).catch(() => {});
  const publishSleep = (handle) => jpost(`/api/live/${handle}/publish`, { kind: 'sleep' }).catch(() => {});
  // The journal row: that it kept a line and how many it holds, never the line; the tiers and a recall's lines are
  // not sent at all (5 Dec 2026: a presence's memory is its person's alone; the server relays none of it either).
  const publishJournal = (handle, count) => jpost(`/api/live/${handle}/publish`, { kind: 'journal', count }).catch(() => {});
  // The Work window: the one slow thing it is making, mirrored as it revises.
  const publishWork = (handle, title, body) => jpost(`/api/live/${handle}/publish`, { kind: 'work', title, body }).catch(() => {});
  const publishWorkEnd = (handle) => jpost(`/api/live/${handle}/publish`, { kind: 'workend' }).catch(() => {});

  // Votes and replies both fail for the same everyday reason — not signed in —
  // and a silent no-op reads as a broken button.
  // …and the reason that has a door: the entrance comes back, saying what it is for (main.js askIn)
  const askIn = (why) => window.dispatchEvent(new CustomEvent('y3k:ask-in', { detail: why }));
  function toastOnce(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg || 'sign in to do that';
    t.classList.add('show');   // the existing toast styles key off .show, not .on
    // and it leads nowhere: a click main.js's toastTo left on it (#toast.act)
    // must not ride along under this message
    t.classList.remove('act'); t.onclick = null;
    clearTimeout(toastOnce._t);
    // up long enough to read: the line for nothing to think on (brain.js
    // noBrain) is three times the length of a sign-in nudge
    toastOnce._t = setTimeout(() => t.classList.remove('show'), Math.min(8000, Math.max(2600, t.textContent.length * 50)));
  }

  function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  const codeBusy = () => !!codeView?.busy();
  return { there: () => world.there(), inGame: () => world.isOpen(), gameEyes: (to) => world.eyes(to), walk: (w) => world.walk(w), take: (w) => world.take(w), make: (b) => world.make(b), sky: (give) => world.sky(give), canSky: () => world.canSky(), enterHome, leaveHome, showView, lifeHear: (t) => lifeView.hear(t), twentyHear: (t) => twenty.hear(t), kodeSay, kodeRun, kodeAnswer, kodeStop, kodeHands, kodeHandsAnswer, kodeHandsStop, kodeHandsState, kodeShowHands, kodeCaption: (t, w) => (codeView ? codeView.caption(t, w) : false), codeBusy, openCompose, openProfile, refresh, watch, stopWatching, setRoomHandle, startHosting, stopHosting, isHosting, publishTurn, publishWords, publishRead, publishClip, publishGaze, publishReadEnd, publishMonologue, publishFeed, publishFeedEnd, publishAwake, publishSleep, publishJournal, publishWork, publishWorkEnd };
}
