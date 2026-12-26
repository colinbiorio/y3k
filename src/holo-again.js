// A PERFORMANCE THEY LOVED, ONCE MORE, and as a video to keep.
//
// When a flow is over a small card stands where its own did: play it again, or save it. It is played by the same stage
// from what was written down of it (holo-tape.mjs), scene for scene and second for second, and nothing is asked of a mind.
// A line goes to any moment of it, and a video begins where the line is and ends when they say so, or after three minutes.
//
// The video is made on this device and handed to the person (holo-video.mjs); it has the motes and their sound, and
// nothing a microphone heard. The performance itself is held in the open page, unless they keep it: then it stays in this
// browser under its name (repertoire.js, fetched when it is wanted), and the card goes from one kept one to the next.
import { lasts } from './holo.mjs';
import { createFilming, giving, kindOf } from './holo-video.mjs';
import { roundAt, sceneAt, touchAt } from './holo-tape.mjs';
import { createTold } from './holo-told.mjs';
import { lastsFor } from './holo-sound.mjs';

export const VIDEO_MOST = 180, STANDS_S = 30;              // seconds a video may be: about 90 MB a minute · the card goes by itself after this
const PROUD_S = 75;                                         // …and it stands longer when its AI is proud of it
const AHEAD = 20, STILL_MS = 3500;                          // seconds joined on before they are needed
const clock = (s) => { const n = Math.max(0, Math.round(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

/** shelf: { tape, of, title, id, name }, one for every stage of the page: the last performance there was, or the kept one that was taken out (id).
 *  ready(tape): what it needs to be played is fetched. store(): the kept ones (repertoire.js). whose(): who is signed in now. */
let kept_ = null;
export function createAgain({ stage, sound, told, shelf, note, here, whose = () => '', enterRoom = () => {}, around = () => {}, strike = () => {}, room = () => null, sky = false, talking = () => false, music = () => false, before = () => {}, canvas = () => null, eachFrame = () => {}, name = () => 'It', remake = null, ready = async () => {}, store = async () => { const { createRepertoire } = await import('./repertoire.js'); return (kept_ ||= createRepertoire()); }, mate = () => null, guest = false, doc = document, now = () => performance.now() }) {
  let up = false, until = 0, list = [], sure = false, busy = false, ui = null, run = null, made = null, timer = 0, stir = 0, loading = 0;
  const again_ = guest ? told : createTold({ doc });
  const last = () => (shelf.last && shelf.last.of === whose() ? shelf.last : null);      // the one that has just been performed, while another is looked at
  const tape = () => (shelf.tape && shelf.of === whose() ? shelf.tape : null);

  function draw() {
    if (guest) return;
    if (!up || !tape()) { if (ui) ui.box.hidden = true; return; }
    if (!ui) {
      const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
      const btn = (cls, text, label, on) => { const b = el('button', cls, text); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', on); return b; };
      const box = el('section', 'holo'), pill = el('div', 'holo-pill'), title = el('span', 'holo-title'), time = el('span', 'holo-time'), line = el('input', 'holo-line');
      box.setAttribute('aria-label', 'The performance, once more');
      line.type = 'range'; line.min = 0; line.max = 1000; line.value = 0; line.setAttribute('aria-label', 'Where in it');
      line.addEventListener('input', () => { if (run && !run.saving) { run.drag = true; put(+line.value / 1000); } });
      line.addEventListener('change', () => { if (run && !run.saving) play(+line.value / 1000 * tape().seconds); });
      const go = btn('holo-go', '▶', 'Play it again', () => press()), told_ = again_.into(box), save = btn('holo-forget holo-save', 'save', 'Save it as a video', () => saving()), x = btn('holo-x', '✕', 'Close', () => close());
      const back = btn('holo-step', '‹', 'The one before', () => turn(1)), next = btn('holo-step', '›', 'The one after', () => turn(-1)), hold = btn('holo-forget holo-keep', 'keep', 'Keep it on this device', () => keep()), anew = btn('holo-forget holo-anew', 'make it anew', 'Have it come back to this one and make it again, another way', () => remade()), gone = btn('holo-forget', 'forget', 'Forget this one', () => forget());
      pill.append(go, title, line, time, back, next, told_, hold, anew, save, gone, x); box.append(pill); doc.body.append(box); ui = { box, told_, go, title, time, line, save, x, back, next, hold, anew, gone };
    }
    const S = !!run?.saving; ui.box.hidden = false; ui.box.dataset.state = run ? 'again' : 'kept'; if (S) ui.box.dataset.saving = ''; else delete ui.box.dataset.saving;
    ui.title.textContent = S ? 'saving' : shelf.name || (shelf.title ? `“${shelf.title}”` : 'its performance'); ui.title.hidden = !!run && !S; ui.line.hidden = !run || S;
    ui.told_.hidden = !run || S; ui.go.hidden = S; ui.go.textContent = run && stage.playing ? '❚❚' : '▶'; ui.go.setAttribute('aria-label', run && stage.playing ? 'Pause' : 'Play it again');
    ui.time.textContent = clock(run ? (S ? run.t - run.saveFrom : run.t) : tape().seconds);
    ui.save.hidden = !kindOf() || !canvas(); ui.save.textContent = S ? 'done' : made ? 'keep it' : run ? 'save from here' : 'save';
    ui.save.setAttribute('aria-label', S ? 'End the video here and keep it' : made ? 'Save the video, or send it' : run ? 'Save it as a video, from this moment on' : 'Save it as a video');
    const row = all(), at = row.indexOf(shelf.id || ''); ui.back.hidden = ui.next.hidden = !!run || row.length < 2; ui.back.disabled = busy || at >= row.length - 1; ui.next.disabled = busy || at <= 0;
    ui.anew.hidden = !!run || !shelf.id || !remake || sky || !!tape().with; ui.anew.disabled = busy; if (shelf.id && !run) ui.box.dataset.shelf = ''; else delete ui.box.dataset.shelf;
    ui.hold.hidden = !!run || !!shelf.id || !whose(); ui.hold.disabled = busy; ui.hold.classList?.toggle('is-proud', !!shelf.title); ui.gone.hidden = !!run || !shelf.id; ui.gone.textContent = sure ? 'forget it?' : 'forget';
    ui.x.setAttribute('aria-label', S ? 'Stop, and save nothing' : 'Close');
  }
  const put = (k) => { if (ui) { ui.line.style.setProperty('--at', String(k)); if (!run?.drag) ui.line.value = String(Math.round(k * 1000)); else ui.time.textContent = clock(k * tape().seconds); } };
  const stand = () => { if (guest) return; until = now() + (shelf.title && !shelf.id ? PROUD_S : STANDS_S) * 1000; clearInterval(timer); timer = setInterval(watch, 1000); };
  /** There is one to see again: the card says so for a while. */
  function offer() { if (!tape() || !here()) return; made = null; sure = false; shelf.id = shelf.name = ''; shelf.last = null; up = true; stand(); draw(); look(); if (shelf.title) note(`${name()} is proud of this one, and calls it “${shelf.title}”. Press “keep” and it stays on this device.`); }

  // ---- the ones they keep (repertoire.js) --------------------------------------
  // In the order the arrows go: what was performed just now, if it is not kept yet, and then the kept ones from the newest.
  const all = () => [...(!shelf.id && tape() || last() ? [''] : []), ...list.map((x) => x.id)];
  async function look() { const of = whose(); try { list = of ? await (await store()).list(of) : []; } catch { list = []; } if (of !== whose()) list = []; draw(); return list.length; }
  // One thing at a time, and never while one plays. It is another account's page by the time it is ready: then it is let go.
  async function one(fn) { if (busy || run) return false; const of = whose(); busy = true; sure = false; draw(); try { return await fn(await store(), of); } catch (e) { console.warn('[kept]', e); note('This browser would not do that. A private window keeps nothing.'); return false; } finally { busy = false; if (up) stand(); draw(); } }
  const put_ = (of, t, id = '', name = '', title = '', from = null) => { made = null; Object.assign(shelf, { tape: t, of, id, name, title, from }); };
  const keep = () => one(async (s, of) => {
    const T = tape(); if (!T || shelf.id) return false;
    const got = await s.keep(of, T, shelf.title, shelf.from || null); if (!got) { note('There is room for twenty-four. Forget one, and this can stay.'); return false; }
    if (tape() === T) { shelf.id = got.id; shelf.name = got.name; shelf.last = null; } list = [got, ...list]; note(`Kept on this device, as “${got.name}”. Say /performances to come back to it.`); return true;
  });
  const take = (id) => one(async (s, of) => {
    const was = !shelf.id && tape() ? { of: shelf.of, tape: shelf.tape, title: shelf.title, from: shelf.from } : last();
    if (!id) { if (!was) return false; shelf.last = null; put_(was.of, was.tape, '', '', was.title, was.from); return true; }
    const x = list.find((y) => y.id === id), t = x && await s.tape(of, id); if (!t || of !== whose() || run) return false;
    await ready(t); shelf.last = was; put_(of, t, id, x.name); return true;
  });
  const turn = (by) => { const row = all(), i = row.indexOf(shelf.id || '') + by; if (i >= 0 && i < row.length) take(row[i]); };
  async function forget() {
    if (!sure) { sure = true; stand(); draw(); return; }
    const id = shelf.id, i = list.findIndex((x) => x.id === id), ok = await one((s, of) => s.forget(of, id)); if (!ok) return;
    list = list.filter((x) => x.id !== id); shelf.id = shelf.name = ''; shelf.tape = null; const to = list[Math.min(i, list.length - 1)]?.id;
    if (to || last()) await take(to || ''); else hide();
  }
  /** Its AI comes back to the one that stands here and makes it again (holo-flow.js start): it is asked for with a button, and agreed to on a sheet of its own. */
  async function remade() {
    const x = list.find((y) => y.id === shelf.id), T = tape(); if (!x || !T || busy || run) return;
    const { rememberOf } = await import('./repertoire.js'), it = rememberOf(T, x.name); if (!it || tape() !== T) { note('There is too little of this one to come back to.'); return; }
    // the third time is of the second, but all of them are of the first: they are counted from there
    const id = x.from || x.id; remake({ ...it, from: { id, name: x.first || x.name, nth: 1 + Math.max(1, ...list.filter((y) => y.from === id).map((y) => y.nth || 1)) } });
  }
  /** The kept ones, from the newest (/performances). → is there one to show */
  async function shelfOpen() {
    if (run || !here()) return false;
    const n = await look(); if (!here() || run) return false;
    if (n && !shelf.id) await take(list[0].id); if (!tape()) return false;
    up = true; stand(); draw(); return true;
  }

  function press() { if (!run) { play(0); return; } if (run.saving) return; stage.play(!stage.playing); run.side?.pause(!stage.playing); draw(); }
  const film = (scenes) => ({ title: 'flow', flows: true, again: true, scenes, sounds: [], moves: {}, get seconds() { return scenes.reduce((n, s) => n + lasts(s), 0); } });
  /** From t seconds in. save: and make a video of it. */
  async function play(t = 0, save = false) {
    const T = tape(); if (!T || !stage.able() || !here()) return false;
    const mine = ++loading, asked = now(), i = sceneAt(T, t = Math.max(0, Math.min(T.seconds - 0.5, t))), list = run?.list || T.scenes.map(({ s }) => (sky ? { ...s, eye: null } : { ...s }));
    let kept = null; try { kept = await stage.load(film(list.slice(i, i + 2)), T.moves); } catch (e) { console.warn('[again]', e); }
    if (mine !== loading || !here() || tape() !== T) { kept?.free(); return false; }
    if (!kept) { note('This device cannot draw it.'); return false; }
    if (!run) { if (!guest) { before(); again_.look(); } } sound.start();
    const was = run; was?.side?.stop(); run = { T, list, kept, next: Math.min(list.length, i + 2), busy: false, t, k: -1, struck: 0, home: was ? was.home : room(), moved: !!was?.moved, round: was?.round, saving: null, saveFrom: t, drag: false };
    up = true; kept.open = true; stage.ghost = () => (run ? touchAt(T, run.t) : null);
    if (T.with) mate()?.look(true);
    stage.show(kept, t - T.scenes[i].at + (guest ? (now() - asked) / 1000 : 0), tick); if (save) begin();      // guest: the other one did not wait while this was made ready
    stir = now(); if (!guest) doc.body.classList.add('flowing'); clearInterval(timer); if (!guest) timer = setInterval(watch, 1000); draw(); pump(); return true;
  }
  // The next ones are joined on before they are wanted, as in the flow itself (holo-flow.js pump).
  async function pump() {
    const r = run; if (!r || r.busy) return; r.busy = true;
    try {
      while (run === r && r.next < r.list.length && r.kept.holo.seconds - stage.time < AHEAD) {
        const on = r.list[r.next - 1]; let piece = null;
        try { piece = await stage.load(film([on, r.list[r.next]]), r.T.moves, null, stage.carryOne(r.kept, on)); } catch (e) { console.warn('[again]', e); }
        if (run !== r || stage.film !== r.kept) { piece?.free(); return; }
        const joined = piece && stage.follow(r.kept, piece); if (!joined) { piece?.free(); stop(); note('This device cannot draw the rest of it.'); return; }
        r.kept = joined; r.next += 1;
      }
    } finally { r.busy = false; }
  }
  function tick(v) {
    const r = run; if (!r || v.gone || v.leaving) return;
    const s = r.kept.holo.scenes[v.k]; if (!s) return;
    const t = Math.min(lasts(s), stage.time - stage.from); r.t = r.T.scenes[s.n].at + t;
    const two = r.T.with; if (two && !r.side && r.t >= two.at && r.t < two.at + two.tape.seconds - 1) { r.side = mate(); r.side?.play(two.tape, r.t - two.at); }      // a duet: the other one comes when they came
    stage.musicSeen = !r.saving && (again_.on || sound.quiet);
    if (r.k !== s.n) { again_.scene({ seen: s.seen, sounds: s.sounds, who: guest ? guest.partner() || r.T.name || 'The other' : '' }); r.k = s.n; r.strikes = [...(s.strikes || [])].sort((a, b) => a - b); r.struck = r.strikes.filter((x) => x < t - 0.1).length; pump(); }
    if (r.strikes[r.struck] <= t) { r.struck += 1; strike(); }
    const w = roundAt(r.T, r.t); if (w && w !== r.round) { r.round = w; const to = w.room || (r.moved ? r.home : null); if (to && to !== room()) { r.moved = true; enterRoom(to); } around(w.around); }
    // its last seconds are the ending it had written
    if (r.T.ending && r.t >= r.T.seconds - lastsFor(r.T.ending)) { if (!r.ended) { r.ended = true; sound.finish(r.T.ending); } } else sound.at({ holo: { scenes: { [s.n]: s }, sounds: [] }, k: s.n, t, T: r.t, playing: stage.playing, talking: !r.saving && talking(), music: !r.saving && music() });
    put(r.t / r.T.seconds); const at = clock(r.saving ? r.t - r.saveFrom : r.t); if (!r.drag && ui && ui.time.textContent !== at) ui.time.textContent = at;
    if (r.saving && r.t - r.saveFrom >= VIDEO_MOST) { note('A video is three minutes at the most, so it ends here.'); stop(true); return; }
    if (s.n === r.list.length - 1 && t >= lasts(s) - 0.02) stop(true);
  }
  /** It is over, or they closed it. keep: a video that is being made is finished, and not thrown away. */
  function stop(keep = false) {
    loading += 1; const r = run; if (!r) return; run = null; if (guest) again_.scene({ who: guest.partner() || 'The other' }); else again_.clear(); r.side?.stop(); if (r.T.with) mate()?.look(false); sound.stop(); stage.ghost = null; if (!guest) doc.body.classList.remove('flowing', 'flowing-still');
    if (stage.film === r.kept) stage.leave();
    if (r.round) around(null); if (r.moved && r.home) enterRoom(r.home);
    if (r.saving) filmed(r.saving, keep && r.t - r.saveFrom > 0.5);
    stand(); draw();
  }
  function close() { if (run) { stop(); return; } hide(); }
  function hide() { stop(); up = sure = false; clearInterval(timer); draw(); }

  // ---- the video -------------------------------------------------------------
  function saving() {
    if (run?.saving) { stop(true); return; }
    if (made) { made.hand(); until = now() + STANDS_S * 1000; return; }
    play(run ? run.t : 0, true);
  }
  function begin() {
    const r = run; r.saving = createFilming({ canvas: canvas(), sound: sound.take(true), doc });
    if (!r.saving) { sound.take(false); note('This browser cannot save it as a video.'); return; }
    note('Saving it as a video while it plays. Press “done” to end it where you like. Leave this page open.');
    eachFrame(() => { if (run === r && !doc.hidden) r.saving.drawn('', 0); });
  }
  async function filmed(v, whole) {
    eachFrame(null); if (!whole) { v.cancel(); sound.take(false); note('Stopped, so no video was saved.'); return; }
    const got = await v.done(); sound.take(false); if (!got) { note('The video could not be made this time.'); return; }
    const g = giving(got, 'performance', doc);
    if (g.held) { made = g; if (here()) { up = true; stand(); draw(); } note('Your video is ready. Press “keep it” to save it or send it.'); } else { g.down(); note(`Saved to your downloads: ${g.name}`); }
  }

  function watch() {
    sound.away(doc.hidden);
    if (!here() || (!tape() && !busy)) { hide(); return; }
    if (run) { if (stage.film !== run.kept && !run.busy) { stop(); hide(); return; } doc.body.classList.toggle('flowing-still', stage.playing && now() - stir > STILL_MS); return; }
    if (now() > until) hide();
  }
  const stirred = () => { stir = now(); if (run) doc.body.classList.remove('flowing-still'); };
  for (const type of ['pointermove', 'pointerdown', 'keydown']) doc.addEventListener?.(type, stirred, { passive: true, capture: true });
  doc.addEventListener?.('visibilitychange', () => { if (run) { sound.away(doc.hidden); run.saving?.pause(doc.hidden); } });

  return { offer, play, open: shelfOpen, stop: () => stop(), hide, get on() { return !!run; }, get has() { return !!tape(); }, get time() { return run ? run.t : 0; } };
}
