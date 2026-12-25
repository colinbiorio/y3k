// Mounts the liquid mercury SDF system (mercury-buttons.js) onto every app
// button. Each button becomes its own body of liquid with its own particle
// physics: the cursor slices INTO the metal (and it heals), a click clumps,
// pops into droplets, and reforms. Presets cover the shapes the shader knows
// analytically; everything else rides the raster→SDF pipeline from the very
// svg/img glyph already inside the button (which the CSS then hides).
import { mount, renderNow } from './mercury-buttons.js';
// The graphics tier's handle on the liquid, re-exported so main.js can wire
// every mercury concern from this one module.
export { setMercuryQuality } from './mercury-buttons.js';

// Frosted glass needs grain — a pure blur reads as a smudge, not as glass.
// One tileable noise sheet, published as --frost-grain for every frosted
// surface to share (menu screen, sheets, mind windows, the budget panel).

// A TILEABLE VALUE-NOISE OCTAVE. The lattice wraps with a modulo, so the sheet
// still tiles seamlessly however many octaves are stacked on it — which is the
// whole reason this is hand-rolled rather than an feTurbulence: turbulence does
// not tile, and a background-repeat of something that does not tile shows its
// seam across a 940px pane.
function octave(N, period, seed) {
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = Math.random();
  const smooth = (t) => t * t * (3 - 2 * t);
  const at = (x, y) => g[((y % period) + period) % period * period + ((x % period) + period) % period];
  const out = new Float32Array(N * N);
  const s = period / N;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const fx = x * s, fy = y * s;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = smooth(fx - x0), ty = smooth(fy - y0);
      const a = at(x0, y0), b = at(x0 + 1, y0), c2 = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      out[y * N + x] = (a + (b - a) * tx) + ((c2 + (d - c2) * tx) - (a + (b - a) * tx)) * ty;
    }
  }
  return out;
}

// Frosted glass needs grain — a pure blur reads as a smudge, not as glass.
// One tileable noise sheet, published as --frost-grain for every frosted
// surface to share (menu screen, sheets, mind windows, the budget panel).
//
// IT IS NOT PURE WHITE NOISE ANY MORE. Per-pixel random has no low-frequency
// structure, and the comment that used to sit here treated that as the feature —
// it cannot blotch. True, and it is also why it read as even sandpaper rather
// than as glass: real frosting is UNEVEN, patchy at a scale you can see, and
// none of that survives if every pixel is independent. So a few octaves of
// tileable value noise now ride under the white noise, giving it clumps at
// roughly 1/8 and 1/16 of the tile alongside the per-pixel sparkle. The white
// noise stays: it is what keeps the surface from looking painted.
//
// PUBLISHED AS A blob: URL, NOT A data: URL. The PNG used to be base64'd into
// the custom property itself — per-pixel noise barely compresses, so that is
// hundreds of KB of text in a :root property that ~26 rules substitute, and
// every body-class toggle restyles the document through it. canvas.toBlob also
// encodes off the main thread where the browser can. Until it lands the
// property is simply unset, and every rule reads var(--frost-grain, none): the
// grain arrives a few ms after first paint rather than blocking it.
function frostGrain(prop, N = 128, alpha = 26) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  // ⚠ THE FIRST VERSION OF THIS WAS FAR TOO COARSE. Periods of 8 and 16 over a
  // 128px tile put the structure at 16px and 8px features, and a 128px tile
  // REPEATS — so the same blobs recurred every 128px across a whole pane and
  // read as blotching, not as frost. Blown up, in Colin's words, and worse than
  // the even sandpaper it replaced.
  //   The fix is scale, not amount: periods of 32 and 64 put the features at
  // 4px and 2px, fine enough to read as texture rather than as pattern, and the
  // amplitudes come down so the sparkle stays the loudest thing in the mix. The
  // alpha modulation follows the same retreat — a tenth of a wobble, not half.
  const lo = octave(N, 32, 1);     // unevenness at ~4px
  const mid = octave(N, 64, 2);    // and a finer grade over it at ~2px
  for (let i = 0; i < N * N; i++) {
    // centred on mid-grey so it overlay-blends both ways, as before
    const structure = (lo[i] - 0.5) * 16 + (mid[i] - 0.5) * 12;
    const sparkle = (Math.random() - 0.5) * 68;
    const v = Math.max(0, Math.min(255, 155 + structure + sparkle));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = Math.max(0, Math.min(255, alpha * (0.90 + lo[i] * 0.20)));
  }
  g.putImageData(img, 0, 0);
  const root = document.documentElement.style;
  if (!c.toBlob || typeof URL === 'undefined' || !URL.createObjectURL) {
    root.setProperty(prop, `url(${c.toDataURL('image/png')})`);
    return;
  }
  c.toBlob((blob) => {
    if (blob) root.setProperty(prop, `url(${URL.createObjectURL(blob)})`);
    else root.setProperty(prop, `url(${c.toDataURL('image/png')})`);
  }, 'image/png');
}

// ===========================================================================
// AUTOMATIC LIQUID BORDERS
// ---------------------------------------------------------------------------
// Nothing in the app "draws a line" any more: anything that would carry a
// border gets a real shader ring that flows, blobs toward the cursor, and
// takes the blade. New nodes (feed cards, search results, settings rows)
// are ringed as they appear — the observer below keeps it uniform without
// anyone having to remember.
// ===========================================================================
const RINGED = new WeakMap();      // element → mount handle (no double rings)
const LIVE = new Set();            // the keys of every ring alive right now
let ringSeq = 0;
const RING_CAP = 120;              // sanity bound; the viewport cull does the rest.
                                   // A full feed is FEED_PAGE (50) cards and the
                                   // always-mounted chrome is ~30, so 80 ran out
                                   // mid-feed and the cards past it fell back to
                                   // a dark CSS hairline — visibly unlike their
                                   // neighbours, which is what gave the AI posts
                                   // a darker edge than y3klay's.

// Box surfaces: ring the element itself.
const RING_BOX = [
  ['.post-card', 4], ['.presence-card', 4], ['#cam-popup', 4],   // .mind-win is mounted below, with the chat bar's recipe
  ['.pfp-wrap', 4],                 // profile pictures: a circular liquid rim
  ['.login-field', 3], ['.seg', 3], ['.usage', 3], ['.compose-post', 3], ['.oauth-btn', 3],
  ['.compose-photo', 3], ['.tend-btn', 3], ['.follow-btn', 3], ['.add-plus', 3],
  ['.round', 3], ['.create-go', 3], ['.mood-tag', 3], ['.usage-card', 4],
  ['.ai-out', 3],   // the presence's own words, framed in mercury
  ['.ident-card', 4],  // choosing who speaks: each option wears the border by default
  ['.chess-card', 4], ['.chess-board', 4],  // the seat and the board itself
  ['.invite-card', 3],  // an invitation from the presence wears the metal too
  ['.ask-brief', 3],   // what the ai will do, framed like any other box
  // EVERY TEXT FIELD. A class rather than another id in the list below: the
  // rule is that all of them wear this, so the border has to arrive with the
  // markup instead of with someone remembering to add a selector here.
  ['.field', 3],

];
// Form controls can't host a canvas (replaced elements) — ring them from the
// parent, anchored over the control.
const RING_INPUT = [
  ['#home-search', 3], ['#compose-text', 3], ['.comment-form input', 3], ['#chess-say-in', 3],
  ['#settings select', 3], ['.create-sheet select', 3],
];

function ring(host, opts) {
  const key = opts.trackTarget || host;
  if (RINGED.has(key)) return false;
  // At the cap, reap first: a ring whose element has quietly left the document
  // is not a ring anyone can see.
  if (LIVE.size >= RING_CAP) { reapRings(); if (LIVE.size >= RING_CAP) return false; }
  // Thin rings need STIFF liquid: when the warp is as wide as the ring, it
  // tears the border into dashes (the same failure the chat ring had).
  // Borders hold STILL: the flowing belongs to the buttons and marks. A
  // border that ripples pulls the eye away from the thing it frames.
  const h = mount(host, {
    shape: 'frame', track: true, interactive: false, viscosity: 3.6, still: true,
    seed: (ringSeq++ * 13.7) % 100, ...opts,
  });
  if (!h) return false;
  RINGED.set(key, h); LIVE.add(key);
  // the class silences the CSS hairline — on BOTH the tracked control and
  // its host: an input's ring is keyed to the input, but the ::after
  // hairline lives on its PARENT, which kept drawing under the liquid (the
  // double line around the search bar and every field)
  if (key.classList) key.classList.add('liquid-ringed');
  if (host.classList) host.classList.add('liquid-ringed');
  return true;
}
// THE SAME LIQUID, FOR A SCREEN BUILT LATER. kode's toolbar is made when the
// room opens, long after mountAppMercury ran, and nothing inside .code-root is
// ever ringed on its own (SKIP_WITHIN): it asks for its thin ring here, by
// name (window.Y3K.liquid, main.js), and gives it back when the room closes.
export const liquid = {
  ring: (host, opts) => ring(host, opts),
  unring: (key) => unring(key),
  // A GLYPH POURED FOR IT TOO (kode in unimat, 30 Nov 2026: its chat bar's mark, clip, microphone and send, its modes,
  // its personality): the very mount the rails' and the chat bar's own glyphs are poured by. The handle comes back,
  // and the room lets it go when it is done with it (code-view.js pourIn); null where there is no WebGL2.
  pour: (el, cfg) => mount(el, cfg),
};
function unring(key) {
  const h = RINGED.get(key);
  if (h) { h.destroy(); RINGED.delete(key); }
  LIVE.delete(key);
}
// THE LIVE SET, not a tally and not a recount. ringCount used to be
// incremented on mount and decremented when the observer saw a ringed node
// removed, and the two did not stay in step: the feed rebuilds every card on
// each render, so the tally climbed with each visit, passed RING_CAP, and
// nothing could ever ring again — measured live at 34 rings actually alive
// while the budget believed it was full (the later feed cards left with a dark
// CSS hairline, which is why it looked like AI posts specifically). The fix
// that followed recounted from the DOM on every sweep, a querySelectorAll over
// the whole document each time. The set is exact instead: a ring is in it
// while its element is, and anything the observer ever misses is reaped here
// — an isConnected check per live ring, no document query at all.
function reapRings() {
  for (const key of LIVE) if (!key.isConnected) unring(key);
}

// The element itself (when it matches) and every match beneath it. A sweep is
// handed the SUBTREE that was added, and the subtree's root is often the very
// card that needs the ring.
function each(root, sel, fn) {
  if (root !== document && root.matches && root.matches(sel)) fn(root);
  for (const el of root.querySelectorAll(sel)) fn(el);
}

// → how many rings it mounted (the sweep draws only when that is > 0).
function ringAll(root = document) {
  let made = 0;
  // Seeds are DETERMINISTIC — selector plus position, not a running counter.
  // Screens rebuild their DOM on interaction, and a counter seed gave every
  // rebuilt card a fresh liquid pattern: the border visibly changed texture
  // on every like, keystroke and move. Same card, same seed, same metal —
  // a rebuild is now indistinguishable from stillness.
  //   "Position" is the element's place among ALL of the document's matches,
  // as it always was. A subtree sweep only knows its own subtree, so the
  // document order is looked up — once per selector per sweep, and only for a
  // selector that is actually about to mount something, so a sweep that finds
  // nothing new (almost all of them) asks the document nothing.
  const order = new Map();
  const at = (sel, el) => {
    let m = order.get(sel);
    if (!m) {
      m = new Map();
      let i = 0;
      for (const x of document.querySelectorAll(sel)) m.set(x, i++);
      order.set(sel, m);
    }
    return m.get(el) || 0;
  };
  let selIdx = 0;
  for (const [sel, framePx] of RING_BOX) {
    const s = ++selIdx;
    each(root, sel, (el) => {
      if (RINGED.has(el)) return;
      if (ring(el, { framePx, seed: (s * 31.7 + at(sel, el) * 13.7) % 100 })) made++;
    });
  }
  for (const [sel, framePx] of RING_INPUT) {
    const s = ++selIdx;
    each(root, sel, (el) => {
      if (!el.parentElement || RINGED.has(el)) return;
      if (ring(el.parentElement, { trackTarget: el, framePx, seed: (s * 31.7 + at(sel, el) * 13.7) % 100 })) made++;
    });
  }
  // Dividers become liquid too: a hairline element the 'line' shape tracks.
  each(root, '.sec, .sheet-head', (el) => {
    if (el.querySelector(':scope > .liq-div')) return;
    const d = document.createElement('i');
    d.className = 'liq-div';
    el.appendChild(d);
    if (ring(el, { trackTarget: d, shape: 'line', framePx: 3 })) made++;
  });
  return made;
}

// Subtrees that never carry a ring and churn constantly: the conversation
// (history.js rebuilds a reply's word spans on every streamed chunk) and the
// Code pane (code-view.js replaces items on every animation frame). Mutations
// inside them were each waking a full sweep.
const SKIP_WITHIN = '.code-root, #chat-history';
// ...and nodes this system adds itself: its own canvases and divider hairlines.
// Mounting a ring appended one, which woke yet another sweep. The two roots
// above are skipped as nodes too, not swept once on arrival: a ring that came
// with the first render and vanished on the next re-render would be a glitch
// of its own — nothing in them wears the metal, consistently.
const SKIP_SELF = 'canvas.mercury-blob, i.liq-div, ' + SKIP_WITHIN;

// Keep it uniform as the app builds screens.
function watchForBorders() {
  let queued = false;
  const added = new Set();   // element subtrees added since the last sweep
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      // Churn inside the conversation or the Code pane neither adds a ring nor
      // takes one away (nothing inside them is ever ringed, see SKIP_SELF), so
      // it is not even looked at: the code view replacing its items every
      // frame used to cost a subtree query per removed item, per frame.
      const t = r.target;
      if (t.nodeType === 1 && t.closest(SKIP_WITHIN)) continue;
      for (const n of r.removedNodes) {
        if (n.nodeType !== 1) continue;
        if (RINGED.has(n)) {
          unring(n);
          // A divider's hairline is a CHILD of its section: a section whose
          // contents were rewritten loses it without the section itself being
          // added anywhere. The whole-document sweep used to put it back; this
          // keeps that case.
          if (n.localName === 'i' && n.classList.contains('liq-div') && r.target.nodeType === 1) added.add(r.target);
        }
        if (n.firstElementChild) for (const el of n.querySelectorAll('.liquid-ringed')) if (RINGED.has(el)) unring(el);
      }
      // TEXT DOES NOT NEED RINGING. The world screen rewrites labels every
      // frame (positions, distances, the status line), and every one of those
      // was waking a full sweep: ~1,460 in 26 seconds, each running a dozen
      // querySelectorAll passes over the document. Only an ELEMENT can ever
      // need a border, so only an element is worth waking for — and only its
      // own subtree is worth searching: the sweep used to run ~32
      // querySelectorAll passes over the WHOLE document for any insertion
      // anywhere, streamed words and code-view items included.
      for (const n of r.addedNodes) {
        if (n.nodeType === 1 && !n.matches(SKIP_SELF)) added.add(n);
      }
    }
    if (!added.size) return;
    if (queued) return;
    queued = true;                       // one sweep per frame, not per node
    // The latch MUST be released by something that runs in a hidden tab.
    // requestAnimationFrame does not: background the page (or let the OS
    // throttle it) while a mutation is in flight and the callback never fires,
    // so `queued` stays true forever and no element added from that moment on
    // can ever be given a rim again. That is a permanent, silent failure — new
    // feed cards simply arrive bare and fall back to a dark CSS hairline, which
    // is exactly what it looks like from the outside: borders that are correct
    // on some posts and wrong on others for no visible reason.
    // A timer is throttled but never stopped, so it always frees the latch.
    // Whichever fires first does the sweep; the other finds the latch open and
    // does nothing.
    // ringAll mounts any new rings; renderNow draws them in the SAME frame,
    // before this frame paints — a rebuilt card never shows a blank border.
    // Only when something was actually mounted: a draw pass for nothing is
    // still a pass.
    requestAnimationFrame(sweep);
    setTimeout(sweep, 250);
  });
  const sweep = () => {
    if (!queued) return;
    queued = false;
    reapRings();
    let made = 0;
    for (const n of added) {
      if (!n.isConnected) continue;
      // a subtree inside another one being swept is already covered by it
      let covered = false;
      for (let p = n.parentElement; p; p = p.parentElement) if (added.has(p)) { covered = true; break; }
      if (!covered) made += ringAll(n);
    }
    added.clear();
    if (made) renderNow();
  };
  mo.observe(document.body, { childList: true, subtree: true });
}

// Pours what is thinking under the house's name (model-mark.js): set once the
// metal is up, null when it never comes (main.js leaves the plain sources).
export let pourModelMark = null;
// The maker's mark turns while a reply is on its way (main.js runReply).
export let thinkModelMark = () => {};

export function mountAppMercury() {
  frostGrain('--frost-grain');
  // A second, stronger grain for LARGE panes. The one above is tuned for chips
  // and cards, where alpha 26 is exactly right; stretched over a 940px sheet it
  // disappears and the surface reads as a plain gradient. This is the same
  // per-pixel white noise — which matters, because per-pixel noise has NO
  // low-frequency structure and therefore cannot blotch. An SVG feTurbulence
  // grain was tried here first and did blotch: its extra octaves are large-scale
  // by definition, and a repeating tile of them shows its own period as soft
  // squares across a big flat surface. A wider tile also pushes the repeat past
  // where the eye picks it up.
  frostGrain('--frost-grain-xl', 256, 60);
  // The liquid sizes itself in JS, which no media query can reach — so the
  // breakpoint has to live here too, or a phone gets desktop-sized marks
  // sitting on top of each other.
  const narrow = window.innerWidth < 560;
  // S is the DESIGN size now, not the final one. It used to fold the phone's
  // 0.72 step in here, which would double-apply against the continuous scale
  // below; uiScale() reapplies exactly that 0.72 at phone widths instead.
  const S = (n) => n;
  // Touch devices get the cheaper treatment throughout (see mercury-buttons).
  const coarse = matchMedia('(pointer: coarse)').matches || matchMedia('(hover: none)').matches;
  // .chat-menu hides by OPACITY, not display — it keeps a real layout box, so
  // its glyphs would render liquid nobody could see whenever the chat is faded
  // out (a panel open, the door still gated, a memory being viewed). Gated on
  // every device. It was touch only, on the theory that a desktop could afford
  // it, but that left four ss-2 glyphs flowing behind every panel and all of
  // y3kode, and waking to full rate whenever the pointer crossed the bottom
  // bar's middle, for nobody. The gate is exact on a desktop too: #chat is
  // never shown there outside in-home (a room drops in-home but sets
  // .viewing, which hides #chat as well).
  //
  // This gate used to be "#chat.open or body.chat-typing", from the era when
  // the row was a pill that opened on hover or tap. The row is the bottom bar's
  // own contents now — it is simply there — and #chat.open is never set on a
  // phone, so the mind, the dancer, the camera and the mic were four empty
  // 44px boxes on every touch screen: the text box floated alone in a bar too
  // wide for it. The gate now mirrors the stylesheet's own rules for when
  // #chat is visible (body.gated / .viewing / .panel-open hide it; .in-chess
  // and .in-world keep it through a panel; .in-life too, 2026-10-25: the life
  // is the whole screen like the world, and the chat bar talks to it; and
  // .in-twenty, the same day: the chat bar is how twenty questions is played).
  //
  // THE FALSE EDGE IS HELD FOR THE FADE. The classes flip in one frame; #chat
  // goes over 0.4s (its own transition). Clearing the glyph canvases on the
  // class alone empties the four marks while the bar is still fully opaque —
  // the box's dark field and its placeholder fade on the CSS clock and the
  // liquid pops out ahead of them. The TRUE edge stays instant: the canvases
  // are children of #chat and simply fade in with it.
  let hideAt = 0;
  const chatShown = () => {
    const b = document.body.classList;
    const shown = b.contains('in-home') && !b.contains('gated') && !b.contains('viewing')
      && (!b.contains('panel-open') || b.contains('in-chess') || b.contains('in-twenty') || b.contains('in-world') || b.contains('in-life')
        // y3kode's composer lives in the chat bar now (2026-10-29): it is there
        // whatever the bottom bar does, as everywhere else on the site
        || b.contains('in-code'));
    if (shown) { hideAt = 0; return true; }
    if (!hideAt) hideAt = performance.now() + 420;   // 0.4s + a frame of slack
    return performance.now() < hideAt;
  };
  const whenChat = chatShown;
  const $ = (id) => document.getElementById(id);
  const svgOf = (el) => (el ? el.querySelector('svg') : null);
  const plans = [
    ['nav-settings', (el) => ({ svgEl: svgOf(el), size: S(70) })],   // matches the rail's other glyphs
    ['nav-profile', () => ({ shape: 'blobs', size: S(94) })],
    ['nav-feed', () => ({ shape: 'bars', size: S(70) })],
    // One size for the whole rail — a featured-size post read as misalignment
    // once go-live and games flanked it. (The count that used to be quoted here
    // was wrong before it went stale: there were ten, not nine, and nav-profile
    // below is S(103) rather than the one size the line claimed.)
    ['nav-post', () => ({ shape: 'plus', size: S(70) })],
    ['nav-live', () => ({ shape: 'broadcast', size: S(70) })],
    ['nav-games', (el) => ({ svgEl: svgOf(el), size: S(70) })],
    ['nav-world', (el) => ({ svgEl: svgOf(el), size: S(70) })],
    ['nav-search', (el) => ({ svgEl: svgOf(el), size: S(70), thicken: 1.35 })],
    ['nav-notices', (el) => ({ svgEl: svgOf(el), size: S(70), thicken: 1.35 })],   // the bell (src/notices.js)
    ['nav-orb', () => ({ shape: 'ring', size: S(70) })],
    ['nav-collapse', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    ['nav-collapse-right', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    ['nav-collapse-top', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    ['nav-collapse-bottom', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    // The conversation's two fold dashes. A MOUNT, not just the svg: .mercury
    // hides its own source on the assumption a canvas has taken over, so an
    // unmounted one renders at 0x0 and is simply not there.
    ['chat-fold-y3k', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    ['chat-fold-you', (el) => ({ svgEl: svgOf(el), size: S(26), viscosity: 2.2 })],
    // The composer's add-media plus. It has to be a real mount, not just the
    // SVG: `.mercury` hides its own source svg on the assumption a canvas has
    // taken over, so an unmounted one renders at 0x0 and simply is not there.
    ['media-plus', (el) => ({ svgEl: svgOf(el), size: 34 })],
    // Back arrows and closes. These were a character in a font and an inline
    // svg, which put the two most-clicked controls on every sheet outside the
    // material the rest of the app is made of.
    ['compose-back', (el) => ({ svgEl: svgOf(el), size: 21, viscosity: 2.2 })],
    ['compose-close', (el) => ({ svgEl: svgOf(el), size: 19, viscosity: 2.2 })],
    ['pedit-close', (el) => ({ svgEl: svgOf(el), size: 19, viscosity: 2.2 })],
    ['settings-close', (el) => ({ svgEl: svgOf(el), size: 19, viscosity: 2.2 })],
    ['media-clear', (el) => ({ svgEl: svgOf(el), size: 16, viscosity: 2.2 })],
    // stiffer liquid on the small-featured glyphs: the camera wedge melts past
    // recognition at full waviness
    ['broadcast', (el) => ({ svgEl: el.querySelector('.bc-camera'), size: S(70), viscosity: 1.7 })],

    // trans 0.6: set when a blur(16px) conic RAINBOW sat at opacity 0.85
    // directly behind this row while awake (retired for the red dots; the
    // alpha stays so the row looks as it did). These three are the
    // only glyphs with a saturated backdrop, so their alpha budget is capped.
    ['chat-voice', (el) => ({ svgEl: svgOf(el), size: S(44), trans: 0.6, visibleWhen: whenChat })],
    ['chat-camera', (el) => ({ svgEl: svgOf(el), size: S(44), trans: 0.6, visibleWhen: whenChat })],

    // imageEl, not svgEl: the dancer is a drawing now. thicken gives its thin
    // strokes body the way the wordmark's do, or they bake to scribble.
    ['chat-dance', (el) => ({ imageEl: el.querySelector('img'), aspect: 266 / 328,
      thicken: 1.5, size: S(44), trans: 0.6, visibleWhen: whenChat })],
    // RETIRED: the on-air ring (#rec-dot). Each mode has its own red dot now,
    // in CSS. The entry stays because a glyph's liquid seed is its place in
    // this list, and removing it would re-seed every glyph after it.
    ['rec-dot', () => ({})],
    // aspect-aware, so `size` is the mark's HEIGHT: 98 tall × 1.7 aspect = a
    // ~167px-wide mark
    // On a phone the mark lives in the band between the wordmark and the orb,
    // which is only ~125px tall — so it is sized to that band, not scaled from
    // the desktop figure.
    // ss: 2, not 1.8. These four delicate marks DO want extra sampling, but the
  // ratio has to be a whole number or the browser resamples them fractionally
  // on the way to the screen and the beat pattern shows up as stair-stepping —
  // worse than not oversampling at all. 2 downsamples as a clean box filter.
  ['brain-toggle', (el) => ({ imageEl: el.querySelector('img'), size: narrow ? 27 : 38, aspect: 582 / 484, viscosity: 1.8, thicken: 1.5, rim: 0.03, ss: 2, fullBake: true, visibleWhen: whenChat })],
  // APPENDED, not inserted beside the other rail glyphs. The seed is (i+1)*7.31
  // off this array's index (see the mount loop below), so putting a new entry in
  // the middle would re-texture every glyph after it — each one keeps its own
  // pattern only as long as its index does. DOM order sets where it sits on the
  // rail; this array's order sets nothing but the seed.
  ['nav-frequencies', (el) => ({ svgEl: svgOf(el), size: S(70) })],   // the horn (9 Nov 2026)
  ['nav-mine', (el) => ({ svgEl: svgOf(el), size: S(70) })],   // matches the rail's other glyphs
  // Appended for the same reason as the mine: every seed above keeps its index.
  ['nav-code', (el) => ({ svgEl: svgOf(el), size: S(70) })],
  ];
  // A FOLDED RAIL DRAWS NOTHING. Folding hides a rail's buttons by opacity and
  // slides the bar out, but their 119px canvases still overlap the viewport, so
  // the cull kept ~11 glyphs flowing at 30fps behind a bar nobody could see.
  // The gate reads the fold class the stylesheet uses (a closure, no layout
  // read) and, like the chat's gate above, holds its false edge for the
  // buttons' own 0.28s opacity fade so the liquid never leaves ahead of it.
  // The collapse arrows are not .nav-btn and are never gated: they are the way
  // back.
  const railGate = (cls) => {
    let offAt = 0;
    return () => {
      if (!document.body.classList.contains(cls)) { offAt = 0; return true; }
      if (!offAt) offAt = performance.now() + 320;   // 0.28s + a frame of slack
      return performance.now() < offAt;
    };
  };
  const gates = { 'home-nav': railGate('nav-collapsed'), 'home-nav-right': railGate('nav-collapsed-right') };
  let mounted = 0;
  const scalable = [];   // { h, base } — everything that shrinks with the window
  for (let i = 0; i < plans.length; i++) {
    const [id, plan] = plans[i];
    const el = $(id);
    if (!el) continue;
    // deterministic per-button seed: unique identity, stable across loads
    const cfg = { ...plan(el), seed: (i + 1) * 7.31 };
    const rail = el.classList.contains('nav-btn') && el.parentElement && gates[el.parentElement.id];
    if (rail && !cfg.visibleWhen) cfg.visibleWhen = rail;
    const h = mount(el, cfg);
    if (!h) return false; // no WebGL2 → the caller falls back wholesale
    if (h.setSize && cfg.size) scalable.push({ h, base: cfg.size });
    mounted++;
  }
  // THE WORLD'S SHEETS (build, chest, tasks; the void's controls and its body sheet) close with the same liquid X as every other sheet.
  // Their buttons wear the `mercury` class, so body.merc-sdf hides their own
  // svg — but nothing ever mounted them, and the build, chest and tasks sheets
  // showed an empty button where the X belongs. Not in `plans`: a plan's seed
  // is its index, and nav-code stays the last plan (test/code-client.test.mjs).
  for (const [id, seed] of [['build-close', 81.7], ['chest-close', 83.3], ['tasks-close', 85.9], ['game-menu-close', 87.1], ['game-body-close', 88.9], ['game-yard-close', 90.7]]) {
    const el = $(id);
    if (!el) continue;
    const h = mount(el, { svgEl: svgOf(el), size: 19, viscosity: 2.2, seed });
    if (h && h.setSize) scalable.push({ h, base: 19 });
  }
  // THE PORTAL'S TREE AND LIFE'S MOON (Colin, 2026-10-20: "a simple tree in
  // unimat" for the portal, and 'life' on the top right): the top bar's two
  // ends, each its own pour of the metal from its own drawing. They show where
  // the portal and life show (styles.css): at home, in y3kode and in life.
  // Not in `plans`, for the reason above: their seeds are their own.
  {
    const topShown = () => {
      const b = document.body.classList;
      return b.contains('in-home') && !b.contains('gated') && !b.contains('viewing')
        && (!b.contains('panel-open') || b.contains('in-code') || b.contains('in-life'));
    };
    for (const [id, seed] of [['portal-mark', 88.9], ['life-mark', 93.7]]) {
      const el = $(id);
      if (!el) continue;
      const base = narrow ? 33 : 56;   // the disc's 74% (styles.css .portal-mark): 72px on a desktop, 44 on a phone
      const h = mount(el, { svgEl: svgOf(el), size: base, viscosity: 1.8, thicken: 1.1, ss: 2, seed, visibleWhen: topShown });
      if (h && h.setSize) scalable.push({ h, base });
    }
  }
  // AIRDEN'S MARK, floating over the chat (src/airden.js): "air", and on hover
  // the whole name, each its own pour of the same metal, crossfaded by CSS
  // (main.js sets .reveal). A face renders only while it shows or is fading,
  // so the hidden one costs nothing. Outside `plans` for the same reason as
  // the portal's: their seeds are their own, and nav-code stays the last plan.
  // Hairlines, so both keep the full bake.
  {
    const el = $('chat-air');
    const FADE = 450;   // the faces' 0.35s crossfade, and a frame of slack
    const fading = () => performance.now() - (Number(el?.dataset.revealAt) || 0) < FADE;
    const shown = (wantReveal) => () => whenChat() && (el.classList.contains('reveal') === wantReveal || fading());
    for (const [sel, base, seed, when] of [['.chat-air-short', 50, 90.7, shown(false)], ['.chat-air-long', 38, 91.3, shown(true)]]) {
      const face = el && el.querySelector(sel);
      const img = face && face.querySelector('img');
      if (!img) continue;
      const pour = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        const h = mount(face, { imageEl: img, size: base, aspect: img.naturalWidth / img.naturalHeight,
          viscosity: 1.8, thicken: 1.9, rim: 0.03, ss: 2, fullBake: true, seed, visibleWhen: when });
        if (h && h.setSize) scalable.push({ h, base });
      };
      if (img.complete) pour(); else img.addEventListener('load', pour, { once: true });
    }
  }

  // CHROME THAT SHRINKS WITH THE WINDOW.
  //
  // The rail used to have exactly two sizes — a breakpoint at 560px and nothing
  // in between — so dragging a desktop window narrow left the glyphs at full
  // size while everything around them got smaller. They scale continuously now.
  //
  // Two regimes, each scaling DOWN from its own tuned reference and never up,
  // so the sizes that were dialled in by eye stay the ceiling: at 1180x860 and
  // at 375x812 this computes to exactly what those layouts already used, and
  // only the sizes BETWEEN and BELOW them change.
  //
  // TWO KINDS OF MARK, AND ONLY ONE OF THEM WAS EVER 2.2x. The rail glyphs mount
  // at the big desktop base (S(70), S(94), S(103)) because the desktop rail is
  // drawn 2.2x; a phone never got that rail, so its factor folds the old 39px
  // reference back in: 0.72 * 39/86 = 0.33. That is right for the rail. It was
  // being applied to EVERYTHING in `scalable` — the S(26) collapse arrows, the
  // S(44) camera and mic, the 19px close buttons — none of which ever had a
  // 2.2x to fold back. Measured on a 375px phone: the arrows poured at 15px of
  // ink, the mic at 25, the fold dashes at 15. Colin: "some are currently way
  // too small." They were the rail's correction applied to marks that were
  // never the rail's size. Small chrome gets the plain 0.72 phone step.
  const RAIL_BASE = 60;                 // at or above this a mark was drawn at the 2.2x rail base
  const uiScale = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const phone = w < 560;
    const fit = phone ? Math.min(w / 375, h / 760) : Math.min(w / 1100, h / 800);
    const clamp = Math.max(0.62, Math.min(1, fit));
    return { rail: (phone ? 0.33 : 1) * clamp, small: (phone ? 0.72 : 1) * clamp };
  };
  let lastScale = 0;
  function fitChrome() {
    const k = uiScale();
    if (Math.abs(k.rail - lastScale) < 0.005) return;   // ignore sub-pixel churn
    lastScale = k.rail;
    for (const { h, base } of scalable) h.setSize(base * (base >= RAIL_BASE ? k.rail : k.small));
  }
  fitChrome();
  window.addEventListener('resize', fitChrome);
  if (mounted) {
    // THE OVAL. While the bottom bar is folded, the row is housed in a frosted
    // stadium (CSS ::before on the menu) wearing the house's poured ring. When
    // the bar opens, both fade (CSS) and the row becomes the bar's own contents
    // — the bar is the surface then, and the frame's border the only line.
    const menuEl = document.querySelector('#chat .chat-menu');
    if (menuEl) ring(menuEl, { framePx: 3, seed: 91.7 });
    // liquid frames: thin mercury rings that hug live elements through every
    // size state; they flow + take the blade but never clump/pop (not buttons).
    // Thin rings shred if the liquid is loose — they run stiff (viscosity).
    // (The text box carries NO ring of its own — the pill's border is the one.)
    const frame = (el, seed, framePx = 6, visibleWhen = null) => el && mount(el, { shape: 'frame', size: 60, track: true, interactive: false, viscosity: 2.2, seed, framePx, visibleWhen });
    frame(document.querySelector('#chat .chat-box'), 47.3, 3, whenChat);  // around "say something" — hairline (hover only)
    frame(document.getElementById('chat-upload'), 63.9, 3, whenChat);     // around the + — hairline
    // ...and the + itself is metal
    const up = document.getElementById('chat-upload');
    if (up) mount(up, { shape: 'plus', size: 15, viscosity: 1.3, seed: 58.1, visibleWhen: whenChat });
    // THE WORDMARK: cast in the same metal. The png is only the shape source —
    // stiff liquid (it's type: it should breathe, not wobble) and no clump/pop.
    const brand = document.getElementById('home-brand');
    const brandImg = document.getElementById('home-brand-img');
    if (brand && brandImg) {
      const brandBase = brand.clientHeight || 84;
      // IT DRAWS ONLY WHILE IT CAN BE SEEN. The name hides by OPACITY (the
      // stylesheet's not-in-home / panel-open / gated rule for .home-brand),
      // and it is position:fixed, so its rect stays on screen and the cull
      // never caught it: every panel and all of y3kode went on pouring the
      // largest canvas in the app, at ss 2, 30 times a second, for nobody, and
      // a pointer crossing the top bar's middle woke it to full rate. The gate
      // mirrors that rule, with no chess or world exception (those rooms keep
      // the chat through a panel, not the name), and holds its false edge for
      // the name's own 0.4s fade the way the chat's gate does. The true edge
      // is instant: the canvas fades in from 0 with its element. On a phone,
      // where the name is frozen, this costs one repaint per return.
      let brandHideAt = 0;
      const brandShown = () => {
        const b = document.body.classList;
        // (and in y3kode, where the top bar keeps the house's name: Colin, 2026-10-20)
        if (b.contains('in-home') && (!b.contains('panel-open') || (b.contains('in-code') && !b.contains('nav-collapsed-top'))) && !b.contains('gated')) { brandHideAt = 0; return true; }
        if (!brandHideAt) brandHideAt = performance.now() + 420;   // 0.4s + a frame of slack
        return performance.now() < brandHideAt;
      };
      const brandH = mount(brand, {
        imageEl: brandImg, aspect: 2048 / 699, size: brandBase,   // scaled with the window below
        // cursive strokes are hairlines: they need body to read as poured
        // metal, a near-frozen silhouette (a warp as wide as the stroke tears
        // the letters apart — type doesn't distort), and extra sampling for
        // the fine curves. The reflections still crawl: that's the life.
        thicken: 1.7, rim: 0.009, flowSpeed: 0.12, viscosity: 3,
        ss: 2, fullBake: true,
        // On a phone it holds still: it was the largest animated canvas on the
        // screen and it barely moves anyway (flowSpeed 0.12). Frozen means it
        // renders once and never again, so the full 1.8x supersampling above
        // costs one frame at load and nothing after — the script stays crisp.
        still: coarse,
        visibleWhen: brandShown,
        // THE MEDALLION (Colin's ask): the wordmark is fully interactive again
        // — hover is the normal liquid — and a click-drag SPINS it as a 3D
        // plaque: inertia on release, then it rights itself to face the room.
        // bevel 1.5 = bubblier than geometric: beadier curvature at rest, and
        // the slab thickness + rounded side wall show when it turns.
        interactive: true, spin3D: true, bevel: 1.5, seed: 12.9,
      });
      // The wordmark scales with the window like every other mark. Its size was
      // read from clientHeight ONCE at mount — the old comment claimed CSS kept
      // it responsive, but nothing ever re-read it, so it alone stayed full size
      // while the rail shrank around it.
      if (brandH && brandH.setSize) scalable.push({ h: brandH, base: brandBase });
      // THE APP, RIGHT OF THE NAME (Colin, 2026-10-24: "a download app glyph
      // titled 'download' directly right of the yearthreethousand logo, but
      // smaller and also individually spinnable"; src/download-glyph.js): the
      // tab's own icon.png, poured in the name's metal and turned as the same
      // plaque, but its own mount on its own button, so a turn of one is never
      // a turn of the other (download-glyph.js keeps its press from the name).
      // It draws while the name draws and holds still where the name holds
      // still. It scales on the NAME's base, so the step that pours the name
      // smaller pours it smaller by the same share, and --brand-k carries that
      // share to the stylesheet, which moves it in with the name's ink.
      const dl = document.getElementById('home-download');
      const dlImg = document.getElementById('home-download-img');
      if (brandH && dl && dlImg) {
        const dlBase = dl.clientHeight || brandBase * 0.42;
        const dlH = mount(dl, {
          imageEl: dlImg, size: dlBase,
          // its strokes are bolder than the cursive's, so less body and a
          // rim between the name's and the model mark's
          thicken: 1.6, rim: 0.012, flowSpeed: 0.12, viscosity: 3, ss: 2,
          still: coarse, visibleWhen: brandShown,
          // no spinRoom: a mark taller than it is wide stays inside the
          // square canvas however it turns
          interactive: true, spin3D: true, bevel: 1.5, slabDepth: 0.3, seed: 13.7,
        });
        if (dlH && dlH.setSize) {
          scalable.push({ base: brandBase, h: { setSize: (px) => {
            dlH.setSize(dlBase * px / brandBase);
            brand.style.setProperty('--brand-k', (px / brandBase).toFixed(4));
          } } });
        }
      }
    }
    // WHAT IS THINKING, under the house's name (model-mark.js): the maker's
    // mark and the model's name, each its own pour and its own spin, in the
    // wordmark's metal (stiff, slow, the same plaque when it turns). A new
    // model pours both afresh; nothing renders while the line is hidden.
    {
      const line = document.getElementById('home-model');
      let pieces = [];
      let logo = null, thinkingNow = false;   // a mark poured mid-thought picks it up
      thinkModelMark = (on) => { thinkingNow = !!on; logo?.think?.(thinkingNow); };
      const shownNow = () => {
        const b = document.body.classList;
        return !line.hidden && b.contains('in-home') && !b.contains('panel-open') && !b.contains('gated');
      };
      pourModelMark = line ? (what) => {
        const aspect = what?.aspect;
        for (const h of pieces) {
          const at = scalable.findIndex((x) => x.h === h);
          if (at >= 0) scalable.splice(at, 1);
          try { h.destroy?.(); } catch { /* already gone */ }
        }
        pieces = [];
        logo = null;
        if (line.hidden) return;
        // The maker's mark at 0.75 of the line's design height and the name at
        // 0.5 (styles.css .home-model-logo / -name; Colin, 2026-10-08). Both
        // get the wordmark's weight (thicken 1.7) and a deeper slab, so they
        // turn as solid pieces rather than sheets, and a square canvas
        // (spinRoom), so a long name turned toward vertical is never cut.
        const design = narrow ? 18 : 26;
        const k = lastScale ? uiScale().small : 1;
        const pour = (el, cfg, seed, base) => {
          const h = mount(el, { ...cfg, size: base * k, thicken: 1.7, rim: 0.012, flowSpeed: 0.12, viscosity: 3, ss: 2, fullBake: true,
            still: coarse, visibleWhen: shownNow, interactive: true, spin3D: true, bevel: 1.5, slabDepth: 0.4, spinRoom: true, seed });
          if (h) { pieces.push(h); if (h.setSize) scalable.push({ h, base }); }
          return h;
        };
        const svg = line.querySelector('.home-model-logo > svg');
        const img = line.querySelector('.home-model-name > img');
        if (svg) { logo = pour(line.querySelector('.home-model-logo'), { svgEl: svg }, 14.3, design * 0.75); logo?.think?.(thinkingNow); }
        if (img && aspect) pour(line.querySelector('.home-model-name'), { imageEl: img, aspect }, 15.1, design * 0.5);
      } : null;
    }
    // ---- the same liquid edge on every major surface --------------------
    // Sheets live inside a full-screen .modal, so the ring mounts on the
    // MODAL and tracks the sheet: a .sheet has overflow:auto, which would
    // clip the liquid (and spawn scrollbars) if the canvas lived inside it.
    const sheetFrame = (modalSel, seed) => {
      const modal = document.querySelector(modalSel);
      const sheet = modal && modal.querySelector('.sheet');
      if (!modal || !sheet) return;
      mount(modal, {
        shape: 'frame', track: true, trackTarget: sheet, interactive: false,
        viscosity: 2.2, framePx: 5, seed,
      });
    };
    sheetFrame('#settings', 21.4);          // settings
    sheetFrame('#compose-modal', 33.8);     // the post screen
    sheetFrame('#golive-modal', 45.2);      // go-live confirm
    sheetFrame('#build', 57.1);             // the hammer: the world's build window
    sheetFrame('#chest', 63.3);             // the chest: the world's inventory
    sheetFrame('#tasks', 71.9);             // the checklist: the sprites' tasks
    sheetFrame('#profile-edit-modal', 57.6);// edit your profile

    // The login card (hides by OPACITY, so it needs the visibility gate).
    const loginEl = document.getElementById('login');
    const loginCard = document.querySelector('.login-card');
    if (loginEl && loginCard) {
      mount(loginCard, {
        shape: 'frame', track: true, interactive: false, viscosity: 2.2,
        framePx: 5, seed: 69.1, visibleWhen: () => !loginEl.classList.contains('gone') && !loginCard.hidden,
      });
    }
    // ...and the terms card that stands in for it, once, for an account that
    // was never asked (main.js askTerms): the same frame while it is up.
    const termsCard = document.getElementById('terms-card');
    if (loginEl && termsCard) {
      mount(termsCard, {
        shape: 'frame', track: true, interactive: false, viscosity: 2.2,
        framePx: 5, seed: 70.3, visibleWhen: () => !loginEl.classList.contains('gone') && !termsCard.hidden,
      });
    }
    // The budget popup wears the same liquid frame the old brain panel did —
    // rendered only while the popup is actually up.
    const budgetPop = document.getElementById('budget-pop');
    if (budgetPop) {
      mount(budgetPop, {
        shape: 'frame', track: true, interactive: false, viscosity: 2.2,
        framePx: 4, seed: 80.5,
        visibleWhen: () => budgetPop.classList.contains('show'),
      });
    }
    // The menu screen's header bar.
    const head = document.querySelector('.home-panel-head');
    if (head) {
      mount(head, {
        shape: 'frame', track: true, interactive: false, viscosity: 2.2,
        framePx: 4, seed: 92.3,
        // Only where the header is actually a control. Ringing it on every view
        // made a page title that reads "feed" look like an empty search box
        // spanning the whole column.
        visibleWhen: () => document.body.classList.contains('panel-open')
          && !!document.querySelector('#home-panel.mode-search'),
      });
    }

    // The mind's budget slider: a poured track AND a poured notch. The native
    // input keeps every bit of its behaviour (drag, arrow keys, a11y) — its
    // thumb just goes invisible and the liquid bead rides the same value.
    const slider = document.getElementById('tend-budget-slider');
    if (slider && slider.parentElement) {
      ring(slider.parentElement, { trackTarget: slider, shape: 'line', framePx: 7, viscosity: 1.7, still: true });
      const THUMB = 20;
      const notch = mount(slider.parentElement, {
        shape: 'disc', size: THUMB, viscosity: 1.6, interactive: false, seed: 44.2, still: true,
      });
      if (notch) {
        const bead = slider.parentElement.lastElementChild; // the canvas just mounted
        const place = () => {
          const min = +slider.min || 0, max = +slider.max || 100;
          const t = max > min ? (+slider.value - min) / (max - min) : 0;
          const w = slider.clientWidth || 0;
          bead.style.left = (slider.offsetLeft + THUMB / 2 + t * (w - THUMB)) + 'px';
          bead.style.top = (slider.offsetTop + slider.clientHeight / 2) + 'px';
        };
        // Everything that is not the hand's own drag lands on the next frame,
        // once: a budget update writes max AND value back to back, and each
        // place() is a layout read — twice, outside rAF, would be two forced
        // layouts for one bead move.
        let placeQueued = false;
        const placeSoon = () => {
          if (placeQueued) return;
          placeQueued = true;
          requestAnimationFrame(() => { placeQueued = false; place(); });
        };
        slider.addEventListener('input', place);
        window.addEventListener('resize', placeSoon);
        placeSoon();
        // the value also moves from code (budget loads, syncs) — as an
        // attribute, or as tend.js's `s.max = …` (which reflects to one)
        new MutationObserver(placeSoon).observe(slider, { attributes: true, attributeFilter: ['value', 'min', 'max'] });
        // NO POLLING. A 500ms interval used to catch everything else, reading
        // offsetLeft/clientWidth twice a second for the life of the page —
        // outside rAF, so often a forced layout — even while the popup was
        // hidden. What it was catching, caught at the source instead:
        //   · programmatic `.value = …` (tend.js keeps the thumb on the live
        //     balance; world-view mirrors its own slider) never touches the
        //     attribute, so this one input's value setter reports it;
        //   · the slider and its label changing size (the popup shown, the label
        //     text widening and pushing the track over) — a ResizeObserver.
        try {
          const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
          Object.defineProperty(slider, 'value', {
            configurable: true, enumerable: true,
            get() { return desc.get.call(this); },
            set(v) { desc.set.call(this, v); placeSoon(); },
          });
        } catch { /* a browser that will not let it be wrapped still has input/MO/resize */ }
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(placeSoon);
          ro.observe(slider);
          for (const sib of slider.parentElement.children) if (sib !== slider && sib.localName !== 'canvas') ro.observe(sib);
        }
      }
    }

    // THE NAV BAR'S EDGE. The panel is a plain rectangle now, so this is just a
    // straight band down its right side. It stays on the railedge shape rather
    // than a plain frame because that one clamps its corner radius to the box:
    // a frame's default radius assumes a box wider than it is tall, and this
    // bar is 860px by 92. Only the right side is ever on screen — the other
    // three sit at the viewport edges.
    // ONE RING FOR THE WHOLE FRAME. The rails and the top and bottom bars used
    // to carry a border each — two vertical lines and two horizontal ones that
    // ran past each other at the corners, so the sides went the full height of
    // the screen instead of bending into the bottom. The frame's border is a
    // single rounded rectangle now, poured around the room the bars leave
    // (#nav-hole, which follows every fold), so it BENDS through all four
    // corners. framePx 3, not 2: at 2 the band read as a hairline lost against
    // the frost — invisible enough that it was asked for as a new feature.
    const frameEl = document.getElementById('nav-frame');
    const holeEl = document.getElementById('nav-hole');

    // Hard-zeroed on BOTH axes at the call site. The shader already zeroes
    // shape 8 and the mount rule already zeroes interactive:false — this is the
    // third guard on the biggest line in the app, whose inner half sits over
    // the BARE LIVE 3D ROOM (the orb and its particles), so a see-through frame
    // would shimmer frame to frame. No future default can reach it.

    // trans 0 stays — the frame's inner half sits over the bare live room, and a
    // see-through frame would shimmer against the orb frame to frame. material 0
    // does NOT: it was a third guard written when borders were deliberately held
    // back from the material, and once borders became unimat it was the one line
    // still pinning this frame to the old chrome. A guard outliving its reason is
    // just a bug with a comment above it.
    // WRITTEN THE SAME WAY AS THE CHAT BAR (Colin: "the border around the chat
    // bar is correct unimat — make sure that the border of the nav bar and also
    // the autonomous browser windows are written the same way").
    //   They already used the same material and the same framePx. What made
    // them read as the old chrome was the RECIPE: ring() freezes a border
    // (still: true) and stiffens it to viscosity 3.6, so the geometry rests as
    // an exact rounded rect and the surface never moves — a flat bright line.
    // The chat box goes through frame() at viscosity 2.2 and is never frozen,
    // which is why that one looks poured and these did not. Same numbers here
    // now. The freeze was a cost decision and these are the two surfaces where
    // it was being paid in the wrong currency.
    //   And it is NOT about flow. Unfreezing them did give the metal back, but
    // by wobbling: the warp is a fraction of the SHAPE, so what is a whisper on
    // a 240px chat box is a visible ripple around a 1216px room, and this file
    // already knows a border that ripples pulls the eye off the thing it frames.
    // The flatness was SCALE. 3px of metal read as poured around the chat box
    // and as a drawn line around the room, because the dome, the bevel and the
    // two speculars all have to happen inside those 3px — at arm's length from a
    // 1216px frame there is nothing left to see. So: held still, and thick
    // enough for the material to have somewhere to happen.
    const LIVE_BORDER = { framePx: 6, viscosity: 2.6, still: true };
    if (frameEl && holeEl) ring(frameEl, { trackTarget: holeEl, trans: 0, ...LIVE_BORDER });
    // The presence's windows — ALL ON ONE SEED, deliberately. Six different
    // seeds give six frames that catch the light differently, which is the nicer
    // answer right up until two of them are stacked as tabs: switching tab makes
    // a different element the visible frame, and a different seed would change
    // the metal pattern under your eyes on every switch. The frame has to be the
    // one thing that does not move when you switch tabs. They are rarely side by
    // side at the same size anyway, which is the only case a shared seed costs.
    for (const w of document.querySelectorAll('.mind-win')) {
      ring(w, { ...LIVE_BORDER, framePx: 4, seed: 17.3 });
    }

    // THE FLASH, KILLED AT THE SOURCE. Screens that rebuild their DOM on
    // interaction (a like re-renders the feed, a move re-renders the board, a
    // keystroke re-renders search results) replace ringed elements wholesale.
    // The replacement is born wearing the CSS hairline, holds it for the frame
    // or two before the observer re-rings it, then snaps to liquid — a visible
    // glitch on every interaction. So: while the liquid system is alive, the
    // hairline never exists AT ALL on ring-bound surfaces. The rule is built
    // from the same selector lists that do the ringing, so it can never
    // drift; and it only exists here, past every mount that could have bailed
    // to the CSS fallback (which needs its hairlines intact).
    const preHide = [...RING_BOX, ...RING_INPUT].map(([sel]) => `html.liquid-on ${sel}`).join(', ');
    // The ::after chrome hairline and border-image gradients paint REGARDLESS
    // of border-color — killing the colour alone left a 1px line around every
    // liquid ring (and flashing on every rebuilt node). All three fallback
    // mechanisms go dark while the liquid is alive.
    const afterHide = [...RING_BOX.map(([sel]) => `html.liquid-on ${sel}::after`), 'html.liquid-on .metal-edge::after'].join(', ');
    const styleEl = document.createElement('style');
    styleEl.textContent =
      `${preHide} { border-color: transparent !important; border-image: none !important; }\n` +
      `${afterHide} { display: none !important; }`;
    document.head.appendChild(styleEl);
    document.documentElement.classList.add('liquid-on');
  // Everything that would draw a line now pours one instead.
    ringAll();
    watchForBorders();

    // The entrance's own marks: the wordmark and the univispira, poured.
    const loginLogo = document.querySelector('.login-logo');
    if (loginLogo && loginLogo.parentElement) {
      const wrap = document.createElement('div');
      wrap.className = 'login-logo-wrap';
      loginLogo.parentElement.insertBefore(wrap, loginLogo);
      wrap.appendChild(loginLogo);

      // the handle is kept ON the element so the entrance can reach it without
      // a registry: main.js pours this mark, and nothing else needs to know
      wrap.__merc = mount(wrap, {
        imageEl: loginLogo, aspect: 2048 / 699, size: 96,
        thicken: 1.7, rim: 0.009, flowSpeed: 0.12, viscosity: 3, ss: 2, fullBake: true,
        interactive: false, seed: 24.6,
      });
    }
    const enterUnivi = document.querySelector('.login-enter .univi');
    if (enterUnivi && enterUnivi.parentElement) {
      mount(enterUnivi.parentElement, {
        imageEl: enterUnivi, aspect: 582 / 484, size: 52,
        thicken: 1.5, rim: 0.03, viscosity: 1.8, ss: 2, fullBake: true, seed: 36.4,
      });
    }

    // The chat's open surfaces wear the house FROST now (Colin's ask) — the
    // CSS owns it; painting the brushed-metal skin here inline would beat any
    // stylesheet forever. The collapsed pill stays poured metal regardless.
  }
  return mounted > 0;
}
