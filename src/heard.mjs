// heard.mjs — ONE SWITCH for the sound of the world they are in: a place (place-sound.js) and the game (game/sound.js).
// Somebody who has asked for quiet in one of them has asked for quiet, so both read this and both can set it. It is kept
// in this browser, and it starts on. A hologram has its own, beside its picture: that one is played, and this is around them.
const KEY = 'y3k.world.sound';
export const heard = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setHeard = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ } };
