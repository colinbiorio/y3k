// YOUR PRESENCE ON YOUR OWN SIGN-IN — THE PAGE'S HALF (src/own-brain.js).
// Run: node test/own-brain-page.test.mjs
//
// Colin, 2026-10-07: "i'm signed in with y3kode but it still says sign in." It
// waited behind a checkbox nobody had ticked. These pin what replaced it, for
// every signed-in account since 2026-10-12 (it was the founder's alone): an
// account with no key thinks on Claude Code by default, a guest never, and an
// explicit choice stands; the page offers a brain only once y3kode answers and
// can think, and stops offering it when y3kode goes away; the default also
// waits for Claude Code itself and lets go of a computer that cannot think;
// and Settings → Brain reads what y3kode says about Claude Code into one state
// with one next step.
//
// And since the review of 2026-10-12: the default is only for the account
// whose y3kode it is (the pairing and y3kode's yes belong to the computer, so
// on a shared browser or desktop app the next account would have thought on
// the last one's Claude plan), and a choice of another provider made here is
// said with every turn, so another page of the account cannot override it.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { FLOOR_PREF, floorRung, floorMark } from '../src/own-brain.js';
import { cleanModel } from '../speed.mjs';
import { ownChoice, ownChoiceFor, setOwnChoice, ownDeclined, mayDefault, claudeCodeStatus, startOwnBrain, updateY3kode, waitForVersion, lookAgain, ownState, ownLive, SIGNED_OUT_WORDS, SIGNED_OUT_HERE, readOwnFailure, recentOwnFailure, noteOwnFailure,
  roomPick, roomModel, setRoomModel, setLiveModel, liveModel, ownModel, MODEL_KEYS, noteAnswered, answeredModel,
  roomEffort, roomEffortPick, roomUltracode, setRoomEffort, EFFORTS, EFFORT_KEYS, heardModels,
  roomChosen, SAME_AS_KODE, SAME_AS_KODE_LABEL, sameAsKodeLine, MODEL_NAME } from '../src/own-brain.js';
import { AUTH_FAIL } from '../y3k-code/adapters/claude.mjs';
import { SIGNED_OUT } from '../y3k-code/brain.mjs';
import { PROVIDERS } from '../y3k-code/providers.mjs';
import { LOGIN, RETIRED_LOGIN, loginCommand, toolOfLogin, signInLine } from '../src/code/sign-in.js';
import { ownFailedLine, roomFields } from '../src/brain.js';
import { pair, movePairing, forgetPairing, savedPairing } from '../src/code/transport.js';
import { watchForEngine } from '../src/code/onboard.js';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
// this browser's pairing with y3kode, as kode saves it (src/code/transport.js)
const paired = (by) => store.set('y3k-code:pair', JSON.stringify({ port: 47821, token: 'tok', ...(by ? { by } : {}) }));
const A = { id: 'acct-a' }, B = { id: 'acct-b' };
const browser = {};                                   // a page with no desktop bridge
const desktop = { y3kCode: { cmd: async () => ({ ok: true }) } };   // the y3k app's (preload.cjs)
// another provider chosen in Settings → Brain, as it writes it: the pick, and
// the no to Claude Code with it (settings.js choose)
const chooseKeyProvider = (pick = 'openai', o) => { store.set('y3k.brainPick', pick); setOwnChoice({ provider: 'none' }, o); };

console.log('the choice:');

await ok('any account with no key thinks on Claude Code by default, on a y3kode it paired here; a guest does not', () => {
  store.clear();
  paired(A.id);
  assert.equal(ownChoice(), null);
  assert.deepEqual(ownChoiceFor(A, false, { win: browser }), { provider: 'claude', auto: true }, 'the founder\'s default is every account\'s');
  assert.equal(ownChoiceFor(A, true, { win: browser }), null, 'a key of their own comes first');
  assert.equal(ownChoiceFor(null, false, { win: browser }), null, 'a guest has no relay to offer it through');
});

await ok('an explicit choice stands: Claude Code, or another provider (stored as none)', () => {
  store.clear();
  setOwnChoice({ provider: 'claude' });
  assert.deepEqual(ownChoiceFor(A, true, { win: browser }), { provider: 'claude' });
  assert.deepEqual(ownChoiceFor(B, false, { win: desktop }), { provider: 'claude' }, 'a choice needs no pairing of its own: it was made at the computer');
  assert.equal(ownChoiceFor(null, true), null, 'not for a guest, even one this browser remembers choosing it');
  store.set('y3k.brainPick', 'anthropic');
  setOwnChoice(null);
  assert.deepEqual(ownChoice(), { provider: 'none' });
  paired(A.id);
  assert.equal(ownChoiceFor(A, false, { win: browser }), null, 'choosing another provider turns the default off');
});

await ok('a no left by the Site default there no longer is, or by the checkbox before the list, is no choice at all', async () => {
  // 2026-10-12: Site default stored y3k.brainPick 'site' and a no to Claude
  // Code beside it, and the checkbox before the list stored the no alone. Both
  // chose the site's key, which is gone: on that device every turn said
  // own: false for good, and the account's own sign-in was refused there.
  const brain = await import('../src/brain.js');
  for (const pick of ['site', null, 'claude']) {
    store.clear();
    paired(A.id);
    if (pick) store.set('y3k.brainPick', pick);
    store.set('y3k.ownBrain', JSON.stringify({ provider: 'none' }));
    assert.equal(ownChoice(), null, `${pick}: a lasting no to the account's own sign-in`);
    assert.equal(store.has('y3k.ownBrain'), false, `${pick}: kept, to be read as a no again`);
    store.set('y3k.ownBrain', JSON.stringify({ provider: 'none' }));
    assert.equal(ownDeclined(), false, `${pick}: this page still turns the account's own sign-in down`);
    store.set('y3k.ownBrain', JSON.stringify({ provider: 'none' }));
    assert.deepEqual(brain.keyFields(), {}, `${pick}: every turn still says own: false, so another page's offer is refused`);
    store.set('y3k.ownBrain', JSON.stringify({ provider: 'none' }));
    assert.deepEqual(ownChoiceFor(A, false, { win: browser }), { provider: 'claude', auto: true }, `${pick}: the default does not apply on its own y3kode`);
  }
  // beside a pick of a key provider, the no stands
  for (const pick of ['anthropic', 'openai', 'openrouter']) {
    store.clear();
    paired(A.id);
    chooseKeyProvider(pick);
    assert.deepEqual(ownChoice(), { provider: 'none' }, pick);
    assert.equal(ownDeclined(), true, pick);
    assert.deepEqual(brain.keyFields(), { own: false }, pick);
    assert.equal(ownChoiceFor(A, false, { win: browser }), null, pick);
  }
  // and Claude Code chosen stands, whatever a stale pick says
  store.clear();
  store.set('y3k.brainPick', 'site');
  setOwnChoice({ provider: 'claude' });
  assert.deepEqual(ownChoice(), { provider: 'claude' });
  store.clear();
});

console.log('\nwhose y3kode it is:');

await ok('a y3kode another account paired in this browser is never the default', () => {
  store.clear();
  paired(A.id);
  assert.equal(ownChoiceFor(B, false, { win: browser }), null, 'B, signed in on A\'s browser, would think on A\'s Claude plan');
  assert.equal(mayDefault(B.id, { win: browser }), false);
  assert.equal(ownChoiceFor({ username: 'no-id' }, false, { win: browser }), null, 'an account whose id is not known is nobody\'s');
  // a pairing from before the account was kept with it is nobody's to default to
  paired(null);
  assert.equal(ownChoiceFor(A, false, { win: browser }), null);
  // and no pairing at all: nothing to think through by default
  store.clear();
  assert.equal(ownChoiceFor(A, false, { win: browser }), null);
});

await ok('the desktop app\'s y3kode is nobody\'s default until the account chooses Claude Code there', () => {
  store.clear();
  paired(A.id);   // even a pairing of A's in the same storage: the bridge is what is used there
  assert.equal(ownChoiceFor(A, false, { win: desktop }), null, 'whoever installed the app, nobody signed in here said yes');
  setOwnChoice({ provider: 'claude' }, { by: A.id });
  store.delete('y3k.ownBrain');   // signed out (brain.js forgetAccount) and back: the choice itself is gone
  assert.equal(ownChoice(), null);
  assert.deepEqual(ownChoiceFor(A, false, { win: desktop }), { provider: 'claude', auto: true }, 'A chose it here: the default is A\'s');
  assert.equal(ownChoiceFor(B, false, { win: desktop }), null, 'and never the next account\'s');
});

await ok('an account that chose Claude Code on this device keeps the default; choosing another drops it', () => {
  store.clear();
  paired(A.id);
  setOwnChoice({ provider: 'claude' }, { by: B.id });
  store.delete('y3k.ownBrain');
  assert.deepEqual(ownChoiceFor(B, false, { win: browser }), { provider: 'claude', auto: true }, 'B chose it at this computer');
  assert.deepEqual(ownChoiceFor(A, false, { win: browser }), { provider: 'claude', auto: true }, 'A still has its own pairing');
  setOwnChoice({ provider: 'none' }, { by: B.id });
  store.delete('y3k.ownBrain');
  assert.equal(ownChoiceFor(B, false, { win: browser }), null, 'B chose another provider here since');
  setOwnChoice({ provider: 'claude' });   // a choice with no account to keep it under keeps none
  store.delete('y3k.ownBrain');
  assert.equal(ownChoiceFor(B, false, { win: browser }), null);
  assert.ok(!store.get('y3k.ownBrain.accounts')?.includes('null'));
});

await ok('kode keeps the account that made a pairing; another port keeps it; a new token is a new pairing', async () => {
  store.clear();
  const told = [];
  globalThis.window = { dispatchEvent: (e) => { told.push(e.type); return true; } };
  globalThis.fetch = async (url) => {
    assert.match(String(url), /^http:\/\/127\.0\.0\.1:47821\/v1\/pair$/);
    return { ok: true, status: 200, json: async () => ({ token: 'tok-1' }) };
  };
  try {
    const r = await pair(47821, 'ABCDEFGH', { by: A.id });
    assert.equal(r.ok, true);
    assert.deepEqual(savedPairing(), { port: 47821, token: 'tok-1', by: A.id });
    assert.deepEqual(told, ['y3k:pairing'], 'the page is not told, and a default waiting for this pairing never starts');
    assert.equal(mayDefault(A.id, { win: browser }), true);
    movePairing(47822, 'tok-1');   // the engine came back on another port: the same pairing
    assert.deepEqual(savedPairing(), { port: 47822, token: 'tok-1', by: A.id });
    movePairing(47823, 'tok-2');   // a token it was not made with is not A's
    assert.deepEqual(savedPairing(), { port: 47823, token: 'tok-2' });
    assert.equal(mayDefault(A.id, { win: browser }), false);
    await pair(47821, 'ABCDEFGH');  // made with nobody signed in: nobody's
    assert.equal(savedPairing().by, undefined);
    forgetPairing();
    assert.equal(savedPairing(), null);
    assert.equal(told.length, 5, 'every change is told');
  } finally { delete globalThis.window; delete globalThis.fetch; }
});

await ok('the watch that pairs from the start command pairs as the account signed in', async () => {
  const asked = [];
  await new Promise((resolve) => {
    watchForEngine({ code: 'ABCDEFGH', by: A.id, ports: [47821], every: 1, forMs: 1000,
      probeFn: async () => ({ port: 47821, preapproved: true }),
      pairFn: async (port, code, o) => { asked.push([port, code, o]); return { ok: true, token: 't0k' }; }, onFound: resolve });
  });
  assert.deepEqual(asked, [[47821, 'ABCDEFGH', { by: A.id }]]);
});

await ok('kode itself, and the code screen, tell transport.js who is pairing', async () => {
  const { readFileSync } = await import('node:fs');
  const src = (f) => readFileSync(new URL('../src/code/' + f, import.meta.url), 'utf8');
  const view = src('code-view.js');
  assert.match(view, /await pair\(port, code, \{ by: getAccount\(\)\?\.id \|\| null \}\)/, 'a code typed into kode pairs as nobody');
  assert.match(view, /by: \(\) => getAccount\(\)\?\.id \|\| null,/, 'the start command\'s watch pairs as nobody');
  assert.match(src('onboard.js'), /code, token, by: env\.by\?\.\(\) \|\| null,/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /window\.addEventListener\('y3k:pairing', syncOwnBrain\);/, 'a pairing made in kode does not start the default until the page reloads');
});

console.log('\nthe choice travels with each turn:');

await ok('another provider chosen here is said with every turn; Claude Code, or no choice, leaves it to the site', async () => {
  const brain = await import('../src/brain.js');
  store.clear();
  assert.equal(ownDeclined(), false);
  assert.deepEqual(brain.keyFields(), {}, 'nothing chosen: the account\'s default, wherever it is offered');
  setOwnChoice({ provider: 'claude' });
  assert.equal(ownDeclined(), false);
  assert.deepEqual(brain.keyFields(), {});
  chooseKeyProvider();   // a key provider with no key yet
  assert.equal(ownDeclined(), true);
  assert.deepEqual(brain.keyFields(), { own: false }, 'a phone set to another provider is answered by the laptop\'s Claude plan');
  store.set('y3k.brain', JSON.stringify({ provider: 'anthropic', key: 'sk-ant-x', model: 'm' }));
  assert.deepEqual(brain.keyFields(), { key: 'sk-ant-x', provider: 'anthropic', model: 'm', own: false }, 'a key in use is a choice too');
  store.delete('y3k.brain');
});

await ok('…and this page does not count the account\'s own sign-in as its brain once it chose another', async () => {
  const brain = await import('../src/brain.js');
  store.clear();
  globalThis.fetch = async () => ({ json: async () => ({ ownBrain: true }) });
  try {
    assert.equal(await brain.checkOwnBrain(), true, 'another page of the account offers it');
    assert.deepEqual([brain.canLive(), brain.onOwnPlan()], [true, true]);
    chooseKeyProvider();
    assert.deepEqual([brain.canLive(), brain.onOwnPlan()], [false, false], 'its life would run on a plan this page turned down, and its pages go uncharged');
    store.set('y3k.brain', JSON.stringify({ provider: 'anthropic', key: 'sk-ant-x', model: 'm' }));
    assert.deepEqual([brain.canLive(), brain.onOwnPlan()], [true, false]);
  } finally {
    globalThis.fetch = async () => ({ json: async () => ({ ownBrain: false }) });
    await brain.checkOwnBrain();
    delete globalThis.fetch;
    store.clear();
  }
});

await ok('a conversation\'s turns carry it: the stream, its fallback, and the opening; with nothing chosen here to think on, nothing goes out', async () => {
  const brain = await import('../src/brain.js');
  const sent = [];
  globalThis.fetch = async (url, o) => {
    if (url === '/api/health') return { json: async () => ({ ownBrain: true }) };   // another page of the account offers its sign-in
    sent.push([url, JSON.parse(o.body)]);
    // the stream refused before any provider was asked, so the turn is asked again unstreamed
    if (url === '/api/brain/stream') return { ok: false, body: null, headers: { get: () => 'application/json' }, json: async () => ({}) };
    return { json: async () => ({ available: false }) };
  };
  try {
    store.clear();
    // Another provider chosen here, and no key for it yet. The site has no key
    // of its own (2026-10-12) and this page turned the plan down, so there is
    // nothing to ask: no stream, no fallback, no opening, and the orb says what
    // is missing. (It used to send them all, own: false, to the site's key.)
    chooseKeyProvider();
    const r = await brain.respondStream('hello');
    const o = await brain.openingStream({});
    assert.deepEqual(sent, [], 'a turn went out with nothing chosen here to think on it');
    assert.deepEqual([r.speech, o.speech], [brain.NO_PROVIDER, brain.NO_PROVIDER]);
    // a key in use: every request carries it, and the choice
    store.set('y3k.brain', JSON.stringify({ provider: 'anthropic', key: 'sk-ant-x', model: 'm' }));
    await brain.respondStream('hello');
    await brain.openingStream({});
    assert.deepEqual(sent.map(([u]) => u), ['/api/brain/stream', '/api/brain', '/api/brain/stream']);
    for (const [u, b] of sent) assert.deepEqual([b.key, b.own], ['sk-ant-x', false], u + ' was sent without the choice made here');
    sent.length = 0;
    store.delete('y3k.brain');
    // Claude Code chosen: the first turn waits for the site to say the sign-in
    // is offered (/api/health), and goes without `own`
    setOwnChoice({ provider: 'claude' });
    await brain.respondStream('hello');
    assert.deepEqual(sent.map(([u]) => u), ['/api/brain/stream', '/api/brain'], 'the first turn did not wait for the sign-in to be offered');
    for (const [u, b] of sent) assert.ok(!('own' in b), u + ': Claude Code chosen, and the site was told no');
  } finally {
    globalThis.fetch = async () => ({ json: async () => ({ ownBrain: false }) });
    await brain.checkOwnBrain();
    delete globalThis.fetch; brain.resetHistory(); store.clear();
  }
});

await ok('on the person\'s own plan, a turn the relay refused as busy or full says so, not the plan\'s limit', async () => {
  // A busy coding session's translator took both of the turns y3kode takes at
  // once, the person's own line was refused 'busy', and the orb said
  // OWN_FAILED: "If your Claude plan has reached its usage limit". The site
  // names the relay's own refusals (own-relay.mjs OWN_WHYS), and each has its
  // own line.
  const brain = await import('../src/brain.js');
  const enc = new TextEncoder();
  const sse = (text) => {
    const parts = [enc.encode(text)];
    return { ok: true, headers: { get: () => 'text/event-stream' }, body: { getReader: () => ({ read: async () => (parts.length ? { value: parts.shift(), done: false } : { done: true }) }) } };
  };
  const asked = [];
  let why;
  globalThis.fetch = async (url) => {
    asked.push(url);
    if (url === '/api/health') return { json: async () => ({ ownBrain: true }) };   // a page of the account offers its sign-in
    if (url === '/api/brain/stream') return sse(`event: error\ndata: ${JSON.stringify({ error: 'unavailable', reason: 'upstream', ...(why ? { why } : {}) })}\n\n`);
    return { json: async () => ({ available: false, reason: 'upstream', ...(why ? { why } : {}) }) };
  };
  try {
    store.clear();
    assert.equal(await brain.checkOwnBrain(), true);
    for (why of ['own-busy', 'own-full']) {
      asked.length = 0;
      const r = await brain.respondStream('hello');
      assert.equal(r.speech, brain.whyLine(why), why);
      assert.equal(r.why, why);
      assert.deepEqual(asked, ['/api/brain/stream'], `${why}: asked again unstreamed, one more turn where there was no room`);
      const f = await brain.respond('hello');
      assert.equal(f.speech, brain.whyLine(why), why);
      for (const x of [r, f]) {
        assert.ok(x.notice && x.local, `${why}: put on the air`);
        assert.notEqual(x.speech, brain.OWN_FAILED);
        assert.ok(!/usage limit|plan/i.test(x.speech), `${why} blames the plan: ${x.speech}`);
        assert.ok(!/—/.test(x.speech));
      }
    }
    // own-busy is also the relay's own MAX_JOBS, which refuses before y3kode
    // is asked (and was, until 2026-10-12, a shared address holding its whole
    // share of the relay): the line says what is true of each
    assert.match(brain.whyLine('own-busy'), /^Your presence is already thinking as much as it can at once\./);
    assert.ok(!/y3kode/.test(brain.whyLine('own-busy')), 'own-busy blames y3kode for the relay\'s own bound');
    assert.match(brain.whyLine('own-full'), /^The site is holding as many turns as it can for everyone just now\./);
    assert.ok(!brain.WHYS.some((w) => brain.OWN_WHYS.includes(w)), 'a reason that names no provider is in the list of those that do');
    // a turn on the plan that failed for a reason the site could not name keeps OWN_FAILED
    why = undefined;
    asked.length = 0;
    assert.equal((await brain.respondStream('hello')).speech, brain.OWN_FAILED);
    assert.deepEqual(asked, ['/api/brain/stream', '/api/brain'], 'an unnamed failure is asked again, as before');
  } finally {
    globalThis.fetch = async () => ({ json: async () => ({ ownBrain: false }) });
    await brain.checkOwnBrain();
    delete globalThis.fetch; brain.resetHistory(); store.clear();
  }
});

console.log('\nwhat Settings shows:');

const engine = (hello, refresh) => async (c) => (c.cmd === 'engine.hello' ? hello : c.cmd === 'provider.refresh' ? refresh : { ok: false });
const claude = (o) => ({ id: 'claude', loginCommand: 'claude', install: 'npm install -g @anthropic-ai/claude-code', ...o });

await ok('y3kode not running, or this browser not connected to it', async () => {
  assert.equal((await claudeCodeStatus({ cmd: async () => ({ ok: false, code: 'offline' }) })).reach, 'offline');
  assert.equal((await claudeCodeStatus({ cmd: async () => ({ ok: false, code: 'unpaired' }) })).reach, 'unpaired');
});

await ok('a y3kode from before brain.complete is told apart, so the card can say "update"', async () => {
  const s = await claudeCodeStatus({ cmd: engine({ ok: true, version: '0.1.0', providers: [claude({ installed: true, auth: 'ok' })] }) });
  assert.equal(s.reach, 'old');
  assert.equal(s.version, '0.1.0');
});

await ok('whether that y3kode can update itself (engine.update), so the card can offer it', async () => {
  const s = await claudeCodeStatus({ cmd: engine({ ok: true, version: '0.2.9', update: true, providers: [claude({ installed: true, auth: 'ok' })] }) });
  assert.deepEqual([s.reach, s.canUpdate], ['old', true]);
  const t = await claudeCodeStatus({ cmd: engine({ ok: true, version: '0.1.0', providers: [] }) });
  assert.equal(t.canUpdate, false, 'one from before engine.update');
});

await ok('installed and signed in, signed out, or not installed — with the command to sign in', async () => {
  const hello = (p) => ({ ok: true, version: '0.2.0', thinkers: ['claude'], providers: [claude(p)] });
  const a = await claudeCodeStatus({ cmd: engine(hello({ installed: true, auth: 'ok' })) });
  assert.deepEqual([a.reach, a.installed, a.auth], ['ok', true, 'ok']);
  // (`claude(...)` above is an engine from before 0.3.24: it names `claude`,
  // which opens an ordinary prompt when a sign-in has lapsed. The card shows
  // the command that works whatever the engine names: code/sign-in.js.)
  const b = await claudeCodeStatus({ cmd: engine(hello({ installed: true, auth: 'signed-out' })) });
  assert.deepEqual([b.auth, b.loginCommand], ['signed-out', 'claude auth login']);
  const b2 = await claudeCodeStatus({ cmd: engine(hello({ installed: true, auth: 'signed-out', loginCommand: 'claude auth login' })) });
  assert.equal(b2.loginCommand, 'claude auth login', 'and an engine that names it is believed');
  const b3 = await claudeCodeStatus({ cmd: engine({ ok: true, version: '0.2.0', thinkers: ['claude'], providers: [{ id: 'claude', installed: true, auth: 'signed-out' }] }) });
  assert.equal(b3.loginCommand, 'claude auth login', 'one that names none at all');
  const c = await claudeCodeStatus({ cmd: engine(hello({ installed: false, auth: 'not-installed' })) });
  assert.equal(c.installed, false);
});

await ok('an unknown sign-in is looked up afresh rather than guessed', async () => {
  let refreshed = 0;
  const cmd = async (c) => {
    if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'], providers: [claude({ installed: true, auth: 'unknown' })] };
    if (c.cmd === 'provider.refresh') { refreshed += 1; return { ok: true, providers: [claude({ installed: true, auth: 'ok' })] }; }
    return { ok: false };
  };
  const s = await claudeCodeStatus({ cmd });
  assert.equal(refreshed, 1);
  assert.equal(s.auth, 'ok');
});

console.log('\nthe room\'s model, one answer:');

// Colin, 6 Dec 2026: "making sure that the model name at the top is accurate (it says fable now, but i'm using
// opus 5.5)". The name read Settings' old choice (y3k.ownModel) while each turn thought on kode's model first: one
// function now answers both (roomPick), in one order.
await ok('the room\'s model: the orb screen\'s choice, else kode\'s, else Settings\' old one, else the plan\'s own default', () => {
  store.clear();
  const told = [];
  globalThis.window = { dispatchEvent: (e) => { told.push(e.type); return true; } };
  try {
    assert.equal(roomPick('claude'), null, 'nothing chosen anywhere: none, so Claude Code thinks on its own default');
    assert.equal(roomModel('claude'), null);
    store.set('y3k.ownModel', JSON.stringify({ claude: 'claude-fable-5-2' }));   // Colin's case: Fable kept from before
    assert.equal(roomModel('claude'), 'claude-fable-5-2', 'Settings\' old choice, while nothing else names one');
    setLiveModel('claude', 'claude-opus-5-5');                                    // kode's conversation moved to Opus 5.5
    assert.equal(roomModel('claude'), 'claude-opus-5-5', 'kode\'s model loses to the old Settings choice');
    assert.deepEqual(told, ['y3k:model'], 'kode\'s model changing is not told, so the name under the wordmark stays behind');
    setLiveModel('claude', 'claude-opus-5-5');
    assert.deepEqual(told, ['y3k:model'], 'the same model told again (kode redraws often)');
    setRoomModel('claude', 'claude-sonnet-5-5');                                  // chosen on the orb screen
    assert.equal(roomModel('claude'), 'claude-sonnet-5-5', 'the room\'s own choice does not come first');
    assert.equal(ownModel('claude'), null, 'the old Settings value is kept behind the choice, to come back one day');
    assert.equal(told.length, 2);
    setLiveModel('claude', 'claude-fable-5-2');
    assert.equal(roomModel('claude'), 'claude-sonnet-5-5', 'kode changing its model overrode the room\'s choice');
    // 'default' chosen is the plan's own default, and it stands over kode's
    setRoomModel('claude', 'default');
    assert.equal(roomPick('claude'), 'default');
    assert.equal(roomModel('claude'), null, '"Default" chosen still asks Claude Code for kode\'s model');
    setRoomModel('claude', null);
    assert.equal(roomPick('claude'), 'default', 'none is the plan\'s default, chosen');
    // what another tab may change, so the page listens for each
    assert.deepEqual(MODEL_KEYS, ['y3k.roomModel', 'y3k.liveModel', 'y3k.ownModel']);
    setLiveModel('claude', null);
    assert.equal(liveModel('claude'), null);
    setLiveModel('claude', 'default');
    assert.equal(liveModel('claude'), null, 'kode\'s default is no model of its own');
  } finally { delete globalThis.window; store.clear(); }
});

// A pick made anywhere stood for good, so the room never followed kode again (Colin, 2 Nov: "it should always route to
// whatever the user is currently using"). "Same as kode", on the orb screen's list and Settings → Brain's, goes back.
await ok('"Same as kode" lets the room\'s choice go: it follows kode again, and its line says what that is now', () => {
  store.clear();
  const told = [];
  globalThis.window = { dispatchEvent: (e) => { told.push(e.type); return true; } };
  try {
    assert.ok(!MODEL_NAME.test(SAME_AS_KODE), 'its value could be taken for a model\'s name');
    assert.equal(SAME_AS_KODE_LABEL, 'Same as kode');
    store.set('y3k.ownModel', JSON.stringify({ claude: 'claude-fable-5-2' }));
    setLiveModel('claude', 'claude-opus-5-5');
    setRoomModel('claude', 'default');                       // chosen once, in Settings → Brain, say
    setLiveModel('claude', 'claude-sonnet-5-5');             // kode moves on
    assert.equal(roomPick('claude'), 'default', '(a choice stands over kode\'s)');
    told.length = 0;
    setRoomModel('claude', SAME_AS_KODE);
    assert.equal(roomChosen('claude'), null, 'the room\'s choice was kept');
    assert.equal(roomPick('claude'), 'claude-sonnet-5-5', 'the room does not follow kode again');
    assert.equal(ownModel('claude'), null, 'Settings\' old value came back with it');
    assert.deepEqual(told, ['y3k:model'], 'the name under the wordmark is not told');
    setLiveModel('claude', 'claude-fable-5-2');
    assert.equal(roomPick('claude'), 'claude-fable-5-2', 'kode\'s next model is not followed');
    setRoomModel('claude', SAME_AS_KODE);
    assert.equal(told.length, 2, 'nothing changed, and it was told again');
    // its line, by the name Claude Code offered (main.js and Settings resolve an alias through it)
    const name = (m) => `<${m}>`;
    assert.equal(sameAsKodeLine('claude', name), 'kode is on <claude-fable-5-2> now');
    setLiveModel('claude', null);
    assert.equal(sameAsKodeLine('claude', name), 'Your plan\'s default until kode is on a model');
    store.set('y3k.ownModel', JSON.stringify({ claude: 'claude-fable-5-1' }));   // never chosen since: still read last
    assert.equal(roomPick('claude'), 'claude-fable-5-1');
    assert.equal(sameAsKodeLine('claude', name), '<claude-fable-5-1> until kode is on a model', 'the line says another model than the room thinks on');
  } finally { delete globalThis.window; store.clear(); }
});

await ok('a turn thinks on the room\'s model, the one the name under the wordmark says', async () => {
  const run = async () => {
    const { ES, made } = fakeES();
    const asked = [];
    const cmd = async (c) => { if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'] }; asked.push(c); return { ok: true, text: '[calm] ok', usage: { in: 1, out: 1 } }; };
    const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async () => ({}) });
    await settle();
    made[0].emit('job', { id: 'd'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
    await settle();
    stop();
    return asked.find((c) => c.cmd === 'brain.complete');
  };
  store.clear();
  assert.equal((await run()).model, undefined, 'nothing chosen: Claude Code\'s own default (no --model)');
  store.set('y3k.ownModel', JSON.stringify({ claude: 'claude-fable-5-2' }));
  store.set('y3k.liveModel', JSON.stringify({ claude: 'claude-opus-5-5' }));
  assert.equal((await run()).model, 'claude-opus-5-5');
  store.set('y3k.roomModel', JSON.stringify({ claude: 'claude-sonnet-5-5' }));
  assert.equal((await run()).model, 'claude-sonnet-5-5');
  store.set('y3k.roomModel', JSON.stringify({ claude: 'default' }));
  assert.equal((await run()).model, undefined, '"Default" chosen sent a model');
  store.clear();
  // and the name under the wordmark asks the same function (src/main.js showThinking)
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const show = main.slice(main.indexOf('function showThinking() {'), main.indexOf('modelMark.set(thinking({ own, key }));'));
  assert.match(show, /\{ model: roomPick\('claude'\)/, 'the name reads something else than the turn');
  assert.ok(!/ownModel|liveModel/.test(show), 'the name reads a model of its own');
  assert.match(main, /window\.addEventListener\('storage', \(e\) => \{ if \(e\.key == null \|\| MODEL_KEYS\.includes\(e\.key\)\) showThinking\(\); \}\);/, 'a model chosen in another tab is not followed');
  const own = readFileSync(new URL('../src/own-brain.js', import.meta.url), 'utf8');
  // (the model the turn names, from the page the person talks on, comes first: the test below)
  assert.match(own, /const model = named \? \(named === 'default' \? null : named\) : roomModel\(job\.provider\);/);
  // Settings → Brain's Model row is the same value, "Same as kode" first (the test below)
  const set = readFileSync(new URL('../src/settings.js', import.meta.url), 'utf8');
  assert.match(set, /fillModels\(list, roomChosen\('claude'\) \|\| SAME_AS_KODE, same\);/);
  assert.match(set, /if \(v === 'claude'\) \{ setRoomModel\('claude', m\); return; \}/);
  assert.match(set, /setRoomModel\('claude', r\.id\);/, 'the speed test\'s Use writes another value');
  assert.ok(!/setOwnModel|ownModel\(/.test(set), 'Settings still keeps a model of its own');
});

await ok('the model that answered is kept with the choice it answered: a new choice is named at once, until the next answer', () => {
  store.clear();
  globalThis.window = { dispatchEvent: () => true };
  try {
    noteAnswered('claude', 'claude-opus-5-5');
    assert.equal(answeredModel('claude'), 'claude-opus-5-5', 'Claude Code\'s default answered as Opus 5.5');
    assert.equal(answeredModel('codex'), null);
    setLiveModel('claude', 'claude-fable-5-2');   // kode moved: the next turn asks for Fable
    assert.equal(answeredModel('claude'), null, 'the last answer is said over a choice it never answered');
    noteAnswered('claude', 'claude-sonnet-5-5', 'claude-fable-5-2');   // Fable's limit: Sonnet took it
    assert.equal(answeredModel('claude'), 'claude-sonnet-5-5');
    setRoomModel('claude', 'claude-fable-5-2');   // the same model, chosen on the orb screen: still what answered it
    assert.equal(answeredModel('claude'), 'claude-sonnet-5-5');
    setRoomModel('claude', 'opus');
    assert.equal(answeredModel('claude'), null);
    noteAnswered('claude', null);
    assert.equal(answeredModel('claude'), null);
  } finally { delete globalThis.window; store.clear(); noteAnswered('claude', null); }
});

await ok('a turn\'s answer carries the model that answered, as y3kode names it (0.3.27); an older one\'s carries none', async () => {
  for (const [named, want] of [['claude-opus-5-5', 'claude-opus-5-5'], [undefined, undefined], ['', undefined]]) {
    const { ES, made } = fakeES();
    const posted = [];
    const cmd = async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] } : c.cmd === 'brain.complete' ? { ok: true, text: '[calm] hi', usage: { in: 1, out: 1 }, ...(named !== undefined ? { model: named } : {}) } : { ok: false });
    const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async (url, o) => { posted.push(JSON.parse(o.body)); return {}; } });
    await settle();
    made[0].emit('job', { id: 'e'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
    await settle();
    stop();
    assert.equal(posted[0].model, want, String(named));
  }
  // and the room notes it after each turn on your own sign-in, kept with the model the turn went out on
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /speedReadout\.done\(result\?\.speed\);\n[\s\S]{0,400}if \(result && onOwnPlan\(\)\) \{ const m = answeredBy\(result\); if \(m\) \{ noteAnswered\('claude', m, askedOn\); showThinking\(\); \} \}/);
  assert.match(main, /const askedOn = roomPick\('claude'\);/);
  assert.match(main, /\{ model: roomPick\('claude'\), answered: answeredModel\('claude'\), heard \}/, 'the name is not told what answered, nor how Claude Code resolves an alias');
});

// Colin, 6 Dec 2026: "effort level with ultracode as an option should be available from the orb screen too".
await ok('the room\'s effort: default, a level, or ultracode (the voice thinks at max meanwhile; the hands read it)', () => {
  store.clear();
  const told = [];
  globalThis.window = { dispatchEvent: (e) => { told.push(e.type); return true; } };
  try {
    assert.deepEqual(EFFORTS, ['low', 'medium', 'high', 'xhigh', 'max']);
    assert.deepEqual([roomEffortPick(), roomEffort(), roomUltracode()], ['', null, false], 'nothing chosen is the house\'s own');
    setRoomEffort('xhigh');
    assert.deepEqual([roomEffortPick(), roomEffort(), roomUltracode()], ['xhigh', 'xhigh', false]);
    setRoomEffort('ultracode');
    assert.deepEqual([roomEffortPick(), roomEffort(), roomUltracode()], ['ultracode', 'max', true], 'ultracode: the voice at max, the hands told');
    setRoomEffort('low');
    assert.deepEqual([roomEffortPick(), roomEffort(), roomUltracode()], ['low', 'low', false], 'another level does not switch ultracode off');
    setRoomEffort('');
    assert.deepEqual([roomEffortPick(), roomEffort()], ['', null]);
    setRoomEffort('turbo');
    assert.equal(roomEffortPick(), '', 'a level Claude Code does not have was kept');
    store.set('y3k.roomEffort', '--effort');
    assert.equal(roomEffort(), null, 'a stored value that is no level is believed');
    assert.deepEqual(told, ['y3k:effort', 'y3k:effort', 'y3k:effort', 'y3k:effort', 'y3k:effort'], 'a change is not told');
    assert.deepEqual(EFFORT_KEYS, ['y3k.roomEffort', 'y3k.roomUltracode']);
  } finally { delete globalThis.window; store.clear(); }
});

await ok('a turn on your own sign-in carries the room\'s model and effort; an opening the model only; a key, or another provider chosen, neither', () => {
  store.clear();
  globalThis.window = { dispatchEvent: () => true };
  try {
    assert.deepEqual(roomFields(), {}, 'nothing chosen: nothing said, the relaying page decides');
    setRoomModel('claude', 'claude-opus-5-5');
    setRoomEffort('high');
    assert.deepEqual(roomFields(), { ownModel: 'claude-opus-5-5', effort: 'high' });
    assert.deepEqual(roomFields({ talk: false }), { ownModel: 'claude-opus-5-5' }, 'an opening was made to wait on the effort');
    setRoomEffort('ultracode');
    assert.deepEqual(roomFields(), { ownModel: 'claude-opus-5-5', effort: 'max' }, 'ultracode is no level for the voice: it thinks at max');
    setRoomModel('claude', 'default');
    assert.equal(roomFields().ownModel, 'default', 'the plan\'s own default, chosen here, is not said');
    store.set('y3k.brain', JSON.stringify({ provider: 'anthropic', key: 'sk-ant-x', model: 'claude-opus-4-8' }));
    assert.deepEqual(roomFields(), {}, 'a key\'s turn was given the room\'s model and effort');
    store.delete('y3k.brain');
    chooseKeyProvider('openai');
    assert.deepEqual(roomFields(), {}, 'another provider chosen here was given them');
    // every turn's body carries them: the stream's, its fallback's, and the opening's (model only)
    const b = readFileSync(new URL('../src/brain.js', import.meta.url), 'utf8');
    assert.equal((b.match(/Object\.assign\(body, keyFields\(\), roomFields\(\)\);/g) || []).length, 2, 'the stream or its fallback does not carry the room\'s choice');
    assert.match(b, /Object\.assign\(body, keyFields\(\), roomFields\(\{ talk: false \}\)\);/, 'the opening does not carry the room\'s model, or carries its effort');
  } finally { delete globalThis.window; store.clear(); }
});

// The orb screen's effort offers the levels the room's model has, as kode's does (room-choice.js levelsOf): they come
// with the models Claude Code offered, as y3kode 0.3.27 keeps them.
await ok('the models heard keep the levels Claude Code listed for each, only the ones it takes; an older y3kode\'s have none', async () => {
  const heard = (list) => heardModels('claude', { cmd: async (c) => (c.cmd === 'models.list' ? { ok: true, heard: list } : { ok: false }) });
  const got = await heard([
    { id: 'opus', label: 'Opus 5.5', description: 'For complex work', resolved: 'claude-opus-5-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'], fast: true },
    { id: 'haiku', label: 'Haiku 5.5', description: '', resolved: 'claude-haiku-5-5', efforts: ['max', 'low', 'turbo', 7, '--effort', 'high'] },
    { id: 'claude-opus-4-8', label: 'Opus 4.8' },   // a y3kode before 0.3.27
  ]);
  assert.deepEqual(got, [
    { id: 'opus', label: 'Opus 5.5', desc: 'For complex work', resolved: 'claude-opus-5-5', efforts: ['low', 'medium', 'high', 'xhigh', 'max'] },
    { id: 'haiku', label: 'Haiku 5.5', desc: '', resolved: 'claude-haiku-5-5', efforts: ['low', 'high', 'max'] },
    { id: 'claude-opus-4-8', label: 'Opus 4.8', desc: '', resolved: '', efforts: [] },
  ]);
  assert.equal(await heard([]), null);
  assert.equal(await heardModels('claude', { cmd: async () => ({ ok: false, code: 'offline' }) }), null);
});

// A page that does not think here itself (a phone talking through the laptop's relay) shows no name and offers no list,
// and its turns came to decide the laptop's model: what kode last ran on that phone, or Settings' value from before,
// was never chosen there for the room. The page that runs the turn keeps its own then.
await ok('a page that shows no name says only a model chosen for the room; a page that thinks here says the one its name says', async () => {
  store.clear();
  const { ES, made } = fakeES();
  let stop = null;
  try {
    assert.equal(ownLive(), false);
    store.set('y3k.liveModel', JSON.stringify({ claude: 'claude-fable-5-2' }));   // kode, last opened on this phone
    assert.deepEqual(roomFields(), {}, 'kode\'s model on a page that runs no turns decided the turn');
    store.delete('y3k.liveModel');
    store.set('y3k.ownModel', JSON.stringify({ claude: 'claude-fable-5-1' }));    // Settings' value from before
    assert.deepEqual(roomFields(), {}, 'Settings\' old value on a page that runs no turns decided the turn');
    setRoomModel('claude', 'claude-opus-5-5');   // chosen for the room on this page (Settings → Brain's Model row)
    assert.deepEqual(roomFields(), { ownModel: 'claude-opus-5-5' }, 'a model chosen for the room was not said');
    // thinking here itself, the page's name says roomPick, kode's model included, and the turn says the same
    store.clear();
    store.set('y3k.liveModel', JSON.stringify({ claude: 'claude-fable-5-2' }));
    stop = startOwnBrain({ ES, timer: clock(), cmd: async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] } : { ok: false }), fetchFn: async () => ({}) });
    await settle();
    made[0].emit('ready', {});
    assert.equal(ownLive(), true);
    assert.deepEqual(roomFields(), { ownModel: 'claude-fable-5-2' }, 'the page whose name says kode\'s model asked for another');
  } finally { stop?.(); store.clear(); }
  assert.equal(ownLive(), false);
});

// a job the site sends this page, as a page that relays turns gets it: → what it asked y3kode for (brain.complete)
const relayed = async (job) => {
  const { ES, made } = fakeES();
  const asked = [];
  const cmd = async (c) => { if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'] }; asked.push(c); return { ok: true, text: '[calm] ok', usage: { in: 1, out: 1 } }; };
  const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async () => ({}) });
  await settle();
  made[0].emit('job', { id: 'f'.repeat(32), provider: 'claude', system: 's', prompt: 'p', ...job });
  await settle();
  stop();
  return asked.find((c) => c.cmd === 'brain.complete');
};

await ok('the page that relays a turn thinks on the model the turn names (the page the person talks on), else on its own', async () => {
  const run = relayed;
  store.clear();
  store.set('y3k.liveModel', JSON.stringify({ claude: 'claude-fable-5-2' }));   // this page's own: kode's model here
  assert.equal((await run({ model: 'claude-opus-5-5', effort: 'xhigh' })).model, 'claude-opus-5-5', 'the choice made where the person talks was not the one asked');
  assert.equal((await run({ model: 'claude-opus-5-5', effort: 'xhigh' })).effort, 'xhigh');
  assert.equal((await run({ model: 'default' })).model, undefined, 'the plan\'s own default, chosen, sent a model');
  assert.equal((await run({})).model, 'claude-fable-5-2', 'a turn that names none is not this page\'s to decide');
  assert.equal((await run({ model: '--dangerously-skip-permissions' })).model, 'claude-fable-5-2', 'a name like a flag was passed on');
  store.clear();
});

// The effort the same way (review, 7 Dec 2026). A turn from a page that chose none (a phone talking through the
// laptop) thought on the laptop's model, as above, but always at the house's medium: never at the effort chosen on the
// laptop's orb screen, nor at max with ultracode on. The site now says when its level is only the house's
// (own-relay.mjs houseEffort), and the page that relays the turn then thinks at its own.
await ok('the page that relays a turn thinks at the effort the turn asked; a level that is only the house\'s gives way to its own', async () => {
  store.clear();
  store.set('y3k.roomEffort', 'high');   // chosen on this page's orb screen
  assert.equal((await relayed({ effort: 'medium', houseEffort: true })).effort, 'high', 'a turn that asked for no level did not think at the effort chosen here');
  assert.equal((await relayed({ effort: 'medium' })).effort, 'medium', 'a level asked where the person talks gave way to this page\'s');
  assert.equal((await relayed({ effort: 'low' })).effort, 'low', 'a turn that must not think (an opening, the rescue) was made to');
  assert.equal((await relayed({ effort: 'medium', houseEffort: 'yes' })).effort, 'medium', 'anything but true said the level was only the house\'s');
  store.set('y3k.roomUltracode', 'on');   // ultracode, from this page's orb screen: the voice thinks at max
  assert.equal((await relayed({ effort: 'medium', houseEffort: true })).effort, 'max', 'ultracode on here, and the voice did not think at max');
  store.clear();                         // nothing chosen here either: the house's own
  assert.equal((await relayed({ effort: 'medium', houseEffort: true })).effort, 'medium');
  assert.ok(!('effort' in (await relayed({}))), 'a turn that names no effort was given one');
  store.clear();
});

console.log('\nthe stream:');


await ok('the floor, the page\'s half (track 2 s2, asleep): a turn stopped by the plan\'s limit is asked once of this computer\'s own model, only when the engine has a floor and the person chose it; its reply says so', async () => {
  assert.equal(floorRung({ code: 'limit', hello: { floor: 'local' }, pref: 'on-limit' }), 'local');
  assert.equal(floorRung({ code: 'limit', hello: { floor: 'local' }, pref: null }), null, 'not chosen: asleep (Colin\'s call 3)');
  assert.equal(floorRung({ code: 'limit', hello: {}, pref: 'on-limit' }), null, 'an engine with no floor');
  assert.equal(floorRung({ code: 'failed', hello: { floor: 'local' }, pref: 'on-limit' }), null, 'only the plan\'s limit');
  assert.equal(cleanModel(floorMark('llama3.2:3b')), 'local/llama3.2:3b', 'a mark the site keeps');
  assert.equal(cleanModel(floorMark('weird name/../x')), 'local/weirdname..x');
  const run = async (pref) => {
    const { ES, made } = fakeES();
    const asked = [], posted = [];
    const cmd = async (c) => {
      if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'], floor: 'local' };
      if (c.cmd === 'brain.partial') return { ok: true, done: true };
      asked.push(c);
      return c.provider === 'local' ? { ok: true, text: '[calm] from here', usage: { in: 1, out: 1 }, model: 'llama3.2:3b' } : { ok: false, code: 'limit', error: 'limit', resets: '3am' };
    };
    if (pref) store.set(FLOOR_PREF, pref); else store.delete(FLOOR_PREF);
    const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async (url, o) => { if (o?.body) posted.push({ url, body: JSON.parse(o.body) }); return {}; } });
    await settle();
    made[0].emit('job', { id: 'f'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
    for (let i = 0; i < 5; i++) await settle();
    stop();
    store.delete(FLOOR_PREF);
    return { asked, answer: posted.find((x) => !/\/part$/.test(x.url))?.body };
  };
  const off = await run(null);
  assert.deepEqual(off.asked.map((c) => c.provider), ['claude'], 'asleep: only Claude, as today');
  assert.equal(off.answer.ok, false);
  const on = await run('on-limit');
  assert.deepEqual(on.asked.map((c) => c.provider), ['claude', 'local']);
  assert.equal(on.asked[1].prompt, 'p'); assert.equal(on.asked[1].system, 's'); assert.equal(on.asked[1].tag, 'f'.repeat(32));
  assert.equal(on.answer.ok, true); assert.equal(on.answer.text, '[calm] from here');
  assert.equal(on.answer.model, 'local/llama3.2:3b', 'the name under the wordmark says it came from this computer');
});

function fakeES() {
  const made = [];
  class ES {
    constructor(url) { this.url = url; this.readyState = 1; this.on = {}; this.closed = false; made.push(this); }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    emit(t, data) { for (const f of this.on[t] || []) f({ data: JSON.stringify(data) }); }
    close() { this.closed = true; this.readyState = 2; }
  }
  return { ES, made };
}
function clock() {
  const tasks = [];
  return { set: (f, ms) => { tasks.push({ f, ms }); return tasks.length; }, clear: (i) => { if (tasks[i - 1]) tasks[i - 1].f = null; }, run: () => { const t = tasks.splice(0); for (const x of t) x.f?.(); }, count: () => tasks.length };
}

await ok('no y3kode: no stream is opened and the page says why, and looks again later', async () => {
  const { ES, made } = fakeES();
  const states = [];
  const t = clock();
  const stop = startOwnBrain({ ES, timer: t, cmd: async () => ({ ok: false, code: 'offline', error: 'y3kode is not running on this computer.' }), onState: (s, w) => states.push([s, w]) });
  await settle();
  assert.equal(made.length, 0, 'the site is not told there is a brain');
  assert.deepEqual(states.at(-1), ['error', 'y3kode is not running on this computer.']);
  assert.equal(t.count(), 1, 'it will look again');
  stop();
});

await ok('an older y3kode: no stream, and the reason is the update', async () => {
  const { ES, made } = fakeES();
  const states = [];
  const stop = startOwnBrain({ ES, timer: clock(), cmd: async () => ({ ok: true, version: '0.1.0' }), onState: (s, w) => states.push([s, w]) });
  await settle();
  assert.equal(made.length, 0);
  assert.match(states.at(-1)[1], /Update y3kode/);
  stop();
});

await ok('y3kode answers and can think: the stream opens, and a job is answered through it', async () => {
  const { ES, made } = fakeES();
  const posted = [];
  const cmd = async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] } : c.cmd === 'brain.complete' ? { ok: true, text: '[calm] hi', usage: { in: 1, out: 1 } } : { ok: false });
  const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async (url, o) => { posted.push([url, JSON.parse(o.body)]); return {}; } });
  await settle();
  assert.equal(made.length, 1);
  assert.equal(made[0].url, '/api/own-brain?provider=claude');
  made[0].emit('job', { id: 'a'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.deepEqual(posted[0], ['/api/own-brain/' + 'a'.repeat(32), { ok: true, text: '[calm] hi', usage: { in: 1, out: 1 } }]);
  stop();
  assert.ok(made[0].closed);
});

await ok('a picture that comes with a turn is handed to a y3kode that can see; one that cannot is told so in words, the camera\'s or one the person attached', async () => {
  const run = async (senses, prompt) => {
    const { ES, made } = fakeES();
    const asked = [];
    const cmd = async (c) => { if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'], ...(senses ? { senses } : {}) }; asked.push(c); return { ok: true, text: '[calm] ok', usage: { in: 1, out: 1 } }; };
    const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async () => ({}) });
    await settle();
    made[0].emit('job', { id: 'c'.repeat(32), provider: 'claude', system: 's', prompt, image: 'PICTURE' });
    await settle();
    stop();
    return asked[0];
  };
  const CAM = '(A camera frame comes with this message: that is them, right now.)\nTheir newest message:\nlook';
  const MINE = '(A picture comes with this message: one they chose to show you, not the camera.)\nTheir newest message:\nlook';
  // it can see: the picture goes, and the words are the site's
  let c = await run(['image'], CAM);
  assert.equal(c.image, 'PICTURE'); assert.equal(c.prompt, CAM);
  c = await run(['image'], MINE);
  assert.equal(c.image, 'PICTURE'); assert.equal(c.prompt, MINE);
  // it cannot (a y3kode from before 2026-10-19): no picture goes, and it is told so
  c = await run(null, CAM);
  assert.equal(c.image, undefined);
  assert.equal(c.prompt, '(A camera frame came with this message, but this connection carries text only, so you cannot see it.)\nTheir newest message:\nlook');
  c = await run(null, MINE);
  assert.equal(c.image, undefined);
  assert.equal(c.prompt, '(A picture came with this message, one they chose to show you, but this connection carries text only, so you cannot see it.)\nTheir newest message:\nlook');
});

await ok('a turn the site let go of while y3kode thought (cancel) is not answered; the others are, and a cancel for nothing here keeps nothing', async () => {
  const { ES, made } = fakeES();
  const posted = [];
  const done = new Map();   // job prompt → let y3kode answer it
  const cmd = async (c) => {
    if (c.cmd === 'engine.hello') return { ok: true, thinkers: ['claude'] };
    if (c.cmd !== 'brain.complete') return { ok: false };
    await new Promise((r) => done.set(c.prompt, r));
    return { ok: true, text: `[calm] ${c.prompt}`, usage: { in: 1, out: 1 } };
  };
  const stop = startOwnBrain({ ES, timer: clock(), cmd, fetchFn: async (url) => { posted.push(url); return {}; } });
  await settle();
  const [gone, kept] = ['c'.repeat(32), 'd'.repeat(32)];
  made[0].emit('job', { id: gone, provider: 'claude', system: 's', prompt: 'gone' });
  made[0].emit('job', { id: kept, provider: 'claude', system: 's', prompt: 'kept' });
  await settle();
  made[0].emit('cancel', { id: gone });
  made[0].emit('cancel', { id: 'e'.repeat(32) });   // not one this page is thinking
  done.get('gone')(); done.get('kept')();
  await settle();
  assert.deepEqual(posted, ['/api/own-brain/' + kept], 'an answer nobody waits for was sent, or a wanted one was not');
  // the same id asked again later (it never is, but nothing lingers for it)
  made[0].emit('job', { id: gone, provider: 'claude', system: 's', prompt: 'again' });
  await settle();
  done.get('again')();
  await settle();
  assert.deepEqual(posted, ['/api/own-brain/' + kept, '/api/own-brain/' + gone], 'a cancel stayed behind for a turn that had ended');
  stop();
});

// AN ANSWER REFUSED FOR NOW IS SENT AGAIN (2026-10-12). The page's answer went
// out once and what the site said to it was never read (.catch on a 429 that
// resolved): 120 people behind one IPv4 at three turns a minute had 60 answers
// refused by the address's ceiling, and each of those turns, already thought
// on the person's own plan, waited out the relay's 190s timeout.
const answers = async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] }
  : c.cmd === 'brain.complete' ? { ok: true, text: '[calm] hi', usage: { in: 1, out: 1 } } : { ok: false });
// the site's reply to each answer in turn: a status, or 'network' for none at all
function site(replies) {
  const posted = [];
  const fetchFn = async (url, o) => {
    posted.push([url, JSON.parse(o.body)]);
    const r = replies.length > 1 ? replies.shift() : replies[0];
    if (r === 'network') throw new TypeError('Failed to fetch');
    return { status: r, ok: r >= 200 && r < 300, json: async () => ({ ok: true }) };
  };
  return { posted, fetchFn };
}
// a clock that also keeps how long each thing set on it was to wait
function timed() {
  const t = clock(), waits = [];
  return { ...t, waits, set: (f, ms) => { waits.push(ms); return t.set(f, ms); } };
}
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

await ok('an answer the site refused for now (429, a 5xx, no answer at all) is sent again, each wait longer, until it arrives', async () => {
  const { ES, made } = fakeES();
  const t = timed();
  const { posted, fetchFn } = site([429, 503, 'network', 502, 200]);
  const states = [];
  const stop = startOwnBrain({ ES, timer: t, cmd: answers, fetchFn, onState: (s) => states.push(s) });
  await settle();
  made[0].emit('ready', {});
  const id = '7'.repeat(32);
  made[0].emit('job', { id, provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.equal(posted.length, 1);
  for (let n = 2; n <= 5; n++) {
    assert.equal(t.count(), 1, `try ${n - 1} refused for now, and nothing set to send it again: the turn hangs to the relay's timeout`);
    t.run(); await settle();
    assert.equal(posted.length, n);
  }
  assert.equal(t.count(), 0, 'sent again after it arrived');
  for (const [url, body] of posted) assert.deepEqual([url, body], ['/api/own-brain/' + id, { ok: true, text: '[calm] hi', usage: { in: 1, out: 1 } }], 'the same answer each time');
  for (let i = 1; i < t.waits.length; i++) assert.ok(t.waits[i] > t.waits[i - 1], `each wait is longer than the last: ${t.waits}`);
  assert.ok(t.waits[0] >= 1000 && t.waits[0] <= 1500, `the first wait is short: ${t.waits[0]}`);
  assert.deepEqual(states, ['ready'], 'a refusal for now is nothing to tell the person');
  assert.ok(!made[0].closed && ownLive());
  stop();
});

await ok('…and is given up quietly after a few tries, past one rate window and inside the turn\'s own timeout', async () => {
  const { ES, made } = fakeES();
  const t = timed();
  const { posted, fetchFn } = site([429]);
  const states = [];
  const stop = startOwnBrain({ ES, timer: t, cmd: answers, fetchFn, onState: (s) => states.push(s) });
  await settle();
  made[0].emit('ready', {});
  made[0].emit('job', { id: '8'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  for (let n = 0; n < 20 && t.count(); n++) { t.run(); await settle(); }
  assert.equal(t.count(), 0, 'an answer the site keeps refusing is sent again for good');
  assert.ok(posted.length >= 4 && posted.length <= 8, `a few tries, not ${posted.length}`);
  const window = Number(src('server.mjs').match(/const RATE_WINDOW_MS = ([\d_]+);/)[1].replace(/_/g, ''));
  const turn = Number(src('own-relay.mjs').match(/timeoutMs = (\d+)/)[1]);
  const waited = t.waits.reduce((a, b) => a + b, 0);
  assert.ok(waited > window, `the last try came before the window that refused the first could have started over: ${waited}ms`);
  assert.ok(waited < turn, `tried long after the turn could have been waiting: ${waited}ms`);
  assert.deepEqual(states, ['ready'], 'giving up is quiet: the relay\'s timeout says it');
  assert.ok(!made[0].closed && ownLive(), 'the page goes on thinking for the site');
  stop();
});

await ok('an answer the site took, or one it no longer waits for (404), or one from a page signed out, is not sent again', async () => {
  for (const status of [200, 404, 401, 403, 400, 413]) {
    const { ES, made } = fakeES();
    const t = timed();
    const { posted, fetchFn } = site([status]);
    const stop = startOwnBrain({ ES, timer: t, cmd: answers, fetchFn });
    await settle();
    made[0].emit('job', { id: '9'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
    await settle();
    assert.equal(posted.length, 1, String(status));
    assert.equal(t.count(), 0, `${status}: a final answer was set to be sent again`);
    stop();
  }
});

await ok('nor once its turn cannot be waiting: the site let it go, the stream it came on ended, or the page stopped', async () => {
  const id = 'a'.repeat(32);
  const job = { id, provider: 'claude', system: 's', prompt: 'p' };
  // let go (cancel) while it waited to be sent again
  {
    const { ES, made } = fakeES();
    const t = timed();
    const { posted, fetchFn } = site([429, 200]);
    const stop = startOwnBrain({ ES, timer: t, cmd: answers, fetchFn });
    await settle();
    made[0].emit('job', job);
    await settle();
    made[0].emit('cancel', { id });
    t.run(); await settle();
    assert.equal(posted.length, 1, 'sent again after the site let the turn go');
    // and nothing of it stays behind: the same id asked again is answered
    made[0].emit('job', job);
    await settle();
    assert.equal(posted.length, 2, 'a cancel stayed behind for an answer given up');
    stop();
  }
  // the newest pages took over, or the page stopped, while it waited
  for (const end of [(s) => s.emit('replaced', {}), (_s, stop) => stop()]) {
    const { ES, made } = fakeES();
    const t = timed();
    const { posted, fetchFn } = site([429, 200]);
    const stop = startOwnBrain({ ES, timer: t, cmd: answers, fetchFn });
    await settle();
    made[0].emit('job', job);
    await settle();
    end(made[0], stop);
    t.run(); await settle();
    assert.equal(posted.length, 1, 'sent again on a stream whose turns the site failed as gone');
    stop();
  }
});

await ok('what a failed turn says of y3kode is acted on at once, not after its refused answer is tried again', async () => {
  const { ES, made } = fakeES();
  const t = timed();
  let up = true;
  const cmd = async (c) => (c.cmd === 'engine.hello' ? (up ? { ok: true, thinkers: ['claude'] } : { ok: false, code: 'offline', error: 'gone' })
    : c.cmd === 'brain.complete' ? { ok: false, code: 'offline', error: 'y3kode is not running on this computer.' } : { ok: false });
  const { posted, fetchFn } = site([429, 200]);
  const states = [];
  const stop = startOwnBrain({ ES, timer: t, cmd, fetchFn, onState: (s, w) => states.push([s, w]) });
  await settle();
  made[0].emit('ready', {});
  made[0].emit('job', { id: 'b'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.ok(made[0].closed, 'the stream stayed open, offering a y3kode that went away, while the answer waited');
  assert.deepEqual(states.at(-1), ['error', 'y3kode is not running on this computer.']);
  assert.equal(posted[0][1].code, 'offline', 'the site hears why at once');
  t.run(); await settle();
  assert.equal(posted.length, 1, 'the stream it came on ended: its turns failed as gone, and nothing waits for this');
  assert.equal(made.length, 2, 'and it looks for y3kode again as before');
  stop();
});

await ok('y3kode goes away mid-stream: the turn fails, the stream closes, and it looks again', async () => {
  const { ES, made } = fakeES();
  let up = true;
  const t = clock();
  const states = [];
  const cmd = async (c) => (c.cmd === 'engine.hello' ? (up ? { ok: true, thinkers: ['claude'] } : { ok: false, code: 'offline', error: 'gone' })
    : c.cmd === 'brain.complete' ? { ok: false, code: 'offline', error: 'y3kode is not running on this computer.' } : { ok: false });
  const posted = [];
  const stop = startOwnBrain({ ES, timer: t, cmd, fetchFn: async (url, o) => { posted.push(JSON.parse(o.body)); return {}; }, onState: (s, w) => states.push([s, w]) });
  await settle();
  up = false;
  made[0].emit('job', { id: 'b'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.equal(posted[0].ok, false, 'the site hears the turn failed');
  assert.ok(made[0].closed, 'and the page stops offering a brain');
  assert.equal(states.at(-1)[0], 'error');
  up = true; t.run(); await settle();
  assert.equal(made.length, 2, 'back when y3kode is');
  stop();
});

await ok('newer pages of the same account took over: the stream closes for good, and comes back only when asked', async () => {
  const { ES, made } = fakeES();
  const t = clock();
  const states = [];
  const stop = startOwnBrain({ ES, timer: t, cmd: async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] } : { ok: false }), onState: (s, w) => states.push([s, w]) });
  await settle();
  made[0].emit('ready', { provider: 'claude' });
  assert.equal(ownLive(), true);
  // the site lets the oldest of five pages go (own-relay.mjs, MAX_PAGES)
  made[0].emit('replaced', {});
  assert.ok(made[0].closed, 'an EventSource left open reconnects, and pushes the next oldest out in turn');
  assert.equal(ownLive(), false);
  assert.equal(states.at(-1)[0], 'error');
  assert.match(states.at(-1)[1], /Another page of yours/);
  assert.equal(t.count(), 0, 'nor does it come back on its own at the next probe');
  // Check again (lookAgain): this page offers again, as the newest
  lookAgain();
  await settle();
  assert.equal(made.length, 2);
  stop();
});

// ONE PAGE, ONE ACCOUNT (2026-10-12). A tab left open after A signed out in
// another tab, and B signed in there, reconnected its stream with B's cookie,
// and B's turns ran on the y3kode A's tab reached: A's computer, A's plan.
const thinks = async (c) => (c.cmd === 'engine.hello' ? { ok: true, thinkers: ['claude'] } : { ok: false });
function fakeWin() {
  const on = {};
  return {
    on, addEventListener: (t, f) => { (on[t] ||= []).push(f); },
    removeEventListener: (t, f) => { on[t] = (on[t] || []).filter((g) => g !== f); },
    storage: (key, newValue) => { for (const f of [...(on.storage || [])]) f({ key, newValue }); },
  };
}

await ok('the stream says whose page it is, and a site that refuses it to anyone else stops it for good', async () => {
  const { ES, made } = fakeES();
  const t = clock();
  const states = [];
  const stop = startOwnBrain({ ES, timer: t, as: A.id, win: fakeWin(), cmd: thinks, onState: (s) => states.push(s) });
  await settle();
  assert.equal(made[0].url, '/api/own-brain?provider=claude&as=acct-a', 'the site cannot tell a stale tab\'s stream from its account\'s');
  made[0].emit('ready', { provider: 'claude' });
  assert.equal(ownLive(), true);
  // the stream ended and the EventSource opened it again with the cookie the
  // browser holds now, someone else's: the site answers 403, and an
  // EventSource refused that way is closed for good (readyState 2)
  made[0].readyState = 2;
  made[0].emit('error', {});
  assert.equal(ownLive(), false);
  assert.equal(states.at(-1), 'off');
  assert.equal(t.count(), 0, 'it would look for y3kode again and offer it to whoever is signed in');
  assert.equal(made.length, 1);
  stop();
  // with no account to say (an older caller), the stream is opened as before
  const old = fakeES();
  const stop2 = startOwnBrain({ ES: old.ES, timer: clock(), win: fakeWin(), cmd: thinks });
  await settle();
  assert.equal(old.made[0].url, '/api/own-brain?provider=claude');
  stop2();
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /startOwnBrain\(\{ as: account\.id, /, 'the page does not say which account it was loaded for');
});

await ok('another tab changing whose this browser is stops this page offering, before any reconnect', async () => {
  for (const [what, change] of [
    ['A signed out there', () => { store.delete('y3k.owner'); return [['y3k.owner', null]]; }],
    ['B signed in there', () => { store.set('y3k.owner', B.id); return [['y3k.owner', B.id]]; }],
    ['a guest came in there', () => { store.set('y3k.owner', 'guest'); return [['y3k.owner', 'guest']]; }],
    ['the storage was cleared', () => { store.clear(); return [[null, null]]; }],
  ]) {
    store.clear();
    store.set('y3k.owner', A.id);
    const { ES, made } = fakeES();
    const win = fakeWin();
    const states = [];
    const stop = startOwnBrain({ ES, timer: clock(), as: A.id, win, cmd: thinks, onState: (s) => states.push(s) });
    await settle();
    made[0].emit('ready', {});
    // what is not whose the browser is changes nothing, nor A coming back in
    win.storage('y3k.brainKeys', '{}');
    win.storage('y3k.owner', A.id);
    assert.ok(!made[0].closed && ownLive(), `${what}: another key, or A's own, stopped it`);
    for (const [k, v] of change()) win.storage(k, v);
    assert.ok(made[0].closed, `${what}: the stream stayed open for whoever is signed in now`);
    assert.equal(ownLive(), false, what);
    assert.equal(states.at(-1), 'off', what);
    assert.deepEqual(win.on.storage, [], `${what}: still listening after it stopped`);
    lookAgain();
    await settle();
    assert.equal(made.length, 1, `${what}: Check again offered this page again`);
    stop();
  }
  // and stop() lets go of the listener too
  store.set('y3k.owner', A.id);
  const win = fakeWin();
  const stop = startOwnBrain({ ES: fakeES().ES, timer: clock(), as: A.id, win, cmd: thinks });
  assert.equal(win.on.storage.length, 1);
  stop();
  assert.deepEqual(win.on.storage, []);
  store.clear();
});

await ok('the name it watches is the one the door writes (brain.js claimBrowser, forgetAccount)', async () => {
  const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  assert.match(src('brain.js'), /const OWNER_KEY = 'y3k\.owner';/);
  assert.match(src('own-brain.js'), /const OWNER_KEY = 'y3k\.owner';/);
});

console.log('\nthe default, for any account:');

// y3kode that can think, with Claude Code as it says it stands on this computer
const helloWith = (claudeIs) => ({ ok: true, version: '0.3.1', thinkers: ['claude'], providers: [claude(claudeIs)] });

await ok('the default waits for Claude Code itself: missing or signed out, no stream, and it looks again', async () => {
  for (const [is, why] of [[{ installed: false, auth: 'not-installed' }, /not installed/], [{ installed: true, auth: 'signed-out' }, /not signed in/], [{ installed: true, auth: 'needs-key' }, /key/]]) {
    const { ES, made } = fakeES();
    const states = [];
    const t = clock();
    const stop = startOwnBrain({ ES, timer: t, auto: () => true, cmd: async (c) => (c.cmd === 'engine.hello' ? helloWith(is) : { ok: false }), onState: (st, w) => states.push([st, w]) });
    await settle();
    assert.equal(made.length, 0, `${is.auth}: someone who uses kode with another client was offered as a brain that cannot think`);
    assert.equal(states.at(-1)[0], 'error');
    assert.match(states.at(-1)[1], why);
    assert.equal(t.count(), 1, 'it will look again (they may sign in)');
    stop();
  }
  // an unknown sign-in is not a no (y3kode's own sessions go ahead on it too)
  const { ES, made } = fakeES();
  const stop = startOwnBrain({ ES, timer: clock(), auto: () => true, cmd: async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'unknown' }) : { ok: false }) });
  await settle();
  assert.equal(made.length, 1);
  stop();
});

await ok('…while Claude Code chosen in Settings opens the stream regardless, so the card can say what to do', async () => {
  const { ES, made } = fakeES();
  const stop = startOwnBrain({ ES, timer: clock(), auto: () => false, cmd: async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'signed-out' }) : { ok: false }) });
  await settle();
  assert.equal(made.length, 1);
  stop();
});

await ok('whether this page thinks for the site is the stream the site took, not the last thing said', async () => {
  const { ES, made } = fakeES();
  const cmd = async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'ok' })
    : c.cmd === 'brain.complete' ? (c.prompt === 'fails' ? { ok: false, code: 'refused', error: 'Claude usage limit reached.' } : { ok: true, text: 'hi' }) : { ok: false });
  const stop = startOwnBrain({ ES, timer: clock(), auto: () => true, cmd, fetchFn: async () => ({}) });
  await settle();
  assert.equal(ownLive(), false, 'live before the site took the stream');
  made[0].emit('ready', { provider: 'claude' });
  assert.equal(ownLive(), true);
  assert.equal(ownState().state, 'ready');
  // a plan's own limit: the turn fails and is said, and the page goes on thinking for the site
  made[0].emit('job', { id: 'c'.repeat(32), provider: 'claude', system: 's', prompt: 'fails' });
  await settle();
  assert.deepEqual(ownState(), { state: 'error', why: 'Claude usage limit reached.' });
  assert.ok(!made[0].closed, 'the plan\'s limit let go of the stream: the next turn would go to the site\'s key');
  assert.equal(ownLive(), true);
  // and the next turn that answers clears it
  made[0].emit('job', { id: 'd'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.equal(ownState().state, 'ready');
  stop();
  assert.equal(ownLive(), false);
});

// A LAPSED SIGN-IN, AS AN ENGINE BEFORE 0.3.23 SAYS IT (2026-11-27). Colin's
// y3kode was 0.3.22, his terminal's Claude Code sign-in had lapsed, and Claude
// Code's newer sentence for that was one the engine did not know: every turn
// of his presence came back { code: 'refused', error: 'Failed to authenticate:
// OAuth session expired and could not be refreshed' }. The page passed it on
// as it was, and nothing anywhere said "sign in".
const LAPSED = 'Failed to authenticate: OAuth session expired and could not be refreshed';
await ok('the page and the engine read a sign-in failure by the same pattern and say the same fix', () => {
  assert.equal(SIGNED_OUT_WORDS.source, AUTH_FAIL.source, 'the page\'s copy of the pattern has drifted from the engine\'s');
  assert.equal(SIGNED_OUT_WORDS.flags, AUTH_FAIL.flags);
  assert.equal(SIGNED_OUT_HERE, SIGNED_OUT, 'the page words the fix differently from the engine');
});

// THE COMMAND THAT SIGNS CLAUDE CODE IN (2026-11-27, later that day). Colin
// updated to 0.3.23, was told "run `claude` in a terminal, then come back",
// and was still not let in. With a LAPSED sign-in, `claude` opens its ordinary
// prompt (in a folder it has not been used in, a question about trusting the
// folder) and never asks anyone to sign in. `claude auth login` opens the
// sign-in page in every state. One table says it on each side.
await ok('the page and the engine name the same command for each tool, and Claude Code\'s is the one that opens its sign-in', () => {
  assert.deepEqual(LOGIN, Object.fromEntries(Object.entries(PROVIDERS).map(([id, p]) => [id, p.login])), 'the page\'s table of sign-in commands has drifted from the engine\'s');
  assert.equal(PROVIDERS.claude.login, 'claude auth login');
  assert.notEqual(LOGIN.claude, RETIRED_LOGIN.claude, 'the retired command is the one in use');
  // every sentence either side says about it carries that command, and none
  // sends anyone to the prompt to type /login there
  for (const said of [SIGNED_OUT, SIGNED_OUT_HERE, ownFailedLine({ code: 'signed-out' })]) {
    assert.ok(said.includes('`claude auth login`'), said);
    assert.doesNotMatch(said, /\/login/, said);
  }
});
await ok('whatever an engine names, the page shows the command that works: the retired one is replaced, any other is believed', () => {
  const claude = (o) => ({ id: 'claude', label: 'Claude Code', ...o });
  assert.equal(loginCommand(claude({ loginCommand: 'claude' })), 'claude auth login', 'an engine before 0.3.24');
  assert.equal(loginCommand(claude({ login: 'claude' })), 'claude auth login', 'the oldest, which said `login`');
  assert.equal(loginCommand(claude({})), 'claude auth login', 'one that names none');
  assert.equal(loginCommand(claude({ loginCommand: 'claude auth login' })), 'claude auth login');
  assert.equal(loginCommand(claude({ loginCommand: 'claude auth login --sso' })), 'claude auth login --sso', 'a newer engine\'s word is its own to choose');
  // the other tools' commands were never wrong: `gemini` IS how Gemini CLI signs in
  assert.equal(loginCommand({ id: 'gemini', loginCommand: 'gemini' }), 'gemini');
  assert.equal(loginCommand({ id: 'codex', loginCommand: 'codex login' }), 'codex login');
  assert.equal(loginCommand({ id: 'codex' }), 'codex login');
  assert.equal(loginCommand({ id: 'nobody' }), null);
  assert.equal(loginCommand(null), null);
  // whose step a refusal is about, from the command it carries
  assert.deepEqual(['claude', 'claude auth login', 'codex login', 'gemini', 'opencode auth login', 'rm -rf', '', undefined].map(toolOfLogin), ['claude', 'claude', 'codex', 'gemini', 'opencode', null, null, null]);
});
await ok('the step as one sentence carries the command itself, and says what happens after it', () => {
  assert.equal(signInLine({ id: 'claude', label: 'Claude Code', loginCommand: 'claude' }), 'Sign in to Claude Code first: run `claude auth login` in a terminal, approve the page that opens in your browser, then come back.');
  assert.equal(signInLine({ id: 'codex', label: 'Codex', loginCommand: 'codex login' }), 'Sign in to Codex first: run `codex login` in a terminal, sign in, then come back.');
  assert.equal(signInLine({ id: 'mystery', label: 'Mystery' }), 'Sign in to Mystery first, then come back.');
});
await ok('an older engine\'s "refused" that is really the sign-in is read as that; a real refusal is left alone', () => {
  assert.deepEqual(readOwnFailure({ ok: false, code: 'refused', error: LAPSED }), { ok: false, code: 'signed-out', error: SIGNED_OUT_HERE });
  assert.equal(readOwnFailure({ ok: false, code: 'failed', error: 'Not logged in · Please run /login' }).code, 'signed-out');
  assert.equal(readOwnFailure({ ok: false, error: LAPSED }).code, 'signed-out', 'a failure with no code at all');
  // left exactly as they came
  for (const r of [
    { ok: false, code: 'refused', error: 'I cannot help with that request.' },
    { ok: false, code: 'limit', error: "You've hit your session limit · resets 9pm", resets: '9pm' },
    { ok: false, code: 'declined', error: 'Not allowed on the computer.' },
    { ok: false, code: 'busy', error: 're-authenticate' },          // only a refusal or a failure is re-read
    { ok: false, code: 'signed-out', error: 'already said by a newer engine' },
    { ok: true, text: 'Failed to authenticate, said the presence, quoting it' },
  ]) assert.deepEqual(readOwnFailure(r), r);
  assert.equal(readOwnFailure(null), null);
  assert.equal(readOwnFailure(undefined), undefined);
});
await ok('through an older engine the site hears "signed out", the orb says the fix, and the default looks again later', async () => {
  const { ES, made } = fakeES();
  const t = clock();
  const cmd = async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'ok' })   // the look said yes: what is kept on the computer looked whole
    : c.cmd === 'brain.complete' ? { ok: false, code: 'refused', error: LAPSED } : { ok: false });
  const posted = [];
  noteOwnFailure(null);
  const stop = startOwnBrain({ ES, timer: t, auto: () => true, cmd, fetchFn: async (u, o) => { posted.push(JSON.parse(o.body)); return {}; } });
  await settle();
  made[0].emit('ready', {});
  made[0].emit('job', { id: 'f'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.deepEqual([posted[0].ok, posted[0].code], [false, 'signed-out'], 'the site still hears a refusal');
  assert.ok(!/OAuth/.test(posted[0].error || ''), 'the raw sentence is passed on as the reason');
  // what the orb says of it: the fix, and whose sign-in it is
  assert.equal(recentOwnFailure()?.code, 'signed-out');
  const line = ownFailedLine();
  assert.match(line, /signed out on this computer/);
  assert.match(line, /apart from the Claude app/);
  assert.match(line, /run `claude auth login` in a terminal, approve the page that opens/);
  assert.doesNotMatch(line, /\/login/);
  assert.ok(!/it said/.test(line), 'the orb still quotes the raw sentence instead of saying what to do');
  // and it is treated as a computer that cannot think here: let go, look again
  assert.ok(made[0].closed, 'every turn after would have failed the same way');
  assert.equal(ownLive(), false);
  assert.equal(t.count(), 1, 'and it looks again (they may sign in)');
  stop();
  noteOwnFailure(null);
});

await ok('the default lets go of a computer whose turn shows it cannot think there, and looks again later', async () => {
  const { ES, made } = fakeES();
  const t = clock();
  const cmd = async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'ok' })
    : c.cmd === 'brain.complete' ? { ok: false, code: 'signed-out', error: 'Claude Code is signed out on this computer: run `claude`, then /login.' } : { ok: false });
  const posted = [];
  const stop = startOwnBrain({ ES, timer: t, auto: () => true, cmd, fetchFn: async (u, o) => { posted.push(JSON.parse(o.body)); return {}; } });
  await settle();
  made[0].emit('ready', {});
  made[0].emit('job', { id: 'e'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.deepEqual([posted[0].ok, posted[0].code], [false, 'signed-out'], 'the site hears why');
  assert.ok(made[0].closed, 'every turn after would have failed the same way');
  assert.equal(ownLive(), false);
  assert.equal(t.count(), 1, 'and it looks again (they may sign in)');
  stop();
  // a choice is not let go of: the card says what to do instead
  const chosen = fakeES();
  const stop2 = startOwnBrain({ ES: chosen.ES, timer: clock(), auto: () => false, cmd, fetchFn: async () => ({}) });
  await settle();
  chosen.made[0].emit('job', { id: 'f'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.ok(!chosen.made[0].closed);
  stop2();
});

await ok('a default declined on the computer is not put to them again, until it is looked for again', async () => {
  const { ES, made } = fakeES();
  const t = clock();
  let asked = 0;
  const cmd = async (c) => (c.cmd === 'engine.hello' ? helloWith({ installed: true, auth: 'ok' })
    : c.cmd === 'brain.complete' ? (asked++, { ok: false, code: 'declined', error: 'Not allowed on the computer.' }) : { ok: false });
  const stop = startOwnBrain({ ES, timer: t, auto: () => true, cmd, fetchFn: async () => ({}) });
  await settle();
  made[0].emit('job', { id: '1'.repeat(32), provider: 'claude', system: 's', prompt: 'p' });
  await settle();
  assert.ok(made[0].closed);
  assert.equal(t.count(), 0, 'it would come back and ask again');
  assert.deepEqual(ownState(), { state: 'error', why: 'Not allowed on the computer.' });
  stop();
  // started again in this page (a key saved and cleared): still not offered
  const again = fakeES();
  const stop2 = startOwnBrain({ ES: again.ES, timer: clock(), auto: () => true, cmd, fetchFn: async () => ({}) });
  await settle();
  assert.equal(again.made.length, 0, 'the same question would be put to them again');
  // looked for again (Claude Code chosen in Settings, or Check again): offered
  lookAgain();
  await settle();
  assert.equal(again.made.length, 1);
  stop2();
  assert.equal(asked, 1);
});

await ok('a state is told when it changes, not at every probe of a computer with no y3kode', async () => {
  const states = [];
  const t = clock();
  const stop = startOwnBrain({ ES: fakeES().ES, timer: t, auto: () => true, cmd: async () => ({ ok: false, code: 'unpaired', error: 'y3kode is not connected in this browser.' }), onState: (st) => states.push(st) });
  await settle();
  for (let i = 0; i < 3; i++) { t.run(); await settle(); }
  assert.deepEqual(states, ['error'], 'every probe told the page again (and main.js asks the site each time)');
  stop();
  assert.deepEqual(states, ['error', 'off']);
});

console.log('\nthe update:');

await ok('Update asks y3kode with the site\'s version and token, and nothing else', async () => {
  const sent = [];
  const fetchFn = async (url) => { assert.equal(url, '/api/code/setup'); return { ok: true, json: async () => ({ ok: true, token: 'tok', engine: '0.3.0', command: 'npx -y x' }) }; };
  const r = await updateY3kode({ fetchFn, cmd: async (c) => { sent.push(c); return { ok: true, restarting: true, version: '0.3.0' }; } });
  assert.deepEqual(sent, [{ cmd: 'engine.update', token: 'tok', version: '0.3.0' }]);
  assert.equal(r.restarting, true);
  const none = await updateY3kode({ fetchFn: async () => ({ ok: false }), cmd: async () => { throw new Error('not asked'); } });
  assert.equal(none.code, 'site');
});

await ok('after the restart, it waits for y3kode to answer at the new version', async () => {
  let n = 0;
  const cmd = async () => (++n < 3 ? { ok: false, code: 'offline' } : n < 4 ? { ok: true, version: '0.2.9' } : { ok: true, version: '0.3.0' });
  assert.equal(await waitForVersion('0.3.0', { cmd, sleep: async () => {} }), true);
  assert.equal(n, 4);
  assert.equal(await waitForVersion('0.3.0', { cmd: async () => ({ ok: false }), sleep: async () => {}, tries: 3 }), false);
});

await ok('looking again after an update opens the stream at once, not at the next probe', async () => {
  const { ES, made } = fakeES();
  let thinkers = [];
  const t = clock();
  const stop = startOwnBrain({ ES, timer: t, cmd: async (c) => (c.cmd === 'engine.hello' ? { ok: true, version: '0.3.0', thinkers } : { ok: false }) });
  await settle();
  assert.equal(made.length, 0, 'an older one: no stream');
  thinkers = ['claude'];
  lookAgain();
  assert.equal(ownState().state, 'checking', 'the card does not keep the old reason meanwhile');
  await settle();
  assert.equal(made.length, 1, 'opened without waiting a minute');
  lookAgain();
  await settle();
  assert.equal(made.length, 1, 'an open stream is left alone');
  stop();
  lookAgain();
  await settle();
  assert.equal(made.length, 1, 'and nothing after stop');
});

console.log(`\n${passed} checks passed.`);
