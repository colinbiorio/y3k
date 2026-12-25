// ITS PLACES, ON THE PAGE (place.mjs, place-stage.js; the server's half is places.mjs).
//
// The presence wishes for a place in a reply (tags.mjs parseHoloAsk, <<place: …>>),
// or its person does (/place, or Settings → Room). The site has it written
// (/api/place) and every piece is put up as soon as it is whole, sky first, out of
// whatever was there before. Then it is kept, and going back to it is a word.
//
// A few lines in the language itself change the place they are in at once, and
// nothing is asked of a mind for it: dusk can fall in the middle of a sentence.
import { isChange, placeWhole, placeWith, readPlace } from './place.mjs';
import { readWalk } from './walk.mjs';
import { FIRST_PLACES } from './first-places.mjs';
import { colorOf } from './tags.mjs';

const HERE = 'y3k.place';        // the one they are in, so that a page that opens can put it up before it has asked anybody
const DRAFT = 'own:new';
const SETTLED_MS = 5000;         // from its last line to all of it standing (place-stage.js fades each piece in)
const LOOKS = 'y3k.place.looks', WALKED = 'y3k.place.walked';
/** Does it look at each place it makes, and mend it? One more call on its person's mind, so it can be turned off. */
export const looks = () => { try { return localStorage.getItem(LOOKS) !== '0'; } catch { return true; } };
export const setLooks = (on) => { try { localStorage.setItem(LOOKS, on ? '1' : '0'); } catch { /* private mode */ } };
const plain = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/^(the|a|an) /, '').trim();

/** What Settings shows of them: every place there is, and what can be done. Filled in by createPlaces. */
export const standing = { all: FIRST_PLACES.map((p) => ({ ...p, first: true })), changed: () => {}, make: null, forget: null };
const opened = (src) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = src; });
/** The picture they gave, drawn again: small enough to send, and without what a camera writes into a file (where it was taken). */
async function redrawn(b64, side = 1000) {
  const i = await opened('data:;base64,' + b64); if (!i) return null; const k = Math.min(1, side / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
/** The picture they gave, and the place made from it, in one picture side by side: one is all that a mind is sent. */
async function beside(photo, seen, h = 500) {
  const [a, b] = await Promise.all([opened('data:image/jpeg;base64,' + photo), opened(seen)]); if (!a || !b) return null;
  const w = Math.min(900, Math.round(a.width * h / a.height)), c = document.createElement('canvas'), ctx = c.getContext('2d'), wide = Math.round(b.width * h / b.height); c.width = w + 12 + wide; c.height = h;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, h); const k = Math.max(w / a.width, h / a.height); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.drawImage(a, (w - a.width * k) / 2, (h - a.height * k) / 2, a.width * k, a.height * k); ctx.restore(); ctx.drawImage(b, w + 12, 0, wide, h);
  return c.toDataURL('image/jpeg', 0.82).split(',')[1];
}
/** Three colours of its sky and one of its ground: a place at a glance. */
export function swatch(text) {
  const p = readPlace(text, { colorOf }); if (!p) return '';
  return `linear-gradient(${p.sky[0]}, ${p.sky[1]} 38%, ${p.sky[2]} 62%, ${p.sea?.c || p.land?.c || p.sky[3]} 63%, ${p.land?.c || p.sea?.c || p.sky[3]})`;
}

export function createPlaces({ body, fields, said, note, enter, here = () => true, room = () => 'room', refused = () => false, signedIn = () => true, doc = globalThis.document }) {
  let mine = [], job = null, leftFrom = null;
  const made = (text) => readPlace(text, { colorOf });
  const put = (id, text) => { const p = made(text); if (p) body.composePlace(id, p); return p; };
  const find = (id) => mine.find((p) => p.id === id) || FIRST_PLACES.find((p) => p.id === id) || null;
  const store = (p) => { try { localStorage.setItem(HERE, JSON.stringify({ id: p.id, title: p.title, text: p.text })); } catch { /* private mode */ } };
  function tell() { standing.all = [...mine, ...FIRST_PLACES.map((p) => ({ ...p, first: true }))]; standing.changed(); }

  for (const p of FIRST_PLACES) put(p.id, p.text);
  try { const p = JSON.parse(localStorage.getItem(HERE) || 'null'); if (p && /^own:/.test(p.id) && typeof p.text === 'string') put(p.id, p.text); } catch { /* nothing kept */ }

  const call = async (method, b) => {
    const r = await fetch('/api/place', method === 'GET' ? {} : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...fields(), ...b }) });
    const j = await r.json().catch(() => ({})); return refused(j) ? null : j;
  };
  const mineOf = (p) => ({ ...p, id: 'own:' + p.id });
  async function refresh() {
    if (!signedIn()) { mine = []; tell(); return; }
    try { const j = await call('GET'); if (!Array.isArray(j?.places)) return; mine = j.places.map(mineOf); for (const p of mine) if (p.id !== room()) put(p.id, p.text); else if (p.text !== shown(p.id)) put(p.id, p.text); tell(); } catch { /* offline: what is here stays */ }
  }
  const shown = (id) => { try { const p = JSON.parse(localStorage.getItem(HERE) || 'null'); return p?.id === id ? p.text : null; } catch { return null; } };
  function go(p) { put(p.id, p.text); store(p); enter(p.id); canWalk(); }
  // Said once in this browser, when a place has stood for a while and nobody has moved in it.
  function canWalk() {
    try { if (localStorage.getItem(WALKED)) return; } catch { return; }
    setTimeout(() => { if (!here() || doc.hidden || !body.walk?.here || job) return; try { if (localStorage.getItem(WALKED)) return; localStorage.setItem(WALKED, '1'); } catch { return; } if (body.walk.here.out) return;
      note(matchMedia('(pointer: coarse)').matches ? 'You can walk here. Drag to look about; tap twice where you want to go.' : 'You can walk here. Drag to look about; click twice where you want to go, or scroll.'); }, 9000);
  }

  // ---- a few lines of the one that is on, written again -----------------------
  async function change(lines) {
    const p = find(room()); if (!p) return false;
    const text = placeWith(p.text, lines); if (!made(text)) return false;
    put(p.id, text);                                    // seen now; kept when the site has it
    const was = p.text; if (mine.includes(p)) { p.text = text; store(p); }
    if (!signedIn()) return true;
    try {
      const j = await call('POST', { change: mine.includes(p) ? { id: p.id.slice(4), lines } : { first: p.id, lines } });
      if (j?.place) { const q = mineOf(j.place), i = mine.findIndex((o) => o.id === q.id); if (i < 0) { mine.unshift(q); put(p.id, was); go(q); } else mine[i] = q; tell(); }
    } catch { /* offline: it stands for as long as the page does */ }
    return true;
  }

  // One ask of the site that is written while we wait: what comes is handed to part(), and → { done, mended } or { why }.
  async function write(b, ctl, part = () => {}) {
    let why = null, done = null, idle = 0; const alive = () => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 120000); };
    try {
      alive();
      const res = await fetch('/api/place', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ ...b, ...fields() }) });
      if (!(res.headers.get('content-type') || '').includes('event-stream')) { const j = await res.json().catch(() => ({})); refused(j); return { why: j.why || 'none' }; }
      const read = res.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done: over } = await read.read(); if (over) break;
        alive(); buf += dec.decode(value, { stream: true });
        for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
          const ev = /^event: (.*)$/m.exec(buf.slice(0, i))?.[1], data = /^data: (.*)$/m.exec(buf.slice(0, i))?.[1]; if (!ev || !data) continue;
          const p = JSON.parse(data); if (ev === 'part') part(p.add); else if (ev === 'done') done = p; else if (ev === 'error') why = p.why || 'none';
        }
      }
    } catch { why ||= 'offline'; } finally { clearTimeout(idle); }
    return done ? { done: done.place, mended: done.mended } : { why: why || 'none' };
  }
  // IT LOOKS AT WHAT IT MADE, once, when all of it stands: a picture of the place without the body goes to the same mind,
  // and what it writes again changes under them. Never when they have gone elsewhere, or changed it themselves.
  async function look(p, wish, photo = null) {
    const still = () => looks() && here() && !doc.hidden && !body.stage?.on && room() === p.id && find(p.id)?.text === p.text;
    if (job || !still()) return; const seen = body.placePicture?.(800, 500); if (!seen) return;
    const picture = (photo && await beside(photo, seen)) || seen.split(',')[1]; if (job || !still()) return;
    const ctl = job = new AbortController(); ctl.looking = true; const r = await write({ mend: p.id.slice(4), picture, wish, ...(photo ? { from: true } : {}) }, ctl); if (job === ctl) job = null;
    if (!r.mended) return; const q = mineOf(r.done), i = mine.findIndex((o) => o.id === q.id); if (i < 0) return;
    mine[i] = q; if (room() === q.id) { put(q.id, q.text); store(q); note('It looked at the place, and mended it. /place undo puts it back.'); } tell();
  }

  // ---- one made whole -----------------------------------------------------------
  async function make(wish, picture = null) {
    if (job?.looking) { job.abort(); job = null; }           // a new place is worth more than another look at the last
    if (job) { note('It is still making the last one.'); return false; }
    const mineNow = job = new AbortController(), from = room(), now = find(from); leftFrom = from;
    let text = '', cut = 0, up = false;
    note(picture ? 'Making the place in your picture. It appears as it is written.' : 'Making a place. It appears as it is written.');
    const show = (whole) => {
      if (!put(DRAFT, whole)) return;
      if (!up && here()) { up = true; enter(DRAFT); }
    };
    if (picture) picture = await redrawn(picture) || picture;
    const { done, why } = await write({ wish, now: now && !picture ? now.text : '', said: said(), ...(picture ? { picture } : {}) }, mineNow, (add) => { text += add; const n = placeWhole(text); if (n > cut) { cut = n; show(text.slice(0, n)); } });
    if (job === mineNow) job = null;
    if (done) { const p = mineOf(done); mine = [p, ...mine].slice(0, 24); put(p.id, p.text); tell(); if (!up || room() === DRAFT) { if (here()) go(p); } note(`${p.title}. It is kept: it can be gone back to by name.`); setTimeout(() => look(p, wish, picture), SETTLED_MS); canWalk(); return true; }
    if (up && room() === DRAFT) enter(leftFrom === DRAFT ? 'room' : leftFrom);          // half a place is not left standing
    note(why === 'key' ? 'It cannot make a place until it has a mind to think with.' : why === 'limit' ? 'Its plan or key is at its limit for now, so the place was not made.' : 'The place did not come out this time.');
    return false;
  }

  /** What was wished for: a name goes there, lines in the language change where they are, and anything else is made. */
  // One step back: what it mended, or what was last changed, as it was before. Asked twice, it is as it is now.
  async function undo() {
    const p = mine.find((o) => o.id === room()); if (!p) { note('There is nothing to put back here.'); return false; }
    if (job?.looking) { job.abort(); job = null; }
    try {
      const j = await call('POST', { undo: p.id.slice(4) }); if (!j?.place) { note('There is nothing to put back here.'); return false; }
      const q = mineOf(j.place), i = mine.findIndex((o) => o.id === q.id); if (i >= 0) mine[i] = q; if (room() === q.id) { put(q.id, q.text); store(q); } tell(); note('It is as it was.'); return true;
    } catch { note('It could not be put back just now.'); return false; }
  }
  async function ask(wish, picture = null) {
    const w = String(wish || '').trim(); if (!w && !picture) return false;
    if (/^(undo|as it was|put it back)$/i.test(w) && !picture) return undo();
    // going somewhere in it (walk.mjs), alone or with lines that change it: `sun -20 2; walk pier`
    if (!picture && /\bwalk\b/i.test(w)) {
      const lines = w.split(/\n|;/).map((s) => s.trim()).filter(Boolean), rest = lines.filter((l) => !readWalk(l)), walks = lines.filter((l) => readWalk(l));
      if (walks.length && (!rest.length || isChange(rest.join('\n')))) {
        const went = here() && walks.map((l) => body.walk?.say(l)).some(Boolean); if (rest.length) return change(rest.join('\n')); if (went) return true;
        if (find(room()) && walks.every((l) => !/\s\S+\s+\S+$/.test(l.replace(/\b(to|the)\s+/gi, '')))) { note('There is nothing here by that name.'); return false; }
      }
    }
    if (isChange(w) && await change(w)) return true;
    if (picture) return make(w.replace(/\s+/g, ' '), picture);
    const name = plain(w), known = [...mine, ...FIRST_PLACES].find((p) => plain(p.title) === name);
    if (known) { if (here()) go(known); return true; }
    return make(w.replace(/\s+/g, ' '));
  }
  async function forget(id) {
    const p = mine.find((o) => o.id === id); if (!p) return;
    try { const j = await call('POST', { forget: id.slice(4) }); if (!j?.ok) return; } catch { return; }
    mine = mine.filter((o) => o !== p); if (room() === id) enter('room'); tell();
  }
  /** Chosen in Settings: its words are kept beside it for the next time the page opens. */
  const chosen = (id) => { const p = find(id); if (p) store(p); };
  standing.make = ask; standing.forget = forget; standing.chosen = chosen;
  return { ask, refresh, forget, stop: () => job?.abort(), get making() { return !!job; }, get mine() { return mine.map((p) => p.title); } };
}
