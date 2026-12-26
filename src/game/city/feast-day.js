// feast-day.js — KEEPS THE DAY IN A CITY: asks ../../feasts.mjs now and then whether it is a feast there, and has feast.js put it up, or
// take it down. `?feast=valley` in the page's address puts one up on any day: for pictures, and for whoever cannot wait till February.
import { clock, ERA } from '../solar/clock.js';
import { FEASTS, feastAt, nextFeast } from '../../feasts.mjs';

// (Karnak holds the clock at an hour of its own, stage.js: the day is asked of the real one)
export const today = () => clock.pinned ?? Date.now() - ERA;
const asked = (home) => { if (typeof location === 'undefined') return null; const id = new URLSearchParams(location.search).get('feast'); return (id && FEASTS[home]?.find((f) => f.id === id)) || null; };
export const feastNow = (home) => asked(home) || feastAt(home, today());
/** a few words for the map: what is kept there today, or what comes next */
export function feastLine(home) { const f = feastNow(home); if (f) return `today: ${f.name}`; const n = nextFeast(home, today()); return n ? `${n.feast.name}, in ${n.days === 1 ? 'one day' : `${n.days} days`}` : ''; }

/** `made`: what feast.js's createFeast is given, but the feast; `people()`: Remet's bodies once they are there (Karnak) */
export function keepFeasts({ home, people = null, ...made }) {
  let on = null, coming = false, gone = false, t = 99, tries = 0;
  async function look() {
    const f = feastNow(home); if (f?.id === on?.feast.id || coming) return; if (on) { on.dispose(); on = null; made.again?.(); } if (!f) return; const who = people?.(); if (people && !who && tries++ < 6) return;          // (Remet comes a little after the stone)
    coming = true; try { const { createFeast } = await import('./feast.js'); const e = await createFeast({ ...made, home, feast: f, people: who, when: today }); if (gone) e.dispose(); else on = e; } catch (e) { console.error('[feast] could not be put up', e); t = -300; } finally { coming = false; }
  }
  return { step(dt, time, eye, night) { if ((t += dt) > (on ? 20 : 3)) { t = on || !feastNow(home) ? -10 : 0; look(); } on?.update(dt, time, eye, night); }, get on() { return on; }, dispose() { gone = true; on?.dispose(); on = null; } };
}
