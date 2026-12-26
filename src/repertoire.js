// WHAT IT HAS PERFORMED THAT WAS WORTH KEEPING (25 December 2026).
//
// A performance went when the page did (holo-tape.mjs). One that they keep stays: on this device, under this account, by a
// name, to be seen again any day exactly as it was. Its AI says when it has made one it is proud of, by giving it a title as
// it plays; whether it stays is for the person to say, with a button. Nothing is kept by itself, and nothing of it is sent:
// it is in this browser's own database (IndexedDB), and it goes when they forget it or clear what this browser keeps.
//
// Fetched when it is first wanted (holo-again.js): it is no part of the front door. test/repertoire.test.mjs.
export const KEPT_MOST = 24, FORM = 1;       // how many · the form the scenes are written down in: one of another form is not played
const DB = 'y3k-performances', NAMES = 'names', TAPES = 'tapes';

/** A name for one: its AI's own title, or what its longest scene was, or the day. */
export function nameFor(tape, title = '', at = new Date()) {
  const tidy = (t) => String(t || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^["'“]+|["'”.]+$/g, '').slice(0, 60).trim();
  const own = tidy(title); if (own) return own;
  const seen = [...(tape?.scenes || [])].slice(1).filter((e) => e.s.seen).sort((a, b) => b.s.until - a.s.until)[0];
  return tidy(seen?.s.seen) || at.toLocaleDateString('en', { day: 'numeric', month: 'long' });
}

/** What its AI is told of one it comes back to: its name, what it was from scene to scene, and the two scenes that were watched longest, as it wrote them. */
export function rememberOf(tape, name = '') {
  const own = (tape?.scenes || []).filter((e, i) => i && e.s.text), long = [...own].sort((a, b) => b.s.until - a.s.until).slice(0, 2).sort((a, b) => a.at - b.at);
  return own.length ? { name: String(name).slice(0, 80), was: own.map((e) => e.s.seen).filter(Boolean).slice(0, 16), heart: long.map((e) => e.s.text).join('\n').slice(0, 2600), opens: own[0].s.text, theme: tape.theme || '' } : null;
}

const done = (rq) => new Promise((yes, no) => { rq.onsuccess = () => yes(rq.result); rq.onerror = () => no(rq.error); });
const over = (tx) => new Promise((yes, no) => { tx.oncomplete = () => yes(true); tx.onabort = tx.onerror = () => no(tx.error); });

/** The shelf of one browser. Every call is of one account (`of`), and none gives or takes away what is another's. */
export function createRepertoire({ db = globalThis.indexedDB, now = () => Date.now(), store = globalThis.localStorage } = {}) {
  let opened = null;
  const open = () => (opened ||= new Promise((yes, no) => {
    const rq = db.open(DB, 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore(NAMES, { keyPath: 'id' }); rq.result.createObjectStore(TAPES, { keyPath: 'id' }); };
    rq.onsuccess = () => { rq.result.onversionchange = () => { rq.result.close(); opened = null; }; yes(rq.result); };
    rq.onerror = () => no(rq.error); rq.onblocked = () => no(new Error('blocked'));
  }).catch((e) => { opened = null; throw e; }));
  /** From the newest: { id, name, at, seconds, proud }. */
  async function list(of) {
    if (!of) return [];
    const all = await done((await open()).transaction(NAMES).objectStore(NAMES).getAll());
    return all.filter((x) => x.of === of && x.form === FORM).sort((a, b) => b.at - a.at);
  }
  // how many there are, for the page to know without opening any of this (main.js keepsSome)
  const count = async (of) => { try { store?.setItem(`y3k.kept.${of}`, String((await list(of)).length)); } catch { /* private mode */ } };
  return {
    list,
    /** → its line in the list, or null when there is no more room. */
    async keep(of, tape, title = '', from = null) {
      if (!of || !tape || (await list(of)).length >= KEPT_MOST) return null;
      const at = now(), line = { id: `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, of, form: FORM, name: nameFor(tape, title || (from ? `${from.name.slice(0, 50)} · ${from.nth}` : ''), new Date(at)), at, ...(from ? { from: from.id, first: from.name, nth: from.nth } : {}), seconds: tape.seconds, proud: !!title };
      const tx = (await open()).transaction([NAMES, TAPES], 'readwrite'), end = over(tx);
      tx.objectStore(NAMES).put(line); tx.objectStore(TAPES).put({ id: line.id, of, tape }); await end; await count(of); return line;
    },
    async tape(of, id) { const r = await done((await open()).transaction(TAPES).objectStore(TAPES).get(id)); return r && r.of === of ? r.tape : null; },
    async forget(of, id) {
      if (!(await list(of)).some((x) => x.id === id)) return false;
      const tx = (await open()).transaction([NAMES, TAPES], 'readwrite'), end = over(tx);
      tx.objectStore(NAMES).delete(id); tx.objectStore(TAPES).delete(id); await end; await count(of); return true;
    },
  };
}
