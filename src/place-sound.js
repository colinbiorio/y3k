// place-sound.js — WHAT IS HEARD IN A PLACE (24 Dec 2026).
//
// A place had an hour, a light and weather, and was silent. Its AI can write what is heard there (place.mjs, the line
// `sound`), and a place that says nothing has the sounds of what is in it: a sea, rain, wind over snow. All of it is
// made in the browser out of a few waves (holo-sound.mjs): nothing is downloaded and nothing costs anything.
//
// It stays under everything else. It is quiet, it comes in slowly, it goes down while anyone's voice is heard, and it
// is silent while the microphone is open (or the page would be listening to its own rain), while a hologram or music
// plays, and while the page is not looked at. Settings, Room, "Places can be heard" turns it off for good.
import { createHoloSound } from './holo-sound.mjs';
import { placeSounds } from './place.mjs';

const KEY = 'y3k.place.sound', EVERY = 80;
export const heard = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setHeard = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ } };

/** here(): the place that is on (read), or null. hushed(): is something else to be heard, or listened to? talking(): is it speaking? */
export function createPlaceSound({ here, hushed = () => false, talking = () => false, sound = createHoloSound({ level: 0.5 }), doc = globalThis.document, every = EVERY }) {
  let is = '[]', k = 0, film = null, on = false, touched = false; const born = performance.now();
  // a browser lets a page be heard only once it has been touched
  const touch = () => { touched = true; }; for (const t of ['pointerdown', 'keydown']) doc.addEventListener(t, touch, { capture: true, passive: true });
  function tick() {
    const list = touched && !doc.hidden && heard() && !hushed() ? placeSounds(here()) : [], now = JSON.stringify(list);
    if (now !== is) { is = now; k += 1; film = { scenes: { [k]: { sounds: list, seconds: 3600 } }, sounds: [], seconds: 3600 }; }
    if (!list.length) { if (on) { on = false; sound.stop(); } return; }
    if (!on) { on = true; sound.start(); }
    const T = (performance.now() - born) / 1000; sound.at({ holo: film, k, t: T, T, playing: true, talking: talking() });
  }
  const clock = setInterval(tick, every); clock?.unref?.();
  return { tick, get on() { return on; }, get playing() { return sound.playing; }, end() { clearInterval(clock); sound.stop(); } };
}
