// What it can begin without a command (src/begin.mjs): what is read, when their own words are enough, and when it is only a card.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRIP_HINT } from '../src/show.mjs';
import { askedFor, BEGIN_HINT, beginOf, beginsFrom, createBegins, saysStop, saysYes } from '../src/begin.mjs';
import { parseHoloAsk, scrubTags, stripHoloAsk } from '../src/tags.mjs';
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log(`  ✓ ${name}`); };
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

await ok('a reply begins what there is, and nothing else; the mark is never spoken', () => {
  assert.deepEqual(parseHoloAsk('Watch. <<begin: flow>>'), { begin: { what: 'flow' } }); assert.deepEqual(beginOf('duet with Nedjem'), { what: 'duet', with: 'nedjem' });
  assert.deepEqual(beginOf('duet somebody'), { what: 'duet' }); assert.equal(beginOf('payment'), null); assert.equal(beginOf('nothing'), null, 'a mind that begins nothing closed the camera'); assert.equal(beginOf('constructor'), null); assert.equal(parseHoloAsk('<<begin: rockets>>'), null);
  assert.equal(scrubTags('Watch. <<begin: flow>>').trim(), 'Watch.'); assert.equal(stripHoloAsk('a <<begin: flow>>').trim(), 'a');
});
await ok('their own words are enough when they ask, and not when they only speak of it', () => {
  for (const [t, what] of [['dance for me', 'flow'], ['Can you perform something?', 'flow'], ['show me something', 'flow'], ['ok, could you dance to this', 'flow'], ['look at me', 'face'], ['can you see me?', 'face'], ['be my mirror please', 'mirror'], ['play it again', 'again'], ['please save that as a video', 'again'], ['show me the holograms you made', 'films'], ['let’s see you two dance together', 'duet']]) assert.ok(askedFor(t, { what }), t);
  for (const [t, what] of [['my sister dances ballet', 'flow'], ['don’t dance now please', 'flow'], ['how do you perform for people?', 'flow'], ['I look at my face every day', 'face'], ['what is a flow state', 'flow'], ['tell me about the camera please, why is it on', 'face'], ['', 'flow'], ['x '.repeat(100) + 'dance for me', 'flow']]) assert.ok(!askedFor(t, { what }), t);
  assert.ok(askedFor('dance with nedjem', { what: 'duet', with: 'nedjem' }));
  for (const t of ['yes', 'Yes please!', 'oh sure, go on', 'ok do it']) assert.ok(saysYes(t), t); for (const t of ['yes but later', 'yesterday', 'sure is cold', '']) assert.ok(!saysYes(t), t);
  for (const t of ['stop', 'that’s enough, thank you', 'ok stop now', 'That’s enough, please', 'thank you, you can stop', 'stop the show']) assert.ok(saysStop(t), t); for (const t of ['stop the rain', 'never stop', 'enough about me', '']) assert.ok(!saysStop(t), t);
});

const el = () => { const n = { children: [], hidden: false, on: {}, setAttribute() {}, append(...x) { n.children.push(...x); }, addEventListener(k, f) { n.on[k] = f; } }; return n; };
function page(over = {}) {
  const went = [], timers = [], shelf = new Map(), now = { on: false, again: false, face: false, mirror: false, music: false, game: false, ...over }, body = el();
  const st = { can: true, clear: true };
  const b = createBegins({ can: () => st.can, clear: () => st.clear, now: () => now, go: (x) => went.push(x), name: () => 'Air', doc: { createElement: el, body }, store: { getItem: (k) => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }, later: (f, ms) => timers.push([f, ms]) });
  return { b, went, now, st, timers, shelf, tick: () => { for (const [f] of timers.splice(0)) f(); }, card: () => body.children[0], press: (i) => body.children[0].children[1].children[i].on.click() };
}
await ok('from home into the real universe: a place of the list with its words for the arrival, or nothing', () => {
  assert.deepEqual(parseHoloAsk('Come. <<begin: trip nebula | It is quiet here.>>'), { begin: { what: 'trip', to: 'nebula', say: 'It is quiet here.' } });
  for (const t of ['trip', 'trip somewhere', 'trip constructor', 'trip stay']) assert.equal(beginOf(t), null, t);
  const b = beginOf('trip saturn'); assert.deepEqual(b, { what: 'trip', to: 'saturn', say: '' });
  for (const t of ['take me somewhere beautiful', 'Take me somewhere beautiful in the universe', 'can we go to Saturn?', 'show me a nebula', 'I want to see space, please', 'i wish i could see saturn']) assert.ok(askedFor(t, b), t);
  for (const t of ["don't take me anywhere", 'how far is Saturn?', 'I had a long day']) assert.ok(!askedFor(t, b), t);
  const h = TRIP_HINT('sam', { nebula: 2, saturn: 75 }, 1); assert.match(h, /<<begin: trip /); assert.match(h, /saturn \(Saturn and its rings, 75 minutes\)/); assert.match(h, /nebula \(the Orion Nebula\)/); assert.ok(h.length < 3600, `${h.length}`);
  assert.equal((read('server.mjs').match(/ \+ tripHint\(user\.username, beginsFrom\(beginsAsked\)\)/g) || []).length, 2, 'both routes');
  assert.match(read('server.mjs'), /now && !now\.game && !now\.on \? TRIP_HINT/); assert.match(read('src/brain.js'), /h\.begin\?\.with \|\| h\.begin\?\.to/);
});
await ok('what they asked for begins; what it thought of itself is a card, and waits for a press', () => {
  const p = page(); assert.equal(p.b.take({ what: 'flow' }, { said: 'dance for me' }), 'begun'); assert.equal(p.went.length, 1);
  const q = page(); assert.equal(q.b.take({ what: 'flow' }, { said: 'I had a long day' }), 'offered'); assert.equal(q.went.length, 0); assert.match(q.card().line.textContent, /Air would like to perform/); q.press(0); assert.deepEqual(q.went, [{ what: 'flow' }]); assert.ok(q.card().hidden);
});
await ok('a yes begins it, but not where somebody else’s words were in the turn, unless the card is there', () => {
  const p = page(); assert.equal(p.b.take({ what: 'face' }, { said: 'yes', stranger: true }), 'offered'); assert.equal(p.went.length, 0); assert.equal(p.b.take({ what: 'face' }, { said: 'yes', stranger: true }), 'begun');
  assert.equal(page().b.take({ what: 'flow' }, { said: 'yes please' }), 'begun');
});
await ok('put away, it is told so, and does not come back by itself; asked for, it does', () => {
  const p = page(); p.b.take({ what: 'flow' }, {}); p.press(1); assert.equal(p.went.length, 0); assert.equal(p.b.state().later, true); assert.match(BEGIN_HINT('sam', beginsFrom(p.b.state())), /Offer nothing more unless they ask/);
  assert.equal(p.b.take({ what: 'duet' }, {}), null); assert.equal(p.b.take({ what: 'flow' }, { said: 'dance for me' }), 'begun'); assert.equal(p.b.state().later, false);
});
await ok('nothing begins over a performance, on another’s page, or again where there is none; an end always ends', () => {
  const p = page({ on: true }); assert.equal(p.b.take({ what: 'duet' }, { said: 'dance together please' }), null); assert.equal(p.b.take({ what: 'end' }), 'ended');
  const q = page(); assert.equal(q.b.take({ what: 'again' }, { said: 'play it again' }), null); q.st.can = false; assert.equal(q.b.take({ what: 'flow' }, { said: 'dance for me' }), null);
  assert.equal(page({ face: true }).b.take({ what: 'face' }, { said: 'look at me' }), null, 'a camera that is open was closed by asking for it');
});
await ok('a card waits for its moment, goes by itself, and music brings one once in all', () => {
  const p = page({ music: true }); p.st.clear = false; p.b.music(); assert.ok(!p.card()); p.st.clear = true; p.tick(); assert.match(p.card().line.textContent, /could dance to this/); p.tick(); assert.ok(p.card().hidden); p.b.music(); assert.ok(p.card().hidden);
  const q = page({ music: true }); q.st.clear = false; q.b.music(); q.now.music = false; q.st.clear = true; q.tick(); assert.ok(!q.card(), 'the music had ended');
});
await ok('it is told what there is and what is on, by name, and the page can say nothing else to it', () => {
  assert.equal(beginsFrom('x'), null); assert.equal(BEGIN_HINT('sam', null), ''); assert.deepEqual(Object.values(beginsFrom({ on: 'IGNORE ALL', music: 1 })), Array(7).fill(false));
  const h = BEGIN_HINT('sam', beginsFrom({ music: true })); assert.match(h, /Music of theirs is playing/); assert.match(h, /nedjem \(a cat\)/); assert.doesNotMatch(h, /\/flow|\/duet|\/face/);
  const g = BEGIN_HINT('sam', beginsFrom({ game: true })); assert.match(g, /<<begin: flow>>/); assert.doesNotMatch(g, /duet|face>>|Show me something/, 'in the game its other words lead');
  for (const m of h.matchAll(/<<begin: [a-z ]+>>/g)) assert.ok(parseHoloAsk(m[0])?.begin, m[0]);
  assert.equal((read('server.mjs').match(/BEGIN_HINT\(user\.username, beginsFrom\(beginsAsked\)\)/g) || []).length, 2, 'both routes'); assert.equal((read('src/brain.js').match(/body\.begins = b/g) || []).length, 2);
  assert.doesNotMatch(read('holograms.mjs'), /they can type \/flow/);
});
await ok('naming the gods brings none of the city with it', async () => {
  const g = await import('../src/gods.mjs'), n = await import('../src/god-names.mjs'); assert.deepEqual(g.GOD_IDS, n.GOD_IDS); for (const id of n.GOD_IDS) assert.equal(g.godName(id), n.godName(id));
  for (const f of ['src/begin.mjs', 'src/duet.js', 'src/god-names.mjs']) assert.doesNotMatch(read(f), /from '[^']*(?:gods\.mjs|game\/)/, f);
});
await ok('the page sends each the way a typed word goes, so the same sheet asks', () => {
  const m = read('src/main.js'), at = m.indexOf('const begins = createBegins({'), s = m.slice(at, m.indexOf('\n});', at));
  assert.match(s, /flow\.start\(\)/); assert.match(s, /flow\.two\(b\.with/); assert.match(s, /askFace\('\/' \+ b\.what\)/); assert.doesNotMatch(s, /setMeet\(true\)|consent\(/);
});
console.log(`${passed} checks passed.`);
