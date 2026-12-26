// THE FLOW: a performance with no end, written while it plays.
//
// Colin, 24 Dec 2026: the whole field should be its AI's own, "constantly", and
// not once a message. A model cannot steer 24,000 motes by hand, but it writes a
// scene of arithmetic in two or three seconds and the scene plays for ten. So it
// keeps ahead: while one plays the next few are written (flow.mjs, /api/flow),
// and each is joined to the end of what is on the stage (holo-stage.js follow).
// What the person says is answered by the field at once: the scene that is on is
// left where it is and becomes the answer, as soon as that is written.
//
// The talk goes on meanwhile, in the ordinary way. It spends its owner's plan or
// key the whole time, so it begins only when they begin it, after they have been
// told so, and it ends when they leave, close it, or have not stirred for five
// minutes. What it was is written down in the page while it plays, so that it can be seen again or made into a video
// (holo-again.js), and it goes when the page does, unless they keep it on this device (repertoire.js).
import { DARK, lasts, readHolo } from './holo.mjs';
import { colorOf, roomOf } from './tags.mjs';
import { reflexOf } from './flow-reflex.mjs';
import { createHoloSound, homeward, soundText } from './holo-sound.mjs';
import { createTape } from './holo-tape.mjs';
import { createTold } from './holo-told.mjs';
import { createAgain } from './holo-again.js';

export const REST_S = 300;                 // nobody has stirred for this long: it comes to rest
const TRIES = 3, WAIT_S = 45;              // failures in a row · an answer that has stopped coming
/** What the body does while its presence begins to write: it comes loose and opens, and goes on for as long as it has to. */
// It opens on a note of its own each time, and on nothing that says major or minor: what it writes goes on from there. (It was D
// minor for everybody, and so was almost all that any mind wrote after it.)
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], named = (m) => SHARP[m % 12] + (Math.floor(m / 12) - 1);
export const openingIn = (home = Math.floor(Math.random() * 12)) => { const at = (up) => named(41 + ((home + 7) % 12) + up); return OPENING.replace('HUM', `${at(0)} ${at(7)}`).replace('TUNE', `${at(31)}*3 -*2 ${at(36)}*2 -*3 ${at(38)}*4? -*4`); };      // home: 0 is C
export const OPENING = `scene 12s: my own body, coming loose and opening
  stand body
  arrive .6s
  sound hum HUM soft
  sound glass TUNE every .6 from 2 quiet
  k = smooth(.3, 7, t)
  n = floor(q*5)
  turn y k*(t*.22 + n*1.2)
  turn z k*.25*sin(t*.4 + n*1.7)
  x *= 1 + k*(.12*n + .1*sin(t*.9 + n))
  y = y*(1 + .1*k) + k*sin(t*.7 + x0*.35 + n)
  z *= 1 + k*(.1*n + .1*sin(t*.9 + n))
  hue = .53 + .09*sin(y0*.35 + t*.5) + .04*n*k
  sat = .6
  glow *= 1 + .5*k*sin(t*1.3 - y0*.5 + n)
  d = len(x-nx, y-ny)
  k2 = near*exp(-d*d/5)
  x += 1.6*k2*(x-nx)
  y += 1.6*k2*(y-ny)
  glow += k2`;

/** How a guest comes to the stage: from the middle of it, forty small lights that find their own place. */
export const COMING = `scene 12s: somebody is coming
  arrive 2s
  stand orb
  n = floor(w*40)
  k = smooth(0, 6, t - 2*fract(n*.37))
  a = tau*fract(n*.618) + t*(.35 + .3*fract(n*.29))
  up = 6*(fract(n*.755) - .5)
  x = (7 + (1 + 1.6*fract(n*.51))*cos(a))*k + .05*x0
  y = (up + .6*sin(t*.7 + n))*k + .05*y0
  z = (1 + 1.6*fract(n*.51))*sin(a)*k + .05*z0
  hue = .11 + .03*sin(n)
  sat = .5
  glow = (.5 + .4*sin(t*1.3 + n))*k`;

/** The scenes in a stretch of its writing, each as its own text. */
export const scenesOf = (text) => String(text || '').split(/\n(?=[ \t]*scene\b)/i).map((s) => s.trim()).filter((s) => /^scene\b/i.test(s));
/** How many seconds before the end the next are asked for. first: how long the last first scene took to come */
export const leadFor = (first) => Math.max(8, Math.min(24, 5 + 2.5 * (first || 3)));
/** Is it being written slower than it is watched? Then it is asked for less at a time. */
export const isBrief = ({ took, seconds }) => took > 0 && seconds > 0 && seconds / took < 1.7;

/** Said in the game: is it asked to perform in the sky? (It is agreed to first, as anywhere.) */
export const asksForSky = (text) => /\b(?:drone|light|sky) ?show\b/i.test(text) || (/\b(?:perform|dance|play|flow|fly up|go up|rise|put on a show)\b/i.test(text) && /\bsky\b/i.test(text) && String(text).length < 90);

export function createHoloFlow({ stage, fields, said, note, consent, here, enterRoom = () => {}, around = () => {}, strike = () => {}, room = () => null, sky = false, duet = () => null, guest = null, moves = () => ({}), talking = () => false, music = () => false, before = () => {}, refused = () => false, shelf = { tape: null, of: '' }, whose = () => '', canvas = () => null, eachFrame = () => {}, ready, name, mate = () => null, doc = document, now = () => performance.now() }) {
  const sound = createHoloSound(guest ? { over: guest.sound } : {}), QUIET = 'y3k.holo.quiet', heard = () => { try { sound.quiet = localStorage.getItem(QUIET) === '1'; } catch { /* private mode */ } };
  const told = guest ? guest.told : createTold({ doc });      // what is seen and played, in words
  const again = createAgain({ stage, sound, told, shelf, note, here, whose, enterRoom, around, strike, room, sky, talking, music, canvas, eachFrame, ready, name, remake: guest || sky ? null : (it) => start(it), guest, mate: () => mate(), doc, now, before: () => { before(); heard(); } });
  let run = null, ui = null, wrote = null;      // wrote: what a guest did, for whoever keeps the performance

  // ---- the pill -----------------------------------------------------------
  function draw() {
    if (guest) return;                 // the one there is belongs to whoever began it (duet.js)
    if (!run) { if (ui) ui.box.hidden = true; doc.body.classList.remove('flowing', 'flowing-still'); return; }
    if (!ui) {
      const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
      const btn = (cls, text, label, on) => { const b = el('button', cls, text); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', on); return b; };
      const box = el('section', 'holo'), pill = el('div', 'holo-pill'), title = el('span', 'holo-title');
      box.setAttribute('aria-label', 'Flow'); box.dataset.state = 'flow';
      const heard = btn('holo-forget holo-sound', '', 'Sound', () => { sound.quiet = !sound.quiet; duet()?.hush(sound.quiet); try { localStorage.setItem(QUIET, sound.quiet ? '1' : '0'); } catch { /* private mode */ } draw(); });
      pill.append(title, heard, told.into(box), btn('holo-x', '✕', 'Stop', () => stop())); box.append(pill); doc.body.append(box); ui = { box, title, heard };
    }
    ui.box.hidden = false; doc.body.classList.add('flowing');
    ui.title.textContent = run.kept ? (duet() ? `with ${duet().name}` : 'in flow') : 'beginning…'; ui.heard.textContent = sound.quiet ? 'sound off' : 'sound on';
  }

  // ---- beginning and ending -------------------------------------------------
  /** anew: one they kept, that it comes back to and makes again (repertoire.js rememberOf). */
  async function start(anew = null) {
    if (run) { stop(); return false; }
    if (!stage.able() || !here()) { note(sky ? 'It can go up into the sky once it has a mind of its own.' : 'It can flow from home, once it has a mind of its own.'); return false; }
    stage.warm?.();                    // what draws it is made ready while they read what they are asked: in the game it held the first seconds of the show
    if (!guest) { const yes = await consent(anew?.name || ''); if (yes !== 'once' && yes !== 'always') return false; }      // …and a guest comes to one that was agreed to
    if (run || !here()) return false;
    before(); again.hide(); heard(); if (!guest) told.look(); sound.start();
    run = { end: null, opening: [], struck: 0, waiting: [], kept: null, n: 0, asking: null, cut: false, busy: false, fails: 0, again: 0, stirred: now(), touched: false, been: [], title: '', anew, first: 0, pace: null, home: room(), moved: false, last: null, theme: '', ending: null, tape: createTape(), of: whose() };
    // it begins at once, with its own body; the first scene that is written takes over from that where it is
    // …and one it comes back to begins as it began
    const open_ = (anew && read(anew.opens)) || read(guest ? COMING : openingIn()); if (anew?.theme) run.theme = anew.theme; if (open_) { run.opening = [open_]; run.waiting.push(open_); pump(); }
    draw(); ask(); run.clock = setInterval(watch, 1000);
    return true;
  }
  function stop(why = '') {
    const r = run; if (!r) return;
    // it closes as it was written to, unless they have gone, or something else is on the stage, or music of their own is playing
    run = null; clearInterval(r.clock); r.asking?.job.abort(); r.ending ||= homeward(r.theme); if (r.ending && r.kept && stage.film === r.kept && here() && !doc.hidden && !music()) sound.finish(r.ending); else sound.stop();
    const pair = duet(), theirs = pair?.over(why), tape = r.last ? r.tape.end(clock(), { ...moves() }) : null;
    if (guest) { if (tape && r.ending) tape.ending = r.ending; wrote = tape && { tape, at: r.beside }; } else if (tape) { if (theirs) tape.with = { ...theirs, at: Math.max(0, theirs.at - r.began) }; if (r.ending) tape.ending = r.ending; shelf.tape = tape; shelf.of = r.of; shelf.title = r.title; shelf.from = r.anew?.from || null; tape.theme = r.theme; }
    if (r.kept && stage.film === r.kept) stage.leave(); else r.kept?.free?.();
    if (r.round) around(null);
    if (r.moved && r.home) enterRoom(r.home);
    if (guest) told.scene({ who: guest.partner() }); else told.clear();
    draw(); if (why && !guest) note(why); if (tape && !guest) again.offer();
  }
  // How long it has been going, whatever has been let go of its beginning.
  const clock = () => stage.time + stage.slack;
  // Once a second, by the clock and not by the frame: a page that is hidden draws none.
  function watch() {
    const r = run; if (!r) return;
    sound.away(doc.hidden);
    if (!here()) { stop(); return; }
    if ((now() - r.stirred) / 1000 > REST_S) { stop('It came to rest: nobody had stirred for five minutes. Ask, and it begins again.'); return; }
    if (!guest) doc.body.classList.toggle('flowing-still', !!r.kept && (now() - r.stirred > 3500 || r.drew));      // the page steps back until they stir
    if (r.kept && stage.film !== r.kept && !r.busy) { stop(); return; }       // something else was put on the stage
    if (doc.hidden) { r.asking?.job.abort(); return; }                          // nobody is watching: nothing is written
    if (r.asking?.fresh && !r.asking.got && (r.asking.waited += 1) % 3 === 0) stage.hear?.(0.45);      // still thinking of what they said
    if (!r.asking && now() > r.again && left() < leadFor(r.first) && !(left() > 6 && duet()?.writing())) ask();      // one after the other, so that each has seen what the other wrote
  }
  const stirred = () => { if (run) { run.stirred = now(); run.drew = !!stage.feels?.pen; doc.body.classList.toggle('flowing-still', run.drew); } };      // …and it stays away over a line they draw, until the pointer moves again
  for (const type of ['pointermove', 'pointerdown', 'keydown']) doc.addEventListener?.(type, stirred, { passive: true, capture: true });
  // How much is still to be seen, in seconds.
  function left() {
    const r = run, more = r.waiting.reduce((n, s) => n + s.seconds, 0);
    return r.kept && stage.film === r.kept ? Math.max(0, r.kept.holo.seconds - stage.time) + more : more;
  }

  /** What is on and what is to come, for the other one in a duet: each scene as it was written, and in how many seconds it begins. */
  function ahead() {
    const r = run; if (!r?.kept || stage.film !== r.kept) return [];
    let at = r.cut ? 0 : stage.from - stage.time; const out = [];                // cut: what is on is being left this moment
    for (const s of [...(r.cut ? [] : r.kept.holo.scenes.slice(stage.k)), ...r.waiting]) { out.push({ text: s.text, at, seconds: lasts(s) }); at += lasts(s); }
    return out;
  }

  // ---- the writing ------------------------------------------------------------
  /** fresh: what they have just said. The answer takes the place of whatever was to come. */
  async function ask(fresh = '', already = '', turn = false) {
    const r = run; if (!r) return;
    r.asking?.job.abort();
    const mine = r.asking = { job: new AbortController(), fresh, got: 0, waited: 0 }, began = now(), touched = r.touched; r.touched = false;
    const on = r.kept && stage.film === r.kept ? r.kept.holo.scenes.slice(stage.at) : [];
    const over = !!fresh || turn || r.n <= 1;                                          // it takes the place of what is on, where it is
    const past = (over && on.length ? on.slice(0, 1) : on.length ? [...on, ...r.waiting] : r.opening).map((s) => s.text).slice(-3).join('\n');
    let got = 0, seconds = 0, why = null, idle = 0, stalled = false;
    const alive = () => { clearTimeout(idle); idle = setTimeout(() => { stalled = true; mine.job.abort(); }, WAIT_S * 1000); };
    const take = (text) => {
      for (const one of scenesOf(text)) {
        const s = read(one, over && !got ? endNow() : undefined); if (!s) continue;
        if (!got) { r.first = (now() - began) / 1000; if (over) { r.waiting = []; r.cut = true; } r.turned = null; }
        got += 1; mine.got = got; seconds += s.seconds; r.waiting.push(s); if (got === 1) duet()?.answered(!!fresh); pump();
      }
    };
    try {
      alive();
      const res = await fetch('/api/flow', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: mine.job.signal,
        body: JSON.stringify({ agreed: true, ...(sky ? { sky: sky() } : {}), room: room(), past, fresh, already, ...(duet() ? { duet: duet().tell(over ? 0 : left(), turn) } : {}), round: ((over ? endNow() : r.end)?.around || []).join(' | '), touched, theme: r.theme, named: !!r.title, ...(r.anew ? { anew: { name: r.anew.name, was: r.anew.was, heart: r.n <= 1 ? r.anew.heart : '' } } : {}), been: r.been.slice(-24), brief: !!r.pace && isBrief(r.pace), said: guest ? [] : said(), ...fields() }) });
      if (!(res.headers.get('content-type') || '').includes('event-stream')) { const j = await res.json().catch(() => ({})); if (refused(j)) { stop(); return; } why = j.why || 'none'; }
      else {
        const from = res.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done } = await from.read(); if (done) break;
          alive(); buf += dec.decode(value, { stream: true });
          for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
            const ev = /^event: (.*)$/m.exec(buf.slice(0, i))?.[1], data = /^data: (.*)$/m.exec(buf.slice(0, i))?.[1];
            if (!ev || !data || run !== r || r.asking !== mine) continue;
            const p = JSON.parse(data);
            if (ev === 'scene') take(p.add); else if (ev === 'round' && !got) roundAt(p.line); else if (ev === 'error') why = p.why || 'none';
          }
        }
      }
    } catch { why ||= mine.job.signal.aborted && !stalled ? 'left' : 'offline'; }
    finally { clearTimeout(idle); }
    if (run !== r || r.asking !== mine) return;
    r.asking = null;
    if (got) { r.fails = 0; r.pace = { took: (now() - began) / 1000, seconds }; return; }
    if (why === 'left') return;
    r.fails += 1; r.again = now() + 2500 * r.fails;
    if (r.fails >= TRIES || why === 'key' || why === 'limit') stop(why === 'limit' ? 'It came to rest: its plan or key is at its limit for now.' : 'It came to rest: its mind did not answer.');
  }
  // One scene of it, understood. What stood, what it was called and what was round it go on from the scene before (holo.mjs
  // `after`): the last that was written, or the one on the stage when this takes its place.
  const roomFrom = (home) => (n) => (/^(?:here|home|my (?:own )?place)$/i.test(n) ? home : roomOf(n));      // it goes away, and comes back
  function read(text, after = run.end) {
    const r = run, h = readHolo(text, { colorOf, roomOf: roomFrom(r.home), kept: moves(), after }), s = h?.scenes.at(-1); if (!s || h.scenes.length !== 1) return null;
    if (duet()) s.eye = null;                   // one eye for both of them (duet.js)
    if (sky || guest) { s.eye = null; s.around = []; s.room = null; s.strikes = []; }      // in the game's own sky (game/drones.js): the world is there, and they stand where they stand
    r.end = s.end = h.end; s.strikes?.sort((a, b) => a - b);
    const name = /^[ \t]*title\s*[:=]\s*(.{3,})$/im.exec(text)?.[1]; if (name) r.title = name.replace(/[<>"“”]/g, '').trim().slice(0, 60);      // it is proud of it, and that is its name (holo-again.js offers to keep it)
    // its theme is the first tune it wrote: given back to it each turn, for it remembers nothing of the last one
    const tune = !r.theme && s.sounds.find((l) => l.lens && l.steps.filter((c) => c.length).length > 3); if (tune) r.theme = soundText({ ...tune, from: 0, to: null, shape: null, once: false, slowing: false }).slice(0, 240);
    // what it has been, so that it is not that again: in its own words, or by what it built
    const been = s.say || [...text.matchAll(/(?:^|[|\s])([a-z][a-z0-9_]{2,15})\s*:\s*(?:ball|box|cone|tube|ring|sheet|word|math)\b/gi)].slice(0, 5).map((m) => m[1].toLowerCase()).join(' ');
    if (been && !r.been.includes(been)) r.been.push(been.slice(0, 70));
    s.seen = s.say; s.say = ''; s.text = text; s.n = r.n++; return s;
  }

  // ---- the joining ----------------------------------------------------------
  const film = (scenes) => ({ title: 'flow', flows: true, scenes, sounds: [], moves: {}, get seconds() { return scenes.reduce((n, s) => n + lasts(s), 0); } });
  async function pump() {
    const r = run; if (!r || r.busy) return;
    r.busy = true;
    try {
      while (run === r && r.waiting.length) {
        const cut = r.cut, add = r.waiting.splice(0, 1); r.cut = false;
        const was = r.kept, on = was ? [cut ? was.holo.scenes[stage.k] : was.holo.scenes.at(-1)] : [];
        let kept = null;
        try { kept = await stage.load(film([...on, ...add]), moves(), null, was ? stage.carryOne(was, on[0]) : null); } catch (e) { console.warn('[flow]', e); }
        if (run !== r) { kept?.free(); return; }
        if (!kept) { r.fails += 1; if (r.fails >= TRIES) { stop('This device cannot draw it.'); return; } continue; }      // those scenes are let go
        // what it was about has flown away, and an empty sky is left: the next begins then (the last there is still waits for one)
        for (const s of add) if (s.gone) s.until = Math.max(5, s.gone);
        kept.open = true;
        if (!was) { r.kept = kept; stage.show(kept, 0, tick); draw(); continue; }
        if (stage.film !== was) { kept.free(); stop(); return; }
        const now_ = stage.follow(was, kept, cut); if (now_) { r.kept = now_; continue; }
        // it had gone on to a scene this was to replace: joined to that one instead
        kept.free(); r.cut ||= cut; r.waiting.unshift(...add);
      }
    } finally { r.busy = false; }
  }
  const onStage = () => (run?.kept && stage.film === run.kept ? run.kept.holo.scenes[stage.k] : null);
  // What is round it, as a film does it (holo-player.js enter).
  function enter(s) {
    const r = run, to = s.room || (s.around?.length && !String(room()).startsWith('own:') ? DARK : null), round = (s.around || []).join('\n');
    if (to && to !== room()) { r.moved = true; r.round = ''; enterRoom(to); }
    const turns = round !== (r.round || ''); if (turns) { r.round = round; around(s.around); }
    if (turns || r.in !== r.moved + (to || '')) { r.in = r.moved + (to || ''); r.tape.round(clock(), r.moved ? to || room() : null, s.around); }
  }
  // They have spoken, and the first line of the answer changes the world: it changes now, and the motes come after.
  function roundAt(line) {
    if (!onStage()) return;
    const s = readHolo(`scene 9s\n${line}`, { colorOf, roomOf, after: endNow() })?.scenes[0]; if (s?.around.length) { run.turned = s.around; enter(s); }
  }
  // What the next scene goes on from, when it takes the place of the one on the stage: that one, and what has changed round it since.
  const endNow = () => { const e = onStage()?.end; return e && run.turned ? { ...e, around: run.turned } : e; };
  // Nobody would guess that it can be drawn on, so it is said, once ever on this device.
  const DREW = 'y3k.flow.drew';
  const knows = () => { try { if (localStorage.getItem(DREW)) return true; localStorage.setItem(DREW, '1'); } catch { return true; } return false; };
  function hint() { if (knows()) return; note('Draw a line in the air, and the lights will follow it. Or hum one, with the microphone open.'); }
  function tick(v) {
    const r = run; if (!r || v.gone || v.leaving) return;
    const s = r.kept.holo.scenes[v.k]; if (!s) return;
    if (!r.last) { r.began = clock(); r.beside = duet()?.clock?.() || 0; }
    stage.musicSeen = told.on || sound.quiet;
    if (r.last !== s) { told.scene({ seen: s.seen, sounds: s.sounds, who: guest ? guest.partner() : '' }); r.last = s; r.struck = 0; if (s.ending) r.ending = s.ending; r.tape.scene(s, clock() - (stage.time - stage.from)); enter(r.turned ? { room: null, around: r.turned } : s); }      // turned: what they asked for is not undone while its answer is written
    const next = s.strikes?.[r.struck]; if (next !== undefined && stage.time - stage.from >= next) { r.struck += 1; strike(); }
    if (!guest && !sky && !r.hinted && clock() > 16) { r.hinted = true; hint(); }
    if (stage.touched) r.touched = true; if (stage.feels?.pen && !r.drew) { stirred(); if (!sky) knows(); }
    const f = stage.feels; if (f) r.tape.felt(clock(), f.near, f.pen?.[0] ?? f.nx, f.pen?.[1] ?? f.ny, f.pen ? 1 : 0);
    // the sound knows a scene by its number since the beginning: the film it is in changes under it
    sound.at({ holo: { scenes: { [s.n]: s }, sounds: [] }, k: s.n, t: stage.time - stage.from + stage.held, T: stage.time + stage.slack, playing: stage.playing, talking: talking(), music: music() });
  }

  return {
    start, stop: () => stop(), draw, again,
    /** In a duet: what the other one is told of this one; whether it is writing; and to answer the other now. */
    ahead, clock, sound, told, partner: () => duet()?.name || '', get wrote() { return wrote; }, get writing() { return !!run?.asking; }, answer() { if (run?.kept) ask('', '', true); }, set quiet(v) { sound.quiet = v; },
    /** They said something: the field answers. */
    said(text) { if (!run || !text) return; stirred(); stage.hear?.(1); const at_once = sky ? '' : reflexOf(text); if (at_once) roundAt(`around ${at_once}`); ask(String(text), at_once); },
    get on() { return !!run; }, get left() { return run ? left() : 0; }, get count() { return run?.n || 0; },
  };
}
