// ============================================================================
// ease.js — A PHONE LEFT ALONE DRAWS HALF AS OFTEN.
//
// The body moves the whole time it is with someone (holo.mjs readLiving), and on
// a phone every frame of the room is battery, most of it the room and not the
// moving (24 Dec 2026: the way it lives is about a thirtieth of a frame). So
// when nobody has touched, typed or spoken for a while, thirty frames a second
// are drawn instead of sixty: slow motion looks the same, and the first touch or
// word brings the rest back on the next frame. It rests after two seconds while the
// battery is low and not charging, where the browser says (Chrome on Android;
// an iPhone in Low Power Mode is held to thirty by iOS itself).
// ============================================================================

export const REST_MS = 20000;
export const LOW = 0.2;

/** Should it rest now? */
export const restful = ({ now, touchedAt, busy, low }) => Boolean(!busy && now - touchedAt > (low ? 2000 : REST_MS));

/** busy(): something is happening that ought to be smooth. Only a device held in a hand rests. */
export function createEase({ gfx, busy = () => false, held = matchMedia('(pointer: coarse)').matches, win = window, nav = navigator, now = () => performance.now() }) {
  if (!held) return { stop() {} };
  let touchedAt = now(), battery = null;
  const low = () => Boolean(battery && !battery.charging && battery.level <= LOW);
  const look = () => gfx.rest(restful({ now: now(), touchedAt, busy: busy(), low: low() }));
  // a finger on the glass is smooth at once, low battery or not
  const touch = () => { touchedAt = now(); gfx.rest(false); };
  const kinds = ['pointerdown', 'pointermove', 'keydown', 'input', 'wheel'];
  for (const k of kinds) win.addEventListener(k, touch, { passive: true, capture: true });
  nav.getBattery?.().then((b) => { battery = b; }, () => {});
  const every = setInterval(look, 1000);
  return { look, stop() { clearInterval(every); for (const k of kinds) win.removeEventListener(k, touch, { capture: true }); gfx.rest(false); } };
}
