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
//
// WRITING NEVER HOLDS UP WATCHING (Colin, 2026-12-24). The one being written stands
// first among the films (the draft). Its scenes come whole, one at a time; it can be
// played as soon as it is unlikely to run out, and the rest joins it on the stage.
// Meanwhile any kept one can be turned to and played.
import { DARK, readHolo, readLiving, readMoves } from './holo.mjs';
import { FIRST_LIVING, FIRST_MOVES } from './holo-moves.mjs';
import { withFace } from './meet.mjs';
import { createTold } from './holo-told.mjs';
import { createHoloSound } from './holo-sound.mjs';
import { createFilming, giving, kindOf } from './holo-video.mjs';
import { colorOf, roomOf } from './tags.mjs';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HOLD_S = 6;          // a scene waits this long at most for its last words
const ABOUT_S = 30;        // how long a film is taken to be until all of it is here

/** Can a film be begun with the rest still being written? seconds: of it that are here · scenes: how many
 *  those are · took: how long they were in the writing. It is let begin when, at that pace, what is left
 *  will be here before it is needed; a scene can be used only when it is whole. */
export function canBegin({ seconds, scenes, took }) {
  if (!scenes) return false;
  const pace = seconds / Math.max(0.001, took);
  return seconds >= Math.max(ABOUT_S * (1 - pace), seconds / scenes / pace);
}

/** stage: body.stage · fields(): the brain's own (keyFields) · said(): the turns just had · may(): can a film begin now
 *  take/give: the floor · speaker(onEnd): a fresh voice · room(): the room's id · enterRoom(id) · note(text): a small line */
const linked = /^[0-9a-f-]{36}$/;   // one that was shared has its post's id; a part of the page has a name
export function createHoloPlayer({ canvas = () => null, eachFrame = () => {}, stage, fields, said, may, take, give, speaker, room, enterRoom, around = () => {}, strike = () => {}, note, report = null, consent = async () => null, guestMay = may, plainSpeaker = speaker, refused = () => false, name = () => 'Your presence', who = () => null, quiet = () => {}, doc = document }) {
  let films = [], texts = [], moves = readMoves(FIRST_MOVES, colorOf), at = 0;
  let state = 'none', busy = false, job = null, ui = null, loaded = null, wanting = 0, mine = 0;
  let told = false;        // how to see one again, said once
  let draft = null;        // the one being written: { id, title, text, holo, since, can, left }
  let after = null;        // composed while another was on: it comes up when that one is over
  let growing = null;      // the draft's new scenes on their way to the stage
  let visit = null;        // somebody else's, shared (visit, below): it stands first until it is put away
  const tell = createTold({ doc });          // what is seen and played, in words
  const sound = createHoloSound(), QUIET = 'y3k.holo.quiet';      // its sound (holo-sound.mjs), and whether they want it
  try { sound.quiet = localStorage.getItem(QUIET) === '1'; } catch { /* private mode */ }
  doc.addEventListener?.('visibilitychange', () => { if (show) { sound.away(doc.hidden); show.saving?.pause(doc.hidden); } });
  const heard = (h) => !!h && (h.sounds.length > 0 || h.scenes.some((s) => s.sounds.length));
  let show = null;         // { id, kept, film, k, voice, talking, home, held }

  // ---- the pill -----------------------------------------------------------
  function make() {
    const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
    const btn = (cls, text, label, on) => { const b = el('button', cls, text); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', on); return b; };
    const box = el('section', 'holo'), words = el('p', 'holo-words'), pill = el('div', 'holo-pill');
    box.setAttribute('aria-label', 'Hologram'); words.setAttribute('aria-live', 'polite');
    const go = btn('holo-go', '▶', 'Play', () => press()), title = el('span', 'holo-title'), time = el('span', 'holo-time');
    const back = btn('holo-step', '‹', 'The one before', () => turn(1)), next = btn('holo-step', '›', 'The one after', () => turn(-1));
    const note_ = btn('holo-forget holo-sound', '', 'Its sound', () => { sound.quiet = !sound.quiet; try { localStorage.setItem(QUIET, sound.quiet ? '1' : '0'); } catch { /* private mode */ } draw(); });
    const told_ = tell.into(box), share = btn('holo-forget holo-share', 'share', 'Share this one', () => sharing());
    const no = btn('holo-forget holo-no', 'report', 'Report this one', () => report(films[at]));
    const save = btn('holo-forget holo-save', 'save', 'Save it as a video', () => { if (made?.id === films[at]?.id) made.hand(); else play(true); });
    const gone = btn('holo-forget', 'forget', 'Forget this one', () => forget()), x = btn('holo-x', '✕', 'Close', () => close());
    const line = el('input', 'holo-line'); line.type = 'range'; line.min = 0; line.max = 1000; line.value = 0; line.setAttribute('aria-label', 'Where in it');
    line.addEventListener('input', () => { if (show && !show.saving) { hush(); stage.seek(+line.value / 1000 * span()); show.k = -1; show.quiet = true; } });
    pill.append(go, title, time, back, next, note_, told_, share, no, save, gone, x); box.append(words, line, pill); doc.body.append(box);
    // the field itself is the button while it plays: a press that did not drag
    let down = null;
    doc.addEventListener('pointerdown', (e) => { down = state === 'playing' && !box.contains(e.target) ? [e.clientX, e.clientY] : null; }, true);
    doc.addEventListener('pointerup', (e) => { if (down && state === 'playing' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) press(); down = null; }, true);
    doc.addEventListener('keydown', (e) => {
      if (state !== 'playing') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); e.stopPropagation(); press(); }
    }, true);
    return { box, words, go, title, time, back, next, note_, told_, share, no, save, gone, line };
  }
  function draw(what = {}) {
    if (state === 'none') { if (ui) ui.box.hidden = true; return; }
    ui ||= make();
    const f = films[at];
    ui.box.hidden = false; ui.box.dataset.state = state;
    if (state !== 'playing') ui.words.textContent = ''; ui.told_.hidden = state !== 'playing' || !!show?.saving;
    ui.title.textContent = state === 'making' ? `${name()} is composing${draft?.n ? ` · scene ${draft.n}` : ''}` : f?.by ? `${f.by} · ${f.title}` : f?.title || '';
    ui.time.textContent = state === 'ready' && f === draft ? 'still being written' : state === 'ready' && f?.seconds ? clock(f.seconds) : '';
    ui.go.hidden = state === 'making'; ui.go.disabled = !!what.loading; ui.go.textContent = state === 'playing' && stage.playing ? '❚❚' : '▶';
    ui.go.setAttribute('aria-label', state === 'playing' && stage.playing ? 'Pause' : 'Play');
    ui.back.hidden = ui.next.hidden = state === 'playing' || films.length < 2 || f === visit; ui.back.disabled = at >= films.length - 1; ui.next.disabled = at <= 0;
    ui.note_.hidden = state !== 'playing' || !heard(show?.film); ui.note_.textContent = sound.quiet ? 'sound off' : 'sound on'; ui.note_.setAttribute('aria-pressed', String(!sound.quiet));
    ui.share.hidden = state !== 'ready' || f === draft || f === visit || !f?.id; ui.share.textContent = f?.shared ? 'shared' : 'share';
    ui.no.hidden = !report || state !== 'ready' || f !== visit || !linked.test(f?.id || '');
    ui.save.hidden = ui.share.hidden || !kindOf() || !canvas(); ui.save.disabled = !!what.loading; ui.save.textContent = made && made.id === f?.id ? 'keep it' : 'save';
    if (show?.saving) { ui.box.dataset.saving = ''; ui.title.textContent = `saving “${f?.title || ''}”`; ui.go.hidden = ui.note_.hidden = true; } else delete ui.box.dataset.saving;
    ui.gone.hidden = state !== 'ready' || f === draft || f === visit || !what.shelf && ui.box.dataset.shelf === undefined;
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
    if (!w) { films = visit ? [visit] : []; learn([]); live(''); quiet([]); if (state === 'ready' && !visit) set('none'); return; }
    let r = null;
    try { r = await fetch('/api/holograms').then((x) => (x.ok ? x.json() : null)); } catch { /* offline: what is here stands */ }
    if (me !== mine || w !== who() || !r) return;
    films = [...(visit ? [visit] : []), ...(draft ? [draft] : []), ...(Array.isArray(r.films) ? r.films : [])]; at = 0; learn(r.moves); live(r.living); quiet(r.quiet);
  }
  // How it lives between words: what it last wrote, or what a body does until it has written any.
  let lives = '', facing = false;
  function live(text) { lives = text; const l = readLiving(text, { colorOf }) || readLiving(FIRST_LIVING, { colorOf }); stage.living(facing ? withFace(l, { colorOf }) : l).catch((e) => console.warn('[living]', e)); }

  // ---- composing ----------------------------------------------------------
  // An answer the site streams: begun, scene (how many are written), done, error.
  async function compose(ask) {
    if (busy && ask.become) return;
    if (busy) { note(`${name()} is still composing the last one.`); return; }
    busy = true; job = new AbortController();
    const small = !!(ask.move || ask.become), w = who();
    if (!small) {
      draft = { id: 'draft', title: '', text: '', holo: null, since: 0, n: 0, can: false, left: false };
      films = [draft, ...films];
      if (state === 'playing') at += 1; else { at = 0; wanting += 1; free(); set('making'); }
    }
    let done = null, why = null, idle = 0;
    const alive = () => { clearTimeout(idle); idle = setTimeout(() => job?.abort(), 60000); };
    try {
      alive();
      const r = await fetch('/api/hologram', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...ask, room: room(), said: said(), ...fields() }), signal: job.signal });
      if (!(r.headers.get('content-type') || '').includes('event-stream')) { const j = await r.json().catch(() => ({})); if (refused(j)) { const d = draft; draft = null; drop(d); return; } why = j.why || 'none'; }
      else {
        const read = r.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done: end } = await read.read(); if (end) break;
          alive(); buf += dec.decode(value, { stream: true });
          for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
            const ev = /^event: (.*)$/m.exec(buf.slice(0, i))?.[1], data = /^data: (.*)$/m.exec(buf.slice(0, i))?.[1];
            if (!ev || !data) continue;
            const p = JSON.parse(data);
            if (ev === 'scene' && draft && w === who()) more(p);
            else if (ev === 'done') done = p; else if (ev === 'error') why = p.why || 'none';
          }
        }
      }
    } catch { why = job?.signal.aborted ? 'left' : 'offline'; }
    finally { clearTimeout(idle); busy = false; job = null; }
    const mineWas = draft; draft = null;
    if (w !== who()) { drop(mineWas); return; }      // another person's page by now
    if (!done) {
      if (mineWas) { mineWas.whole = true; if (show?.id === mineWas.id) grow(mineWas); drop(mineWas); }   // what is on goes to its end
      if (why !== 'left' && !ask.become) note(small ? `${name()} could not write that movement just now.` : why === 'unread' ? 'That one came out unreadable. Ask for it again.' : 'The hologram did not get made this time. Ask for it again.');
      return;
    }
    learn(done.moves);
    if (ask.become) { quiet(done.quiet); return; }      // theirs to come upon, when its moment is there
    if (small) { if (done.added?.length) note(`${name()} learned a movement: ${done.added[0]}`); return; }
    // the draft becomes the film it was: the same place in the row, and what is loaded of it stays loaded
    const f = done.film, i = films.indexOf(mineWas), told_ = mineWas.can;
    Object.assign(mineWas, f, { whole: true, holo: readHolo(f.text, { colorOf, roomOf, kept: moves }) });
    if (i < 0) films = [mineWas, ...films];
    if (loaded?.id === 'draft') loaded.id = f.id;
    if (show?.id === 'draft') show.id = f.id;
    if (show?.id === f.id || loaded?.id === f.id) grow(mineWas);
    if (state === 'playing') { if (show.id !== f.id && !mineWas.left) after = mineWas; if (show.id !== f.id && !told_) note(`“${f.title}” is ready.`); return; }
    if (mineWas.left) { note(`“${f.title}” is made. Say /holograms to see it.`); return; }
    if (films[at] === mineWas) { if (loaded?.id === f.id) draw(); else ready(); } else if (state === 'ready') { if (!told_) note(`“${f.title}” is ready.`); draw(); } else { at = 0; ready(); }
  }
  // Scenes that are whole have come, and one more is begun.
  function more({ n, add }) {
    const d = draft; d.n = n; d.text += add || ''; d.since ||= performance.now();
    if (d.text) d.holo = readHolo(d.text, { colorOf, roomOf, kept: moves });
    const s = d.holo?.scenes.length ? d.holo : null; if (s) d.title = s.title;
    if (!d.can && s && canBegin({ seconds: s.seconds, scenes: s.scenes.length, took: (performance.now() - d.since) / 1000 })) {
      d.can = true;
      if (films[at] === d && state === 'making') { ready(); return; }
      if (!d.left) note(`“${d.title}” can be played.`);
    }
    if (state === 'making') draw();
    if (d.can) grow(d);
  }
  // What is on the stage, or waiting to go on, is given the scenes written since.
  function grow(d) {
    if (growing) { growing.again = d; return; }
    const job_ = growing = { again: null };
    (async () => {
      for (let next = d; next; next = job_.again) {
        job_.again = null;
        const on = show?.id === next.id ? show : loaded?.id === next.id ? loaded : null, holo = next.holo;
        if (!on) continue;
        const was = on.kept;
        if (holo && holo.scenes.length > was.holo.scenes.length) {
          let kept = null;
          try { kept = await stage.load(holo, { ...moves, ...holo.moves }, null, was); } catch (e) { console.warn('[hologram]', e); }
          if (kept) {
            kept.open = !next.whole;
            // it may have been pressed while this was made, or put away
            const now = show?.kept === was ? show : loaded?.kept === was ? loaded : null;
            if (!now || (now === show && !stage.longer(was, kept))) { kept.free(); continue; }
            now.kept = kept; if (now === show) show.film = holo; else loaded.holo = holo;
            continue;
          }
        }
        if (next.whole) was.open = false;
      }
      growing = null;
    })();
  }
  /** A draft that came to nothing leaves the row. */
  function drop(d) {
    const i = d ? films.indexOf(d) : -1; if (i < 0) return;
    const here = i === at; films = films.filter((f) => f !== d); if (at > i) at -= 1; at = Math.max(0, Math.min(at, films.length - 1));
    if (here && (state === 'making' || state === 'ready')) { wanting += 1; free(); set('none'); } else if (state === 'ready') draw();
  }

  // ---- loading and playing ------------------------------------------------
  const free = () => { if (loaded && loaded.kept !== stage.film) loaded.kept.free(); loaded = null; };
  async function load(f) {
    if (loaded?.id === f.id) return loaded;
    free();
    // somebody else's brings its own movements, and means the first ones by the names it does not bring
    const kin = f === visit ? readMoves(FIRST_MOVES, colorOf) : moves, holo = f === draft ? f.holo : readHolo(f.text, { colorOf, roomOf, kept: kin });
    if (!holo?.scenes.length) return null;
    const kept = await stage.load(holo, { ...kin, ...holo.moves }, (p) => ui?.box.style.setProperty('--loaded', String(p)));
    if (!kept) return null;
    kept.open = f === draft || f.holo?.scenes.length > holo.scenes.length;      // finished meanwhile: grow brings the rest
    loaded = { id: f.id, kept, holo }; grow(f); return loaded;
  }
  const eased = new Set();                     // told of once: a film that asked too much, and has some left out (holo.mjs HOLO_MAX_WORK)
  // Loaded before it is pressed, so the press is the beginning.
  async function ready(what) {
    const f = films[at]; let ok = null;
    const me = ++wanting;
    if (f === draft && !f.can) { free(); set('making'); return null; }      // nothing of it to see yet
    set('ready', { ...what, loading: true });
    try { ok = await load(f); } catch (e) { console.warn('[hologram]', e); }
    if (me !== wanting || state !== 'ready') return ok;
    if (!ok) { set('none'); note('This device cannot draw that hologram.'); return null; }
    draw(what);
    if (ok.holo.eased && !eased.has(f.id)) { eased.add(f.id); note('This hologram asks a lot of a device, so some of its movement is left out to keep it smooth.'); }
    return ok;
  }
  function turn(by) { const to = Math.max(0, Math.min(films.length - 1, at + by)); if (to !== at && (state === 'ready' || state === 'making')) { at = to; ready(); } }
  function press() {
    if (show?.saving) return;                  // it is being written down: a pause would be in the video
    if (state === 'playing') { const on = !stage.playing; if (!show.kept.open && stage.time >= show.film.seconds) { stage.seek(0); show.k = -1; show.quiet = false; } stage.play(on); if (!on) hush(); draw(); return; }
    if (state === 'ready') play();
  }
  function hush() { const v = show?.voice; if (v) { show.voice = null; show.talking = false; v.stop?.(); } stage.hold(false); }
  function play(saving = false) {
    if (!loaded || loaded.id !== films[at]?.id) return;
    const theirs = films[at] === visit;
    if (!(theirs ? guestMay : may)()) { note(theirs ? 'It can be played from home, when nobody is speaking.' : `One moment: ${name()} is still speaking.`); return; }
    take(); if (heard(loaded.holo) || loaded.kept.open) sound.start();
    show = { id: loaded.id, kept: loaded.kept, film: loaded.holo, k: -1, voice: null, talking: false, home: room(), moved: false, held: 0, theirs, saving: null, touch: {}, where: theirs ? null : films[at].where || null };
    tell.look(); if (saving) film();
    stage.show(loaded.kept, 0, tick); loaded = null;          // the stage owns it now, and lets it go when it is over
    set('playing');
  }
  function tick(v) {
    if (!show) return;
    if (stage.playing && stage.touched && !v.leaving && !v.gone) show.touch[v.k] = (show.touch[v.k] || 0) + 1;
    if (v.gone) { over(); return; }
    if (v.leaving) return;
    if (v.k !== show.k) enter(v.k);
    stage.musicSeen = !show.saving && (tell.on || sound.quiet);
    const from = show.film.scenes.slice(0, v.k).reduce((n, s) => n + s.seconds, 0);
    sound.at({ holo: show.film, k: v.k, t: v.T - from + stage.held, T: v.T + stage.slack, playing: stage.playing, talking: show.talking });
    const next = [...(show.film.scenes[v.k].strikes || [])].sort((a, b) => a - b)[show.struck]; if (next !== undefined && stage.playing && v.T - from >= next) { show.struck += 1; if (v.T - from < next + 0.5) strike(); }
    // a scene waits for its last words, still moving
    stage.hold(show.talking && stage.held < HOLD_S);
    // run out of what is written: its last scene goes on moving, and the ring says why
    if (show.kept.open && !show.talking && stage.held > 1) ui.box.dataset.wait = ''; else delete ui.box.dataset.wait;
    ui.line.value = String(Math.round(v.T / span() * 1000)); ui.line.style.setProperty('--at', String(v.T / span()));
    if (v.done && !show.talking) { show.held += 1; if (show.held > 40) { show.whole = true; leave(); } } else show.held = 0;
  }
  const span = () => (show.kept.open ? Math.max(ABOUT_S, show.film.seconds + 4) : show.film.seconds);
  function enter(k) {
    hush(); show.k = k;
    const s = show.film.scenes[k];
    show.since = performance.now(); ui.words.textContent = s.say; ui.words.classList.remove('in'); void ui.words.offsetWidth; ui.words.classList.add('in');
    // a sky of its own needs a place to be the sky of: the rooms that are pictures have theirs already
    const to = s.room || (show.where && !show.film.scenes.slice(0, k).some((o) => o.room) ? show.where : null) || (s.around.length && !String(room()).startsWith('own:') ? DARK : null);
    if (to && to !== room()) { show.moved = true; enterRoom(to); show.round = ''; }
    const round = s.around.join('\n'); if (round !== (show.round || '')) { show.round = round; around(s.around); }
    show.struck = 0; if (!show.saving) tell.scene({ seen: s.seen, sounds: [...(s.sounds || []), ...(show.film.sounds || [])] });
    if (!s.say || show.quiet || show.saving) { show.quiet = false; return; }
    const mineNow = show, v = (show.theirs ? plainSpeaker : speaker)(() => { if (show === mineNow && show.voice === v) { show.talking = false; show.voice = null; } });
    show.voice = v; show.talking = true; v.push(s.say); v.end();
  }
  // ---- a video of it (holo-video.mjs) --------------------------------------
  let made = null;                           // on a phone: the video just made, waiting to be handed over
  function film() {
    const s = show, music = heard(s.film) ? sound.take(true) : null;
    s.saving = createFilming({ canvas: canvas(), sound: music, font: getComputedStyle(ui.words).fontFamily, doc });
    if (!s.saving) { sound.take(false); note('This browser cannot save it as a video.'); return; }
    note('Saving it as a video. It plays once, with its words written and not spoken. Leave this page open.');
    eachFrame(() => { if (show === s && !doc.hidden) s.saving.drawn(s.leaving ? '' : s.film.scenes[s.k]?.say, performance.now() - s.since); });
  }
  async function filmed(s) {
    eachFrame(null); const whole = s.whole, v = s.saving; s.saving = null;
    if (!whole) { v.cancel(); sound.take(false); note('Stopped, so no video was saved.'); return; }
    const got = await v.done(); sound.take(false);
    if (!got) { note('The video could not be made this time.'); return; }
    const g = giving(got, s.film.title, doc);
    // a phone saves to its photos through its own share sheet, which opens only from a press: the film comes back with one
    if (g.held) {
      made = { id: s.id, hand: g.hand };
      const i = films.findIndex((f) => f.id === s.id); if (i >= 0 && (state === 'none' || state === 'ready')) { at = i; ready({ shelf: true }); }
      note('Your video is ready. Press “keep it” to save it or send it.'); return;
    }
    g.down(); note(`Saved to your downloads: ${g.name}`);
  }
  function leave() { if (!show) return; show.leaving = true; hush(); sound.stop(); ui.words.textContent = ''; ui.words.classList.remove('in'); stage.leave(); doc.body.classList.remove('showing'); }
  // HOW IT WAS WATCHED, for whoever made it: told with their next line (brain.js setWatched, holograms.mjs watchedLine).
  // Only their own presence's, and only what happened on the stage. A touch is about a second of one, not a pointer passing.
  let seen = null;
  function saw(s) {
    const id = s.id === draft?.id ? null : s.id; if (!id || (!s.whole && stage.time < 2)) return;
    const was = seen?.film === id ? seen : null, touched = Object.keys(s.touch).filter((k) => s.touch[k] > 40).map(Number);
    seen = { film: id, whole: !!s.whole || !!was?.whole, scene: Math.max(0, s.k), times: (was?.times || 0) + 1, touched: [...new Set([...(was?.touched || []), ...touched])], ...(s.filmed || was?.saved ? { saved: true } : {}) };
  }
  function over() {
    const s = show; show = null; sound.stop(); tell.clear(); delete ui.box.dataset.wait; if (s?.saving) { s.filmed = !!s.whole; filmed(s); }
    if (s && !s.theirs) saw(s);
    if (s?.round) around(null);
    if (s?.moved && s.home) enterRoom(s.home);
    give(); set('none');
    if (visit?.once) { away(); return; }
    if (s?.theirs && visit) { if (stage.time >= s.film.seconds) { at = films.indexOf(visit); ready(); } else away(); return; }   // to the end: it can be seen again
    // closed before the end while it is still being written: it is kept, and does not come back by itself
    if (draft && s?.id === draft.id) draft.left = true;
    else {
      const next = draft && !draft.left ? draft : after, i = films.indexOf(next); after = null;
      if (i >= 0) { at = i; ready(); return; }
    }
    if (!told && s && stage.time >= s.film.seconds) { told = true; note('Say /holograms to see it again.'); }
  }
  function close() {
    if (state === 'playing') { leave(); return; }
    if (state === 'making') job?.abort(); else if (draft) draft.left = true;
    wanting += 1; free(); set('none'); away();
  }
  // Somebody else's is put away: it was never among one's own.
  function away() { if (!visit) return; const v = visit; visit = null; films = films.filter((f) => f !== v); at = 0; if (after) { const i = films.indexOf(after); after = null; if (i >= 0) { at = i; ready(); } } }
  // SHARING IS A CHOICE MADE FOR ONE, WITH ITS WORDS IN VIEW: a hologram can say what was only meant for one person.
  const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, as: fields().as }) }).then((r) => r.json());
  const linkOf = (id) => `${location.origin}/h/${id}`;
  async function give_(id, title) {
    const url = linkOf(id);
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); note(`The link is copied: ${url}`); } catch { note(`Its link: ${url}`); }
  }
  async function sharing() {
    const f = films[at]; if (!f || state !== 'ready' || f === draft || f === visit) return;
    try {
      if (f.shared) {
        const a = await consent({ kind: 'holo-shared', title: `“${f.title}” is shared`, note: 'Anyone with the link can watch it, and it is on the feed. Taken back, the link stops working and it leaves the feed. Someone who recorded it still has their recording.', always: false, once: 'take it back', cancel: 'copy the link' });
        if (a === false) { await give_(f.shared, f.title); return; }
        if (a !== 'once') return;
        if (!(await post('/api/holograms/share', { film: f.id, off: true })).ok) throw 0;
        delete f.shared; note('Taken back. Its link does not work any more.');
      } else {
        const look = await post('/api/holograms/share', { film: f.id, look: true });
        if (!look.ok) { note(look.reason || look.error || 'It could not be shared just now.'); return; }
        if (!look.id) {
          const said = look.words.length ? `Everyone will read and hear these words:\n\n${look.words.map((w) => `“${w}”`).join('\n')}` : 'It has no words in it.';
          const a = await consent({ kind: 'holo-share', title: `Share “${look.title}”?`, note: `It becomes a post of yours: on the feed under your username, with ${name()} named as its maker, and at a link that plays for anyone, with or without an account. The conversation around it stays private. You can take it back whenever you like.\n\n${said}`, always: false, once: 'share it', cancel: 'keep it private' });
          if (a !== 'once') return;
        }
        const r = look.id ? look : await post('/api/holograms/share', { film: f.id });
        if (!r.ok || !r.id) { note(r.reason || r.error || 'It could not be shared just now.'); return; }
        f.shared = r.id; if (state === 'ready') draw(); await give_(r.id, f.title);
      }
      if (state === 'ready') draw();
    } catch { note('That did not reach the site. Try again.'); }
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
    /** What a reply asked for: { make } { play } { move } { living }. */
    ask(h) {
      if (h.living) live(h.living);
      if (h.quiet) quiet(h.quiet);
      if (h.move) compose({ move: h.move });
      else if (h.become && !h.make) compose({ become: h.become });
      if (h.make) compose({ wish: h.make });
      else if (h.play && state !== 'playing') {
        const t = h.play.toLowerCase().replace(/["“”]/g, '').trim(), kept = films.map((f) => (f === draft ? '' : f.title.toLowerCase())), i = kept.indexOf(t), j = i >= 0 ? i : kept.findIndex((f) => f && f.includes(t));
        if (j >= 0) { at = j; ready(); }
      }
    },
    /** Somebody is in front of it now, or is not (main.js setMeet). */
    facing(on) { if (facing !== !!on) { facing = !!on; live(lives); } },
    /** One somebody shared (/h/…, and the feed's cards): it comes up ready to be pressed. */
    async visit(id) {
      if (state === 'playing') return false;
      const r = await fetch(`/api/shared/${encodeURIComponent(id)}`).then((x) => x.json(), () => null);
      if (state === 'playing') return false;
      if (!r?.text) { note(r?.error ? 'That hologram is not shared any more.' : 'That hologram could not be reached.'); return false; }
      if (draft) draft.left = true;
      films = films.filter((f) => f !== visit); visit = { id: r.id, title: r.title, text: r.text, seconds: r.seconds, by: r.by }; films = [visit, ...films]; at = 0;
      return !!(await ready());
    },
    /** One that is part of the page (src/first.mjs): it plays at once, is not a kept one, and is put away when it ends. */
    async showOne(f) {
      if (state !== 'none') return false;
      visit = { ...f }; films = [visit, ...films]; at = 0;
      if (!await ready() || state !== 'ready') { away(); return false; }
      press(); if (state !== 'playing') { free(); set('none'); away(); return false; }
      return true;
    },
    /** Its own kept ones, from the newest (/holograms). */
    open() {
      if (state === 'playing') return;
      if (visit) { wanting += 1; free(); away(); }
      if (draft) draft.left = false;             // looking for them brings the one being written back too
      if (!who() || !films.length) { note(`${name()} has not made a hologram yet. Ask to be shown something.`); return; } at = films[0] === draft && films.length > 1 && !draft.can ? 1 : 0; ready({ shelf: true });
    },
    /** Everything put down: the room left, the account changed. */
    stop() { job?.abort(); if (show) leave(); else { wanting += 1; free(); set('none'); } },
    /** How the one it made was last watched, until it has been told (`heardOf`, with what it was told). */
    get moves() { return moves; },
    seen: () => (show ? null : seen), heardOf(w) { if (seen === w) seen = null; },
    get playing() { return state === 'playing'; }, get state() { return state; },
  };
}
