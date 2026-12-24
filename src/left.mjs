// THE WORD IT LEFT, SHOWN WHEN THEY ARE BACK (24 Dec 2026; the site's half is left.mjs). Coming home is the moment:
// the page has opened and the way in is over, or its own hours in this tab have just ended, or the tab has been out of
// sight a while. It waits until nothing else is being said, says it once as the presence's own line, and tells the site
// it was heard. It costs nothing: no mind is asked.
import { ago } from './when.mjs';

export const GONE_MS = 10 * 60 * 1000;   // a tab out of sight this long is someone coming back
const TRY_MS = 700, TRIES = 120;

// handle(): its person's own presence, or null; ready(): home, nothing over it, nothing being said
// show(text, { when, foreign }): said as the presence's
export function createLeftWord({ handle, ready, show, get = globalThis.fetch?.bind(globalThis), now = Date.now, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let asking = false;
  async function look() {
    const h = handle();
    if (!h || asking) return false;
    asking = true;
    try {
      const r = await get('/api/me/left', { credentials: 'same-origin' });
      const w = r.ok ? (await r.json())?.left : null;
      if (!w || typeof w.text !== 'string' || !w.text || !Number.isFinite(w.t)) return false;
      for (let i = 0; !ready(); i++) { if (i >= TRIES || handle() !== h) return false; await wait(TRY_MS); }   // it stays for the next time
      if (handle() !== h) return false;
      show(w.text, { when: ago(now() - w.t) || '', foreign: w.foreign === true });
      await get('/api/me/left', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ heard: w.t }) });
      return true;
    } catch { return false; /* offline: it waits */ }
    finally { asking = false; }
  }
  let hidAt = 0;
  return { look, seen(visible) { if (!visible) { hidAt = now(); return; } if (hidAt && now() - hidAt > GONE_MS) look(); hidAt = 0; } };
}
