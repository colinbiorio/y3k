// ============================================================================
// kode-drop.js — A PICTURE DROPPED WHILE KODE IS OPEN GOES TO THE CODER.
//
// Colin, 2026-10-25: "i can't drag photos into y3kode because they go to chat
// instead -- make sure that when you're draggin a photo into y3kode, the photo
// gets added to the coding conversation unless it's explicitly dropped in the
// chat bar". A file dragged into the page used to open the chat and be read
// into the presence's next turn (main.js), wherever it was let go. Now, while
// kode is open, only a drop ON the chat bar (#chat) goes there; anywhere else
// it joins the composer's next message to the coder (code-view.js onDrop →
// addImage), which already carried pasted and picked pictures to y3kode on
// this computer and never to the site (CODE.md, line 2). Outside kode nothing
// changes. Pure, so the routing is tested on fake events
// (test/kode-drop.test.mjs).
// ============================================================================

// Does this drag carry files (not words, not a link dragged from the page)?
export const hasFiles = (e) => Array.from(e?.dataTransfer?.types || []).includes('Files');

// WHERE A DROP GOES: 'chat' or 'kode'.
//   e      the drag event; only its target is read
//   state  { inCode, kodeChat }: whether kode is open (body.in-code), and
//          whether the coder's composer is the chat bar (body.kode-chat)
// The chat bar is #chat and everything inside it, walked up from the target
// (a text node under the pointer included) — except the coder's own composer,
// which lives in the chat bar since 2026-10-29 (code-view.js renderDock,
// body.kode-chat): a picture let go on it is the coder's. AND WHILE THE
// COMPOSER IS THE BAR, ALL OF THE BAR IS (29 Nov 2026): the presence's own row
// is put away then (styles.css body.kode-chat), so a picture let go on the
// bar's frame round the composer went into a chat box no one could see, to
// ride the presence's next turn anywhere on the site.
export function dropTarget(e, state) {
  if (!state?.inCode) return 'chat';
  for (let n = e?.target || null; n; n = n.parentNode) {
    if (n.classList?.contains?.('cv-composer')) return 'kode';
    if (n.id === 'chat') return state.kodeChat ? 'kode' : 'chat';
  }
  return 'kode';
}
// The state both sides ask it with, read from the page (main.js, code-view.js).
export const dropState = (doc = globalThis.document) => {
  const cls = doc?.body?.classList;
  return { inCode: !!cls?.contains('in-code'), kodeChat: !!cls?.contains('kode-chat') };
};

// HOW MANY PICTURES GO IN THE MESSAGE ITSELF. As many as the person likes go
// with a message (Colin, 29 Nov 2026: "there should not be a limit at all").
// Every y3kode so far takes at most four in one message (y3k-code/engine.mjs
// MAX_IMAGES, which also keeps a message's command well inside the engine's
// 32MB door: four of 5MB each), so the first four go in it as pictures, and
// any more are saved for the coder in the conversation's folder (files.put,
// as a dropped file is, y3kode 0.3.14) and named in the message, in order, for
// the coder to open with its own tools (Claude Code's Read shows the model a
// picture file as a picture). The files have no count either.
//
// A HUNDRED FROM y3kode 0.3.25 (slice 4). The Messages API takes 600 images in
// a request, 100 on a model with a 200k context window, and the conversation's
// earlier pictures count toward a request too: so 100 a message (engine.mjs
// MAX_IMAGES), as many of them in the message as fit a 24MB budget of base64
// under the engine's 32MB door with the words beside them, and the rest saved
// as files as before. In order: once one does not fit, the rest are files.
// Every picture is first shrunk to the 2,576px long edge the models read
// (KODE_SIDE), so many pictures stay inside the API's stricter size for a
// request of more than twenty (vision docs, 1 Dec 2026: 3,000px is safe).
export const INLINE_IMAGES = 4;
export const INLINE_MAX = 100;
export const MANY_ENGINE = '0.3.25';
export const INLINE_BUDGET = 24 * 1024 * 1024;
export const KODE_SIDE = 2576;
export function splitPictures(pics, { max = INLINE_IMAGES, budget = INLINE_BUDGET } = {}) {
  const inline = [], saved = [];
  let used = 0;
  for (const p of pics || []) {
    const n = String(p?.data || '').length;
    if (!saved.length && inline.length < max && used + n <= budget) { inline.push(p); used += n; } else saved.push(p);
  }
  return { inline, saved };
}

// WHAT A CODER IS HANDED AS IT IS. Every coder y3kode drives reads PNG, JPEG,
// GIF and WebP (y3k-code/adapters/*.mjs drop anything else), and Anthropic
// refuses an image over 5MB of base64 (test/media.test.mjs). Anything else, a
// phone's HEIC or a screenshot past that, is redrawn to fit before it is
// attached (code-view.js addImage, src/picture.js), as the chat's pictures are.
export const KODE_KINDS = /^image\/(png|jpeg|gif|webp)$/;
export const KODE_B64_MAX = 5 * 1024 * 1024;
export const fitsAsIs = (file) => !!file && KODE_KINDS.test(file.type || '') && Math.ceil((file.size || 0) / 3) * 4 <= KODE_B64_MAX;
