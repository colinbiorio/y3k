// sound-ready.js: the first sound of a visit used to freeze the page. A browser opens the computer's speakers when the first
// AudioContext is made, and Chrome waits for that on the page's own thread: 0.2 to 1.9 seconds with nothing drawn, just as a
// performance began (measured 25 December 2026). A silent, muted tenth of a second played first has it opened in the
// background instead, and the context is then made in a few milliseconds. Only for Chromium, which waits; nothing is heard.
let done = false, opening = null;
/** While they are being opened: a promise for when they are (or for long enough). null: nothing to wait for. */
export const speakers = () => opening;
export function readySound({ nav = globalThis.navigator, Player = globalThis.Audio } = {}) {
  if (done || !nav?.userAgentData || !Player) return false;
  done = true;
  try {
    const n = 800, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), word = (at, t) => { for (let i = 0; i < 4; i++) b[at + i] = t.charCodeAt(i); };
    word(0, 'RIFF'); v.setUint32(4, 36 + n, true); word(8, 'WAVE'); word(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); word(36, 'data'); v.setUint32(40, n, true);
    const url = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })), a = new Player(url), end = () => { try { URL.revokeObjectURL(url); } catch { /* gone */ } };
    a.muted = true; a.onended = a.onerror = end; 
    opening = Promise.race([Promise.resolve(a.play()).catch(end), new Promise((r) => { setTimeout(r, 4000); })]).then(() => { opening = null; });
  } catch { /* then it is as it was */ }
  return true;
}
