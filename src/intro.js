// THE INTRO, FOR A SIGNED-IN ARRIVAL. Colin, 1 Dec 2026: "can we create a really smooth unimat y3k intro logo for
// signed in users? getting a lil bored of seeing the glitch screen -- time for something satisfying. feel free to
// incorporate whatever you want, ultimate visual aesthetics being the goal. just remember we're silver, and if we go
// colors, we go the whole spectrum. and when you log in, i notice there's a moment where the glyphs load in but without
// their unimat, and kode is loaded late -- after all the other glyphs are rendered. (try) to replace all of that with
// the transition screen. don't display the screen until unimat glyphs are ready to be displayed".
//
// What it replaces (main.js enterApp.now): the orb's greeting flare (excited, speaking, at full level: a white burst
// over the whole room), the rails' own svgs standing in while their bakes landed, and kode's laptop arriving a second
// after everything else (it waited on the flare's second, then the presence, then /api/health).
//
// ONE MOVEMENT, FROM BLACK. The room is made under the black first (the presence, its home, kode's answer), so the
// main thread is quiet when the metal moves. Then a drop of the house's silver falls and pours the y3k mark
// (src/y3k-mark.png, beside this file: the tab's own icon.png cropped to its letters with a tenth of their height
// for margin, 279x531, its alpha the liquid's source) out of itself; the whole spectrum blooms behind it as a
// slow ring of light; a shine crosses the metal once it settles. When the room is whole the mark goes into the orb's
// heart, the ring opens out from there, and the black thins away: the first thing seen of the room is the room, every
// glyph in the liquid, the laptop with them, the orb at rest.
//
// IT IS THE GATE. The black opens when (1) the mark has been seen (min, from its pour), (2) every promise handed to
// until() has settled, and then (3) every glyph on screen has drawn itself in the liquid (poured: whenPoured in
// mercury-buttons.js) and the fonts are in. (4) A ceiling, counted only while the page can be seen, opens it whatever
// is still owed: a slow GPU or a server that never answers never holds anyone on black. Less motion (the OS, Settings,
// the Smooth tier: data-motion="less") keeps the gate and drops the movement: the mark is simply there, then the black
// fades.

// src/y3k-mark.png's own width / height (test/intro.test.mjs reads the file's header against this)
export const MARK_ASPECT = 279 / 531;

// ms. in: the black rising over the card it replaces (not from black). room: how long the mark waits for the room to
// be made under it before it goes anyway. quiet: then how long it waits for the frames to come on time again (making
// the room is the page's busiest half-second, and the metal must not stutter). bake: how long the black waits for the
// mark's own bake before showing its picture instead. form: the mark condensing (then the liquid's own 420 ms settle).
// shine: from the form, when one slow highlight sets off across the metal; sweep: how long it takes to cross. min:
// from the form, the mark held (the highlight across it before it goes). ceiling: from the start, visible time only.
// out: the hand-over.
export const TIMES = Object.freeze({ in: 320, room: 1500, quiet: 900, bake: 1800, form: 800, shine: 700, sweep: 1250,
  min: 1950, minLess: 450, ceiling: 6500, out: 950, outLess: 450 });

// THE SIZES, from the window's short side. The mark's height (its picture's, letters and margin; the letters are 83%
// of it): 40% of it, never smaller than a phone can hold or larger than a desk needs. On a screen of 1x pixels, 29%:
// the liquid's atlas is about the screen's height and holds the mark's canvas (1.7x the mark, square) at 2x only up
// to there, and at 1x its finest highlights alias into dotted lines (Retina screens draw it at their own pixels, any
// size). The ring is the stylesheet's own (47vmin across, never closer to the letters than at 1.23x the mark), so it
// is the same size in the first paint, before this has run.
export const markSize = (w, h, dense = true) => {
  const short = Math.min(Number(w) || 1280, Number(h) || 800);
  return Math.round(dense ? Math.max(170, Math.min(440, short * 0.4)) : Math.max(150, Math.min(440, short * 0.29)));
};

export function createIntro({ el, pour = null, poured = () => Promise.resolve(true), orb = () => null,
  doc = globalThis.document, win = globalThis.window, clock = () => performance.now(), T = TIMES } = {}) {
  const host = el ? el.querySelector('.intro-mark') : null;
  const img = host ? host.querySelector('img') : null;
  let handle = null, run = null;
  const cls = () => doc.body.classList;
  const less = () => doc.documentElement?.dataset?.motion === 'less';
  const sleep = (ms) => new Promise((r) => win.setTimeout(r, ms));

  // THE MARK, MOUNTED AHEAD: main.js prepares it at boot on a browser someone has signed in on, so its bake runs while
  // the door asks who this is; otherwise play() mounts it. It draws only from the moment it forms (visibleWhen).
  function prepare() {
    if (handle || !host || !img || !pour) return handle;
    // on a screen of 1x pixels it is drawn at 2x, and smaller (markSize: the atlas); a Retina screen draws it at its own
    const dense = (win.devicePixelRatio || 1) >= 2;
    const size = markSize(win.innerWidth, win.innerHeight, dense);
    el.style.setProperty('--intro-h', size + 'px');
    handle = pour(host, {
      imageEl: img, aspect: MARK_ASPECT, size, thicken: 1.5,
      // CHROME, at the metal end of the unimat axis (material 0.2 of the house's 0.6: the glass in it greyed a mark
      // this size to plastic), on a dark floor, in a ROUND profile about a stroke's half-width deep (a polished tube,
      // where the glyphs' deep dome left a crease down every letter), with a fine rim; the liquid still flows, slowly
      material: 0.2, envFloor: 0.03, band: 1, round: 0.1, bevel: 1.5, rim: 0.035, flowSpeed: 0.3, viscosity: 2,
      // drawn ~4x larger than any glyph: its canvas is ~1000 px tall, so its bake is that tall too, and precise (floats,
      // smoothed: mercury-buttons.js encodeSDF), where the glyphs' 8-bit 512 faceted and banded every stroke; on a
      // Retina screen it draws at the screen's own pixels (ss 2 there would make a canvas twice the bake again); one
      // size for every window, so a device bakes it once
      ss: dense ? 1 : 2, bakeH: 1024,
      interactive: false, seed: 30.3,
      // drawn only from the moment it forms (intro-lit): a frame drawn earlier, unseen, would show for a frame
      visibleWhen: () => cls().contains('intro-lit'),
    }) || null;
    return handle;
  }

  // Counted only while the page can be seen: a tab opened behind another keeps its intro for when it is looked at.
  function visibleTime(ms) {
    return new Promise((res) => {
      let left = ms, last = clock();
      const tick = () => {
        const t = clock();
        if (doc.visibilityState !== 'hidden') left -= t - last;
        last = t;
        if (left <= 0) res('ceiling'); else win.setTimeout(tick, Math.min(250, left));
      };
      win.setTimeout(tick, Math.min(250, left));
    });
  }

  // THE THREAD QUIET AGAIN: n frames in a row arriving under `ms` apart (any display rate from 40 Hz up), or the cap.
  const quiet = (cap, n = 6, ms = 26) => new Promise((res) => {
    const raf = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
    if (!raf) return res(false);
    const end = clock() + cap;
    let last = 0, inRow = 0;
    const tick = (t) => {
      inRow = last && t - last < ms ? inRow + 1 : 0;
      last = t;
      if (inRow >= n) return res(true);
      if (clock() > end) return res(false);
      raf(tick);
    };
    raf(tick);
  });

  // Once per page: a second call (the door, then enterApp.now) hands back the one already playing.
  function play({ fromBlack = false } = {}) {
    if (run) return run.api;
    if (dismissing) { win.clearTimeout(dismissing); dismissing = 0; }
    if (el) el.hidden = false;
    prepare();
    const t0 = clock();
    const b = cls();
    b.add('intro');
    if (!fromBlack) b.add('intro-in');
    // the black is whole: from the curtain at once, over a card once it has risen. Nothing of the room may change
    // before this (main.js holds the room behind it).
    const black = fromBlack ? Promise.resolve() : sleep(T.in);
    const waits = [];
    // every promise handed over so far, and any handed over while those were awaited
    const settled = async () => {
      for (let n = 0; n < waits.length;) { const k = waits.length; await Promise.all(waits.slice(n, k)); n = k; }
    };
    const ceiling = visibleTime(T.ceiling);
    const capped = (p) => Promise.race([p, ceiling]);
    // what happened, for the probes and the smokes (window.__intro, main.js): ms from the start
    const report = { why: null, room: null, quiet: null, pour: null, open: null, plain: false };
    let open;
    const opened = new Promise((r) => { open = r; });
    const api = {
      until(p) { waits.push(Promise.resolve(p).then(() => {}, () => {})); return api; },
      black,
      opened,
      report,
    };
    run = { api };
    (async () => {
      // a task's turn first, so whatever the caller hands over as it goes in (until) is waited on
      await Promise.all([black, sleep(0)]);
      await capped(Promise.race([settled(), sleep(T.room)]));
      report.room = Math.round(clock() - t0);
      const ok = handle ? await capped(Promise.race([handle.baked(), sleep(T.bake).then(() => false)])) : false;
      const still = less();
      if (ok === true && handle && !still) {
        report.quiet = (await capped(quiet(T.quiet))) === true;
        (handle.form ? handle.form({ ms: T.form }) : handle.pour());
        win.setTimeout(() => { handle?.shine?.({ ms: T.sweep }); }, T.shine);
      } else if (ok !== true || !handle) {
        // the picture stands in: the liquid lets go, so a bake landing late (or failed, and fallen back to the plain
        // plus every raster glyph falls back to) never draws over it
        handle?.destroy?.();
        handle = null;
        b.add('intro-plain');
        report.plain = true;
      }
      b.add('intro-lit');
      report.pour = Math.round(clock() - t0);
      report.why = await Promise.race([ceiling, (async () => {
        await sleep(still ? T.minLess : T.min);
        await settled();
        await poured();
        await doc.fonts?.ready;
        return 'ready';
      })()]);
      // THE HAND-OVER: into the orb's heart, where the orb is (body.orbPx); with less motion, a fade where it stands
      const o = still ? null : orb();
      if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) {
        el?.style.setProperty('--intro-dx', Math.round(o.x - (win.innerWidth || 0) / 2) + 'px');
        el?.style.setProperty('--intro-dy', Math.round(o.y - (win.innerHeight || 0) / 2) + 'px');
      }
      b.add('intro-out');
      report.open = Math.round(clock() - t0);
      open(report);
      await sleep(still ? T.outLess : T.out);
      // gone for the page's life: out of the layout first, so the classes coming off cannot bring its black back
      if (el) el.hidden = true;
      b.remove('intro', 'intro-in', 'intro-lit', 'intro-plain', 'intro-out');
      handle?.destroy?.();
      handle = null;
    })().catch((err) => {
      // nothing here may leave anyone on black
      console.warn('[intro]', err);
      if (el) el.hidden = true;
      handle?.destroy?.();
      handle = null;
      b.remove('intro', 'intro-in', 'intro-lit', 'intro-plain', 'intro-out');
      report.why = report.why || 'error';
      open(report);
    });
    return api;
  }

  // NOT AN INTRO AFTER ALL (a guest at the door, or an account the terms card stops first): the ring the first paint
  // showed (html[data-been]) fades with the curtain, and then the whole thing leaves the layout and its mark lets go of
  // the liquid, so neither costs anything for the rest of the visit. play() brings both back.
  let dismissing = 0;
  function dismiss() {
    if (run || dismissing || !el) return;
    dismissing = win.setTimeout(() => {
      dismissing = 0;
      if (run) return;
      el.hidden = true;
      handle?.destroy?.();
      handle = null;
    }, 700);
  }

  return { prepare, play, dismiss, get playing() { return !!run; } };
}
