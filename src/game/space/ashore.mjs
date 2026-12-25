// ashore.mjs: A SHIP THAT COMES IN WHILE ITS TRAVELLER IS ELSEWHERE ON THE SITE. A journey goes on by the real clock (flight.mjs);
// space.js keeps here only where it is bound and when it is due. The page says so once, in its own quiet line. Nothing is sent
// anywhere, and nothing is said with the site closed: whoever comes back later is told then.
export const SHIP_KEY = 'y3k.ship';
const LONGEST = 2 ** 31 - 1;
export function dueShip(storage) { try { const s = JSON.parse(storage?.getItem?.(SHIP_KEY) || 'null'); return s && typeof s.to === 'string' && Number.isFinite(s.due) ? { to: s.to.slice(0, 60), due: s.due } : null; } catch { return null; } }
const the = (n) => (/^(Sun|Moon|Earth)$/i.test(n) ? `the ${n}` : n);
export const inWords = (s, now) => (now - s.due > 90000 ? `your ship came to ${the(s.to)} while you were away · tap to go aboard` : `your ship has come to ${the(s.to)} · tap to go aboard`);

/** say(words) shows it; flying(): is it being flown at this moment, so that they see it for themselves */
export function watchShip({ storage, say, flying = () => false, doc = globalThis.document, win = globalThis, now = () => Date.now() }) {
  let timer = 0, title = null;
  function look() {
    win.clearTimeout(timer); const s = dueShip(storage); if (!s) return; const left = s.due - now();
    if (left > 0) { timer = win.setTimeout(look, Math.min(left + 200, LONGEST)); return; }
    // another tab in front: this one's name says it, and the line waits until it is looked at
    if (doc.hidden) { if (title === null) { title = doc.title; doc.title = `${s.to} · your ship is there`; } return; }
    if (flying()) return;
    try { storage.removeItem(SHIP_KEY); } catch { return; } say(inWords(s, now()));
  }
  const seen = () => { if (!doc.hidden && title !== null) { doc.title = title; title = null; } look(); };
  doc.addEventListener('visibilitychange', seen); win.addEventListener('storage', (e) => { if (e.key === SHIP_KEY) look(); }); look();
  return { look };
}
