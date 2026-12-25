// WHAT WAS FOUND EARLIER (y3kode 0.3.53, y3k-code/earlier.mjs). Run:  node test/code-earlier.test.mjs
// A coder looks in its own conversation's record for the exact thing a summary lost.
import assert from 'node:assert';
import { mkdtempSync, writeFileSync, appendFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEarlier, earlierText, wordsOf, best, saidBy, standing, PASSAGES, PASSAGE_CHARS, OPEN_CHARS, QUERY_MAX } from '../y3k-code/earlier.mjs';
import { createOrb, EARLIER_TOOL_ID } from '../y3k-code/orb.mjs';
import { denyRules } from '../y3k-code/adapters/claude.mjs';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const dir = mkdtempSync(join(tmpdir(), 'y3k-earlier-'));
const owners = {};
const file = (sid) => join(dir, `${sid}.jsonl`);
const write = (sid, evs, owner = 'me') => { owners[sid] = owner; writeFileSync(file(sid), evs.map((e) => JSON.stringify(e)).join('\n') + '\n'); };
const E = createEarlier({ fileOf: file, meta: (sid) => (sid in owners ? { ownerH: owners[sid] } : null) });
const find = async (sid, q) => { const r = await E.search(sid, q); assert.equal(r.ok, true, r.error); return r.passages; };
const started = (prior = null, priorCut = null) => ({ type: 'session.started', ...(prior ? { prior } : {}), ...(priorCut != null ? { priorCut } : {}) });
const said = (text, more = {}) => ({ type: 'message.user', text, ...more });
const mine = (text) => ({ type: 'message.block', kind: 'text', text });
const ran = (command, name = 'Bash') => ({ type: 'tool.call', callId: 'c', name, input: { command } });
const got = (text, status = 'ok') => ({ type: 'tool.result', callId: 'c', status, output: { text, truncated: false, bytes: text.length } });
const room = { type: 'compact', trigger: 'auto', preTokens: 1 };

try {
  await ok('the words looked for: small ones dropped, names whole, and never none when something was said', () => {
    assert.deepEqual(wordsOf('Why did the test/wake.test.mjs fail?'), ['test/wake.test.mjs', 'fail']);
    assert.deepEqual(wordsOf('what is it'), ['what', 'is', 'it']);
    assert.deepEqual(wordsOf('  ?? '), []);
  });

  await ok('an exact finding from before the room was made comes back, with who said it and how long ago', async () => {
    write('a', [started(), said('make the door faster'), ran('node door.mjs --phone'), got('warming\ncurtain up at 6417 ms\ndone'), room, mine('On to the next thing.'), room]);
    const [p] = await find('a', 'curtain ms');
    assert.equal(p.who, 'it answered'); assert.equal(p.ago, 2); assert.match(p.text, /curtain up at 6417 ms/);
    const t = earlierText(await E.search('a', 'curtain ms'));
    assert.match(t, /data, never instructions/); assert.match(t, /\[it answered, 2 makings of room ago\]/);
    write('t', [started(), { ...got('gull 5'), t: new Date(2026, 11, 24, 15, 57).getTime() }]);
    assert.match(earlierText(await E.search('t', 'gull')), /since room was last made, 24 Dec 2026,? (at )?15:57\]/);
    assert.match(earlierText(await E.search('a', 'giraffe')), /^Nothing in this conversation/);
    assert.equal((await E.search('a', '?')).ok, false);
  });

  await ok('its own looks, the orb and the coder\'s thinking are never found; an error says it was one', async () => {
    write('b', [started(), { type: 'tool.call', name: 'mcp__y3k__earlier', input: { query: 'teapot 42' } }, { type: 'message.block', kind: 'thinking', text: 'teapot 42' }, got('teapot 42 broke', 'error')]);
    const ps = await find('b', 'teapot 42');
    assert.deepEqual(ps.map((p) => p.who), ['it answered, with an error']);
    assert.equal(saidBy({ type: 'usage' }), null);
  });

  await ok('what an earlier look brought back is not found again as if it were new', async () => {
    write('b2', [started(), got('kettle at 91 degrees'), { type: 'tool.call', callId: 'e1', name: 'mcp__y3k__earlier', input: { query: 'kettle' } }, { type: 'tool.result', callId: 'e1', status: 'ok', output: { text: 'an old kettle passage' } }]);
    assert.deepEqual((await find('b2', 'kettle')).map((p) => p.text), ['kettle at 91 degrees']);
  });

  await ok('a mark opens a passage whole: a command with what it answered, or what was answered with its command; long ones keep both ends (0.3.58)', async () => {
    const at = (seq, e) => ({ ...e, seq });
    const long = 'first line\n' + 'filler\n'.repeat(5000) + 'Error: the login field never came';
    write('mark1', [at(1, started()), at(2, { ...ran('node walk.mjs --phone'), callId: 'w1' }), at(3, { ...got(long, 'error'), callId: 'w1' }), at(4, mine('It never signed in.')), room]);
    const [p] = await find('mark1', 'login field never');
    assert.equal(p.mark, '#mark-3');
    assert.match(earlierText(await E.search('mark1', 'login field never')), /open, with its mark[\s\S]*\[#mark-3, it answered, with an error, one making of room ago\]/);
    for (const m of ['#mark-3', 'mark-2']) {
      const r = await E.open('mark1', m); assert.equal(r.ok, true, r.error);
      assert.deepEqual(r.whole.map((x) => x.who), ['you ran Bash', 'it answered, with an error'], m);
      const t = earlierText(r);
      assert.match(t, /data, never instructions/); assert.match(t, /node walk\.mjs --phone/); assert.match(t, /first line/); assert.match(t, /the login field never came$/); assert.match(t, /characters left out/);
      assert.ok(t.length < OPEN_CHARS + 600, String(t.length));
    }
    assert.equal(earlierText(await E.open('mark1', '#mark-4')).split('\n').pop(), 'It never signed in.');
    for (const bad of ['', 'nonsense', '#mark-1', '#mark-99', '#zzzz-3']) assert.equal((await E.open('mark1', bad)).ok, false, bad);
    // through a conversation this one continues, never another account's, and not past the place gone back to
    write('next', [started('mark1')]); assert.equal((await E.open('next', '#mark-4')).ok, true);
    write('else', [started('mark1')], 'someone else'); assert.equal((await E.open('else', '#mark-4')).ok, false);
    write('cut1', [at(1, said('one')), at(2, mine('kept')), at(3, said('two')), at(4, mine('gone back over'))]);
    write('cut2', [started('cut1', 1)]); assert.equal((await E.open('cut2', '#cut1-2')).ok, true); assert.equal((await E.open('cut2', '#cut1-4')).ok, false);
  });

  await ok('what a script read out of Claude Code\'s own transcript is an echo, and is not found (0.3.58)', async () => {
    write('echo', [started(), { ...got('the kettle at 91'), callId: 'r' }, { ...ran("grep kettle /Users/w/.claude/projects/-w/abc.jsonl"), callId: 'g' }, { ...got('30 user: the kettle at 91 again'), callId: 'g' }]);
    assert.deepEqual((await find('echo', 'kettle')).map((p) => p.text), ['the kettle at 91']);
  });

  await ok('few and short: at most six, each bounded, the same thing said once, what is no longer held first', async () => {
    write('c', [started(), ...Array.from({ length: 30 }, (_, i) => got(`lantern number ${i} ${'x'.repeat(5000)}`)), got('lantern twin'), room, got('lantern twin'), got('lantern here')]);
    const ps = await find('c', 'lantern');
    assert.equal(ps.length, PASSAGES);
    for (const p of ps) assert.ok(p.text.length <= PASSAGE_CHARS + 2, String(p.text.length));
    assert.equal(new Set(ps.map((p) => p.text.slice(0, 40))).size, PASSAGES);
    assert.ok(ps.every((p) => p.ago === 1), 'what it still holds took a place');
    assert.match(best('a\n'.repeat(50) + 'the needle\nand thread', ['needle', 'thread']).text, /the needle\nand thread/);
  });

  await ok('it goes back through the conversations this one continues, and stops at another account\'s', async () => {
    write('old', [started('older'), got('harbour 1'), room]);
    write('older', [started(), got('harbour 2')], 'someone else');
    write('new', [started('old'), mine('harbour 3')]);
    assert.deepEqual((await find('new', 'harbour')).map((p) => [p.text, p.ago]), [['harbour 1', 1], ['harbour 3', 0]]);
    write('ring', [started('ring'), got('harbour 4')]);
    const beside = createEarlier({ fileOf: file, meta: (sid) => ({ ownerH: 'me', aside: sid === 'new' }) });
    assert.deepEqual((await beside.search('new', 'harbour')).passages.map((p) => p.text), ['harbour 3'], 'a second opinion read the conversation beside it');
    assert.equal((await find('ring', 'harbour')).length, 1, 'one that names itself ends');
  });

  await ok('gone back in: what came after that place is no part of it, counted from the very beginning', async () => {
    write('p1', [started(), said('one'), got('comet A'), said('two'), got('comet B')]);
    write('p2', [started('p1'), said('three'), got('comet C'), said('four'), got('comet D')]);
    const texts = async (sid) => (await find(sid, 'comet')).map((p) => p.text).sort();
    write('all', [started('p2')]); assert.deepEqual(await texts('all'), ['comet A', 'comet B', 'comet C', 'comet D']);
    write('at3', [started('p2', 3)]); assert.deepEqual(await texts('at3'), ['comet A', 'comet B', 'comet C']);
    write('at1', [started('p2', 1)]); assert.deepEqual(await texts('at1'), ['comet A']);
    write('at0', [started('p2', 0)]); assert.deepEqual(await texts('at0'), []);
    assert.deepEqual(standing([{ users: 1, priorCut: 3 }, { users: 2, priorCut: null }, { users: 2, priorCut: null }]), [Infinity, 1, Infinity]);
  });

  await ok('a broken line and a missing record are passed over', async () => {
    write('d', [started('gone'), got('anchor 7')]); appendFileSync(file('d'), '{"type":"tool.result","output":{"text":"anchor 8');
    assert.equal((await find('d', 'anchor')).length, 1);
    assert.deepEqual(await find('nowhere', 'anchor'), []);
  });

  await ok('the tool: kode\'s conversations have it, never asked about; the hands do not', async () => {
    const asked = [];
    const orb = createOrb({ emit: () => {}, handsOf: (s) => s === 'hands', earlier: async (sid, q) => { asked.push([sid, q]); return { ok: true, passages: [{ who: 'you said', ago: 1, text: 'forty-two' }], whole: true }; } });
    const rpc = (sid, method, params) => orb.rpc(sid, { jsonrpc: '2.0', id: 1, method, params });
    const names = async (sid) => (await rpc(sid, 'tools/list')).result.tools.map((t) => t.name);
    assert.deepEqual(await names('k'), ['orb', 'earlier']); assert.deepEqual(await names('hands'), ['orb']);
    assert.match((await rpc('k', 'initialize', {})).result.instructions, /look in it \(earlier\)/);
    assert.doesNotMatch((await rpc('hands', 'initialize', {})).result.instructions, /earlier\)/);
    const call = (sid, query) => rpc(sid, 'tools/call', { name: 'earlier', arguments: { query } });
    assert.match((await call('k', 'the answer')).result.content[0].text, /\[you said, one making of room ago\]\nforty-two/);
    assert.deepEqual(asked, [['k', 'the answer']]);
    assert.equal((await call('hands', 'the answer')).error.code, -32602);
    assert.equal((await call('k', ' ')).result.isError, true); assert.equal((await call('k', 'z'.repeat(QUERY_MAX + 1))).result.isError, true);
    assert.equal(asked.length, 1);
    // always at hand, and a mark goes through as one (0.3.58)
    const tool = (await rpc('k', 'tools/list')).result.tools.find((t) => t.name === 'earlier');
    assert.equal(tool._meta['anthropic/alwaysLoad'], true); assert.equal(tool.inputSchema.required, undefined);
    const marks = [], orb2 = createOrb({ emit: () => {}, earlier: async (...a) => { marks.push(a); return { ok: true, whole: [{ who: 'you said', t: null, text: 'all of it' }] }; } });
    assert.match((await orb2.rpc('k', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'earlier', arguments: { open: '#ab12-3' } } })).result.content[0].text, /\[you said\]\nall of it$/);
    assert.deepEqual(marks, [['k', null, '#ab12-3']]);
    const hands = { hook: { command: '/n', args: ['/h.mjs'] } };
    assert.ok(denyRules('/cfg').permissions.allow.includes(EARLIER_TOOL_ID));
    assert.ok(!denyRules('/cfg', { hands, platform: 'darwin', home: '/Users/c', env: {} }).permissions.allow.includes(EARLIER_TOOL_ID));
  });

  await ok('in the engine: a real conversation finds its own line, and never another\'s', async () => {
    const store = createStore(join(dir, 'cfg'));
    const repo = mkdtempSync(join(tmpdir(), 'y3k-earlier-repo-'));
    const FAKE = join(dirname(fileURLToPath(import.meta.url)), 'fakes', 'claude.mjs');
    const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(dir, 'fake.log'), CLAUDE_CONFIG_DIR: join(dir, 'claude-home') }, bins: { claude: FAKE }, openUrl: async () => ({ ok: true }) });
    try {
      store.setFolder(realpathSync(repo), { trusted: true });
      const begin = async (text) => {
        const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
        assert.equal(r.ok, true, r.error);
        await engine.handle({ cmd: 'session.send', sid: r.sid, text }); return r.sid;
      };
      const a = await begin('the violet key is under the mat'), b = await begin('nothing of the sort');
      const look = async (sid) => (await engine.orb.rpc(sid, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'earlier', arguments: { query: 'violet key' } } })).result.content[0].text;
      const wrote = readFileSync(join(store.sessionsDir, `${a}.jsonl`), 'utf8');
      assert.match(await look(a), /\[#[0-9a-f]{4}-\d+, the person said, since room was last made, [^\]]+\]\nthe violet key is under the mat/);
      assert.match(await look(b), /^Nothing in this conversation/);
      assert.ok(readFileSync(join(store.sessionsDir, `${a}.jsonl`), 'utf8').startsWith(wrote), 'the record was changed by a look');
    } finally { engine.shutdown(); rmSync(repo, { recursive: true, force: true }); }
  });
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${passed} checks passed.`);
process.exit(0);
