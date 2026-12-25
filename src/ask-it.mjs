// WHAT TO ASK OF IT (24 Dec 2026). The first minute shows the body (first.mjs). Then a mind came, and the box said
// "say something…" for good: nothing told anyone it could become a whale, make a film or build the place it is in, and
// nobody guesses that. So the box itself offers one thing at a time, in words that work as they stand. No card, no button.
//
// Each goes once it has been asked for in any words, or after three lines of theirs that left it alone; then the box is
// plain again and stays so. Only in their own home and in the game, with a mind that can answer. Enter on the empty box writes the offer in
// it, to send or to change: nothing is ever sent by itself. What was offered is kept in this browser, and is told to no one.
export const PLAIN = 'say something…';
// hint: what the empty box shows, no longer than the plain words, which is what a phone's box holds · say: what Enter writes
export const LINES_EACH = 3;
export const ASKS = Object.freeze([
  { id: 'be', hint: 'be a whale…', say: 'be a whale', asked: /^(?:please )?(?:can you |could you )?(?:be|become|turn into|look like|show me)\b/i },
  { id: 'film', hint: 'try a hologram', say: 'make me a hologram of a fox in snow', asked: /\bholograms?\b/i },
  { id: 'place', hint: 'a new place…', say: 'take us to a harbour at dusk', asked: /^\/place\b|\b(?:take (?:us|me) to|bring us to|let'?s go to|a place|the background|the room)\b/i },
  { id: 'keep', hint: 'remember me?', say: 'what will you remember about me?', asked: /\b(?:remember|memory|memories|forget)\b/i },
  { id: 'face', hint: 'try /face', say: '/face', asked: /^\/(?:face|mirror)\b|\b(?:see|look at) me\b/i },
  { id: 'duet', hint: 'try /duet', say: '/duet', asked: /^\/duet\b|\bduet\b/i },
  // in the game, where the ones above are not for: it builds what is asked for
  { id: 'build', at: 'world', hint: 'build a swing…', say: 'build us a swing', asked: /\bbuild\b/i },
]);

/** box(line): puts it in the empty box · may(): is this the time for it · at(): 'home', or 'world' in the game · who(): whose browser record, or null */
export function createAsks({ box, may, who, store, at = () => 'home' }) {
  const key = () => `y3k.asks.${who()}`;
  const read = () => { try { const r = JSON.parse(store().getItem(key()) || '{}') || {}; return { gone: Array.isArray(r.gone) ? r.gone : [], left: Number(r.left) || 0 }; } catch { return null; } };
  const next = (r) => ASKS.find((a) => (a.at || 'home') === at() && !r.gone.includes(a.id)) || null;
  function now() { if (who() == null || !may()) return null; const r = read(); return r && next(r); }
  function show() { const a = now(); box(a ? a.hint : PLAIN); return a; }
  return {
    show,
    /** the offer's own words, for Enter on an empty box */
    offer() { return now()?.say || null; },
    /** a line they sent */
    said(text) {
      const a = now(), r = a && read(); if (!r) return;
      for (const x of ASKS) if (!r.gone.includes(x.id) && x.asked.test(String(text || '').trim())) r.gone.push(x.id);
      if (r.gone.includes(a.id)) r.left = 0; else if ((r.left += 1) >= LINES_EACH) { r.gone.push(a.id); r.left = 0; }
      try { store().setItem(key(), JSON.stringify(r)); } catch { /* nowhere to keep it: the same one stays */ }
      show();
    },
  };
}
