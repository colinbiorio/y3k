// THE PERFORMANCES THEY KEEP (src/repertoire.js), and the card they stand on (src/holo-again.js). Run: node test/repertoire.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { FORM, KEPT_MOST, createRepertoire, nameFor } from '../src/repertoire.js';
import { createTape } from '../src/holo-tape.mjs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
/** As much of a browser's database as is used here: what goes in is copied, and comes out a copy. */
function base() {
  const stores = {}, later = (rq, v) => { queueMicrotask(() => { rq.result = v; rq.onsuccess?.(); }); return rq; };
  const db = { createObjectStore: (n) => { stores[n] = new Map(); }, close() {}, transaction() { const tx = { objectStore: (n) => ({
    getAll: () => later({}, structuredClone([...stores[n].values()])), get: (id) => later({}, structuredClone(stores[n].get(id))), put: (v) => { stores[n].set(v.id, structuredClone(v)); return {}; }, delete: (id) => { stores[n].delete(id); return {}; } }) }; setTimeout(() => tx.oncomplete?.()); return tx; } };
  return { stores, open() { const rq = { result: db }; queueMicrotask(() => { if (!stores.names) rq.onupgradeneeded(); rq.onsuccess(); }); return rq; } };
}
const tapeOf = (...seen) => { const t = createTape(); seen.forEach((s, i) => t.scene({ seconds: 9, seen: s }, i * 9)); return t.end(seen.length * 9); };
{ // its name: its AI's own, or what it was, or the day
  assert.equal(nameFor(tapeOf('my own body', 'geese'), ' “the long way home.” '), 'the long way home'); assert.equal(nameFor(tapeOf('my own body', 'geese over the hills'), ''), 'geese over the hills');
  assert.equal(nameFor(tapeOf('my own body', ''), '', new Date(2026, 11, 25)), 'December 25'); assert.ok(nameFor(null, 'x'.repeat(200)).length <= 60); assert.doesNotMatch(nameFor(null, 'a <b>c</b>'), /[<>]/); }
{ // what is kept comes back as it was, and is one account's only
  const db = base(); let at = 1000; const r = createRepertoire({ db, now: () => (at += 1000) }), T = { ...tapeOf('a', 'b'), ending: [{ voice: 'keys' }], with: { tape: tapeOf('c', 'd'), at: 2 } };
  const a = await r.keep('7', T, 'the first'), b = await r.keep('7', tapeOf('a', 'moths')); assert.deepEqual((await r.list('7')).map((x) => x.name), ['moths', 'the first']); assert.equal(a.proud, true); assert.equal(b.proud, false);
  assert.deepEqual(await r.tape('7', a.id), T); assert.deepEqual(await r.list('8'), []); assert.equal(await r.tape('8', a.id), null); assert.equal(await r.forget('8', a.id), false); assert.deepEqual(await r.list(''), []); assert.equal(await r.keep('', T), null);
  assert.equal(await r.forget('7', a.id), true); assert.equal(await r.tape('7', a.id), null); assert.equal(db.stores.tapes.size, 1);
  while ((await r.list('7')).length < KEPT_MOST) await r.keep('7', T); assert.equal(await r.keep('7', T), null, 'there is an end to the room'); assert.ok(await r.keep('8', T), '…for each of them');
  db.stores.names.get(b.id).form = FORM + 1; assert.ok(!(await r.list('7')).some((x) => x.id === b.id), 'one written down in another form is not played'); }
{ // the card: kept, left for another, come back to, forgotten at the second press
  const { createAgain } = await import('../src/holo-again.js'), ui = {}, notes = []; let who = '7';
  const node = () => { const n = { dataset: {}, style: { setProperty() {} }, append() {}, setAttribute(k, v) { if (k === 'aria-label') ui[v] ||= n; }, addEventListener(t, f) { if (t === 'click') n.press = f; }, className: '', classList: { add() {}, remove() {}, toggle(c, v) { n[c] = v; } }, textContent: '' }; return n; };
  const doc = { hidden: false, createElement: () => node(), addEventListener() {}, body: { append() {}, classList: { add() {}, remove() {}, toggle() {} } } }, settle = () => new Promise((r) => setTimeout(r, 30));
  const rep = createRepertoire({ db: base() }); await rep.keep('7', tapeOf('a', 'an older one')); const first = tapeOf('a', 'b'), shelf = { tape: first, of: '7', title: 'the tide' }, ready = [];
  const stage = { film: null, time: 0, from: 0, playing: true, able: () => true, leave() {} }, again = createAgain({ stage, sound: { stop() {}, away() {} }, shelf, note: (s) => notes.push(s), here: () => true, whose: () => who, store: async () => rep, ready: async (t) => { ready.push(t); }, doc });
  again.offer(); await settle(); assert.match(notes.join(), /proud of this one, and calls it “the tide”/); const { 'Keep it on this device': hold, 'The one before': back, 'The one after': next, 'Forget this one': gone } = ui;
  assert.equal(hold['is-proud'], true); assert.equal(gone.hidden, true); assert.equal(back.hidden, false);
  back.press(); await settle(); assert.equal(shelf.name, 'an older one'); assert.equal(hold.hidden, true); assert.equal(ready.length, 1, 'what it needs was fetched first');
  next.press(); await settle(); assert.equal(shelf.tape, first, 'what was performed just now is not lost by looking at another'); assert.equal(shelf.title, 'the tide');
  hold.press(); await settle(); assert.deepEqual((await rep.list('7')).map((x) => x.name), ['the tide', 'an older one']); assert.equal(shelf.name, 'the tide');
  gone.press(); await settle(); assert.equal((await rep.list('7')).length, 2, 'one press asks'); gone.press(); await settle(); assert.deepEqual((await rep.list('7')).map((x) => x.name), ['an older one']); assert.equal(shelf.name, 'an older one', 'and the next one stands there');
  who = '8'; assert.equal(again.has, false, 'somebody else has signed in'); assert.equal(await again.open(), false); again.hide(); }
{ // it is asked for a name once there is something to name, until it has given one, and never in a duet
  const { flowAsk, PROUD_AFTER } = await import('../flow.mjs'), been = Array(PROUD_AFTER).fill('x'); assert.match(flowAsk({ been }), /the word title, a colon/); assert.doesNotMatch(flowAsk({ been: ['x'] }) + flowAsk({ been, named: true }) + flowAsk({ been, duet: { name: 'Nedjem', guest: true } }), /the word title/); assert.match(src('src/holo-flow.js'), /title\\s\*\[:=\]/); assert.match(src('src/main.js'), /performances\?\$/);
  assert.match(src('src/holo-again.js'), /await import\('\.\/repertoire\.js'\)/, 'fetched when it is wanted'); }
assert.match(src('src/holo-flow.js'), /createAgain\(\{[^\n]*\bguest, mate:/, 'the one who came to a duet is asked who began it, when it is seen again: given only “yes, a guest”, every frame of hers was an error'); assert.match(src('src/duet.js'), /w\.tape\.name = d\.name/);
{ // …and it comes back to one: what it is told of it, what is counted, and that it is agreed to by itself, in the terms' own words
  const { rememberOf } = await import('../src/repertoire.js'), { flowAsk } = await import('../flow.mjs'), t = createTape(); [['my own body', 9], ['geese', 14], ['a town', 5], ['the sea', 20]].reduce((at, [seen, n]) => { t.scene({ seconds: n, seen, text: `scene ${n}s: ${seen}` }, at); return at + n; }, 0);
  const T = { ...t.end(48), theme: 'keys C4*2 E4 every .5' }, it = rememberOf(T, 'the way home'); assert.deepEqual(it.was, ['geese', 'a town', 'the sea']); assert.equal(it.opens, 'scene 14s: geese'); assert.match(it.heart, /geese[\s\S]*the sea/); assert.doesNotMatch(it.heart, /town/); assert.equal(rememberOf(null), null);
  const ask = flowAsk({ anew: it, host: 'wren' }); assert.match(ask, /made before, and asked you to make it again: "the way home"/); assert.match(ask, /scene 20s: the sea/); assert.doesNotMatch(flowAsk({}), /COME BACK/);
  const rep = createRepertoire({ db: base(), store: null }), a = await rep.keep('7', T, 'the way home'), b = await rep.keep('7', T, '', { id: a.id, name: a.name, nth: 2 }); assert.equal(b.name, 'the way home · 2'); assert.equal(b.from, a.id); assert.equal((await rep.keep('7', T, 'home, from the sea', { id: a.id, name: a.name, nth: 3 })).name, 'home, from the sea');
  assert.match(src('src/main.js'), /kind: 'anew', terms: 'terms-flow'/); assert.match(src('legal.html'), /if you ask your presence to make a kept one anew, its name and what your presence wrote for it go to that mind too/); assert.match(src('server.mjs'), /anew: guest \|\| pair \|\| !b\.anew/); }
console.log('repertoire: ok'); process.exit(0);
