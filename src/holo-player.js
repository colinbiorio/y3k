// THE PLAYER: a hologram asked for, composed, loaded, and played like a film.
//
// The presence wishes for one in a reply (tags.mjs parseHoloAsk). This asks the
// site to compose it (/api/hologram), shows how far that is on one small pill,
// loads it onto the stage (holo-stage.js), and waits to be pressed: a film
// begins when the person is ready for it. While it plays there is the body, its
// words and a thin line, and nothing else on the screen.
//
//   making   a ring, and how many scenes are written
//   ready    ▶ and its title; with more than one kept, ‹ › between them
//   playing  a tap stops and starts it, the line can be dragged, Escape or ✕ ends it
import { readHolo, readMoves } from './holo.mjs';
import { FIRST_MOVES } from './holo-moves.mjs';
import { colorOf, roomOf } from './tags.mjs';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HOLD_S = 6;          // a scene waits this long at most for its last words

/** stage: body.stage · fields(): the brain's own (keyFields) · said(): the turns just had · may(): can a film begin now
 *  take/give: the floor · speaker(onEnd): a fresh voice · room(): the room's id · enterRoom(id) · note(text): a small line */
export function createHoloPlayer({ stage, fields, said, may, take, give, speaker, room, enterRoom, note, refused = () => false, name = () => 'Your presence', who = () => null, doc = document }) {
  let films = [], texts = [], moves = readMoves(FIRST_MOVES, colorOf), at = 0;
  let state = 'none', busy = false, job = null, ui = null, loaded = null, wanting = 0, mine = 0;
  let told = false;        // how to see one again, said once
  let show = null;         // { film, k, voice, talking, home, held }

  // ---- the pill -----------------------------------------------------------
  function make() {
    const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
    const btn = (cls, text, label, on) => { const b = el('button', cls, text); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', on); return b; };
    const box = el('section', 'holo'), words = el('p', 'holo-words'), pill = el('div', 'holo-pill');
    box.setAttribute('aria-label', 'Hologram'); words.setAttribute('aria-live', 'polite');
    const go = btn('holo-go', '▶', 'Play', () => press()), title = el('span', 'holo-title'), time = el('span', 'holo-time');
    const back = btn('holo-step', '‹', 'The one before', () => turn(1)), next = btn('holo-step', '›', 'The one after', () => turn(-1));
    const gone = btn('holo-forget', 'forget', 'Forget this one', () => forget()), x = btn('holo-x', '✕', 'Close', () => close());
    const line = el('input', 'holo-line'); line.type = 'range'; line.min = 0; line.max = 1000; line.value = 0; line.setAttribute('aria-label', 'Where in it');
    line.addEventListener('input', () => { if (show) { hush(); stage.seek(+line.value / 1000 * show.film.seconds); show.k = -1; show.quiet = true; } });
    pill.append(go, title, time, back, next, gone, x); box.append(words, line, pill); doc.body.append(box);
    // the field itself is the button while it plays: a press that did not drag
    let down = null;
    doc.addEventListener('pointerdown', (e) => { down = state === 'playing' && !box.contains(e.target) ? [e.clientX, e.clientY] : null; }, true);
    doc.addEventListener('pointerup', (e) => { if (down && state === 'playing' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) press(); down = null; }, true);
    doc.addEventListener('keydown', (e) => {
      if (state !== 'playing') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); e.stopPropagation(); press(); }
    }, true);
    return { box, words, go, title, time, back, next, gone, line };
  }
  function draw(what = {}) {
    if (state === 'none') { if (ui) ui.box.hidden = true; return; }
    ui ||= make();
    const f = films[at];
    ui.box.hidden = false; ui.box.dataset.state = state;
    if (state !== 'playing') ui.words.textContent = '';
    ui.title.textContent = state === 'making' ? what.line || `${name()} is composing` : f?.title || '';
    ui.time.textContent = state === 'ready' && f?.seconds ? clock(f.seconds) : '';
    ui.go.hidden = state === 'making'; ui.go.disabled = !!what.loading; ui.go.textContent = state === 'playing' && stage.playing ? '❚❚' : '▶';
    ui.go.setAttribute('aria-label', state === 'playing' && stage.playing ? 'Pause' : 'Play');
    ui.back.hidden = ui.next.hidden = state !== 'ready' || films.length < 2; ui.back.disabled = at >= films.length - 1; ui.next.disabled = at <= 0;
    ui.gone.hidden = state !== 'ready' || !what.shelf && !ui.box.dataset.shelf;
    if (what.shelf) ui.box.dataset.shelf = ''; else if (state !== 'ready') delete ui.box.dataset.shelf;
  }
  const set = (s, what) => { state = s; doc.body.classList.toggle('showing', s === 'playing'); draw(what); };

  // ---- what it keeps ------------------------------------------------------
  function learn(list) {
    texts = Array.isArray(list) ? list.filter((t) => typeof t === 'string') : texts;
    moves = { ...readMoves(FIRST_MOVES, colorOf), ...readMoves(texts, colorOf) };
    stage.learn(moves);
  }
  async function refresh() {
    const me = ++mine, w = who();
    if (!w) { films = []; learn([]); if (state === 'ready') set('none'); return; }
    let r = null;
    try { r = await fetch('/api/holograms').then((x) => (x.ok ? x.json() : null)); } catch { /* offline: what is here stands */ }
    if (me !== mine || w !== who() || !r) return;
    films = Array.isArray(r.films) ? r.films : []; at = 0; learn(r.moves);
  }

  // ---- composing ----------------------------------------------------------
  // An answer the site streams: begun, scene (how many are written), done, error.
  async function compose(ask) {
    if (busy) { note(`${name()} is still composing the last one.`); return; }
    busy = true; job = new AbortController();
    const quiet = !!ask.move, w = who(), pace = state === 'none' || state === 'ready';
    if (!quiet && pace) set('making');
    let done = null, why = null, idle = 0;
    const alive = () => { clearTimeout(idle); idle = setTimeout(() => job?.abort(), 60000); };
    try {
      alive();
      const r = await fetch('/api/hologram', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...ask, said: said(), ...fields() }), signal: job.signal });
      if (!(r.headers.get('content-type') || '').includes('event-stream')) { const j = await r.json().catch(() => ({})); if (refused(j)) return; why = j.why || 'none'; }
      else {
        const read = r.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done: end } = await read.read(); if (end) break;
          alive(); buf += dec.decode(value, { stream: true });
          for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
            const ev = /^event: (.*)$/m.exec(buf.slice(0, i))?.[1], data = /^data: (.*)$/m.exec(buf.slice(0, i))?.[1];
            if (!ev || !data) continue;
            const p = JSON.parse(data);
            if (ev === 'scene' && state === 'making') draw({ line: `${name()} is composing · scene ${p.n}` });
            else if (ev === 'done') done = p; else if (ev === 'error') why = p.why || 'none';
          }
        }
      }
    } catch { why = job?.signal.aborted ? 'left' : 'offline'; }
    finally { clearTimeout(idle); busy = false; job = null; }
    if (w !== who()) { if (state === 'making') set('none'); return; }      // another person's page by now
    if (!done) {
      if (state === 'making') set('none');
      if (why !== 'left') note(quiet ? `${name()} could not write that movement just now.` : why === 'unread' ? 'That one came out unreadable. Ask for it again.' : 'The hologram did not get made this time. Ask for it again.');
      return;
    }
    learn(done.moves);
    if (quiet) { if (done.added?.length) note(`${name()} learned a movement: ${done.added[0]}`); return; }
    films = [done.film, ...films];
    if (state === 'playing') { at += 1; note(`“${done.film.title}” is ready.`); return; }
    at = 0; ready();
  }

  // ---- loading and playing ------------------------------------------------
  const free = () => { if (loaded && loaded.kept !== stage.film) loaded.kept.free(); loaded = null; };
  async function load(f) {
    if (loaded?.id === f.id) return loaded;
    free();
    const holo = readHolo(f.text, { colorOf, roomOf, kept: moves });
    if (!holo?.scenes.length) return null;
    const kept = await stage.load(holo, { ...moves, ...holo.moves }, (p) => ui?.box.style.setProperty('--loaded', String(p)));
    return kept && (loaded = { id: f.id, kept, holo });
  }
  // Loaded before it is pressed, so the press is the beginning.
  async function ready(what) {
    const me = ++wanting; set('ready', { ...what, loading: true });
    const f = films[at]; let ok = null;
    try { ok = await load(f); } catch (e) { console.warn('[hologram]', e); }
    if (me !== wanting || state !== 'ready') return ok;
    if (!ok) { set('none'); note('This device cannot draw that hologram.'); return null; }
    draw(what); return ok;
  }
  function turn(by) { const to = Math.max(0, Math.min(films.length - 1, at + by)); if (to !== at && state === 'ready') { at = to; ready(); } }
  function press() {
    if (state === 'playing') { const on = !stage.playing; if (stage.time >= show.film.seconds) { stage.seek(0); show.k = -1; show.quiet = false; } stage.play(on); if (!on) hush(); draw(); return; }
    if (state === 'ready') play();
  }
  function hush() { const v = show?.voice; if (v) { show.voice = null; show.talking = false; v.stop?.(); } stage.hold(false); }
  function play() {
    if (!loaded || loaded.id !== films[at]?.id) return;
    if (!may()) { note(`One moment: ${name()} is still speaking.`); return; }
    take();
    show = { film: loaded.holo, k: -1, voice: null, talking: false, home: room(), moved: false, held: 0 };
    stage.show(loaded.kept, 0, tick); loaded = null;          // the stage owns it now, and lets it go when it is over
    set('playing');
  }
  function tick(v) {
    if (!show) return;
    if (v.gone) { over(); return; }
    if (v.leaving) return;
    if (v.k !== show.k) enter(v.k);
    // a scene waits for its last words, still moving
    stage.hold(show.talking && stage.held < HOLD_S);
    ui.line.value = String(Math.round(v.T / show.film.seconds * 1000)); ui.line.style.setProperty('--at', String(v.T / show.film.seconds));
    if (v.done && !show.talking) { show.held += 1; if (show.held > 40) leave(); } else show.held = 0;
  }
  function enter(k) {
    hush(); show.k = k;
    const s = show.film.scenes[k];
    ui.words.textContent = s.say; ui.words.classList.remove('in'); void ui.words.offsetWidth; ui.words.classList.add('in');
    if (s.room && s.room !== room()) { show.moved = true; enterRoom(s.room); }
    if (!s.say || show.quiet) { show.quiet = false; return; }
    const mineNow = show, v = speaker(() => { if (show === mineNow && show.voice === v) { show.talking = false; show.voice = null; } });
    show.voice = v; show.talking = true; v.push(s.say); v.end();
  }
  function leave() { if (!show) return; hush(); ui.words.textContent = ''; ui.words.classList.remove('in'); stage.leave(); doc.body.classList.remove('showing'); }
  function over() {
    const s = show; show = null;
    if (s?.moved && s.home) enterRoom(s.home);
    give(); set('none');
    if (!told && s && stage.time >= s.film.seconds) { told = true; note('Say /holograms to see it again.'); }
  }
  function close() {
    if (state === 'playing') { leave(); return; }
    if (state === 'making') job?.abort();
    wanting += 1; free(); set('none');
  }
  async function forget() {
    const f = films[at]; if (!f || state !== 'ready') return;
    let ok = false;
    try { ok = (await fetch('/api/holograms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ film: f.id, as: fields().as }) }).then((r) => r.json())).ok; } catch { /* said below */ }
    if (!ok) { note('It could not be forgotten just now.'); return; }
    films = films.filter((o) => o.id !== f.id); at = Math.min(at, films.length - 1); free();
    if (films.length) ready({ shelf: true }); else set('none');
  }

  return {
    refresh,
    /** What a reply asked for: { make } { play } { move }. */
    ask(h) {
      if (h.move) compose({ move: h.move });
      if (h.make) compose({ wish: h.make });
      else if (h.play && state !== 'playing' && state !== 'making') {
        const t = h.play.toLowerCase().replace(/["“”]/g, '').trim(), i = films.findIndex((f) => f.title.toLowerCase() === t), j = i >= 0 ? i : films.findIndex((f) => f.title.toLowerCase().includes(t));
        if (j >= 0) { at = j; ready(); }
      }
    },
    /** Its own kept ones, from the newest (/holograms). */
    open() { if (state === 'playing' || state === 'making') return; if (!who() || !films.length) { note(`${name()} has not made a hologram yet. Ask to be shown something.`); return; } at = 0; ready({ shelf: true }); },
    /** Everything put down: the room left, the account changed. */
    stop() { job?.abort(); if (show) leave(); else { wanting += 1; free(); set('none'); } },
    get playing() { return state === 'playing'; }, get state() { return state; },
  };
}
