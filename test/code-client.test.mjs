// y3k CODE, THE SCREEN'S SIDE. Run:  node test/code-client.test.mjs
//
// The page and the engine speak one language (checked word for word); the
// screen never parses the engine's text as HTML and never publishes; the laptop
// sits on the right rail and "go live" on the left; and the screen's state,
// built only from events, comes out right when a real session (the engine
// driving the fake `claude`) is replayed through it.
import assert from 'node:assert';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as engineProto from '../y3k-code/protocol.mjs';
import * as pageProto from '../src/code/protocol.js';
import { createState, apply, needsYou, openRequest, activeSession, turnCost, nowDoing, turnToRemember, askedHost, hostTail, HOST_SHOWN } from '../src/code/state.js';
import { createStore } from '../y3k-code/store.mjs';
import { _resetCatalog } from '../src/models.js';
import { createEngine } from '../y3k-code/engine.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const walk = (dir) => readdirSync(join(ROOT, dir)).flatMap((f) => (statSync(join(ROOT, dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const CODE_FILES = walk('src/code').filter((f) => f.endsWith('.js'));

console.log('one language:');

await ok('the page\'s events, commands and modes are the engine\'s, word for word', () => {
  assert.deepEqual(pageProto.EVENTS, engineProto.EVENTS);
  assert.deepEqual(pageProto.COMMANDS, Object.keys(engineProto.COMMANDS));
  assert.deepEqual(pageProto.MODES, engineProto.MODES);
  assert.equal(pageProto.PROTOCOL, engineProto.PROTOCOL);
  for (const m of pageProto.MODES) assert.ok(pageProto.MODE_INFO[m]?.hint, m);
});

console.log('\nwhat the screen may do:');

await ok('nothing under src/code parses a string as HTML', () => {
  for (const f of CODE_FILES) {
    const src = read(f).replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!/\.(innerHTML|outerHTML)\b|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser|srcdoc|\beval\(|new Function\(/.test(src), f);
  }
});

await ok('it talks to the engine on this computer and nothing else — never the site, never publishing', () => {
  for (const f of CODE_FILES) {
    const src = read(f).replace(/^\s*\/\/.*$/gm, '');
    if (!f.endsWith('transport.js')) assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(src), `${f} reaches the network`);
    assert.ok(!/\/api\/|\bpublish\w*\(|startHosting|\bsocial\.|\/posts/.test(src), `${f} touches the site`);
  }
  const t = read('src/code/transport.js');
  for (const m of t.matchAll(/fetch\(`([^`]*)`/g)) assert.ok(m[1].startsWith('${base(port)}'), m[1]);
  assert.match(t, /const base = \(port\) => `http:\/\/127\.0\.0\.1:\$\{port\}`/);
  assert.ok(!/credentials: 'include'/.test(t), 'never cookies');
});

await ok('links are http(s) only and images are never loaded', () => {
  const md = read('src/code/render/markdown.js');
  assert.match(md, /SAFE_URL = \/\^https\?:/);
  assert.ok(!/createElement\('img'\)|h\('img/.test(md), 'markdown never makes an <img>');
});

await ok('the pairing code leaves the address bar at once', () => {
  const t = read('src/code/transport.js');
  assert.match(t, /replaceState/);
  assert.match(read('src/main.js'), /takePairingFromHash\(\);/);
});

console.log('\nwhere it lives:');

await ok('the laptop is on the right rail, go live on the left after live now', () => {
  const html = read('index.html');
  const left = html.slice(html.indexOf('<nav id="home-nav"'), html.indexOf('</nav>', html.indexOf('<nav id="home-nav"')));
  const right = html.slice(html.indexOf('<nav id="home-nav-right"'), html.indexOf('</nav>', html.indexOf('<nav id="home-nav-right"')));
  const ids = (s) => [...s.matchAll(/<button id="([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids(left), ['nav-profile', 'nav-feed', 'nav-post', 'nav-live', 'broadcast', 'nav-search', 'nav-notices']);   // (the bell: src/notices.js)
  assert.deepEqual(ids(right), ['nav-settings', 'nav-code', 'nav-world', 'nav-games', 'nav-mine', 'nav-frequencies', 'nav-orb']);
  assert.match(right, /id="nav-code"[^>]*hidden/, 'hidden until the rollout allows it');
});

await ok('its glyph is poured last, so no other glyph changes its seed', () => {
  const src = read('src/mercury-mount.js');
  const plans = src.slice(src.indexOf('const plans = ['), src.indexOf('];', src.indexOf('const plans = [')));
  const ids = [...plans.matchAll(/\['([\w-]+)'/g)].map((m) => m[1]);
  assert.equal(ids.at(-1), 'nav-code');
  assert.equal(ids.at(-2), 'nav-mine');
});

await ok('the room: in-code class, lit glyph, loaded only when opened, orb column', () => {
  const social = read('src/social.js');
  assert.match(social, /toggle\('in-code', v === 'code'\)/);
  assert.match(social, /import\('\.\/code\/code-view\.js'\)/);
  assert.match(social, /if \(v !== 'code' && codeView\?\.isOpen\(\)\) \{ codeView\.close\(\);/);
  const css = read('styles.css');
  // 2026-10-06: THE STAGE STAYS THE WHOLE WINDOW. The orb's column is the
  // FRAME (#orb-frame, measured by body.js), not a shrunken stage — the sky
  // runs behind the pane with no seam, and the far plane stops clipping the
  // dome. The stage must never be shrunk to the column again.
  assert.ok(!/body\.in-code #stage \{ inset: 0 var\(--hole-r\) 0 auto; width: var\(--code-orb-w\)/.test(css), 'the stage is shrunk to the column again — the sky breaks at the pane and the dome clips (the black void)');
  // 2026-10-29, THE FRESH LOOK: wide, the orb keeps the whole window and the
  // centre, with no frame at all; only a narrow screen frames it, as a band
  // across the top (the media rule), and the room is laid around it (--cv-gap).
  assert.ok(!/body\.in-code #orb-frame \{ display: block; inset: 0 var\(--hole-r\) 0 auto;/.test(css), 'the orb is framed into a column on a wide screen again — it keeps the centre');
  assert.match(css, /body\.in-code #orb-frame \{ display: block; inset: 0 0 auto 0; width: auto; height: calc\(var\(--hole-t\) \+ 150px\); \}/, 'narrow, the orb has no band across the top');
  assert.match(css, /body \{ --cv-gap: clamp\(180px, calc\(var\(--orb-px, 40vh\) \+ 48px\), 50vw\); \}/, 'the bubbles do not keep off the orb by its own width');
  // 2026-10-31, THE SLASH MENU REFITTED (Colin: "improve the visibility and
  // overall appearance of the backslash commands menu"): its rows had been
  // styled under the pane the composer left on 2026-10-30, so in the chat bar
  // they were the browser's grey centred buttons. Styled where they are now;
  // the glass on a wrap that stands beside the orb by --cv-gap, as the bubbles
  // do; a row two lines; the lit row lit; narrow, the composer's width.
  assert.ok(!/^\.cv-pane \.cv-slashrow/m.test(css), 'the menu rows are styled under a pane the composer is not in');
  assert.match(css, /\.cv-slashwrap, \.cv-keys \{ position: absolute; z-index: 20; bottom: calc\(100% \+ 14px\);\n  left: calc\(var\(--hole-l, 0px\) \+ 18px - 50vw \+ 50%\);\n  width: clamp\(300px, calc\(50vw - var\(--cv-gap, 0px\) \/ 2 - var\(--hole-l, 0px\) - 30px\), 520px\);/, 'the menu does not stand beside the orb');
  assert.match(css, /\.cv-slash > \.cv-slashrow \{ display: grid; grid-template-columns: max-content minmax\(0, 1fr\); grid-template-areas: 'name hint' 'desc desc';/, 'a row is not two lines');
  assert.match(css, /\.cv-slash > \.cv-slashrow \{[^}]*text-align: left; cursor: pointer; \}/, 'a row is the browser\'s centred button');
  assert.match(css, /\.cv-slash > \.cv-slashrow\.on \{ background: rgba\(255, 255, 255, 0\.11\);/, 'the lit row is not lit');
  assert.match(css, /\.cv-slashwrap::after, \.cv-keys::after \{[^}]*background: var\(--metal-line\);/, 'the menu has no metal hairline');
  assert.match(css, /@media \(max-width: 900px\) \{ \.cv-slashwrap, \.cv-keys \{ left: 0; width: 100%; \} \}/, 'narrow, the menu is not the composer\'s width');
  assert.match(read('index.html'), /<div id="orb-frame" aria-hidden="true"><\/div>/, 'the frame element is gone');
  assert.match(read('src/body.js'), /getElementById\('orb-frame'\)/, 'body.js no longer measures the frame');
  assert.match(css, /\.code-root \{ position: fixed;[^}]*z-index: 31;/);
  assert.match(css, /\.code-root \{[^}]*background: transparent;/, 'the code root has a ground of its own again — the hard break');
  assert.match(read('src/history.js'), /'\.code-root'/);
});

await ok('code is private: no going live from inside it, no opening it while live', () => {
  const main = read('src/main.js');
  assert.match(main, /in-code[\s\S]{0,80}code is private — leave code to go live/);
  assert.match(main, /social\.isHosting\(\)\) \{ toast\('code is private — end your broadcast first\.'\)/);
});

await ok('talking to the presence from Code never publishes, not even to your own room', () => {
  const main = read('src/main.js');
  assert.match(main, /handle\(t, null, \{ private: true \}\)/);
  // …and only from the tab that is broadcasting (2026-10-08: a second tab sent
  // every line to the stream another one had open; client-audit.test.mjs runs it)
  assert.match(main, /if \(hosting && !priv && social\.isHosting\(\) && text && !text\.startsWith\('\('\)\) social\.publishWords/);
  assert.match(main, /if \(!priv && !unasked\) goLiveAndPublish\(/);
  assert.match(main, /queueMessage\(t, null, true\); return;/);
  // nor through the waking: the aside and the thread both feed autonomous
  // beats, and a beat can post to the feed (2026-10-02)
  assert.match(main, /if \(hosting && !priv && tend\.isAlive\(\) && text/, 'a Code line becomes the host aside the next beat reads');
  const awake = main.slice(main.indexOf('if (roomGen === gen && hosting && tend.isAlive()'), main.indexOf('// --- The opening moment'));
  assert.ok(awake.length > 100 && awake.length < 800, 'the awake block of handle() cannot be located');
  assert.match(awake, /if \(!priv\) \{\s*tend\.noteChat\(r\.speech, unasked\);\s*if \(social\.isHosting\(\) && !unasked\) social\.publishMonologue\(hosting, r\.speech\);\s*\}/,
    'a reply to Code goes into the waking\'s thread, or onto the air');
  assert.equal(main.split('tend.noteChat(').length, 2, 'the waking hears a chat from a second place, past the !priv gate');
  // and held lines never change privacy: one entry per kind (run in shapes.test.mjs)
  // (7 Dec 2026: and a second page held gets an entry of its own: reading.test.mjs runs it)
  assert.match(main, /if \(last && last\.private === priv && !\(page && last\.page\)\) \{/);
  // nor through the chessboard's table talk, which goes into the think prompt;
  // on Lichess the presence's say is posted where the opponent reads it, and a
  // game keeps running while you code (2026-10-03). Its listener is cut out of
  // chess.js and run.
  assert.match(main, /'y3k:chat', \{ detail: \{ role: 'you', text: t, private: true \} \}/, 'a line said from Code is announced as public');
  assert.match(main, /'y3k:chat', \{ detail: \{ role: 'presence', text: r\.speech, private: priv \} \}/, 'a reply to Code is announced as public');
  const chess = read('src/chess.js');
  const at = chess.indexOf("window.addEventListener('y3k:chat', (e) => {");
  assert.ok(at > 0, 'the table talk no longer listens to the chat');
  const listener = chess.slice(at, chess.indexOf('\n  });', at) + 6);
  let heard = null;
  const game = { status: 'started', chat: [] };
  new Function('d', `const { window, getAccount, render, game } = d; const presenceHandle = 'orion';\n${listener}`)({
    window: { addEventListener: (type, fn) => { if (type === 'y3k:chat') heard = fn; } },
    getAccount: () => ({ username: 'colin' }), render() {}, game,
  });
  for (const detail of [{ role: 'you', text: 'a typed line' }, { role: 'you', text: 'a line from Code', private: true },
    { role: 'presence', text: 'the answer to Code', private: true }, { role: 'presence', text: 'the answer to the typed line', private: false }])
    heard({ detail });
  assert.deepEqual(game.chat.map((c) => [c.who, c.text]), [['@colin', 'a typed line'], ['@orion', 'the answer to the typed line']],
    'a private line joined the table talk');
});

await ok('the site only says who may see it; the default is everyone, guests see the glyph and are asked to sign in', () => {
  const server = read('server.mjs');
  assert.match(server, /CODE_ROLLOUT = \['off', 'founder', 'all'\]\.includes\(process\.env\.CODE_ROLLOUT\) \? process\.env\.CODE_ROLLOUT : 'all'/);
  assert.match(server, /code: CODE_ROLLOUT,\n/);
  const main = read('src/main.js');
  assert.match(main, /const allowed = rollout === 'all' \|\| \(rollout === 'founder' && !!account\?\.founder\);/, 'on all, the glyph is everyone\'s, signed in or not');
  assert.match(main, /function openCodeRoom\(\) \{\n  if \(!account\) \{ askIn\('to code'\); return; \}/, 'a guest\'s click asks them to sign in');
});

console.log('\nthe screen\'s state, from a real session:');

const base = mkdtempSync(join(tmpdir(), 'y3k-code-client-'));
const repo = join(base, 'repo');
mkdirSync(repo);
writeFileSync(join(repo, 'hello.txt'), 'hello\nworld\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(base, 'log'), FAKE_CLAUDE_GATE: join(base, 'bg-gate') }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
const S = createState();
const seen = [];
engine.subscribe((e) => { seen.push(e); apply(S, e); });
const until = (pred, ms = 8000) => new Promise((res, rej) => {
  if (seen.some(pred)) return res();
  const t = setTimeout(() => { un(); rej(new Error('timed out')); }, ms);
  const un = engine.subscribe((e) => { if (pred(e)) { clearTimeout(t); un(); res(); } });
});
await engine.handle({ cmd: 'workspace.open', path: repo });
const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
S.active = st.sid;
await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'change world to y3k' });
await until((e) => e.type === 'permission.request');
const s = activeSession(S);

await ok('a permission waiting lights the glyph and is the card the keyboard answers', () => {
  assert.equal(needsYou(S), true);
  const req = openRequest(s);
  assert.equal(req.kind, 'permission');
  assert.equal(req.tkind, 'edit');
  assert.deepEqual(req.preview.diff[0].hunks[0].lines, [' hello', '-world', '+y3k']);
  const tool = s.byKey.get('t:' + req.callId);
  assert.equal(tool.status, 'waiting');
});

await engine.handle({ cmd: 'permission.answer', sid: st.sid, requestId: openRequest(s).requestId, decision: 'allow' });
await until((e) => e.type === 'turn.ended');
await until((e) => e.type === 'usage.context' && e.source === 'context');

await ok('after allowing: the transcript reads in order, the edit carries its diff', () => {
  const kinds = s.items.map((i) => (i.kind === 'tool' ? `tool:${i.name}` : i.kind));
  assert.equal(kinds[0], 'user');
  assert.ok(kinds.indexOf('tool:Read') < kinds.indexOf('tool:Edit'), kinds.join(' '));
  assert.ok(kinds.indexOf('tool:Edit') < kinds.indexOf('permission'));
  assert.equal(kinds.at(-2), 'assistant');
  assert.equal(kinds.at(-1), 'turn-sum', 'and under the reply, what the turn amounted to');
  const edit = s.items.find((i) => i.kind === 'tool' && i.name === 'Edit');
  assert.equal(edit.status, 'ok');
  assert.deepEqual(edit.diff[0].hunks[0].lines, [' hello', '-world', '+y3k']);
  assert.equal(s.items.find((i) => i.kind === 'permission').resolved, 'allow');
  assert.equal(needsYou(S), false);
  assert.equal(openRequest(s), null);
});

await ok('the meters: context, 5-hour and weekly limits, cost', () => {
  assert.equal(s.usage.context.used, 21218);
  assert.equal(s.usage.context.percent, 11);
  // the newest numbers win: Claude Code was asked for them (get_usage), and a
  // Max plan's answer carries a weekly window for one model too
  // (and not the windows the server keeps under internal code names)
  assert.deepEqual(s.usage.limits.windows.map((w) => w.kind), ['five_hour', 'seven_day', 'seven_day_model']);
  assert.equal(s.usage.limits.windows[2].label, 'Fable');
  assert.deepEqual(s.usage.limits.windows.map((w) => w.utilization), [0.13, 0.93, 1]);
  assert.ok(s.usage.cost.totalUsd > 0);
  assert.equal(s.state, 'idle');
});

await ok('streamed text and the finished block agree', () => {
  const last = s.items.filter((i) => i.kind === 'assistant').at(-1);
  const text = last.blocks.filter((b) => b.kind === 'text').map((b) => b.text).join('');
  assert.ok(text.length > 0);
  assert.equal(last.done, true);
});

// 2026-10-08: the turn's own summary, from the recording (raw Claude Code
// NDJSON, so through the fake `claude` and the engine's adapter, not apply()
// alone): its edit, Claude Code's duration_ms, input and output tokens, and
// its running total_cost_usd, the first the session has said.
const sums = (x) => x.items.filter((i) => i.kind === 'turn-sum');
await ok('a turn that lands says what it amounted to: its time, its file, its tokens, its cost (2026-10-08)', () => {
  assert.equal(sums(s).length, 1, 'one turn, one summary');
  const [t] = sums(s);
  const edit = s.items.find((i) => i.kind === 'tool' && i.name === 'Edit');
  assert.ok(edit.diff[0].path.endsWith('/hello.txt'));
  assert.deepEqual(t.files, [{ path: edit.diff[0].path, added: 1, removed: 1 }], 'the file its edit touched, with its counts');
  assert.ok(t.ms > 0);
  assert.equal(t.ms, 4378, 'Claude Code\'s own duration_ms');
  assert.equal(t.tokens, 26 + 321, 'input and output tokens, as reported');
  assert.equal(t.cost, 0.0482237, 'the first total the session said is all this turn\'s');
  assert.equal(s.turn, null, 'and no turn is under way');
});

await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'now plan it' });
await until((e) => e.type === 'turn.ended' && e.seq > seen.find((x) => x.type === 'message.user' && x.text === 'now plan it').seq);

await ok('the next turn costs the running total less the total before it; a turn with no edits names no files', () => {
  assert.equal(sums(s).length, 2);
  const t = sums(s)[1];
  assert.ok(Math.abs(t.cost - (0.061 - 0.0482237)) < 1e-12, String(t.cost));
  assert.deepEqual(t.files, [], 'its subagent searched; nothing was edited');
});

await ok('todos and a subagent with its own tool, nested under it', () => {
  assert.deepEqual(s.todos.map((t) => t.status), ['completed', 'in_progress', 'pending']);
  const task = s.items.find((i) => i.kind === 'tool' && i.name === 'Task');
  assert.ok(task, 'the Task card');
  assert.equal(task.tkind, 'task');
  assert.ok(task.children.some((c) => c.kind === 'tool' && c.name === 'Grep' && c.status === 'ok'), 'Grep nested inside');
  assert.ok(task.children.some((c) => c.kind === 'assistant'), 'the subagent\'s words nested inside');
  assert.ok(!s.items.some((i) => i.kind === 'tool' && i.name === 'Grep'), 'not at the top level');
  assert.equal(task.status, 'ok');
  assert.equal(s.agents.size, 1, 'one subagent, announced once');
  const a = [...s.agents.values()][0];
  assert.equal(a.status, 'completed');
  // as Claude Code counts it under the card (2.1.286's task events)
  assert.deepEqual([a.agentType, a.kind, a.background, a.tokens, a.tools, a.ms], ['Explore', 'agent', false, 11800, 1, 2600]);
  assert.ok(!s.items.some((i) => i.kind === 'task-done'), 'one the turn waited for needs no line of its own');
});

// SENT TO THE BACKGROUND (2026-10-21): Claude Code's default for a subagent.
// Its launch answers at once and the subagent works on, after the turn; a
// shell can be left running the same way.
await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'send it off' });
await until((e) => e.type === 'subagent.progress' && e.taskId === 'toolu_bga');
await until((e) => e.type === 'tool.result' && e.callId === 'toolu_bgg');

await ok('a subagent and a shell sent to the background stay running after their launch and after the turn', () => {
  const card = s.byKey.get('t:toolu_bga'), shell = s.byKey.get('t:toolu_bgs');
  assert.equal(card.status, 'running', 'its launch is not its end');
  assert.equal(card.background, true);
  assert.equal(card.output, null, 'the CLI\'s launch note is written for the model, and not shown');
  assert.equal(shell.status, 'running');
  assert.match(shell.output.text, /running in background/, 'a shell\'s launch says where its output goes');
  const a = s.agents.get('toolu_bga');
  assert.deepEqual([a.status, a.agentType, a.kind, a.background, a.tokens, a.tools, a.text], ['running', 'general-purpose', 'agent', true, 12722, 1, 'Finding test/*.mjs']);
  assert.equal(s.agents.get('toolu_bgs').kind, 'shell');
  assert.equal(s.state, 'idle', 'the turn is over; the tasks are not');
  assert.equal(nowDoing(s), '', 'and the turn\'s line does not claim them');
  assert.ok(card.children.some((c) => c.kind === 'tool' && c.name === 'Glob'), 'its own tool, in its card');
});

writeFileSync(join(base, 'bg-gate'), '');
await until((e) => e.type === 'turn.ended' && seen.some((x) => x.type === 'turn.started' && x.by === 'task'));

await ok('each finishes with its numbers and says so where the conversation is; the coder told of it is a turn of its own', () => {
  const card = s.byKey.get('t:toolu_bga'), shell = s.byKey.get('t:toolu_bgs');
  assert.equal(card.status, 'ok');
  assert.equal(card.output.text, 'There are 2 test files.', 'what it reported');
  assert.equal(shell.status, 'ok');
  assert.match(shell.output.text, /running in background[\s\S]*completed \(exit code 0\)/);
  const a = s.agents.get('toolu_bga');
  assert.deepEqual([a.status, a.tokens, a.tools, a.ms], ['completed', 14123, 1, 10464]);
  const done = s.items.filter((i) => i.kind === 'task-done');
  assert.deepEqual(done.map((d) => [d.description, d.task.kind, d.task.status]), [['sleep 1; echo done', 'shell', 'completed'], ['Count the tests', 'agent', 'completed']]);
  assert.equal(done[1].task.tokens, 14123);
  assert.equal(seen.filter((e) => e.type === 'turn.started' && e.by === 'task').length, 1, 'the CLI\'s own turn, started once');
  const last = s.items.filter((i) => i.kind === 'assistant').at(-1);
  assert.match(last.blocks.map((b) => b.text).join(''), /The count is in/);
  assert.equal(s.state, 'idle');
  assert.equal([...s.agents.values()].filter((x) => x.status === 'running').length, 0);
});

const sumsBefore = sums(s).length;
await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'go slow' });
await until((e) => e.type === 'message.delta' && /Working/.test(e.text));
await engine.handle({ cmd: 'session.interrupt', sid: st.sid });
await until((e) => e.type === 'turn.ended' && e.status === 'interrupted');

await ok('stopping mid-turn says so', () => {
  assert.equal(s.items.at(-1).kind, 'turn-end');
  assert.equal(s.items.at(-1).status, 'interrupted');
  assert.equal(sums(s).length, sumsBefore, 'a stopped turn has no summary: it says "Stopped." instead');
});

await ok('a session reloaded from disk builds the same transcript', async () => {
  const r = await engine.handle({ cmd: 'session.load', sid: st.sid });
  const S2 = createState();
  for (const e of r.events) apply(S2, e, { replay: true });
  const s2 = S2.sessions.get(st.sid);
  const shape = (x) => x.items.map((i) => `${i.kind}:${i.name || ''}:${i.status || i.resolved || ''}`);
  assert.deepEqual(shape(s2), shape(s));
  const txt = (x) => x.items.filter((i) => i.kind === 'assistant').map((i) => i.blocks.map((b) => b.text).join('')).join('|');
  assert.equal(txt(s2), txt(s));
  // the file keeps no times: each summary is rebuilt from the tool's own duration
  const said = (x) => sums(x).map((i) => [i.ms, i.tokens, i.cost, JSON.stringify(i.files)]);
  assert.deepEqual(said(s2), said(s), 'the summaries come back the same');
});

await ok('events already seen are ignored (a reconnect may replay them)', () => {
  const before = s.items.length;
  for (const e of seen.slice(-20)) apply(S, e);
  assert.equal(s.items.length, before);
});

await engine.handle({ cmd: 'session.stop', sid: st.sid });
await until((e) => e.type === 'session.ended');
engine.shutdown();
rmSync(base, { recursive: true, force: true });

// A turn as other tools report it, and the cost rule on its own.
{
  const feed = (T, sid, list) => { for (const e of list) apply(T, { sid, ...e }, { replay: true }); return T.sessions.get(sid); };

  await ok('a turn\'s cost is never estimated: a running total less the one before, a total that went down as given, none where none was said (2026-10-08)', () => {
    assert.equal(turnCost(null, null), null, 'no tool said a total: no cost');
    assert.equal(turnCost(0.12, null), null, 'a total before, none during the turn: no cost, not $0');
    assert.equal(turnCost(null, 0.2), 0.2, 'the first total said is the turn\'s');
    assert.ok(Math.abs(turnCost(0.12, 0.31) - 0.19) < 1e-12, 'a running total: after less before');
    assert.equal(turnCost(0.5, 0.25), 0.25, 'a total that went DOWN is taken as given, never subtracted into a negative');
    // and the same three, through the events
    const T = createState();
    const x = feed(T, 'c1', [
      { type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' },
      { type: 'turn.started', t: 1000 }, { type: 'usage.cost', totalUsd: 0.4 }, { type: 'turn.ended', status: 'success', t: 3000 },
      { type: 'turn.started', t: 4000 }, { type: 'usage.cost', totalUsd: 0.25 }, { type: 'turn.ended', status: 'success', t: 4500 },
      { type: 'turn.started', t: 5000 }, { type: 'usage.cost', totalUsd: 0.31 }, { type: 'turn.ended', status: 'success', t: 6000 },
    ]);
    const got = x.items.filter((i) => i.kind === 'turn-sum').map((i) => [i.ms, +i.cost.toFixed(6)]);
    assert.deepEqual(got, [[2000, 0.4], [500, 0.25], [1000, 0.06]], 'the time from the engine\'s stamps where the tool gave none');
  });

  await ok('a Codex-shaped turn: its tokens and time, its file counted from the hunks, and no cost, since Codex says none', async () => {
    const T = createState();
    const x = feed(T, 'cx', [
      { type: 'session.started', provider: 'codex', cwd: '/w', mode: 'ask' },
      { type: 'turn.started', t: 10000 },
      { type: 'message.user', text: 'swap x for y' },
      { type: 'tool.call', callId: 'p1', name: 'apply_patch', kind: 'edit', title: 'a.js', input: { path: '/w/a.js' } },
      { type: 'tool.result', callId: 'p1', status: 'ok', diff: [{ path: '/w/a.js', hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 2, lines: ['-x', '+y', '+z'] }] }] },
      { type: 'usage.turn', inputTokens: 1200, outputTokens: 300, cacheRead: 800, cacheWrite: 0, costUsd: null, durationMs: 2500 },
      { type: 'turn.ended', status: 'success', t: 13000 },
    ]);
    const [t] = x.items.filter((i) => i.kind === 'turn-sum');
    assert.deepEqual(t.files, [{ path: '/w/a.js', added: 2, removed: 1 }]);
    assert.equal(t.ms, 2500, 'the tool\'s own duration before the stamps');
    assert.equal(t.tokens, 1500);
    assert.equal(t.reread, null, 'Codex\'s cached input is inside its input and only the last step\'s: no re-read said for it');
    assert.equal(x.usage.reread, undefined, 'nor summed for the conversation');
    // Claude Code's is the whole turn's and apart from the input: said, one turn's to one turn
    const cl = feed(T, 'cl', [
      { type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' },
      { type: 'turn.started', t: 1 }, { type: 'usage.turn', inputTokens: 8, outputTokens: 130, cacheRead: 2246131, cacheWrite: 951, costUsd: null, durationMs: 29952 },
      { type: 'turn.ended', status: 'success', t: 30000 },
      { type: 'turn.started', t: 31000 }, { type: 'usage.turn', inputTokens: 4, outputTokens: 16, cacheRead: 748285, cacheWrite: 182, costUsd: null, durationMs: 2838 },
      { type: 'turn.ended', status: 'success', t: 34000 },
    ]);
    assert.deepEqual(cl.items.filter((i) => i.kind === 'turn-sum').map((i) => [i.tokens, i.reread, i.cwrite]), [[138, 2246131, 951], [20, 748285, 182]]);
    assert.deepEqual(cl.usage.reread, { tokens: 2994416, turns: 2 }, 'and the conversation\'s whole, over its turns');
    assert.equal(t.cost, null, 'nothing said, nothing shown');
    // a turn the tool said nothing about leaves no line; a failed one has its own
    const y = feed(T, 'cy', [
      { type: 'session.started', provider: 'codex', cwd: '/w', mode: 'ask' },
      { type: 'turn.started' }, { type: 'turn.ended', status: 'success' },
      { type: 'turn.started', t: 1 }, { type: 'usage.turn', inputTokens: 5, outputTokens: 5 }, { type: 'turn.ended', status: 'error', error: 'boom', t: 9 },
    ]);
    assert.deepEqual(y.items.map((i) => i.kind), ['turn-end'], 'no summary for a turn with nothing said, nor for one that failed');
  });

  await ok('a message sent while it works joins the turn; a second result is a turn of its own from where the first ended', () => {
    const T = createState();
    const x = feed(T, 'q1', [
      { type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' },
      { type: 'turn.started', t: 100 }, { type: 'turn.started', t: 600 },
      { type: 'turn.ended', status: 'success', t: 1100 }, { type: 'turn.ended', status: 'success', t: 1700 },
    ]);
    assert.deepEqual(x.items.filter((i) => i.kind === 'turn-sum').map((i) => i.ms), [1000, 600]);
    assert.equal(x.turn, null);
  });

  await ok('what it is doing now, read from the transcript: a card waiting on you, the newest tool running, a thought, a reply', () => {
    const T = createState();
    const x = feed(T, 'n1', [
      { type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' },
      // an older turn's command, stopped without a result, is not this turn's
      { type: 'turn.started', t: 1 }, { type: 'tool.call', callId: 'old', name: 'Bash', kind: 'bash', input: { command: 'sleep 100' } }, { type: 'turn.ended', status: 'interrupted' },
    ]);
    assert.equal(nowDoing(x), '', 'between turns, nothing');
    feed(T, 'n1', [{ type: 'turn.started', t: 2 }]);
    assert.equal(nowDoing(x), '', 'the old command is not what it is doing now');
    feed(T, 'n1', [{ type: 'message.delta', id: 'm1', block: 0, kind: 'thinking', text: 'hmm' }]);
    assert.equal(nowDoing(x), 'Thinking');
    feed(T, 'n1', [{ type: 'message.block', id: 'm1', block: 0, kind: 'thinking', text: 'hmm.' }, { type: 'message.delta', id: 'm1', block: 1, kind: 'text', text: 'I will' }]);
    assert.equal(nowDoing(x), 'Writing');
    feed(T, 'n1', [{ type: 'message.end', id: 'm1' }, { type: 'tool.call', callId: 'b1', name: 'Bash', kind: 'bash', input: { command: 'npm test -- --watch=false\necho done' } }]);
    assert.equal(nowDoing(x), 'Running npm test -- --watch=false', 'the command\'s first line');
    feed(T, 'n1', [{ type: 'tool.result', callId: 'b1', status: 'ok' }, { type: 'tool.call', callId: 'e1', name: 'Edit', kind: 'edit', input: { file_path: '/w/src/hello.txt' } }]);
    assert.equal(nowDoing(x), 'Editing hello.txt');
    feed(T, 'n1', [{ type: 'permission.request', requestId: 'r1', callId: 'e1', tool: 'Edit', kind: 'edit', input: {}, preview: {} }]);
    assert.equal(nowDoing(x), 'Waiting on you', 'a card waiting on you comes first');
    feed(T, 'n1', [{ type: 'permission.resolved', requestId: 'r1', decision: 'allow' }, { type: 'tool.result', callId: 'e1', status: 'ok' },
      { type: 'tool.call', callId: 't1', name: 'Task', kind: 'task', input: { description: 'Look for flaky tests' } },
      { type: 'tool.call', callId: 'g1', name: 'Read', kind: 'read', input: { file_path: '/w/test/a.test.mjs' }, parentCallId: 't1' }]);
    assert.equal(nowDoing(x), 'Reading a.test.mjs', 'inside a subagent\'s card, its own newest tool');
    feed(T, 'n1', [{ type: 'tool.result', callId: 'g1', status: 'ok' }]);
    assert.equal(nowDoing(x), 'Running a subagent: Look for flaky tests');
  });
}

// --- RENDERING: smooth, flicker-free, keeps your typing -------------------------------
// The screen itself, run under a small stand-in DOM (test/fakes/mini-dom.mjs):
// a streaming reply is drawn into one element whose finished blocks are drawn
// once and which reads, at every step, as a whole render of the same text
// would; nothing already on screen replays its rise; the composer, the toolbar
// and a scrolled-up reader all survive the events of a running turn; a long
// session opens in slices. scripts/code-smoke.mjs checks the same in Chromium.
console.log('\nrendering: smooth, flicker-free, keeps your typing:');
const { installDom, serialize } = await import('./fakes/mini-dom.mjs');
installDom();
const { markdown, mdStream, scanBlocks } = await import('../src/code/render/markdown.js');
const { renderItem, updateItem, childrenOf, agentLine, isShowCall, shownPicture, picPlace } = await import('../src/code/render/items.js');
const meters = await import('../src/code/render/meters.js');
const kidsOf = (el) => el.childNodes.map(serialize).join('');

// Everything the block renderer knows: paragraphs, loose and nested lists, a
// list running into a fence, both fence kinds, an indented fence, a quote, a
// table, a heading, a rule, task boxes, and an unclosed fence at the end.
const MD_CORPUS = [
  'Here is the plan.\n\n1. Read the file\n2. Change the line\n\n   still item two, indented\n\n3. Run the tests\n   - nested one\n   - nested two\n\nThen:\n\n```js\nconst x = 1;\nfunction f(a) { return a * 2; }\n```\n\n> a quote\n> over two lines\n\n| a | b |\n|---|:-:|\n| 1 | 2 |\n\n## Done\n---\ntext right after\n~~~~py\ndef g():\n    return "```"\n~~~~\n  ```sh\n  echo indented fence\n  ```\n- a\n- b\n\n- c after a blank\ntail words',
  'para one\npara one continued\n```\nunclosed fence body\nmore',
  '- item\n```\ncode right after a list\n```\n\n- [ ] task\n- [x] done task\n\nplain',
  '* a\n  continuation\n\n  more indented para\n* b',
];

await ok('scanBlocks cuts only where drawing the two halves apart draws the same', () => {
  let n = 0;
  for (const full of MD_CORPUS) {
    for (let i = 1; i <= full.length; i++) {
      const text = full.slice(0, i);
      const st = scanBlocks(text);
      if (st.fence) continue; // an open fence is drawn live, not by markdown()
      assert.equal(kidsOf(markdown(text.slice(0, st.cut))) + kidsOf(markdown(text.slice(st.cut))), kidsOf(markdown(text)), JSON.stringify(text));
      n++;
    }
  }
  assert.ok(n > 300, 'enough prefixes were checked: ' + n);
});

await ok('a streaming reply reads as a whole render at every step, and its finished blocks are drawn once', () => {
  for (const full of MD_CORPUS) {
    for (const step of [1, 4, 11]) {
      const m = mdStream();
      let first = null;
      let firstMoved = 0;
      for (let i = step; i < full.length + step; i += step) {
        const text = full.slice(0, Math.min(i, full.length));
        m.update(text, false);
        const st = scanBlocks(text);
        if (!st.fence) assert.equal(kidsOf(m.el), kidsOf(markdown(text)), `step ${step}: ${JSON.stringify(text.slice(-30))}`);
        // once the first block is finished (a cut lies past it), it is never drawn again
        if (first && m.el.firstChild !== first) firstMoved++;
        if (!first && st.cut > 0) first = m.el.firstChild;
      }
      assert.equal(firstMoved, 0, 'the first finished block was redrawn');
      m.update(full, true);
      assert.equal(kidsOf(m.el), kidsOf(markdown(full)), 'the final pass is the whole render');
    }
  }
});

await ok('an open code fence is one text node that grows in place, and is coloured when it closes', () => {
  const m = mdStream();
  m.update('Intro.\n\n```js\nconst a = 1;\nlet b', false);
  const code = m.el.querySelector('pre.md-pre code');
  assert.ok(code, 'the fence shows while it is still open');
  assert.equal(code.childNodes.length, 1);
  const t = code.firstChild;
  assert.equal(t.nodeType, 3, 'plain text while it streams');
  assert.equal(t.data, 'const a = 1;\nlet b');
  m.update('Intro.\n\n```js\nconst a = 1;\nlet b = 2;\n``', false);
  assert.equal(m.el.querySelector('pre.md-pre code').firstChild, t, 'the same node, not a new one');
  assert.equal(t.data, 'const a = 1;\nlet b = 2;', 'a closing fence half-typed is not shown as code');
  assert.equal(m.el.querySelectorAll('span.tk-k').length, 0, 'not coloured mid-stream');
  m.update('Intro.\n\n```js\nconst a = 1;\nlet b = 2;\n```\n\nAfter', false);
  assert.ok(m.el.querySelectorAll('span.tk-k').length >= 2, 'coloured once it closed');
  assert.equal(kidsOf(m.el), kidsOf(markdown('Intro.\n\n```js\nconst a = 1;\nlet b = 2;\n```\n\nAfter')));
});

const noCtx = { agentName: 'Claude', companionName: 'orion', canPass: false, passTo() {}, renderChild: (c) => renderItem(c, noCtx), answerPermission() {}, answerQuestion() {} };

await ok('signed out: the fix as steps, with what to type set apart; the turn says it was not sent', () => {
  const el = renderItem({ uid: 9100, kind: 'notice', level: 'error', code: 'signed-out', text: 'x' }, noCtx);
  assert.ok(el.classList.contains('cv-signedout'));
  assert.match(el.textContent, /Claude Code is signed out on this computer\./);
  // ONE command, and one that opens the sign-in by itself (2026-11-27): the
  // step read `claude` then `/login`, and plain `claude` is where people stopped
  assert.deepEqual([...el.querySelectorAll('code')].map((c) => c.textContent), ['claude auth login']);
  assert.match(el.textContent, /type claude auth login and press Return, then approve the page that opens in your browser\./);
  assert.doesNotMatch(el.textContent, /\/login/);
  const end = renderItem({ uid: 9101, kind: 'turn-end', status: 'error', error: 'Failed to authenticate. API Error: 401 …', auth: true }, noCtx);
  assert.equal(end.textContent, 'Not sent — Claude Code needs you to sign in again (see above).');
  assert.doesNotMatch(end.textContent, /API Error/);
});

await ok('every message and action shows when (Colin, 2026-11-17): today as "11:14 pm", another day with its date, the whole of it held over it; a running tool shows how long it has run, an amber ring, apart from done (a green dot) and stopped (a grey square)', async () => {
  const items = await import('../src/code/render/items.js');
  const now = new Date(2026, 10, 17, 23, 30, 0).getTime(), at = new Date(2026, 10, 17, 23, 14, 5).getTime(), earlier = new Date(2026, 10, 16, 9, 5).getTime();
  assert.equal(items.whenOf(at, now), '11:14 pm'); assert.equal(items.whenOf(earlier, now), 'Nov 16, 9:05 am');
  assert.equal(items.whenOf(new Date(2025, 0, 2, 0, 7).getTime(), now), 'Jan 2 2025, 12:07 am');
  const us = renderItem({ uid: 9400, kind: 'user', text: 'hello', at }, noCtx), t = us.querySelector('time.us-at');
  assert.ok(t && /\d{1,2}:\d{2} [ap]m/.test(t.textContent), 'the person\'s message, its time');
  assert.equal(t.getAttribute('datetime'), new Date(at).toISOString()); assert.ok(t.getAttribute('title').length > 12, 'held over: the whole date');
  assert.ok(renderItem({ uid: 9401, kind: 'assistant', id: 'mx', blocks: [{ i: 0, kind: 'text', text: 'hi', done: true }], done: true, at }, noCtx).querySelector('time.as-at'), 'the reply, its time');
  assert.equal(renderItem({ uid: 9402, kind: 'user', text: 'no stamp' }, noCtx).querySelector('time'), null, 'no time where none was said');
  const run = renderItem({ uid: 9403, kind: 'tool', tkind: 'bash', name: 'Bash', title: 'wait', input: { command: 'sleep 9' }, status: 'running', at: Date.now() - 12500 }, noCtx);
  assert.ok(run.querySelector('span.tl-status.st-running'), 'running'); assert.equal(run.querySelector('span.tl-st-t').textContent, '12s', 'and for how long, counting');
  assert.ok(run.querySelector('time.tl-at'), 'the action, its time');
  const done = renderItem({ uid: 9404, kind: 'tool', tkind: 'bash', name: 'Bash', input: { command: 'true' }, status: 'ok', ms: 2300, at }, noCtx);
  assert.equal(done.querySelector('span.tl-st-t').textContent, '2.3s'); assert.ok(done.querySelector('span.tl-status.st-ok'));
  const stopped = renderItem({ uid: 9405, kind: 'tool', tkind: 'bash', name: 'Bash', input: { command: 'yes' }, status: 'stopped', at }, noCtx);
  assert.equal(stopped.querySelector('span.tl-st-t').textContent, 'stopped');
  assert.equal(items.runningFor({ at: Date.now() - 75000 }), '1m 15s');
});

await ok('a turn stopped part way leaves no foreground tool "running" (one sent to the background goes on); a live task heard of without a stamp has a clock from then; each message keeps its stamp', () => {
  const S = createState(), sid = 'sx', T = 1_000_000;
  for (const e of [{ type: 'session.started', sid, title: 't' }, { type: 'turn.started', sid, t: T }, { type: 'message.user', sid, text: 'go', t: T },
    { type: 'tool.call', sid, callId: 'c1', name: 'Bash', kind: 'bash', input: { command: 'sleep 99' }, t: T + 10 },
    { type: 'tool.call', sid, callId: 'c2', name: 'Bash', kind: 'bash', input: { command: 'sleep 99', run_in_background: true }, t: T + 20 }]) apply(S, e);
  const s = S.sessions.get(sid), c1 = s.byKey.get('t:c1'), c2 = s.byKey.get('t:c2');
  c2.background = true;
  assert.equal(s.items.find((i) => i.kind === 'user').at, T, 'the message keeps its stamp');
  apply(S, { type: 'subagent.started', sid, taskId: 'b1', kind: 'shell', description: 'a long one' });
  assert.ok(Math.abs(s.agents.get('b1').at - Date.now()) < 1000, 'a clock from when it was heard of');
  apply(S, { type: 'turn.ended', sid, status: 'interrupted', t: T + 500 });
  assert.equal(c1.status, 'stopped', 'stopped with its turn'); assert.equal(c2.status, 'running', 'the background one goes on');
  assert.equal(s.items.find((i) => i.kind === 'turn-end').at, T + 500);
});

await ok('a host a command asks to reach (y3kode 0.3.31): its card says what a yes lasts; an engine that says nothing of it, a host that does not read as one, and a long one', () => {
  const S = createState(), sid = 'sh';
  apply(S, { type: 'session.started', sid, title: 't' });
  const WHY = 'If you allow it, the commands in this conversation can reach this host until the conversation ends.';
  const PREVIEW = 'as the engine previews it';
  const ask = (requestId, extra = {}) => {
    apply(S, { type: 'permission.request', sid, requestId, callId: null, tool: 'the network', kind: 'web', title: 'Reach example.com', input: { host: 'example.com' }, preview: { url: PREVIEW, query: null },
      suggestions: [], risk: 'network', reason: WHY, lasts: 'session', ...extra });
    return S.sessions.get(sid).byKey.get('p:' + requestId);
  };
  const text = (el, sel) => el.querySelector(sel).textContent;
  const sent = [];
  const ctx = { ...noCtx, answerPermission: (i, d, sc) => sent.push([i.requestId, d, sc]) };
  // the hands' card
  const it = ask('h1');
  assert.equal(it.lasts, 'session');
  assert.equal(askedHost(it), 'example.com');
  let el = renderItem(it, ctx);
  assert.equal(text(el, 'span.pm-q'), 'Claude wants to reach example.com');
  assert.equal(text(el, 'span.pm-risk'), 'uses the network');
  assert.equal(text(el, 'div.pm-reason'), WHY);
  assert.equal(text(el, 'div.pm-url'), 'example.com', 'the host itself, not what was previewed');
  assert.equal(text(el, 'button.btn-allow'), 'Allow for this conversation⏎');
  assert.equal(el.querySelectorAll('button.btn-always').length, 0);
  el.querySelector('button.btn-allow').click();
  assert.deepStrictEqual(sent, [['h1', 'allow', 'once']], 'the yes is sent as it always is: the engine records what it lasts');
  apply(S, { type: 'permission.resolved', sid, requestId: 'h1', decision: 'allow', scope: 'session' });
  assert.equal(text(renderItem(it, noCtx), 'span'), 'Allowed for this conversation: reach example.com');
  // kode's own (Claude Code's question): what it offers to remember stays, and a yes that was saved reads as saved
  const k = ask('h2', { tool: 'SandboxNetworkAccess', kind: 'other', title: 'Allow network connection to example.com?', reason: null, suggestions: [{ label: 'Always allow WebFetch(domain:example.com)', scope: 'always', rule: {} }] });
  el = renderItem(k, ctx);
  assert.equal(text(el, 'span.pm-q'), 'Claude wants to reach example.com');
  assert.equal(el.querySelector('div.pm-reason'), null);
  assert.equal(text(el, 'button.btn-allow'), 'Allow for this conversation⏎');
  assert.equal(text(el, 'button.btn-always'), 'Always allow WebFetch(domain:example.com)');
  el.querySelector('button.btn-always').click();
  assert.deepStrictEqual(sent[1], ['h2', 'allow', 'always']);
  apply(S, { type: 'permission.resolved', sid, requestId: 'h2', decision: 'allow', scope: 'always' });
  assert.equal(text(renderItem(k, noCtx), 'span'), 'Allowed, and remembered: reach example.com');
  // a plain yes to it that the engine kept only for the conversation
  const k2 = ask('h2b', { tool: 'SandboxNetworkAccess', kind: 'other' });
  apply(S, { type: 'permission.resolved', sid, requestId: 'h2b', decision: 'allow', scope: 'session' });
  assert.equal(text(renderItem(k2, noCtx), 'span'), 'Allowed for this conversation: reach example.com');
  // declined; and one answered with nothing said of what it lasts
  const d = ask('h3');
  apply(S, { type: 'permission.resolved', sid, requestId: 'h3', decision: 'deny' });
  assert.equal(text(renderItem(d, noCtx), 'span'), 'Declined: reach example.com');
  const once = ask('h4');
  apply(S, { type: 'permission.resolved', sid, requestId: 'h4', decision: 'allow' });
  assert.equal(text(renderItem(once, noCtx), 'span'), 'Allowed: reach example.com');
  // an engine that says nothing of what a yes lasts (before 0.3.31), or says something else: the card as it always was
  for (const [n, lasts] of [undefined, null, true, 'always', 'once', 'Session', '', ['session']].entries()) {
    const o = ask('o' + n, { lasts });
    assert.equal(o.lasts, null, String(lasts));
    assert.equal(askedHost(o), '', String(lasts));
    const oe = renderItem(o, noCtx);
    assert.equal(text(oe, 'span.pm-q'), 'Claude wants to use the web');
    assert.equal(text(oe, 'div.pm-url'), PREVIEW);
    assert.equal(text(oe, 'button.btn-allow'), 'Allow⏎');
  }
  apply(S, { type: 'permission.resolved', sid, requestId: 'o0', decision: 'allow', scope: 'session' });
  assert.equal(text(renderItem(S.sessions.get(sid).byKey.get('p:o0'), noCtx), 'span'), 'Allowed, and remembered: use the web', 'as it read before');
  // a host that does not read as one is not shown as one: the card as it was, and what a yes lasts said all the same
  for (const [n, host] of ['exa mple.com', 'example.com/x', '<b>', 'a‮b.com', 'é.com', '[::1]', '', 7, null, undefined, ['example.com'], 'a'.repeat(256)].entries()) {
    const o = ask('x' + n, { input: { host } });
    assert.equal(askedHost(o), '', String(host));
    const oe = renderItem(o, noCtx);
    assert.equal(text(oe, 'span.pm-q'), 'Claude wants to use the web', String(host));
    assert.equal(text(oe, 'div.pm-url'), PREVIEW);
    assert.equal(text(oe, 'button.btn-allow'), 'Allow for this conversation⏎');
  }
  assert.equal(askedHost(ask('x-none', { input: undefined })), '');
  assert.equal(askedHost(null), '');
  // the names and addresses a host may be
  for (const host of ['::1', '2001:db8::1', 'example.com:8443', 'EXAMPLE.com', 'xn--bcher-kva.example', '10.0.0.1', 'a'.repeat(255)]) assert.equal(askedHost(ask('v:' + host, { input: { host } })), host);
  // a long one is shown by its end, which says whose it is; whole under the head, where there is room
  const long = 'a'.repeat(100) + '.example.com';
  const L = ask('l1', { input: { host: long } });
  assert.equal(askedHost(L), long);
  assert.equal(HOST_SHOWN, 80);
  assert.equal(hostTail(long), '…' + long.slice(-79));
  assert.equal(hostTail(long).length, 80);
  assert.equal(hostTail('b'.repeat(80)), 'b'.repeat(80), 'at the limit: whole');
  assert.equal(hostTail('b'.repeat(81)), '…' + 'b'.repeat(79));
  assert.equal(hostTail(''), '');
  const le = renderItem(L, noCtx);
  assert.equal(text(le, 'span.pm-q'), 'Claude wants to reach …' + long.slice(-79));
  assert.equal(text(le, 'div.pm-url'), long);
});

await ok('a push through the outward door (y3kode 0.3.35): its card says where it goes and what goes up before what runs, and its yes is a click (no key offered)', () => {
  const S = createState(), sid = 'sd';
  apply(S, { type: 'session.started', sid, title: 't' });
  const TITLE = 'Public · colinbiorio/y3k: push 2 commits on feature, then open a pull request into main';
  const WHY = 'Commits: a1b2c3d add the thing; 9f8e7d6 fix it. Files: README.md. Nothing is forced or deleted, and main is not touched.';
  const ask = (requestId, extra = {}) => {
    apply(S, { type: 'permission.request', sid, requestId, callId: null, tool: 'GitHub', kind: 'bash', door: 'push', title: TITLE,
      input: { repository: 'colinbiorio/y3k', visibility: 'public', branch: 'feature', commit: 'a'.repeat(40), commits: 2, base: 'main', pullRequest: { title: 'Add the thing' } },
      preview: { command: 'git push https://github.com/colinbiorio/y3k.git feature', cwd: '/w/y3k' }, suggestions: [], risk: 'network', reason: WHY, blockedPath: null, ...extra });
    return S.sessions.get(sid).byKey.get('p:' + requestId);
  };
  const text = (el, sel) => { const n = el.querySelector(sel); assert.ok(n, `the card has its ${sel}`); return n.textContent; };
  const keyOf = (b) => b.title || b.getAttribute?.('title') || '';
  const sent = [];
  const ctx = { ...noCtx, answerPermission: (i, d, sc) => sent.push([i.requestId, d, sc]) };
  const it = ask('out-0123456789ab');
  assert.equal(it.door, 'push');
  const el = renderItem(it, ctx);
  assert.equal(text(el, 'span.pm-q'), 'Claude wants to push to GitHub');
  assert.equal(text(el, 'span.pm-risk'), 'uses the network');
  assert.equal(text(el, 'div.pm-title'), TITLE);
  assert.equal(text(el, 'div.pm-reason'), WHY);
  const all = el.textContent;
  assert.ok(all.indexOf(TITLE) > 0 && all.indexOf(TITLE) < all.indexOf(WHY) && all.indexOf(WHY) < all.indexOf('git push https://'), 'where it goes, then what goes up, then what runs');
  const allow = el.querySelector('button.btn-allow');
  assert.equal(allow.textContent, 'Allow');
  assert.equal(allow.querySelector('kbd'), null);
  assert.equal(keyOf(allow), '', 'no key is offered for it');
  assert.equal(el.querySelectorAll('button.btn-always').length, 0);
  allow.click();
  assert.deepStrictEqual(sent, [['out-0123456789ab', 'allow', 'once']]);
  apply(S, { type: 'permission.resolved', sid, requestId: 'out-0123456789ab', decision: 'allow' });
  assert.equal(text(renderItem(it, noCtx), 'span'), 'Allowed: push to GitHub');
  const d = ask('out-ba9876543210');
  apply(S, { type: 'permission.resolved', sid, requestId: 'out-ba9876543210', decision: 'deny' });
  assert.equal(text(renderItem(d, noCtx), 'span'), 'Declined: push to GitHub');
  // a door of another name, or none: the card it always was (a command to run, Enter offered)
  for (const [n, door] of [undefined, null, 'pull', 'Push', true, ['push']].entries()) {
    const o = ask('o' + n, { door });
    assert.equal(o.door, null, String(door));
    const oe = renderItem(o, noCtx);
    assert.equal(text(oe, 'span.pm-q'), 'Claude wants to run a command', String(door));
    assert.equal(oe.querySelector('div.pm-title'), null);
    assert.equal(text(oe, 'button.btn-allow'), 'Allow⏎');
    assert.equal(keyOf(oe.querySelector('button.btn-allow')), 'Enter');
  }
});

await ok('a reply keeps its element for its whole life; thinking grows in place', () => {
  const it = { uid: 9001, kind: 'assistant', id: 'm1', blocks: [{ i: 0, kind: 'thinking', text: 'hmm', done: false, open_th: true }], done: false };
  const el = renderItem(it, noCtx);
  assert.ok(el.classList.contains('live'));
  const thought = el.querySelector('div.th-body').firstChild;
  it.blocks[0].text += ', let me see';
  it.blocks.push({ i: 1, kind: 'text', text: 'Hello **there**', done: false });
  assert.equal(updateItem(it, el, noCtx), el, 'patched, not replaced');
  assert.equal(el.querySelector('div.th-body').firstChild, thought, 'the thought is the same text node');
  assert.equal(thought.data, 'hmm, let me see');
  it.blocks[1].text += ' and more';
  it.done = true; it.blocks.forEach((b) => { b.done = true; });
  assert.equal(updateItem(it, el, noCtx), el);
  assert.ok(!el.classList.contains('live'));
  assert.equal(el.querySelector('span.th-head').textContent, 'thought');
  assert.equal(kidsOf(el.querySelector('div.md')), kidsOf(markdown('Hello **there** and more')));
  assert.ok(!el.classList.contains('enter'), 'the renderer never adds the rise; the view does, once');
});

await ok('folds build their body on first open; a long output colours only what shows until "show all"', () => {
  const body = Array.from({ length: 200 }, (_, k) => `const v${k} = ${k};`).join('\n');
  const read = { uid: 9002, kind: 'tool', tkind: 'read', name: 'Read', input: { file_path: 'a.js' }, status: 'ok', output: { text: body }, children: [] };
  const el = renderItem(read, noCtx);
  const fb = el.querySelector('div.fold-body');
  assert.equal(fb.childNodes.length, 0, 'a shut Read card holds none of its file');
  el.querySelector('button.fold-head').click();
  assert.ok(fb.childNodes.length > 0, 'built when opened');
  const code = fb.querySelector('pre.tl-out code');
  const coloured = code.querySelectorAll('span.tk-k').length;
  assert.ok(coloured > 0 && coloured <= 24, 'only the first lines are coloured: ' + coloured);
  assert.equal(code.textContent, body, 'every line is there, as text');
  fb.querySelector('button.tl-more').click();
  assert.equal(fb.querySelector('pre.tl-out code').querySelectorAll('span.tk-k').length, 200, 'all of it once asked');
});

await ok('a subagent\'s card: new items go into its list, its progress line changes in place', () => {
  const child = { uid: 9004, kind: 'user', text: 'inside' };
  const task = { uid: 9003, kind: 'tool', tkind: 'task', name: 'Task', input: { description: 'look around' }, status: 'running', children: [child], agent: { agentType: 'Explore', text: 'reading' } };
  const drawn = new Map();
  const ctx = { ...noCtx, renderChild: (c) => drawn.get(c.uid) || (drawn.set(c.uid, renderItem(c, noCtx)), drawn.get(c.uid)) };
  const el = renderItem(task, ctx);
  const kids = childrenOf(el);
  assert.ok(kids && kids.firstChild === drawn.get(9004), 'the child is the element the view handed over');
  agentLine(el, 'grepping');
  const prog = el.querySelector('span.ag-prog');
  assert.equal(prog.textContent, 'grepping');
  agentLine(el, 'reading more');
  assert.equal(el.querySelector('span.ag-prog'), prog, 'the same line, new words');
  // the head redrawn (the task finished): its children move across, not redrawn
  task.status = 'ok';
  const el2 = updateItem(task, el, ctx);
  assert.notEqual(el2, el);
  assert.equal(childrenOf(el2).firstChild, drawn.get(9004));
});

await ok('the model says no change for what nothing draws, nor for the card around a new subagent item', () => {
  const S3 = createState();
  const sid = 'r1';
  apply(S3, { sid, type: 'session.started', provider: 'claude', cwd: '/x', mode: 'ask' });
  apply(S3, { sid, type: 'tool.call', callId: 'c1', name: 'Bash', kind: 'bash', input: { command: 'ls' } });
  assert.deepEqual(apply(S3, { sid, type: 'tool.progress', callId: 'c1', text: 'a\nb' }).changed, [], 'progress is not drawn, so it changes nothing');
  apply(S3, { sid, type: 'tool.call', callId: 't1', name: 'Task', kind: 'task', input: {} });
  const out = apply(S3, { sid, type: 'message.delta', id: 'sub1', block: 0, kind: 'text', text: 'hi', parentCallId: 't1' });
  assert.deepEqual(out.changed.map((i) => i.kind), ['assistant'], 'the Task card is not redrawn for it');
  assert.equal(S3.sessions.get(sid).byKey.get('t:t1').children.length, 1);
  assert.equal(openRequest(S3.sessions.get(sid)), null);
});

await ok('the meters move in place, so their sweep and width transitions run', () => {
  const ring = meters.contextRing({ used: 1000, limit: 10000, percent: 10 });
  const dash = ring.querySelector('circle.mt-fill').getAttribute('stroke-dasharray');
  assert.equal(meters.updateRing(ring, { used: 5000, limit: 10000, percent: 50 }), ring);
  assert.notEqual(ring.querySelector('circle.mt-fill').getAttribute('stroke-dasharray'), dash);
  assert.equal(ring.querySelector('span.mt-num').textContent, '50%');
  const lim = { windows: [{ kind: 'five_hour', utilization: 0.2 }, { kind: 'seven_day', utilization: 0.5 }] };
  const bars = meters.limitBars(lim);
  const fill = bars.querySelector('span.mt-barfill');
  assert.equal(meters.updateBars(bars, { windows: [{ kind: 'five_hour', utilization: 0.4 }, { kind: 'seven_day', utilization: 0.5 }] }), bars);
  assert.equal(bars.querySelector('span.mt-barfill'), fill);
  assert.equal(fill.style.width, '40%');
  assert.notEqual(meters.updateBars(bars, { windows: [{ kind: 'seven_day', utilization: 0.5 }] }), bars, 'other windows: a new set');
  const cost = meters.costChip({ totalUsd: 0.5 });
  assert.equal(meters.updateCost(cost, { totalUsd: 1.25 }), cost);
  assert.equal(cost.textContent, '$1.25');
});

await ok('the plan\'s windows: a whole answer replaces them; a turn\'s rate-limit event updates its two and keeps a model\'s own', () => {
  const feed = (T, sid, list) => { for (const e of list) apply(T, { sid, ...e }); return T.sessions.get(sid); };
  const T = createState(), w = (kind, utilization, label) => ({ kind, utilization, resetsAt: 1, ...(label ? { label } : {}) });
  const x = feed(T, 'u1', [
    { type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' },
    { type: 'usage.limits', provider: 'claude', status: null, windows: [w('five_hour', 0.13), w('seven_day', 0.93), w('seven_day_model', 1, 'Fable')] },
    { type: 'usage.limits', provider: 'claude', status: 'allowed', windows: [w('five_hour', 0.18), w('seven_day', 0.11)] },
  ]);
  assert.deepEqual(x.usage.limits.windows.map((v) => [v.kind, v.label || '', v.utilization]), [['five_hour', '', 0.18], ['seven_day', '', 0.11], ['seven_day_model', 'Fable', 1]]);
  assert.equal(x.usage.limits.status, 'allowed');
  apply(T, { type: 'usage.limits', sid: 'u1', provider: 'claude', status: null, windows: [w('five_hour', 0.2), w('seven_day', 0.3)] });
  assert.deepEqual(x.usage.limits.windows.map((v) => v.kind), ['five_hour', 'seven_day'], 'a whole answer without it: the model\'s window is gone');
});

await ok('the context panel: Claude\'s popover in y3k glass — the window by part, until auto-compact, the plan, the breakdown', async () => {
  const cp = await import('../src/code/render/context-panel.js');
  const byText = (el, tag, text) => [...el.querySelectorAll(tag.toLowerCase())].filter((e) => e.textContent.includes(text));
  assert.deepEqual([671800, 1e6, 4000, 291400, 950, 1.25e6].map(cp.fmtTokens), ['671.8k', '1M', '4k', '291.4k', '950', '1.3M']);
  const now = Date.parse('2026-10-01T10:00:00Z');
  assert.equal(cp.resetsIn(now + (2 * 60 + 19) * 60000, now), 'Resets in 2 hr 19 min');
  assert.equal(cp.resetsIn(now + 25 * 60000, now), 'Resets in 25 min');
  assert.equal(cp.resetsIn(now + 3 * 86400000, now), 'Resets in 3 days');
  assert.equal(cp.resetsIn(now - 60000, now), 'Has reset', 'a reading older than its window does not say it resets in a minute');
  assert.deepEqual([['five_hour'], ['seven_day'], ['seven_day_model', 'Fable'], ['seven_day_opus']].map(([k, l]) => cp.windowLabel(k, l)), ['5-hour limit', 'Weekly · all models', 'Weekly · Fable', 'Weekly · Opus']);
  const ctx = { used: 676500, limit: 1e6, percent: 68, breakdown: [
    { name: 'Messages', tokens: 619100, kind: 'used' }, { name: 'System tools', tokens: 24300, kind: 'used' },
    { name: 'MCP tools', tokens: 16400, kind: 'used' }, { name: 'Free space', tokens: 291400, kind: 'free' },
    { name: 'System tools (deferred)', tokens: 22100, kind: 'deferred' }] };
  const limits = { windows: [{ kind: 'five_hour', utilization: 0.13, resetsAt: now + 8340000 }, { kind: 'seven_day', utilization: 0.93, resetsAt: now + 63000000 }] };
  let toggled = 0, compacted = 0;
  const closed = cp.contextPanel({ ctx, limits, plan: 'Max', now, onToggle: () => toggled++, onCompact: () => compacted++ });
  const text = closed.textContent;
  assert.match(text, /Context window676\.5k \/ 1M \(68%\)/);
  assert.match(text, /291\.4k until auto-compact/);
  assert.match(text, /Plan usage limits · Max/);
  assert.match(text, /5-hour limitResets in 2 hr 19 min13%/);
  assert.match(text, /Weekly · all models.*93%/);
  assert.equal(closed.querySelectorAll('span.cx-seg').length, 3, 'free and deferred are not drawn in the bar');
  assert.equal(closed.querySelector('div.cx-parts'), null, 'closed, the breakdown is hidden');
  assert.ok(closed.querySelector('div.cx-limit').classList.contains('ok') && closed.querySelectorAll('div.cx-limit')[1].classList.contains('hot'));
  byText(closed, 'BUTTON', 'See detailed breakdown')[0].click();
  byText(closed, 'BUTTON', 'Compact session')[0].click();
  assert.deepEqual([toggled, compacted], [1, 1]);
  const open = cp.contextPanel({ ctx, limits, plan: 'Max', now, open: true });
  const rows = open.querySelectorAll('div.cx-part');
  assert.equal(rows.length, 5);
  assert.match(rows[0].textContent, /Messages619\.1k61\.9%/);
  assert.match(rows[4].textContent, /System tools \(deferred\)22\.1k—/);
  assert.equal(byText(open, 'BUTTON', 'Hide breakdown').length, 1);
  assert.ok(byText(cp.contextPanel({ ctx, limits, busy: true }), 'BUTTON', 'Compact session')[0].disabled, 'no compacting mid-turn');
  // THE ROOM (y3kode 0.3.28): how full it gets before it makes room, chosen here
  let chose = null;
  const roomy = cp.contextPanel({ ctx, limits, room: { window: 200000, own: null, choices: [150000, 200000, 300000, 500000] }, onRoom: (n) => { chose = n; } });
  const opts = Array.from(roomy.querySelectorAll('button.cx-roomopt'));
  assert.deepEqual(opts.map((b) => [b.textContent, b.getAttribute('aria-pressed')]), [['150k', 'false'], ['200k', 'true'], ['300k', 'false'], ['500k', 'false'], ['whole window', 'false']]);
  assert.match(roomy.textContent, /Makes room at/);
  assert.match(roomy.textContent, /Long, busy work spends least at 300k\. It holds from the next time a conversation starts\./);
  assert.equal(roomy.querySelector('.cx-reread'), null, 'nothing read again yet: nothing said');
  const heavy = cp.contextPanel({ ctx, limits, room: { window: 200000, own: null, choices: [150000, 200000] }, reread: { tokens: 2994416, turns: 2 } });
  assert.equal(heavy.querySelector('.cx-reread').textContent, 'So far this conversation has re-read 3M tokens over 2 turns.');
  assert.equal(cp.contextPanel({ ctx, limits, room: { window: 0, own: null, choices: [150000] }, reread: { tokens: 41747, turns: 1 } }).querySelector('.cx-reread').textContent, 'So far this conversation has re-read 41.7k tokens over 1 turn.');
  assert.equal(cp.contextPanel({ ctx, limits, reread: { tokens: 41747, turns: 1 } }).querySelector('.cx-reread'), null, 'no room to choose (another coder, an older engine): not said');
  opts[1].click();
  assert.equal(chose, null, 'the one already chosen asks nothing');
  opts[2].click();
  assert.equal(chose, 300000);
  opts[4].click();
  assert.equal(chose, 0, 'the whole window: left to Claude Code');
  const whole = cp.contextPanel({ ctx, limits, room: { window: 0, own: null, choices: [150000, 200000] } });
  assert.equal(Array.from(whole.querySelectorAll('button.cx-roomopt')).find((b) => b.getAttribute('aria-pressed') === 'true').textContent, 'whole window');
  const theirs = cp.contextPanel({ ctx, limits, room: { window: 200000, own: '500000', choices: [150000, 200000] } });
  assert.ok(Array.from(theirs.querySelectorAll('button.cx-roomopt')).every((b) => b.disabled && b.getAttribute('aria-pressed') === 'false'), 'set outside y3k: shown, and left alone');
  assert.match(theirs.textContent, /set outside y3k: 500k/);
  assert.equal(cp.contextPanel({ ctx, limits }).querySelector('div.cx-room'), null, 'an engine with no such setting: nothing is drawn');
  // what is in force, where the buttons do not say it: a room chosen that is not among them; and the room this
  // conversation was really given, where that is another (it began before the choice, or a setting of Claude Code's
  // own decides)
  const odd = cp.contextPanel({ ctx: { used: 30000, limit: 250000, percent: 12 }, limits, room: { window: 250000, own: null, choices: [150000, 200000] } });
  assert.match(odd.querySelector('div.cx-roomhead').textContent, /^Makes room atnow 250k$/);
  assert.ok(Array.from(odd.querySelectorAll('button.cx-roomopt')).every((b) => b.getAttribute('aria-pressed') === 'false'));
  const other = cp.contextPanel({ ctx, limits, room: { window: 200000, own: null, choices: [150000, 200000] } });
  assert.match(other.querySelector('div.cx-roomhead').textContent, /^Makes room atthis conversation: 1M$/, 'this one began with the whole window');
  assert.equal(roomy.querySelector('div.cx-roomhead').textContent, 'Makes room atthis conversation: 1M');
  assert.equal(cp.contextPanel({ ctx: { used: 30000, limit: 200000, percent: 15 }, limits, room: { window: 200000, own: null, choices: [150000, 200000] } }).querySelector('div.cx-roomhead').textContent, 'Makes room at', 'as chosen: nothing more to say');
  assert.equal(cp.contextPanel({ ctx: { used: null, limit: 1e6 }, limits, room: { window: 200000, own: null, choices: [150000, 200000] } }).querySelector('div.cx-roomhead').textContent, 'Makes room at', 'before its first reading: nothing is claimed');
  assert.equal(roomy.querySelectorAll('button.cx-btn.cx-roomopt').length, 0, 'never the Compact button\'s kind: the keyboard is kept by what a control is');
});

await ok('the cost says who pays: a Claude plan covers it, an API key is billed, unknown stays as it was', () => {
  // Claude Code's apiKeySource is 'none' when it runs on its own sign-in (a plan)
  const covered = meters.billingOf({ authSource: 'none', account: { type: 'max' } });
  assert.deepEqual(covered, { who: 'covered', plan: 'Max' });
  const c = meters.costChip({ totalUsd: 0.69, apiEquivalent: true }, covered);
  assert.equal(c.textContent, '$0.69 · covered');
  assert.ok(c.classList.contains('covered'));
  assert.match(c.title, /^Not charged\..*your Claude Max plan.*5-hour and weekly limits/);
  // the same chip, a key now paying
  const billed = meters.billingOf({ authSource: 'ANTHROPIC_API_KEY' });
  assert.equal(meters.updateCost(c, { totalUsd: 0.7, apiEquivalent: true }, billed), c);
  assert.equal(c.textContent, '$0.70 · billed');
  assert.match(c.title, /Charged to the API key/);
  assert.equal(meters.costChip({ totalUsd: 0.5 }, meters.billingOf({})).textContent, '$0.50', 'nothing said: no claim either way');
  assert.equal(meters.billingOf({ authSource: 'none' }).plan, null, 'a plan it did not name is "your Claude plan"');
});

await ok('a step\'s card says when on its whole head too, where the time gives its room to the title (24 Dec 2026)', () => {
  const it = { kind: 'tool', id: 'when1', status: 'ok', name: 'Bash', tkind: 'bash', title: 'Run it', input: { command: 'x' }, at: new Date(2026, 11, 24, 15, 57).getTime() };
  const tipOf = (x) => /span\.tl-head title="([^"]*)"/.exec(serialize(renderItem(x, noCtx)));
  assert.match((tipOf(it) || []).slice(1).join(''), /2026.*57/);
  assert.equal(tipOf({ ...it, id: 'when2', at: undefined }), null, 'a card with no time said one');
});

await ok('a turn\'s summary, on its hairline: each part only where it was reported, and its files open the changes (2026-10-08)', async () => {
  const { workedFor } = await import('../src/code/render/items.js');
  assert.deepEqual([400, 4378, 59400, 102000, 3600000, 3780000].map(workedFor), ['0.4s', '4s', '59s', '1m 42s', '1h', '1h 3m']);
  let opened = 0;
  const ctx = { ...noCtx, billing: 'covered', openChanges: () => { opened++; } };
  const files = [{ path: '/w/src/a.js', added: 100, removed: 10 }, { path: '/w/src/b.js', added: 15, removed: 4 }, { path: '/w/README.md', added: 5, removed: 0 }];
  const el = renderItem({ uid: 9300, kind: 'turn-sum', ms: 102000, files, tokens: 18400, tin: 400, tout: 18000, cost: 0.31 }, ctx);
  assert.ok(el.classList.contains('cv-turnsum') && el.classList.contains('sys'));
  assert.equal(el.querySelector('span.cv-turnsumtext').textContent, 'Worked 1m 42s · 3 files +120 −14 · 18.4k tokens · $0.31 covered');
  const btn = el.querySelector('button.cv-turnfiles');
  assert.match(btn.title, /^src\/a\.js \+100 −10\nsrc\/b\.js \+15 −4\nw\/README\.md \+5 −0\nOpens the changes in this folder$/);
  btn.click();
  assert.equal(opened, 1, 'the files open the folder\'s changes');
  // only what was said: no cost from a tool that reports none, no time where none was stamped
  assert.equal(renderItem({ uid: 9301, kind: 'turn-sum', ms: 2500, files: [], tokens: 1500, tin: 1200, tout: 300, cost: null }, noCtx).textContent, 'Worked 3s · 1.5k tokens');
  assert.equal(renderItem({ uid: 9302, kind: 'turn-sum', ms: null, files: [{ path: '/w/a', added: 1, removed: 0 }], tokens: null, cost: 0.004 }, { ...noCtx, billing: 'billed' }).textContent, '1 file +1 · <$0.01 billed');
  assert.equal(renderItem({ uid: 9303, kind: 'turn-sum', ms: 900, files: [], tokens: null, cost: 0.05 }, noCtx).textContent, 'Worked 0.9s · $0.05', 'who pays unknown: no claim either way');
  // what it read again (2026-12-10): a real turn said 138 tokens and re-read 2,246,131
  const rr = renderItem({ uid: 9304, kind: 'turn-sum', ms: 29952, files: [], tokens: 138, tin: 8, tout: 130, reread: 2246131, cwrite: 951, cost: 4.06 }, ctx);
  assert.equal(rr.textContent, 'Worked 30s · 138 tokens · 2.2M re-read · $4.06 covered');
  assert.match(rr.querySelector('.cv-reread').title, /^2,246,131 tokens of the conversation read again from the cache this turn, and 951 newly written to it/);
  assert.equal(renderItem({ uid: 9305, kind: 'turn-sum', ms: 900, files: [], tokens: 10, tin: 5, tout: 5, reread: null, cost: null }, noCtx).textContent, 'Worked 0.9s · 10 tokens', 'none re-read, nothing said');
  const src = read('src/code/render/items.js');
  assert.ok(!/—/.test(src.slice(src.indexOf('const COST_SAYS'), src.indexOf('export function updateItem'))), 'its words have no dashes for breaks');
});

// The view itself, fed through its own event path, with a frame clock of our
// own. No ResizeObserver, no MessageChannel, no CSS.supports here: the
// fallbacks the view keeps for browsers without them are what run.
{
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  globalThis.window = { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
  globalThis.MessageChannel = undefined;
  const tick = () => { for (const f of frames.splice(0)) f(0); };
  const tasks = async (pred, n = 400) => { for (let k = 0; k < n && !pred(); k++) await new Promise((r) => setTimeout(r, 0)); };
  const { createCodeView } = await import('../src/code/code-view.js');
  const cv = createCodeView({});
  const sid = 'view1';
  cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/view1', mode: 'ask' });
  cv.open();
  tick();
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  await ok('the view: a streaming reply is one element, and rises in once', () => {
    let el0 = null;
    let rises = 0;
    const full = 'Streaming words arrive a few at a time, and **nothing** flickers.\n\n```js\nconst x = 1;\n```\n\n- one\n- two\n\nDone.';
    for (const w of full.match(/[\s\S]{1,6}/g)) {
      cv._feed({ sid, type: 'message.delta', id: 'mv1', block: 0, kind: 'text', text: w });
      tick();
      const el = $('div.cv-list > div.it.as');
      if (!el0) { el0 = el; rises = el.classList.contains('enter') ? 1 : 0; }
      assert.equal(el, el0, 'the reply was replaced mid-stream');
    }
    cv._feed({ sid, type: 'message.end', id: 'mv1' });
    tick();
    assert.equal($('div.cv-list > div.it.as'), el0);
    assert.equal(rises, 1, 'it rose in when it first appeared');
    assert.equal(kidsOf(el0.querySelector('div.md')), kidsOf(markdown(full)));
  });

  await ok('the view: typing survives a running turn — one textarea, focus, words; the toolbar is patched', () => {
    const ta = $('textarea.cv-input');
    ta.focus();
    ta.value = 'half a thought';
    ta.dispatch('input');
    const sel = $('div.cv-controls select');
    const row = $('div.cv-row');
    sel.focus();
    // the model list changes while its <select> is in use: the redraw waits
    cv._feed({ type: 'provider.status', provider: 'claude', models: [{ id: 'm-a', label: 'A' }, { id: 'm-b', label: 'B' }] });
    tick();
    assert.equal($('div.cv-controls select'), sel, 'a <select> in use is not redrawn');
    ta.focus();
    for (const e of [{ type: 'turn.started' }, { type: 'usage.context', used: 30000, limit: 200000 }, { type: 'todo.update', items: [{ content: 'a', status: 'in_progress', activeForm: 'doing a' }] },
      { type: 'usage.cost', totalUsd: 0.5 }, { type: 'git.status', branch: 'main', files: [] }, { type: 'session.state', state: 'running' }, { type: 'turn.ended', status: 'success' }]) {
      cv._feed({ sid, ...e });
      tick();
    }
    assert.equal($('textarea.cv-input'), ta, 'the same textarea');
    assert.equal(document.activeElement, ta, 'still focused');
    assert.equal(ta.value, 'half a thought');
    assert.equal($('div.cv-row'), row, 'the same toolbar row');
    assert.ok($('details.cv-todos'), 'the todos came in beside it');
    ta.value = ''; ta.dispatch('input');
  });

  await ok("the view: the model picker offers every Claude model the site knows, after the ones this Claude Code named, none twice (Colin, 12 Nov 2026)", async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ models: [
      { id: 'anthropic/claude-fable-5.2', name: 'Anthropic: Claude Fable 5.2' }, { id: 'anthropic/claude-opus-5.5', name: 'Anthropic: Claude Opus 5.5' },
      { id: 'anthropic/claude-opus-5.5:beta', name: 'beta' }, { id: 'openai/gpt-5.1', name: 'OpenAI: GPT-5.1' }] }) });
    try {
      _resetCatalog(); cv._forgetCatalog();
      cv._feed({ type: 'provider.status', provider: 'claude', models: [{ id: 'default', label: 'Default' }, { id: 'opus', label: 'Opus', resolved: 'claude-opus-5-5' }] });
      tick();
      const ids = () => [...$('div.cv-controls select').querySelectorAll('option')].map((o) => o.value);
      await tasks(() => { tick(); return ids().includes('claude-fable-5-2'); });
      const got = ids();
      // by family since 29 Nov 2026 (the first click is each family's newest), each newest first: what Claude Code
      // named keeps its own name in its place, and a "default" that says nothing of what it is goes under "Other"
      const groups = [...$('div.cv-controls select').querySelectorAll('optgroup')].map((g) => [g.getAttribute('label'), g.querySelectorAll('option').map((o) => o.value)]);
      assert.deepEqual(groups.map((g) => g[0]), ['Fable', 'Opus', 'Sonnet', 'Haiku', 'Other']);
      assert.equal(groups[1][1][0], 'opus', "the Opus Claude Code named heads its family, by the name it gave");
      assert.deepEqual(groups[4][1], ['default']);
      assert.equal(groups[0][1][0], 'claude-fable-5-2', 'the newest Fable the site knows heads its family');
      assert.ok(got.includes('claude-fable-5-2'), 'a model the site knows and this Claude Code does not is offered');
      assert.equal(got.filter((x) => /opus-5-5/.test(x)).length, 0, 'the one Claude Code names "opus" is not offered again under its long id');
      assert.ok(got.includes('claude-fable-5-1'), 'the floor is there too');
      assert.ok(!got.some((x) => /gpt|beta/.test(x)), "nothing of another maker's, no :beta variant");
      assert.equal(new Set(got).size, got.length, 'no id twice');
      const op = $('div.cv-controls select').querySelectorAll('option').find((o) => o.value === 'claude-fable-5-2');
      assert.match(op.dataset.desc || '', /not in this Claude Code/i, "and it says it is not in this Claude Code's own list");
    } finally { globalThis.fetch = realFetch; _resetCatalog(); cv._forgetCatalog(); }
  });

  await ok('the view: a session started elsewhere (a second opinion, another browser) touches nothing on screen', () => {
    const ta = $('textarea.cv-input');
    const row = $('div.cv-bar').firstChild;
    cv._feed({ sid: 'bg1', type: 'session.started', provider: 'claude', cwd: '/tmp/bg1', mode: 'ask' });
    tick();
    const before = $('div.cv-list').childNodes.slice();
    for (let k = 0; k < 5; k++) { cv._feed({ sid: 'bg1', type: 'message.delta', id: 'bgm', block: 0, kind: 'text', text: 'words ' }); tick(); }
    assert.equal(cv._state.active, sid, 'the one on screen stays on screen');
    assert.equal($('textarea.cv-input'), ta);
    assert.equal($('div.cv-bar').firstChild, row);
    assert.deepEqual($('div.cv-list').childNodes, before, 'the transcript on screen is untouched');
  });

  await ok('the view: a reader scrolled up is not pulled down, and a reconnect does not redraw', () => {
    const sc = $('div.cv-scroll');
    Object.assign(sc, { scrollHeight: 5000, clientHeight: 500, scrollTop: 1000 });
    sc.dispatch('scroll');
    const list = $('div.cv-list').childNodes.slice();
    cv._feed({ sid, type: 'message.delta', id: 'mv2', block: 0, kind: 'text', text: 'more' });
    tick();
    assert.equal(sc.scrollTop, 1000, 'left where they were reading');
    // the same session asked for again (a reconnect's hello)
    cv._show(sid);
    tick();
    assert.deepEqual($('div.cv-list').childNodes.slice(0, list.length), list, 'nothing drawn again');
    sc.scrollTop = 4500; sc.dispatch('scroll');
  });

  await ok('the view: a reader\'s hand going up a pixel at a time near the bottom (a trackpad) leaves it at once; its settle a little way back down does not pin it again; at the very bottom it follows again', () => {
    const sc = $('div.cv-scroll'), more = (n) => { cv._feed({ sid, type: 'message.delta', id: 'mv2', block: 0, kind: 'text', text: ' and more ' + n }); tick(); };
    Object.assign(sc, { scrollHeight: 5000, clientHeight: 500, scrollTop: 4500 }); sc.dispatch('scroll');
    more(1); assert.equal(sc.scrollTop, 5000, 'at the bottom it follows');
    Object.assign(sc, { scrollHeight: 5000, scrollTop: 4500 }); sc.dispatch('scroll');
    sc.dispatch('wheel', { deltaY: -0.6 }); sc.scrollTop = 4499.4; sc.dispatch('scroll');
    more(2); assert.equal(sc.scrollTop, 4499.4, 'a step of less than a pixel up, and it is not pulled down');
    sc.scrollTop = 4420; sc.dispatch('scroll'); sc.scrollTop = 4440; sc.dispatch('scroll');
    more(3); assert.equal(sc.scrollTop, 4440, 'settling back down 60px short of the bottom does not pin it');
    sc.scrollTop = 4499; sc.dispatch('scroll');
    more(4); assert.equal(sc.scrollTop, 5000, 'back at the very bottom, it follows again');
  });

  await ok('the view: a long session opens with a few items at once and the rest in slices; "show earlier" adds a page', async () => {
    cv._feed({ sid: 'long1', type: 'session.started', provider: 'claude', cwd: '/tmp/long1', mode: 'ask' });
    for (let i = 0; i < 800; i++) {
      cv._feed({ sid: 'long1', type: 'message.user', text: 'question ' + i });
      cv._feed({ sid: 'long1', type: 'message.block', id: 'l' + i, block: 0, kind: 'text', text: `answer **${i}**` });
      cv._feed({ sid: 'long1', type: 'message.end', id: 'l' + i });
    }
    tick();
    cv._show('long1');
    const count = () => $$('div.cv-list > div.it').length;
    const atOnce = count();
    assert.ok(atOnce > 0 && atOnce <= 30, 'drawn at once: ' + atOnce);
    assert.ok($$('div.cv-list > div.it.enter').length <= 4, 'only the newest few rise in');
    await tasks(() => count() >= 400);
    assert.equal(count(), 400, 'the rest, in slices');
    assert.equal($('button.cv-older').textContent, 'show 1200 earlier');
    $('button.cv-older').click();
    await tasks(() => count() >= 500);
    assert.equal(count(), 500, 'one page more, not everything');
    assert.equal($('div.cv-list > div.it .us-text').textContent, 'question 550');
    assert.equal($('button.cv-older').textContent, 'show 1100 earlier');
  });
  cv.close();
}

// The same view again, a controller of its own for each check below (the view
// keeps one per page, so each imports its own copy of the module), with what
// main.js would hand it — a presence, its voice, an engine — and the page's
// keys pressed on the document, where the view listens for them.
{
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  const tick = () => { for (const f of frames.splice(0)) f(0); };
  const settle = async (n = 5) => { for (let k = 0; k < n; k++) await new Promise((r) => setTimeout(r, 0)); };
  const docKeys = [];
  const addDoc = document.addEventListener;
  const removeDoc = document.removeEventListener;
  document.addEventListener = (t, fn, c) => { if (t === 'keydown') docKeys.push(fn); addDoc(t, fn, c); };
  document.removeEventListener = (t, fn, c) => { const i = docKeys.indexOf(fn); if (t === 'keydown' && i >= 0) docKeys.splice(i, 1); removeDoc(t, fn, c); };
  const press = (target, key, more = {}) => {
    const ev = { type: 'keydown', key, target, defaultPrevented: false, preventDefault() { ev.defaultPrevented = true; }, stopPropagation() {}, ...more };
    for (const fn of docKeys.slice()) fn(ev);
    return ev;
  };
  // the room on screen (one just closed fades out for a moment, still in the body)
  const room = () => document.body.children.filter((c) => c.classList.contains('code-root') && !c.classList.contains('leaving')).pop();
  const $ = (sel) => room().querySelector(sel);
  const $$ = (sel) => room().querySelectorAll(sel);
  const viewWith = async (tag, opts) => (await import(`../src/code/code-view.js?${tag}`)).createCodeView(opts);

  await ok('the view: a reply voiced in a session not on screen stays there; one on screen is voiced in place', async () => {
    const asks = [];
    const cv = await viewWith('voiced', { link: { voice: () => new Promise((resolve) => asks.push(resolve)) } });
    cv._feed({ sid: 'vA', type: 'session.started', provider: 'claude', cwd: '/tmp/vA', mode: 'ask' });
    cv.open();
    cv._feed({ sid: 'vB', type: 'session.started', provider: 'claude', cwd: '/tmp/vB', mode: 'ask' });
    tick();
    const list = $('div.cv-list');
    const before = list.childNodes.slice();
    cv._feed({ sid: 'vB', type: 'message.block', id: 'vb1', block: 0, kind: 'text', text: 'I deleted the old migrations folder and ran the tests again.' });
    cv._feed({ sid: 'vB', type: 'message.end', id: 'vb1' });
    tick();
    assert.equal(asks.length, 1, 'its block went to be voiced');
    asks[0]({ text: 'The old migrations folder is gone, and the tests ran again.' });
    await settle();
    tick();
    assert.deepEqual(list.childNodes, before, 'the transcript on screen is untouched');
    assert.ok(!/migrations/.test(list.textContent));
    // the one on screen: the same element, now in the presence's words
    cv._feed({ sid: 'vA', type: 'message.block', id: 'va1', block: 0, kind: 'text', text: 'I read the config file and it looks fine.' });
    cv._feed({ sid: 'vA', type: 'message.end', id: 'va1' });
    tick();
    const mine = $('div.cv-list > div.it.as');
    asks[1]({ text: 'The config file reads fine to me.' });
    await settle();
    tick();
    assert.equal($('div.cv-list > div.it.as'), mine, 'patched where it stands');
    assert.ok(mine.querySelector('.voiced'), 'voiced');
    assert.match(mine.textContent, /reads fine to me/);
    // and the other session shows its own, voiced, when it is put on screen
    cv._show('vB');
    tick();
    const theirs = $('div.cv-list > div.it.as');
    assert.match(theirs.textContent, /migrations folder is gone/);
    assert.ok(theirs.querySelector('.voiced'));
    cv.close();
  });

  // THE MODEL CHOSEN, IN FULL (Colin, 29 Nov 2026: "the name of the model in the chat box at the bottom of the
  // screen should always update to the full name of the model selected, never left to an old selection -- like
  // for example i have opus 5.5 selected rn but the chat name is still 'Fable 5.2'"). It was the last reply's.
  await ok('the composer names the model chosen, in full, at once — never the last reply\'s, which its title says (29 Nov)', async () => {
    const cv = await viewWith('chosen', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const sid = 'mn1';
    // the shape Claude Code's initialize gives (the menu test below has the one of 6 Oct)
    cv._feed({ type: 'provider.status', provider: 'claude', models: [
      { id: 'default', label: 'Default (recommended)', resolved: 'claude-fable-5-2' },
      { id: 'opus', label: 'Opus', resolved: 'claude-opus-5-5' },
      { id: 'claude-fable-5-1[1m]', label: 'Fable', resolved: 'claude-fable-5-1' },
      { id: 'sonnet', label: 'Sonnet', description: 'Sonnet 5.5 · for everyday work' },
      { id: 'haiku', label: 'Haiku' },
    ] });
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/mn1', mode: 'ask' });
    cv.open(); await settle(); tick();
    const name = () => $('button.cv-who span.cv-whoname').textContent;
    const title = () => $('button.cv-who').title;
    assert.equal(name(), 'Fable 5.2', 'nothing chosen: the default, by the model it stands for');
    // a reply from Fable 5.2; then Opus 5.5 is chosen, and the name follows the choice before any turn runs on it
    cv._feed({ sid, type: 'message.start', id: 'a1', model: 'claude-fable-5-2' });
    cv._feed({ sid, type: 'message.block', id: 'a1', block: 0, kind: 'text', text: 'Done.' });
    cv._feed({ sid, type: 'message.end', id: 'a1' });
    tick();
    assert.equal(name(), 'Fable 5.2');
    cv._feed({ sid, type: 'model.changed', model: 'claude-opus-5-5' });
    tick();
    assert.equal(name(), 'Opus 5.5', 'Colin\'s case: Opus 5.5 chosen, the name still said Fable 5.2');
    assert.match(title(), /Opus 5\.5 \(the last reply was Fable 5\.2\)/, 'the last reply\'s model is not said where it differs');
    // an alias, as the menu sends it: by the model it resolves to
    cv._feed({ sid, type: 'model.changed', model: 'opus' });
    tick();
    assert.equal(name(), 'Opus 5.5');
    // the long context window is part of the name
    cv._feed({ sid, type: 'model.changed', model: 'claude-fable-5-1[1m]' });
    tick();
    assert.equal(name(), 'Fable 5.1 1M');
    // no resolved id: the version its description names, else its label
    cv._feed({ sid, type: 'model.changed', model: 'sonnet' });
    tick();
    assert.equal(name(), 'Sonnet 5.5');
    cv._feed({ sid, type: 'model.changed', model: 'haiku' });
    tick();
    assert.equal(name(), 'Haiku');
    // a model the menu does not have (typed in "Another model…"): from its own id, never the last reply's
    cv._feed({ sid, type: 'model.changed', model: 'claude-opus-4-1' });
    tick();
    assert.equal(name(), 'Opus 4.1');
    // a turn answered by the model chosen: the title says no "last reply" beside it
    cv._feed({ sid, type: 'turn.started' });
    cv._feed({ sid, type: 'message.start', id: 'a2', model: 'claude-opus-4-1' });
    cv._feed({ sid, type: 'message.end', id: 'a2' });
    cv._feed({ sid, type: 'turn.ended', status: 'success' });
    tick();
    assert.ok(!/last reply/.test(title()), title());
    cv.close();
    // and in the source: the composer's name is the chosen model's, not lastModel's first
    const view = read('src/code/code-view.js');
    assert.ok(!view.includes('modelName(lastModel(s) || s.model)'), 'the last reply\'s model is the composer\'s name again');
    assert.match(view, /const chosen = chosenModel\(s\);\n    const model = chosen\.name;/);
  });

  // THE CODING HISTORY (Colin, 18 Nov): a turn as one short entry for the presence's memory, asked once in kode
  await ok('the coding history: a turn is one short entry, the folder and files by name, the coder\'s first words back, plain; none without a turn', () => {
    const s = { cwd: '/Users/someone/code/y3k', turnFiles: new Set(['/Users/someone/code/y3k/src/game/combat.js', 'src/game/fight.js', 'src/game/combat.js']), items: [
      { kind: 'user', text: 'ok, now **add the bell** weapon' },
      { kind: 'assistant', blocks: [{ kind: 'text', text: 'The **bell** is live: a tap strikes it, and held it tolls further and stuns. I also fixed the `wall` check.\n\n```js\nconst x = 1;\n```\nThe tests pass.' }] },
    ] };
    const t = turnToRemember(s, 'success');
    assert.deepEqual({ ...t, did: undefined }, { project: 'y3k', ask: 'ok, now add the bell weapon', did: undefined, files: ['combat.js', 'fight.js'], outcome: 'done' });
    assert.match(t.did, /^The bell is live: a tap strikes it, and held it tolls further and stuns\./); assert.ok(t.did.length <= 280 && !/\*|`/.test(t.did), t.did);
    assert.equal(turnToRemember({ ...s, turnFiles: new Set() }).files.length, 0, 'no files when the turn changed none');
    assert.equal(turnToRemember(s, 'interrupted').outcome, 'stopped'); assert.equal(turnToRemember(s, 'error').outcome, 'failed');
    assert.equal(turnToRemember({ items: [] }), null); assert.equal(turnToRemember(null), null);
  });

  await ok('a turn names the files it changed, not the conversation\'s: none for a turn that only answered, an older y3kode\'s repeated list included', () => {
    const X = createState(), sid = 'tf', go = (e) => apply(X, { sid, ...e }), x = () => X.sessions.get(sid);
    const edit = (callId, path) => { go({ type: 'tool.call', callId, name: 'Edit', kind: 'edit', input: {} }); go({ type: 'tool.result', callId, status: 'ok', diff: [{ path, hunks: [], added: 1, removed: 0 }] }); };
    const named = () => turnToRemember(x(), 'success')?.files;
    go({ type: 'session.started', provider: 'claude', cwd: '/w', mode: 'ask' });
    go({ type: 'message.user', text: 'one' }); go({ type: 'turn.started' }); edit('c1', '/w/a.js'); go({ type: 'files.changed', paths: ['/w/a.js'] });
    assert.deepEqual(named(), ['a.js']); go({ type: 'turn.ended', status: 'success' });
    go({ type: 'message.user', text: 'why?' }); go({ type: 'turn.started' }); go({ type: 'files.changed', paths: ['/w/a.js'] });
    assert.deepEqual(named(), [], 'it only answered'); go({ type: 'turn.ended', status: 'success' });
    go({ type: 'message.user', text: 'two' }); go({ type: 'turn.started' }); go({ type: 'files.changed', paths: ['/w/a.js', '/w/b.js'] });
    assert.deepEqual(named(), ['b.js'], 'only what is new'); edit('c2', '/w/a.js');
    assert.deepEqual(named().sort(), ['a.js', 'b.js'], 'edited again, by its own diff');
  });

  await ok('the view: after a turn kode asks once whether the presence may remember what is done here; yes sends the turn\'s line and shows it, with a way to forget it; then each turn without asking; no sends nothing', async () => {
    const hadStore = 'localStorage' in globalThis;
    if (!hadStore) { const m = new Map(); globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }
    localStorage.removeItem('y3k-code:remember');
    const sent = [], forgot = [];
    const link = { companion: () => ({ name: 'Orion' }), talk: () => {}, remember: async (t) => { sent.push(t); return { ok: true, t: 40 + sent.length }; }, forget: async (t) => { forgot.push(t); return { ok: true }; } };
    const turn = (cv, sid, ask, did) => {
      cv._feed({ sid, type: 'message.user', text: ask });
      cv._feed({ sid, type: 'turn.started' });
      cv._feed({ sid, type: 'message.block', id: ask, block: 0, kind: 'text', text: did });
      cv._feed({ sid, type: 'message.end', id: ask });
      cv._feed({ sid, type: 'files.changed', paths: ['/Users/someone/y3k/src/game/combat.js'] });
      cv._feed({ sid, type: 'turn.ended', status: 'success' });
    };
    let cv = await viewWith('remember', { link });
    cv._feed({ sid: 'rm1', type: 'session.started', provider: 'claude', cwd: '/Users/someone/y3k', mode: 'ask' });
    cv.open(); await settle();
    turn(cv, 'rm1', 'add the bell weapon', 'The bell is live: a tap strikes it.');
    tick();
    const card = $('div.cv-remember');
    assert.ok(card && /Let Orion remember what you do here\?/.test(card.textContent), 'asked');
    assert.match(card.textContent, /Never the session, never the code/);
    assert.equal(sent.length, 0, 'nothing sent before the yes');
    card.querySelector('button.btn-allow').click(); await settle(); tick();
    assert.equal(sent.length, 1); assert.equal(sent[0].project, 'y3k'); assert.deepEqual(sent[0].files, ['combat.js']); assert.equal(sent[0].did, 'The bell is live: a tap strikes it.');
    const line = $('div.cv-remembered');
    assert.ok(line && /Orion remembers: The bell is live/.test(line.textContent), 'shown');
    line.querySelector('button.cv-link').click(); await settle(); tick();
    assert.deepEqual(forgot, [41], 'forgotten by its time');
    turn(cv, 'rm1', 'and the bow', 'The bow is live.'); await settle(); tick();
    assert.equal(sent.length, 2, 'the next turn, without asking'); assert.ok(!$('div.cv-remember'));
    cv.close();
    // no: kept, and nothing is sent
    localStorage.setItem('y3k-code:remember', 'off');
    cv = await viewWith('remember-no', { link });
    cv._feed({ sid: 'rm2', type: 'session.started', provider: 'claude', cwd: '/Users/someone/y3k', mode: 'ask' });
    cv.open(); await settle();
    turn(cv, 'rm2', 'the torch', 'Not yet.'); await settle(); tick();
    assert.equal(sent.length, 2, 'nothing sent'); assert.ok(!$('div.cv-remember'), 'not asked again');
    cv.close();
    localStorage.removeItem('y3k-code:remember');
    if (!hadStore) delete globalThis.localStorage;
  });

  // The engine, as the desktop app's bridge hands it to the page: each command
  // the view sends is kept here, and answered yes.
  const bridge = () => {
    const sent = [];
    window.y3kCode = { cmd: async (o) => { sent.push(o); return { ok: true }; }, onEvent: () => () => {}, since: async () => [] };
    return (c) => sent.filter((o) => o.cmd === c);
  };
  // the keys' own selectors are lists ('input, select, …'); the stand-in DOM matches one at a time
  const proto = Object.getPrototypeOf(document.createElement('div'));
  const matchOne = proto.matches;
  proto.matches = function (sel) { return sel.split(',').some((one) => matchOne.call(this, one)); };

  // ONE ORION, THE PAGE (y3kode 0.3.26; Colin, 3-4 Dec 2026: "Make orion the one who codes in kode, carrying the same
  // memory tiers, journal and noticings as the orion in the room"; "no OTHER users of the site should have access to MY
  // 'orion's' specific memories")
  await ok('One Orion: whose page it is goes with every command to an engine that knows; once asked, the presence codes as itself; its asks are answered once; what it keeps shows with a strike', async () => {
    const sent = [];
    let claimOk = true;
    window.y3kCode = { cmd: async (o) => { sent.push(o); return o.cmd === 'self.claim' ? { ok: claimOk } : { ok: true }; }, onEvent: () => () => {}, since: async () => [] };
    const hadStore = 'localStorage' in globalThis, realStore = globalThis.localStorage, kept = new Map();
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    const TAG = 'T'.repeat(32);
    const calls = [];
    const ME = { v: 'v1aaaaaa', bind: TAG, host: 'ada', presence: { handle: 'ada', name: 'Nova' }, tiers: { glimpse: '', short: '', long: 'me' }, journal: { count: 0, recent: [] }, noticed: { total: 0, recent: [] }, codeHistory: '' };
    let planned = [{ n: 1, text: 'the header, in red', by: 'you', t: 1 }], siteDown = false, tellWhy = '';
    const link = {
      companion: () => ({ name: 'Nova', handle: 'ada' }), talk: () => {},
      self: async (o) => { calls.push(['self', o]); return o.bindOnly ? { bind: TAG } : o.recall ? { recalled: { query: o.recall, entries: [{ when: '2026-12-06', text: 'the scroll line', where: 'kode' }] } } : ME; },
      keep: async (kind, text) => { calls.push(['keep', kind, text]); return { ok: true, t: 77, text }; },
      strike: async (kind, t) => { calls.push(['strike', kind, t]); return { ok: true }; },
      tell: async (text, where) => { calls.push(['tell', text, where]); return tellWhy ? { ok: false, why: tellWhy } : { ok: true }; },
      list: async (op, by) => {
        calls.push(['list', op, by]);
        if (siteDown) return null;
        if (op?.n === 9) return { ok: false, why: 'none', list: { next: 3, v: 2, open: planned, past: [] } };
        if (op?.do === 'add') planned = [...planned, { n: 2, text: op.text, by: by === 'ai' ? 'ai' : 'you', t: 1 }];
        return { ok: true, list: { next: 3, v: 2, open: planned, past: [] }, ...(op?.do === 'add' ? { item: planned.at(-1) } : {}) };
      },
      writeNote: async () => { calls.push(['note']); return { note: 'a note' }; },
    };
    try {
      const toasts = [];
      const cv = await viewWith('oneorion', { link, toast: (m) => toasts.push(m) });
      cv.open();
      await settle(20);
      assert.deepEqual(calls[0], ['self', { bindOnly: true }], 'whose page this is was asked first, and none of the memory');
      assert.equal(cv._bind(), TAG);
      // an engine before 0.3.26 refuses a field it does not know: nothing is added
      cv._hello({ version: '0.3.25' });
      await cv._cmd({ cmd: 'session.list' });
      assert.equal(sent.at(-1).owner, undefined);
      cv._hello({ version: '0.3.26' });
      await cv._cmd({ cmd: 'session.list' });
      assert.equal(sent.at(-1).owner, TAG, 'every command says whose page it is');
      await cv._cmd({ cmd: 'session.start', provider: 'claude', cwd: '/tmp/oo', mode: 'ask' });
      assert.equal(sent.at(-1).self, undefined, 'not asked yet: no memory goes');
      // a conversation open: asked once
      const sid = 'oo1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/oo', mode: 'ask' });
      tick(); await settle(); tick();
      const ask = () => $('div.cv-selfask');
      assert.ok(ask(), 'the ask is shown');
      assert.match(ask().textContent, /Let Nova be the one who codes here\?/);
      assert.match(ask().textContent, /its three tiers, its newest journal lines and what it has noticed go with each conversation to Claude, and so to its maker/);
      assert.match(ask().textContent, /It never rewrites its tiers from here/);
      [...ask().querySelectorAll('button')].find((b) => /^Yes, Nova codes as itself$/.test(b.textContent)).click();
      tick(); await settle(); tick();
      assert.equal(kept.get('y3k-code:self:ada'), 'on', 'kept for this presence');
      assert.ok(!ask(), 'asked once');
      await cv._cmd({ cmd: 'session.start', provider: 'claude', cwd: '/tmp/oo', mode: 'ask' });
      assert.equal(sent.at(-1).self?.v, 'v1aaaaaa', 'a start carries its memory');
      await cv._cmd({ cmd: 'session.start', provider: 'claude', cwd: '/tmp/oo', mode: 'plan', aside: true });
      assert.equal(sent.at(-1).self, undefined, 'never a second opinion');
      const reads = calls.filter((c) => c[0] === 'self' && !c[1].bindOnly && !c[1].recall).length;
      await cv._cmd({ cmd: 'session.resume', provider: 'claude', cwd: '/tmp/oo', sid });
      assert.equal(sent.at(-1).self?.v, 'v1aaaaaa', 'a pick-up carries it');
      assert.equal(calls.filter((c) => c[0] === 'self' && !c[1].bindOnly && !c[1].recall).length, reads, 'fresh within a minute: not read again');
      // its own asks: claimed, then answered; a recall's lines go back to it
      cv._feed({ type: 'self.ask', sid, id: 'm1', op: 'journal', text: 'The scroll fix mattered.' });
      await settle(20);
      assert.ok(sent.some((o) => o.cmd === 'self.claim' && o.ask === 'm1' && o.sid === sid && o.owner === TAG));
      assert.deepEqual(calls.find((c) => c[0] === 'keep'), ['keep', 'journal', 'The scroll fix mattered.']);
      const done = sent.find((o) => o.cmd === 'self.done' && o.ask === 'm1');
      assert.ok(done && done.ok === true && done.t === 77 && done.sid === sid && done.page === sent.find((o) => o.cmd === 'self.claim').page, JSON.stringify(done));
      claimOk = false;
      cv._feed({ type: 'self.ask', sid, id: 'm2', op: 'journal', text: 'Claimed by another page.' });
      await settle(20);
      assert.equal(calls.filter((c) => c[0] === 'keep').length, 1, 'another page claimed it: nothing kept here');
      claimOk = true;
      cv._feed({ type: 'self.ask', sid, id: 'm3', op: 'recall', text: 'scroll' });
      await settle(20);
      const rec = sent.find((o) => o.cmd === 'self.done' && o.ask === 'm3');
      assert.deepEqual(rec.lines, [{ when: '2026-12-06', text: 'the scroll line', where: 'kode' }]);
      // the checklist (0.3.44): its glyph beside keep going opens it; the presence's own change goes to the site as its
      // own, comes back to it as the list stands, and is in the open drawer there and then
      const glyphs = [...$('div.cv-meters').querySelectorAll('button')].map((b) => b.className);
      assert.equal(glyphs.findIndex((c) => /cv-planbtn/.test(c)), glyphs.findIndex((c) => /cv-keep/.test(c)) + 1);
      $('button.cv-planbtn').click(); await settle(20);
      const texts = () => [...$('div.cv-drawer').querySelectorAll('.ck-open .ck-text')].map((t) => t.value);
      assert.deepEqual([texts(), calls.filter((c) => c[0] === 'list')], [['the header, in red'], [['list', undefined, undefined]]]);
      const asked = async (id, op) => { cv._feed({ type: 'self.ask', sid, id, op: 'checklist', text: typeof op === 'string' ? op : JSON.stringify(op) }); await settle(20); return sent.find((o) => o.cmd === 'self.done' && o.ask === id); };
      const added = await asked('m4', { do: 'add', text: 'run the tests' });
      assert.deepEqual([added.ok, added.text, calls.at(-1)], [true, 'Added: #2 run the tests\n\n#1 the header, in red (theirs)\n#2 run the tests', ['list', { do: 'add', text: 'run the tests' }, 'ai']]);
      assert.equal((await asked('m4b', { do: 'show', n: 1 })).text, '#1 the header, in red (theirs)\n\n#1 the header, in red (theirs)\n#2 run the tests', 'one asked for by its number is not said whole');
      assert.equal((await asked('m4c', { do: 'show', n: 40 })).text.split('\n')[0], 'There is no #40.');
      assert.deepEqual(texts(), ['the header, in red', 'run the tests'], 'the open drawer went on showing the old list');
      const looked = await asked('m5', { do: 'show' });
      assert.equal(looked.ok, true); assert.strictEqual(calls.at(-1)[1], null, 'to look at it was sent as a change');
      const none = await asked('m6', { do: 'done', n: 9 });
      assert.deepEqual([none.ok, none.why, none.text], [false, 'no such number is open there (an ended one can only be put back, with undo)', '#1 the header, in red (theirs)\n#2 run the tests']);
      siteDown = true;
      assert.deepEqual([(await asked('m7', { do: 'show' })).why, (await asked('m8', 'not json')).ok], ['the site did not answer', false]);
      // a line the coder leaves its person (0.3.67): by the page's own road, with the folder's name and no time of
      // its own (nothing is kept in the journal); why it was not sent is said to the coder in plain words
      const told = async (id, text) => { cv._feed({ type: 'self.ask', sid, id, op: 'tell', text }); await settle(20); return sent.find((o) => o.cmd === 'self.done' && o.ask === id); };
      const left = await told('t1', 'The release is ready. Shall I land it?');
      assert.deepEqual([left.ok, 't' in left, 'text' in left, calls.at(-1).slice(0, 2), typeof calls.at(-1)[2]], [true, false, false, ['tell', 'The release is ready. Shall I land it?'], 'string']);
      tellWhy = 'off'; const off = await told('t2', 'Another line.');
      assert.deepEqual([off.ok, /^your person has not turned on "Let the coder write to you here" in this browser/.test(off.why)], [false, true]);
      tellWhy = 'looks like a secret'; assert.match((await told('t3', 'a line')).why, /a key or a password/);
      tellWhy = 'cap'; assert.equal((await told('t4', 'a line')).why, 'that is enough lines for them today');
      tellWhy = 'a why nobody wrote words for'; assert.equal((await told('t5', 'a line')).why, 'the site could not be reached just now');
      siteDown = false;
      // one that waited for a window (y3kode 0.3.62, `late`): kept as any other, and their person is told in a line.
      // Where the site cannot be reached with it, it is answered `again` (it goes on waiting) and nothing is said;
      // what the site refuses is let go, and that is said.
      const fed = async (id, op, text) => { cv._feed({ type: 'self.ask', sid, id, op, text, late: true }); await settle(20); return sent.find((o) => o.cmd === 'self.done' && o.ask === id); };
      const keeps = calls.filter((c) => c[0] === 'keep').length;
      const l1 = await fed('w1', 'journal', 'Written with y3k closed.');
      assert.deepEqual([l1.ok, l1.t, l1.again, calls.filter((c) => c[0] === 'keep').length], [true, 77, undefined, keeps + 1]);
      assert.ok(sent.some((o) => o.cmd === 'self.claim' && o.ask === 'w1' && o.sid === sid), 'claimed first, by naming its conversation');
      const l2 = await fed('w2', 'checklist', JSON.stringify({ do: 'add', text: 'asked while away' }));
      assert.deepEqual([l2.ok, texts().at(-1)], [true, 'asked while away'], 'and the open drawer shows it');
      const l3 = await fed('w3', 'checklist', JSON.stringify({ do: 'done', n: 9 }));
      assert.deepEqual([l3.ok, l3.again], [false, undefined], 'refused by the site: let go');
      siteDown = true;
      const l4 = await fed('w4', 'checklist', JSON.stringify({ do: 'done', n: 1 }));
      assert.deepEqual([l4.ok, l4.again], [false, true], 'the site did not answer: it goes on waiting');
      siteDown = false;
      const keepWas = link.keep;
      link.keep = async () => ({ ok: false, why: 'the site could not be reached', unreached: true });
      const l5 = await fed('w5', 'journal', 'Not reached.');
      assert.deepEqual([l5.ok, l5.again], [false, true]);
      link.keep = keepWas;
      claimOk = false;
      assert.equal(await fed('w6', 'journal', 'Another page took it.'), undefined, 'not claimed here: nothing kept, nothing answered');
      claimOk = true;
      await new Promise((r) => setTimeout(r, 1650));   // (said once, a moment after the last of them)
      assert.deepEqual(toasts.filter((m) => /out of reach/.test(m)), ['Nova did 2 things while y3k was out of reach (its journal, the checklist): they are in now; one thing more could not be done']);
      // a key pressed in the list is the list's: Enter there is no yes to a card that waits, Shift+Tab no other mode
      cv._feed({ sid, type: 'permission.request', requestId: 'pr1', callId: null, tool: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' }, preview: { command: 'ls' }, risk: 'run' });
      tick(); await settle(); tick();
      const answers = () => sent.filter((o) => /^(permission\.answer|session\.setMode)$/.test(o.cmd)).map((o) => o.requestId || o.mode);
      press($('div.ck'), 'Enter'); press($('div.ck'), 'Tab', { shiftKey: true });
      await settle();
      assert.deepEqual(answers(), []);
      press(room(), 'Enter'); await settle();
      assert.deepEqual(answers(), ['pr1'], 'the same Enter outside it is the yes');
      cv._feed({ sid, type: 'permission.resolved', requestId: 'pr1', decision: 'allow' });
      $('button.cv-planbtn').click();
      assert.ok($('div.cv-drawer').hidden, 'the glyph does not close it again');
      // what it kept shows under the composer, with a strike
      cv._feed({ sid, type: 'self.kept', kind: 'journal', t: Date.now() - 1000, text: 'The scroll fix mattered.' });
      tick(); await settle(); tick();
      const strip = $('div.cv-kept');
      assert.ok(strip && /Nova kept in its journal: The scroll fix mattered\./.test(strip.textContent), strip?.textContent);
      strip.querySelector('button').click();
      await settle(); tick();
      assert.equal(calls.find((c) => c[0] === 'strike')?.[1], 'journal');
      assert.ok(!$('div.cv-kept'), 'struck: gone');
      // and no note is written to it: it is the presence
      assert.ok(!calls.some((c) => c[0] === 'note'));
    } finally {
      if (hadStore) globalThis.localStorage = realStore; else delete globalThis.localStorage;
      delete window.y3kCode;
    }
  });

  await ok('a page loaded over a running conversation finds it (0.3.56): the first hello is asked again with whose page it is, and Continue shows the one that is running', async () => {
    const sent = [];
    const TAG = 'R'.repeat(32), sid = 'reload1', cwd = '/tmp/reloaded';
    let listed = true;
    const tool = { id: 'claude', label: 'Claude Code', vendor: 'Anthropic', ready: true, installed: true, auth: 'ok', method: 'subscription', loginCommand: 'claude', modes: ['ask', 'auto'] };
    const events = [{ seq: 1, t: 1, sid, type: 'session.started', provider: 'claude', cwd, mode: 'auto' }, { seq: 2, t: 2, sid, type: 'message.user', text: 'the line said before the reload' }];
    // an engine with one running conversation of this account's: unlisted for a hello that does not say whose it is
    window.y3kCode = { cmd: async (o) => {
      sent.push(o);
      if (o.cmd === 'engine.hello') return { ok: true, version: '0.3.56', providers: [tool], recent: [{ path: cwd, name: 'reloaded', provider: 'claude', mode: 'auto' }], sessions: o.owner === TAG && listed ? [{ sid, provider: 'claude', cwd, mode: 'auto', title: null, state: 'idle', started: 1 }] : [] };
      if (o.cmd === 'session.list') return { ok: true, sessions: [{ sid, provider: 'claude', cwd, providerSessionId: 'p1', live: true, started: 1 }] };
      if (o.cmd === 'session.load') return { ok: true, sid, meta: {}, live: true, events };
      if (o.cmd === 'workspace.open') return { ok: true, path: cwd, name: 'reloaded', mode: 'auto', findings: [] };
      return { ok: true };
    }, onEvent: () => () => {}, since: async () => [] };
    const link = { companion: () => ({ name: 'Nova', handle: 'reloaded' }), talk: () => {}, self: async (o) => (o.bindOnly ? { bind: TAG } : null) };
    try {
      const cv = await viewWith('reloaded', { link });
      cv.open();
      await settle(60); tick();
      const hellos = sent.filter((o) => o.cmd === 'engine.hello');
      assert.equal(hellos[0].owner, undefined, 'the first cannot say: an older engine refuses the field');
      assert.equal(hellos[1]?.owner, TAG, 'asked again, saying whose');
      assert.match($('.code-root')?.textContent || document.body.textContent, /the line said before the reload/, 'the running conversation is on screen');
      assert.ok(!sent.some((o) => o.cmd === 'session.start' || o.cmd === 'session.resume'), 'and nothing was begun beside it');
      // missed by the hello all the same: the folders, and their one button brings the running one, not a new one
      listed = false; sent.length = 0;
      const cv2 = await viewWith('reloaded2', { link });
      cv2.open();
      await settle(60); tick();
      $('button.ob-continue').click();
      await settle(60); tick();
      assert.match($('.code-root')?.textContent || document.body.textContent, /the line said before the reload/, 'Continue shows the running one');
      assert.ok(!sent.some((o) => o.cmd === 'session.start' || o.cmd === 'session.resume'), 'and begins nothing');
    } finally {
      delete window.y3kCode;
    }
  });

  await ok('One Orion: a tag that comes late (a slow site) has this account\'s conversations read again with it', async () => {
    const sent = [];
    window.y3kCode = { cmd: async (o) => { sent.push(o); return { ok: true }; }, onEvent: () => () => {}, since: async () => [] };
    const TAG = 'L'.repeat(32);
    let answer = null;
    const link = { companion: () => ({ name: 'Nova', handle: 'late' }), talk: () => {}, self: async (o) => (o.bindOnly ? answer : null) };
    try {
      const cv = await viewWith('latebind', { link });
      cv.open();
      await settle(20);
      cv._hello({ version: '0.3.26' });
      assert.equal(cv._bind(), null, 'no tag yet: the site had not answered');
      const hellos = sent.filter((o) => o.cmd === 'engine.hello').length;
      answer = { bind: TAG };
      await cv._learnBind();
      await settle(20);
      assert.equal(cv._bind(), TAG);
      const again = sent.filter((o) => o.cmd === 'engine.hello');
      assert.ok(again.length > hellos, 'the conversations were not read again');
      assert.equal(again.at(-1).owner, TAG, 'and read with the tag');
    } finally {
      delete window.y3kCode;
    }
  });

  // THE PICKER (Colin, 29 Nov 2026: "the first click on the model dropdown should only list the top model tiers -- a
  // second click or 'more models' option lists a longer, scrollable list of all offered models from your provider")
  // THE ROOM'S HANDS, KODE'S SIDE (s4; a second reader, 10 Dec 2026: the page's half had no test of its own). A made-up
  // engine at 0.3.33 that carries the hands: it keeps each command, answers it, and plays its events back over the
  // bridge's stream, as y3kode does. Kode's own conversation is in /tmp/h, never picked up (no transcript to pick up).
  const handsEngine = ({ live = [], loads = {} } = {}) => {
    const sent = [];
    let emit = null, n = 1;
    let seq = Math.max(0, ...Object.values(loads).flat().map((e) => e.seq || 0));   // (the stream goes on from what a load hands over)
    const ev = (e) => emit?.({ epoch: 'E1', seq: ++seq, t: Date.now(), ...e });
    window.y3kCode = {
      cmd: async (o) => {
        sent.push(o);
        if (o.cmd === 'engine.hello') return { ok: true, version: '0.3.33', hands: true, sessions: live };
        if (o.cmd === 'session.list') return { ok: true, sessions: [{ sid: 'k1', provider: 'claude', cwd: '/tmp/h', title: 'kode work' }] };
        if (o.cmd === 'session.load') return loads[o.sid] ? { ok: true, live: true, events: loads[o.sid] } : { ok: false };
        if (o.cmd === 'session.start') {
          const sid = `h${++n}`;
          setTimeout(() => { ev({ sid, type: 'session.started', provider: 'claude', cwd: o.cwd, mode: o.mode, hands: !!o.hands }); ev({ sid, type: 'session.ready' }); }, 0);
          return { ok: true, sid };
        }
        if (o.cmd === 'session.send') {
          setTimeout(() => { ev({ sid: o.sid, type: 'message.user', text: o.text }); ev({ sid: o.sid, type: 'turn.started' }); }, 0);
          return { ok: true };
        }
        return { ok: true };
      },
      onEvent: (cb) => { emit = cb; return () => { emit = null; }; },
      since: async () => [],
    };
    return { sent: (c) => sent.filter((o) => o.cmd === c), ev };
  };
  const handsStore = (kept) => {
    const had = 'localStorage' in globalThis, real = globalThis.localStorage;
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    return () => { if (had) globalThis.localStorage = real; else delete globalThis.localStorage; delete window.y3kCode; };
  };
  const handsTill = async (pred, ms = 3000) => { const t0 = Date.now(); while (!pred() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 10)); return pred(); };
  const handsLink = { companion: () => ({ name: 'Nova', handle: 'ada' }), talk: () => {} };

  await ok('the hands, kode\'s side: their own conversation, never the one here; one thing at a time; their ask answered once; a page fetched marks their news as the web\'s; the next line goes to the same conversation', async () => {
    const kept = new Map();
    const undo = handsStore(kept);
    try {
      const eng = handsEngine();
      const cv = await viewWith('handsA', { link: handsLink, settleMs: 300 });
      const ticks = [];
      const first = cv.hands('look at the home page', (snap) => ticks.push(snap));
      // a second line while the first is still on its way: not begun
      assert.deepEqual(await cv.hands('and the about page'), { ok: false, why: 'busy' });
      const r = await first;
      assert.ok(r.ok && /^h\d+$/.test(r.sid) && r.project === 'h', JSON.stringify(r));
      const start = eng.sent('session.start');
      assert.equal(start.length, 1);
      assert.ok(start[0].hands === true && start[0].cwd === '/tmp/h' && start[0].provider === 'claude', JSON.stringify(start[0]));
      assert.deepEqual(eng.sent('session.send').map((o) => [o.sid, o.text, o.from]), [[r.sid, 'look at the home page', 'room']]);
      assert.deepEqual(JSON.parse(kept.get('y3k-code:hands:ada')), { sid: r.sid, cwd: '/tmp/h' }, 'kept for this presence');
      await settle(5);
      assert.ok(!cv._state.active, 'the hands\' conversation is never the one kode shows');
      // ...and while they work, nothing more is begun
      assert.deepEqual(await cv.hands('a third thing'), { ok: false, why: 'busy' });
      assert.equal(eng.sent('session.send').length, 1);
      assert.equal(cv.handsState().state, 'working');
      // a host a command asks to reach (y3kode 0.3.31): the tick says what a yes lasts, and the host by its name
      eng.ev({ sid: r.sid, type: 'permission.request', requestId: 'q0', callId: null, tool: 'the network', kind: 'web', title: 'Reach example.com', input: { host: 'example.com' }, preview: { url: 'example.com', query: null },
        suggestions: [], risk: 'network', reason: 'If you allow it, the commands in this conversation can reach this host until the conversation ends.', lasts: 'session' });
      assert.ok(await handsTill(() => ticks.some((s) => s.request)), 'asked');
      assert.deepStrictEqual(ticks.find((s) => s.request).request, { kind: 'permission', requestId: 'q0', tool: 'the network', title: 'the network: Reach example.com', lasts: 'session', host: 'example.com' });
      eng.ev({ sid: r.sid, type: 'permission.resolved', requestId: 'q0', decision: 'allow', scope: 'session' });
      assert.ok(await handsTill(() => !ticks[ticks.length - 1].request), 'answered');
      // a push through the outward door (y3kode 0.3.35): the tick hands the room where it goes and what goes up, cut
      const doorTitle = 'Public · colinbiorio/y3k: push 2 commits on feature ' + 'x'.repeat(500);
      const doorWhy = 'Commits: a1b2c3d add the thing. ' + 'y'.repeat(1000);
      eng.ev({ sid: r.sid, type: 'permission.request', requestId: 'out-0123456789ab', callId: null, tool: 'GitHub', kind: 'bash', door: 'push', title: doorTitle,
        input: { repository: 'colinbiorio/y3k', branch: 'feature', commits: 2 }, preview: { command: 'git push', cwd: '/tmp/h' }, suggestions: [], risk: 'network', reason: doorWhy });
      assert.ok(await handsTill(() => ticks[ticks.length - 1].request?.requestId === 'out-0123456789ab'), 'asked to push');
      assert.deepStrictEqual(ticks[ticks.length - 1].request, { kind: 'permission', requestId: 'out-0123456789ab', tool: 'GitHub', title: `GitHub: ${doorTitle}`,
        door: 'push', what: doorTitle.slice(0, 400), detail: doorWhy.slice(0, 800) });
      eng.ev({ sid: r.sid, type: 'permission.resolved', requestId: 'out-0123456789ab', decision: 'deny' });
      assert.ok(await handsTill(() => !ticks[ticks.length - 1].request), 'answered');
      // a long one is handed out by its end, which says whose it is (state.js hostTail): the cards outside the room
      // cut what they are handed by its start, and would show the part anyone can choose
      const farHost = 'a'.repeat(100) + '.example.com';
      eng.ev({ sid: r.sid, type: 'permission.request', requestId: 'q00', callId: null, tool: 'the network', kind: 'web', title: 'Reach a far one', input: { host: farHost }, preview: { url: farHost, query: null },
        suggestions: [], risk: 'network', reason: 'If you allow it, the commands in this conversation can reach this host until the conversation ends.', lasts: 'session' });
      assert.ok(await handsTill(() => ticks[ticks.length - 1].request?.requestId === 'q00'), 'asked again');
      assert.equal(ticks[ticks.length - 1].request.host, '…' + farHost.slice(-79));
      eng.ev({ sid: r.sid, type: 'permission.resolved', requestId: 'q00', decision: 'allow', scope: 'session' });
      assert.ok(await handsTill(() => !ticks[ticks.length - 1].request), 'answered again');
      // their ask, answered from the room: this once, never always
      assert.deepEqual(await cv.handsAnswer('q1', 'allow'), { ok: true, error: undefined });
      assert.deepEqual(eng.sent('permission.answer').map((o) => [o.sid, o.requestId, o.decision, o.scope]), [[r.sid, 'q1', 'allow', 'once']]);
      // a page fetched: their news is the web's
      eng.ev({ sid: r.sid, type: 'tool.call', id: 't1', name: 'WebFetch', input: { url: 'https://example.com/' } });
      eng.ev({ sid: r.sid, type: 'turn.ended', status: 'success' });
      assert.ok(await handsTill(() => ticks.some((s) => s.done)), 'done');
      const done = ticks.find((s) => s.done).done;
      assert.equal(done.web, true, JSON.stringify(done));
      assert.equal(done.outcome, 'done');
      assert.equal(cv.handsState().state, 'idle');
      // the next line goes to the same conversation, not a new one
      const again = await cv.hands('now the footer');
      assert.ok(again.ok && again.sid === r.sid, JSON.stringify(again));
      assert.equal(eng.sent('session.start').length, 1);
      assert.deepEqual(eng.sent('session.send').map((o) => o.sid), [r.sid, r.sid]);
      // stopped from the room: the turn, never the conversation
      assert.deepEqual(await cv.handsStop(), { ok: true, error: undefined });
      assert.deepEqual(eng.sent('session.interrupt').map((o) => o.sid), [r.sid]);
      assert.equal(eng.sent('session.close').length, 0);
    } finally { undo(); }
  });

  await ok('the hands, kode\'s side, after a reload or from another tab: at something already, nothing is begun or sent into it; kode shows them read-only, never "ended", never "Continue it"', async () => {
    const kept = new Map([['y3k-code:hands:ada', JSON.stringify({ sid: 'h1', cwd: '/tmp/h', providerSessionId: 'p' })]]);
    const undo = handsStore(kept);
    try {
      const eng = handsEngine({
        live: [{ sid: 'h1', provider: 'claude', cwd: '/tmp/h', state: 'running', hands: true }],
        loads: { h1: [
          { epoch: 'E1', seq: 1, sid: 'h1', type: 'session.started', provider: 'claude', cwd: '/tmp/h', mode: 'auto', hands: true, providerSessionId: 'p' },
          { epoch: 'E1', seq: 2, sid: 'h1', type: 'session.ready' },
          { epoch: 'E1', seq: 3, sid: 'h1', type: 'message.user', text: 'from the other tab' },
          { epoch: 'E1', seq: 4, sid: 'h1', type: 'turn.started' },
        ] },
      });
      const cv = await viewWith('handsB', { link: handsLink, settleMs: 300 });
      assert.deepEqual(await cv.hands('look at the home page'), { ok: false, why: 'busy' });
      assert.equal(eng.sent('session.send').length, 0, 'nothing sent into it');
      for (const c of ['session.start', 'session.resume', 'session.setModel', 'session.setEffort', 'session.setMode', 'session.setUltracode']) assert.equal(eng.sent(c).length, 0, c);
      assert.equal(cv.handsState().state, 'working');
      assert.ok(!cv._state.active);
      // kode opened on them: read-only, and what they are at is not called an end
      cv.open(); await settle(10); tick();
      assert.equal(await cv.showHands(), true);
      tick(); await settle(); tick();
      const text = () => room().textContent;
      assert.match(text(), /Nova's hands, from the room: read-only here/);
      assert.doesNotMatch(text(), /has ended/);
      assert.doesNotMatch(text(), /Continue it/);
      // ...nor once they have ended
      eng.ev({ sid: 'h1', type: 'session.ended', reason: 'exited' });
      await settle(); tick();
      assert.doesNotMatch(text(), /Continue it/);
      assert.equal(cv.handsState().state, 'off');
      cv.close();
    } finally { undo(); }
  });

  await ok('the picker: the first click is each family\'s newest and the model on now; "More models" is every model by family; a pick sets it by the tool\'s own name; Codex by its own families', async () => {
    const asked = bridge();
    // (a pick fires the select's own 'change', as a browser's does; the stand-in has no dispatchEvent of its own)
    proto.dispatchEvent = function (e) { this.dispatch(e.type); return true; };
    const cv = await viewWith('picker', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    // (opened first: the engine's hello ends any session the page held before it that it does not list)
    cv.open();
    await settle(10);
    // what Claude Code offered (its shape of 12 Nov), with an older Opus the session is on
    cv._feed({ type: 'provider.status', provider: 'claude', models: [
      { id: 'default', label: 'Default (recommended)', description: 'Fable 5.1', resolved: 'claude-fable-5-1' },
      { id: 'opus', label: 'Opus 5.5', description: 'For complex work and everyday tasks', resolved: 'claude-opus-5-5' },
      { id: 'claude-fable-5-2', label: 'Fable 5.2', description: 'For your toughest challenges', resolved: 'claude-fable-5-2' },
      { id: 'sonnet', label: 'Sonnet 5.5', description: 'Most efficient for simpler tasks', resolved: 'claude-sonnet-5-5' },
      { id: 'haiku', label: 'Haiku 5.5', description: 'Fastest for quick answers', resolved: 'claude-haiku-5-5' },
      { id: 'claude-opus-4-8', label: 'Opus 4.8', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-4-8' },
    ] });
    cv._feed({ sid: 'pk1', type: 'session.started', provider: 'claude', cwd: '/tmp/pk1', mode: 'ask', model: 'claude-opus-4-8' });
    // the site's models (here the floor) are asked for when the menu is first drawn, and join it when they come
    for (let k = 0; k < 40 && (room().querySelector('div.cv-controls select')?.querySelectorAll('option').length || 0) <= 6; k++) { tick(); await settle(5); }
    tick();
    const btn = () => room().querySelectorAll('.gs-btn').find((b) => /^Model, /.test(b.getAttribute('aria-label') || ''));
    const rows = () => document.querySelectorAll('div.gs-pop div.gs-opt').map((r) => r.querySelector('span.gs-label')?.textContent || r.textContent);
    const row = (t) => document.querySelectorAll('div.gs-pop div.gs-opt').find((r) => (r.querySelector('span.gs-label')?.textContent || r.textContent) === t);
    assert.equal(btn().getAttribute('aria-label'), 'Model, Opus 4.8', 'the toolbar does not say the model the session is on');
    btn().click();
    assert.deepEqual(rows(), ['Fable 5.2', 'Opus 5.5', 'Opus 4.8', 'Sonnet 5.5', 'Haiku 5.5', 'More models'], 'the first click is not the four newest and the one on now');
    assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-opt.on').map((r) => r.querySelector('span.gs-label').textContent), ['Opus 4.8'], 'the one on now is not the one marked');
    assert.match(row('Fable 5.2').textContent, /For your toughest challenges/, 'each row carries its line');
    // "More models": every model the tool offers and the site knows, by family, newest first
    row('More models').click();
    const groups = document.querySelectorAll('div.gs-pop div.gs-group');
    assert.deepEqual(groups.map((g) => [g.getAttribute('role'), g.getAttribute('aria-label')]), [['group', 'Fable'], ['group', 'Opus'], ['group', 'Sonnet'], ['group', 'Haiku']]);
    const inGroup = (name) => groups.find((g) => g.getAttribute('aria-label') === name).querySelectorAll('span.gs-label').map((l) => l.textContent);
    assert.deepEqual(inGroup('Opus').slice(0, 3), ['Opus 5.5', 'Opus 5', 'Opus 4.8'], 'an older version, newest first');
    assert.deepEqual(inGroup('Fable').slice(0, 2), ['Fable 5.2', 'Fable 5.1']);
    assert.ok(rows().includes('Opus 4.6') && rows().includes('Sonnet 4.6'), 'not every model the site knows');
    assert.equal(rows().at(-1), 'Another model…');
    // a pick from the whole list: set by the name the tool gave it, and the menu says it at once
    row('Fable 5.1').click();
    await settle(); tick();
    assert.deepEqual(asked('session.setModel').map((o) => o.model), ['default'], 'Fable 5.1 is the model this Claude Code\'s "default" stands for, and the name it offered for it');
    const sel = room().querySelector('div.cv-controls select');
    assert.equal(sel.querySelectorAll('option').filter((o) => o.selected).map((o) => o.textContent).join(), 'Fable 5.1', 'the menu does not mark the one picked');
    // picked again from a fresh open: already on it, nothing is sent
    btn().click();
    assert.deepEqual(rows(), ['Fable 5.2', 'Fable 5.1', 'Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'More models'], 'the short list does not follow the one on now');
    row('Fable 5.1').click();
    await settle(); tick();
    assert.equal(asked('session.setModel').length, 1, 'the model it is on was set again');
    // the second picked by the short list's own row: the family's newest, by the name the tool gave it
    btn().click();
    row('Opus 5.5').click();
    await settle(); tick();
    assert.deepEqual(asked('session.setModel').map((o) => o.model), ['default', 'opus']);
    // Codex: its own families from its own list, the newest of each first; nothing chosen yet says so first
    cv._feed({ type: 'provider.status', provider: 'codex', models: [{ id: 'gpt-5.4-codex', label: 'GPT-5.4-Codex' }, { id: 'gpt-5.5-codex', label: 'GPT-5.5-Codex' },
      { id: 'gpt-5.5', label: 'GPT-5.5' }, { id: 'o4-mini', label: 'o4-mini' }, { id: 'codex-mini-latest', label: 'codex-mini-latest' }] });
    cv._feed({ sid: 'pk2', type: 'session.started', provider: 'codex', cwd: '/tmp/pk2', mode: 'ask' });
    $('textarea.cv-input').focus();   // (the toolbar keeps a slot that holds the focus: the last pick left it on the picker)
    cv._show('pk2');
    await settle(); tick();
    btn().click();
    assert.deepEqual(rows(), ['default', 'GPT-5.5-Codex', 'GPT-5.5', 'o4-mini', 'More models']);
    row('More models').click();
    assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-group').map((g) => g.getAttribute('aria-label')), ['GPT Codex', 'GPT', 'o mini', 'Other']);
    row('GPT-5.4-Codex').click();
    await settle(); tick();
    assert.deepEqual(asked('session.setModel').at(-1), { cmd: 'session.setModel', sid: 'pk2', model: 'gpt-5.4-codex' });
    cv.close();
    delete window.y3kCode;
    delete proto.dispatchEvent;
  });

  await ok('the view: Escape is for what it was pressed in; only the coder\'s own composer and the room stop it or answer its card', async () => {
    const asked = bridge();
    const cv = await viewWith('keys', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const sid = 'k1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/k1', mode: 'ask' });
    cv.open();
    await settle();
    cv._feed({ sid, type: 'turn.started' });
    tick();
    const ta = $('textarea.cv-input');
    // an IME composition being cancelled, in the composer
    press(ta, 'Escape', { isComposing: true });
    press(ta, 'Escape', { keyCode: 229 });
    // the model dropdown, open: Escape closes it (its own handler) and stops nothing
    const pick = $('div.cv-controls .gs-btn');
    // (a second click on the model's short list opens the whole one, 29 Nov 2026: clicked until it closes)
    const shut = () => { for (let k = 0; k < 3 && $('div.cv-controls .gs.open'); k++) pick.click(); };
    pick.click();
    assert.ok($('div.cv-controls .gs.open'), 'the dropdown is open');
    press(pick, 'Escape');
    press(document.querySelector('div.gs-pop'), 'Escape');
    shut();
    // a field outside the room (the Settings modal over it)
    const away = document.createElement('input');
    document.body.appendChild(away);
    press(away, 'Escape');
    assert.equal(asked('session.interrupt').length, 0, 'none of those stopped the turn');
    press(ta, 'Escape');
    await settle();
    assert.equal(asked('session.interrupt').length, 1, 'the composer still stops it');
    // a card waiting: Escape in its note declines it, with what was typed
    cv._feed({ sid, type: 'tool.call', callId: 'c1', name: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' } });
    cv._feed({ sid, type: 'permission.request', requestId: 'r1', callId: 'c1', tool: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' }, preview: { command: 'ls' }, risk: 'run' });
    tick();
    pick.click();
    press(pick, 'Escape');
    shut();
    press(away, 'Enter');
    await settle();
    assert.equal(asked('permission.answer').length, 0, 'a dropdown or a field elsewhere answers nothing');
    const note = $('input.pm-note');
    note.value = 'use git ls-files instead';
    press(note, 'Escape');
    await settle();
    assert.deepEqual(asked('permission.answer').map((o) => [o.requestId, o.decision, o.message]), [['r1', 'deny', 'use git ls-files instead']]);
    // talking to the presence alone: its composer answers no card and stops nothing
    cv._feed({ sid, type: 'permission.resolved', requestId: 'r1', decision: 'deny' });
    cv._feed({ sid, type: 'permission.request', requestId: 'r2', callId: 'c1', tool: 'Bash', kind: 'bash', title: 'rm -rf build', input: { command: 'rm -rf build' }, preview: { command: 'rm -rf build' }, risk: 'run' });
    tick();
    $('button.cv-who').click();
    assert.match(ta.placeholder, /Orion/);
    ta.dispatch('keydown', { key: 'Enter' });
    $('button.cv-send').click();
    press(ta, 'Escape');
    await settle();
    assert.equal(asked('permission.answer').length, 1, 'an empty Enter, the send button or Escape there allowed nothing');
    assert.equal(asked('session.interrupt').length, 1);
    // back to the coder, an empty Enter answers the card as before
    $('button.cv-who').click();
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    assert.deepEqual(asked('permission.answer').map((o) => [o.requestId, o.decision]).at(-1), ['r2', 'allow']);
    away.remove();
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: a push through the outward door (y3kode 0.3.35) is allowed by a click on its own button only; Enter, anywhere, and the send button leave it waiting', async () => {
    const asked = bridge();
    const cv = await viewWith('door', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const sid = 'd1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/d1', mode: 'ask' });
    cv.open();
    await settle();
    cv._feed({ sid, type: 'turn.started' });
    cv._feed({ sid, type: 'permission.request', requestId: 'out-0123456789ab', callId: null, tool: 'GitHub', kind: 'bash', door: 'push', title: 'Public · colinbiorio/y3k: push 2 commits on feature',
      input: { repository: 'colinbiorio/y3k', branch: 'feature', commits: 2 }, preview: { command: 'git push', cwd: '/tmp/d1' }, suggestions: [], risk: 'network', reason: 'Commits: a1b2c3d add the thing.' });
    tick();
    const ta = $('textarea.cv-input');
    ta.dispatch('keydown', { key: 'Enter' });
    press(document.body, 'Enter');
    press(room(), 'Enter');
    $('button.cv-send').click();
    await settle();
    assert.equal(asked('permission.answer').length, 0, 'no Enter and no send button allowed the push');
    $('div.pm button.btn-allow').click();
    await settle();
    assert.deepEqual(asked('permission.answer').map((o) => [o.requestId, o.decision, o.scope]), [['out-0123456789ab', 'allow', 'once']]);
    // any other card is answered by Enter as before: outside a field, and in the empty composer
    cv._feed({ sid, type: 'permission.resolved', requestId: 'out-0123456789ab', decision: 'allow' });
    cv._feed({ sid, type: 'permission.request', requestId: 'r2', callId: null, tool: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' }, preview: { command: 'ls' }, risk: 'run' });
    tick();
    press(document.body, 'Enter');
    await settle();
    cv._feed({ sid, type: 'permission.resolved', requestId: 'r2', decision: 'allow' });
    cv._feed({ sid, type: 'permission.request', requestId: 'r3', callId: null, tool: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' }, preview: { command: 'ls' }, risk: 'run' });
    tick();
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    assert.deepEqual(asked('permission.answer').map((o) => o.requestId), ['out-0123456789ab', 'r2', 'r3']);
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: "/" opens the coder\'s own commands; arrows, Tab, Return and Esc do what they do in Claude Code (2026-10-07)', async () => {
    const asked = bridge();
    const cv = await viewWith('slash', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const sid = 'sl1';
    cv._feed({ type: 'provider.status', provider: 'claude', commands: [
      { name: 'compact', hint: '<optional custom summarization instructions>', description: 'Free up context by summarizing the conversation so far', aliases: [], builtin: true },
      { name: 'context', hint: '', description: 'Show current context usage', aliases: [], builtin: true },
      { name: 'code-review', hint: '', description: 'Review the current diff', aliases: [], builtin: false },
      { name: 'usage', hint: '', description: 'Show session cost, plan usage', aliases: ['cost', 'stats'], builtin: true },
    ] });
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/sl1', mode: 'ask' });
    cv.open();
    await settle();
    tick();
    const ta = $('textarea.cv-input');
    // typing, as a browser has it: the caret ends up after what was typed
    const type = (v) => { ta.value = v; ta.selectionStart = ta.selectionEnd = v.length; ta.dispatch('input'); };
    const names = () => { const m = $('div.cv-slash'); return m && m.parentNode ? m.childNodes.map((r) => r.childNodes[0].textContent) : []; };
    const lit = () => { const m = $('div.cv-slash'); return m ? m.childNodes.findIndex((r) => r.classList.contains('on')) : -1; };
    type('/co');
    assert.deepEqual(names(), ['/compact', '/context', '/code-review', '/usage'], 'name prefixes first (Claude Code\'s own before the rest), then an alias');
    assert.equal(lit(), 0);
    // 2026-10-31: the list stands in its wrap — the glass, and under the rows
    // a legend of the keys; the name's slash dim, the letters typed so far bold
    const wrap = $('div.cv-slashwrap');
    assert.ok(wrap?.parentNode && wrap.firstChild === $('div.cv-slash') && wrap.lastChild?.classList.contains('cv-slashlegend'), 'the menu has no glass of its own, or no legend');
    assert.equal(wrap.lastChild.textContent, '↑↓ · Tab completes · Return runs · Esc');
    const first = $('div.cv-slash').childNodes[0].childNodes[0];
    assert.equal(first.querySelector('i')?.textContent, '/', 'the slash is not drawn dim');
    assert.equal(first.querySelector('b')?.textContent, 'co', 'the typed letters are not bold');
    press(ta, 'ArrowDown'); press(ta, 'ArrowDown'); press(ta, 'ArrowUp');
    assert.equal(lit(), 1, 'the arrows move the lit row');
    press(ta, 'ArrowUp');
    // a command that takes words: Return completes it and sends nothing
    press(ta, 'Enter');
    await settle();
    assert.equal(ta.value, '/compact ', 'completed, with room for its words');
    assert.equal(names().length, 0, 'and the menu is gone');
    assert.equal(asked('session.send').length, 0, 'nothing sent yet');
    // a command that takes nothing: Return runs it
    type('/cont');
    assert.deepEqual(names(), ['/context', '/compact'], 'the name first; then what it does ("Free up context…")');
    press(ta, 'Enter');
    await settle();
    assert.deepEqual(asked('session.send').map((o) => o.text), ['/context'], 'run, as its text');
    // Tab completes; Esc closes and stops nothing; typing on opens it again
    type('/us');
    press(ta, 'Tab');
    assert.equal(ta.value, '/usage ');
    type('/');
    // 2026-10-30: the coder's four, and the room's own twelve beside them
    // (the two the coder has too — /context, /usage — are listed once, as its);
    // 2026-11-02: and /rename, the room's always
    assert.equal(names().length, 17, 'a bare slash lists them all');
    assert.ok(names().includes('/status') && names().includes('/export') && names().includes('/rename') && !names().includes('/connectors'), 'the room\'s own, by name');
    press(ta, 'Escape');
    await settle();
    assert.equal(names().length, 0, 'Esc closes the menu');
    assert.ok(!$('div.cv-slashwrap')?.parentNode, 'the glass stays after the menu closed');
    assert.equal(asked('session.interrupt').length, 0, 'and does not stop the coder');
    type('/c');
    assert.ok(names().length > 0, 'typing on opens it again');
    // a click (or a hand's) puts the command in the box, and sends nothing
    $('div.cv-slash').childNodes[1].click();
    assert.equal(ta.value, '/context ');
    assert.equal(asked('session.send').length, 1);
    // "@" is the same menu for the folder's files, asked of the engine
    const plain = window.y3kCode.cmd;
    const listed = [];
    window.y3kCode.cmd = async (o) => { if (o.cmd === 'workspace.files') { listed.push(o); return { ok: true, files: ['src/', 'src/main.js', 'src/code/'] }; } return plain(o); };
    const paths = () => { const m = $('div.cv-slash'); return m && m.parentNode ? m.childNodes.map((r) => r.childNodes[1].textContent) : []; };
    type('look at @ma');
    await settle();
    assert.deepEqual(listed.map((o) => [o.cwd, o.q]), [['/tmp/sl1', 'ma']], 'the session\'s folder, and what was typed after @');
    assert.deepEqual(paths(), ['src/', 'src/main.js', 'src/code/']);
    press(ta, 'ArrowDown');
    press(ta, 'Enter');
    await settle();
    assert.equal(ta.value, 'look at @src/main.js ', 'the file, in place of what was typed');
    assert.equal(paths().length, 0, 'and the menu is gone');
    assert.equal(asked('session.send').length, 1, 'Return put it in the box; it sent nothing');
    // a folder keeps the menu open, to be walked into
    type('see @s');
    await settle();
    press(ta, 'Tab');
    await settle();
    assert.equal(ta.value, 'see @src/');
    assert.ok(paths().length > 0, 'still open inside the folder');
    assert.deepEqual(listed.at(-1).q, 'src/');
    press(ta, 'Escape');
    assert.equal(paths().length, 0);
    // not after a word: an address is not a mention
    const before = listed.length;
    type('mail colin@ex');
    await settle();
    assert.equal(listed.length, before, 'colin@ex is not a file mention');
    // talking to the presence: no menu
    $('button.cv-who').click();
    type('/co');
    assert.equal(names().length, 0, 'the presence has no commands');
    type('see @s');
    await settle();
    assert.equal(listed.length, before, 'nor files');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: hands-free is a conversation — what is said goes, the reply is read aloud as prose, then it listens again (2026-10-07)', async () => {
    const asked = bridge();
    const spoken = [], hushed = [], again = [];
    let lease = null, released = 0;
    const link = {
      companion: () => ({ name: 'Orion' }), talk: () => {}, canDictate: () => true,
      dictate: (handlers) => { lease = handlers; handlers.onState(true); return () => { released++; }; },
      listenAgain: () => { again.push(1); lease?.onState(true); },
      hush: () => { hushed.push(1); lease?.onState(false); },
      speak: (text, { onEnd } = {}) => { spoken.push({ text, onEnd }); return () => {}; },
    };
    const cv = await viewWith('handsfree', { link });
    const sid = 'hf1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/hf1', mode: 'ask' });
    cv.open();
    await settle();
    tick();
    $('button.cv-mic').dispatch('click', { shiftKey: true });
    assert.ok(lease, 'shift-click takes the microphone, hands-free');
    lease.onText({ text: 'fix the far plane', final: true });
    await settle();
    assert.deepEqual(asked('session.send').map((o) => o.text), ['fix the far plane'], 'a finished utterance is sent as it lands');
    lease.onState(false);   // the listen that heard it ends
    cv._feed({ sid, type: 'message.user', id: 'u1', text: 'fix the far plane' });
    cv._feed({ sid, type: 'turn.started' });
    cv._feed({ sid, type: 'message.start', id: 'a1' });
    cv._feed({ sid, type: 'message.block', id: 'a1', block: 0, kind: 'text', text: 'Fixed in `src/body.js`:\n\n```js\nconst far = 220;\n```\n\nThe **void** is gone.' });
    cv._feed({ sid, type: 'message.end', id: 'a1' });
    cv._feed({ sid, type: 'turn.ended', status: 'success' });
    await settle();
    tick();
    assert.equal(spoken.length, 1, 'the reply is read aloud once the turn ends');
    assert.equal(spoken[0].text, 'Fixed in: The void is gone.', 'prose only: no code, no path, no markdown');
    assert.ok(!/far = 220|src\/body/.test(spoken[0].text), 'code never goes to the voice');
    assert.ok(hushed.length >= 1, 'the microphone stops listening while it speaks');
    const before = again.length;
    spoken[0].onEnd();
    assert.equal(again.length, before + 1, 'and listens again when the reply has been read');
    // Esc stops it all and lets the microphone go
    lease.onState(false);
    press($('textarea.cv-input'), 'Escape');
    assert.equal(released, 1, 'the lease is given back');
    // one utterance (a plain click) never reads anything aloud
    $('button.cv-mic').click();
    cv._feed({ sid, type: 'turn.ended', status: 'success' });
    await settle();
    assert.equal(spoken.length, 1, 'only hands-free reads replies');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: ↑ brings back what was said before, from this folder; ↓ walks back to the draft; "?" lists the keys (2026-10-07)', async () => {
    const asked = bridge();
    const cv = await viewWith('recall', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    cv._feed({ type: 'provider.status', provider: 'claude', commands: [{ name: 'context', hint: '', description: 'Show current context usage', aliases: [], builtin: true }] });
    cv._feed({ sid: 'rc1', type: 'session.started', provider: 'claude', cwd: '/tmp/rc', mode: 'ask' });
    cv._feed({ sid: 'rc1', type: 'message.user', text: 'first' });
    cv._feed({ sid: 'rc1', type: 'message.user', text: 'second\nwith two lines' });
    cv._feed({ sid: 'rc1', type: 'message.user', text: '/context' });
    cv._feed({ sid: 'rc0', type: 'session.started', provider: 'claude', cwd: '/tmp/rc', mode: 'ask' });
    cv._feed({ sid: 'rc0', type: 'message.user', text: 'from another session here' });
    cv._feed({ sid: 'rcX', type: 'session.started', provider: 'claude', cwd: '/tmp/elsewhere', mode: 'ask' });
    cv._feed({ sid: 'rcX', type: 'message.user', text: 'another folder' });
    cv.open();
    await settle();
    tick();
    const ta = $('textarea.cv-input');
    const type = (v) => { ta.value = v; ta.selectionStart = ta.selectionEnd = v.length; ta.dispatch('input'); };
    // a key as a browser has it: the page's capture listener, then the box's own
    const key = (k, more = {}) => {
      let stopped = false;
      const ev = { type: 'keydown', key: k, target: ta, defaultPrevented: false, preventDefault() { ev.defaultPrevented = true; }, stopPropagation() { stopped = true; }, ...more };
      for (const fn of docKeys.slice()) fn(ev);
      if (!stopped) for (const fn of [...(ta.listeners.keydown || [])]) fn(ev);
      return ev;
    };
    type('half a thought');
    assert.ok(key('ArrowUp').defaultPrevented);
    assert.equal(ta.value, '/context', 'the last thing said');
    assert.ok(!$('div.cv-slash')?.parentNode, 'a command brought back is not a menu to walk');
    assert.equal(ta.selectionStart, 0, 'the caret at the top, so ↑ goes on');
    key('ArrowUp');
    assert.equal(ta.value, 'second\nwith two lines');
    key('ArrowUp');
    assert.equal(ta.value, 'first');
    key('ArrowUp');
    assert.equal(ta.value, 'from another session here', 'then the other sessions in this folder');
    const last = key('ArrowUp');
    assert.equal(ta.value, 'from another session here', 'another folder\'s are not this folder\'s');
    assert.equal(last.defaultPrevented, false, 'at the oldest the key does what it does');
    key('ArrowDown'); key('ArrowDown');
    assert.equal(ta.value, 'second\nwith two lines');
    assert.equal(ta.selectionStart, ta.value.length, '↓ leaves the caret at the end, so ↓ goes on');
    ta.selectionStart = ta.selectionEnd = 3;
    assert.equal(key('ArrowDown').defaultPrevented, false, 'a line below the caret: the caret crosses it first');
    ta.selectionStart = ta.selectionEnd = ta.value.length;
    key('ArrowDown'); key('ArrowDown');
    assert.equal(ta.value, 'half a thought', 'and back to what was being written');
    assert.equal(key('ArrowDown').defaultPrevented, false);
    // a line brought back and changed is the person's draft now
    key('ArrowUp'); key('ArrowUp');
    type('second, said better');
    key('ArrowUp');
    assert.equal(ta.value, '/context', 'walking starts again from the newest');
    key('ArrowDown');
    assert.equal(ta.value, 'second, said better', 'with the changed line kept');
    assert.equal(asked('session.send').length, 0, 'nothing brought back is sent by itself');
    // "?" in an empty box: the keys; Esc puts them away and stops nothing
    type('');
    cv._feed({ sid: 'rc1', type: 'turn.started' });
    tick();
    assert.ok(key('?', { shiftKey: true }).defaultPrevented, '"?" is not typed into an empty box');
    const card = $('div.cv-keys');
    assert.ok(card?.parentNode, 'the keys, over the composer');
    for (const what of ['Shift+Tab', 'what you said before', '@', 'Esc']) assert.ok(card.textContent.includes(what), what);
    key('Escape');
    assert.ok(!$('div.cv-keys'), 'Esc puts them away');
    assert.equal(asked('session.interrupt').length, 0, 'and does not stop the coder');
    key('?');
    assert.ok($('div.cv-keys'));
    assert.equal(key('a').defaultPrevented, false, 'any other key is typed');
    assert.ok(!$('div.cv-keys'), 'and puts them away');
    type('why');
    assert.equal(key('?').defaultPrevented, false, 'in a box with words in it "?" is a question mark');
    assert.ok(!$('div.cv-keys'));
    assert.match($('div.cv-hint').textContent, /\? for shortcuts/, 'and the hint line says so');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: a tab in the background says a coder waits on you (●) or finished (✓) — a mark, never a word of the session (2026-10-07)', async () => {
    const vis = [];
    const add = document.addEventListener;
    document.addEventListener = (t, fn, c) => { if (t === 'visibilitychange') vis.push(fn); add(t, fn, c); };
    bridge();
    const cv = await viewWith('tabmark', {});
    document.addEventListener = add;
    assert.equal(vis.length, 1, 'the view listens for the tab going to the background');
    const seen = (v) => { document.visibilityState = v; vis.forEach((f) => f()); };
    document.title = 'yearthreethousand';
    const sid = 'tm1';
    const ask = (id) => cv._feed({ sid, type: 'permission.request', requestId: id, callId: 'c' + id, tool: 'Bash', kind: 'bash', title: 'rm -rf build', input: { command: 'rm -rf build' }, preview: { command: 'rm -rf build' }, risk: 'run' });
    try {
      seen('visible');
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/tm1', mode: 'ask' });
      ask('r1');
      assert.equal(document.title, 'yearthreethousand', 'in view, no mark: the rail\'s glyph is there');
      seen('hidden');
      assert.equal(document.title, '● yearthreethousand', 'in the background: waiting on you');
      assert.ok(!/rm|Bash|build|tm1/.test(document.title), 'a mark, never a word of the session');
      seen('visible');
      assert.equal(document.title, 'yearthreethousand', 'back: the mark goes');
      cv._feed({ sid, type: 'permission.resolved', requestId: 'r1', decision: 'allow' });
      seen('hidden');
      assert.equal(document.title, 'yearthreethousand', 'nothing waiting, nothing finished: no mark');
      cv._feed({ sid, type: 'turn.ended', status: 'success' });
      assert.equal(document.title, '✓ yearthreethousand', 'a turn finished while you were away');
      ask('r2');
      assert.equal(document.title, '● yearthreethousand', 'waiting on you comes first');
      cv._feed({ sid, type: 'permission.resolved', requestId: 'r2', decision: 'deny' });
      assert.equal(document.title, '✓ yearthreethousand');
      seen('visible');
      assert.equal(document.title, 'yearthreethousand');
      seen('hidden');
      assert.equal(document.title, 'yearthreethousand', 'seen once, the finish is not news again');
    } finally {
      delete document.visibilityState;
      delete document.title;
      delete window.y3kCode;
    }
  });

  // RAPID AND ULTRACODE, AND THE PLAN'S LIMIT (slice 4, y3kode 0.3.25; Colin, 29 Nov 2026: "you can't reset your limit in
  // y3k, you can't select ultracode or rapid mode"). The view: each switch says where it stands as Claude Code reports it,
  // rapid only ever switched on through its sheet (billed to usage credits, the price for the model on screen), the
  // meters say when each window resets and where the person's usage page is, and a refusal is said once, plainly.
  await ok('the view: rapid and ultracode on the toolbar, each said as Claude Code reports it; rapid on only through its sheet, which says it is billed to usage credits with the model\'s price; off is one press; credits off is "unavailable" and its sheet is the usage page alone (slice 4)', async () => {
    const asked = bridge();
    const plain = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => { plain(o); return o.cmd === 'session.setUltracode' ? { ok: true, on: !!o.on, requested: !!o.on, available: true } : { ok: true }; };
    const realOpen = globalThis.open;
    const opened = [];
    globalThis.open = (u) => { opened.push(u); return null; };
    // (the sheets remember an "always" in the browser's storage: a stand-in one here)
    const hadStore = 'localStorage' in globalThis, realStore = globalThis.localStorage, kept = new Map();
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    try {
      const cv = await viewWith('rapid', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      await settle(10);
      cv._hello({ version: '0.3.25', workflowAgents: 4 });
      cv._feed({ type: 'provider.status', provider: 'claude', models: [
        { id: 'default', label: 'Default (recommended)', resolved: 'claude-fable-5-2', fast: true },
        { id: 'opus', label: 'Opus 5.5', resolved: 'claude-opus-5-5', fast: true },
        { id: 'sonnet', label: 'Sonnet 5.5', resolved: 'claude-sonnet-5-5' },
      ] });
      const sid = 'rp1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/rp1', mode: 'ask' });
      cv._feed({ sid, type: 'fast.changed', asked: false, state: 'off', why: 'sdk_opt_in_required' });
      cv._feed({ sid, type: 'ultracode.changed', on: false, requested: false, available: true });
      tick(); await settle(); tick();
      const rapid = () => $('button.cv-rapid'), ultra = () => $('button.cv-ultra');
      const card = () => document.body.querySelector('div.consent-card');
      assert.ok(rapid() && !rapid().hidden && ultra() && !ultra().hidden, 'the switches are not on the toolbar');
      assert.equal(rapid().querySelector('span.cv-g').dataset.pour, 'bolt', 'rapid is not poured');
      assert.equal(ultra().querySelector('span.cv-g').dataset.pour, 'ultra');
      assert.match(rapid().title, /^Rapid: off · Fable 5\.2 up to 2\.5× faster, billed to your usage credits/);
      assert.equal(rapid().getAttribute('aria-pressed'), 'false');
      // pressed: the sheet, and nothing asked until it is answered; cancelled, nothing at all
      rapid().click();
      await settle();
      assert.ok(card(), 'no sheet');
      const note = card().querySelector('p.consent-note').textContent;
      assert.match(card().querySelector('h3.consent-title').textContent, /^Switch rapid on for Fable 5\.2\?$/);
      assert.match(note, /billed to your usage credits, never to the plan, even while the plan has usage left: \$16 per million tokens in and \$80 out on Fable 5\.2/);
      assert.match(note, /claude\.ai\/settings\/usage; y3k never does any of that/);
      assert.match(note, /Keep going switches it off before it says anything for you/);
      assert.equal(card().querySelector('button.consent-always'), null, 'something billed can be allowed always');
      assert.equal(asked('session.setFast').length, 0, 'asked before the sheet was answered');
      card().querySelector('button.consent-cancel').click();
      await settle();
      assert.equal(asked('session.setFast').length, 0);
      rapid().click(); await settle();
      card().querySelector('button.consent-once').click();
      await settle(); tick();
      assert.deepEqual(asked('session.setFast').map((o) => [o.sid, o.on]), [[sid, true]]);
      // as Claude Code says it: asked (from the next turn), then on after the turn, lit
      cv._feed({ sid, type: 'fast.changed', asked: true, state: 'off', why: 'sdk_opt_in_required' });
      tick();
      assert.ok(rapid().classList.contains('on'));
      assert.match(rapid().title, /from the next turn/);
      cv._feed({ sid, type: 'fast.changed', asked: true, state: 'on', why: null });
      cv._feed({ sid, type: 'usage.cost', totalUsd: 0.42, apiEquivalent: true });
      cv._feed({ sid, type: 'session.ready', auth: 'none' });
      cv._feed({ sid, type: 'usage.turn', inputTokens: 10, outputTokens: 10, fast: true });
      tick();
      assert.match(rapid().title, /^Rapid: on · Fable 5\.2/);
      assert.equal(rapid().getAttribute('aria-pressed'), 'true');
      // off: one press, no sheet
      rapid().click(); await settle();
      assert.equal(card(), null, 'switching off asked first');
      assert.deepEqual(asked('session.setFast').map((o) => o.on), [true, false]);
      // cooling down, refused for credits, a model without it
      cv._feed({ sid, type: 'fast.changed', asked: true, state: 'cooldown', why: null }); tick();
      assert.match(rapid().title, /cooling down/);
      cv._feed({ sid, type: 'fast.changed', asked: true, state: 'off', why: 'extra_usage_disabled' }); tick();
      assert.ok(rapid().classList.contains('unavail'));
      assert.match(rapid().title, /unavailable: usage credits are off/);
      cv._feed({ sid, type: 'fast.changed', asked: false, state: 'off', why: 'sdk_opt_in_required' });
      cv._feed({ sid, type: 'model.changed', model: 'sonnet' }); tick();
      assert.match(rapid().title, /^Rapid runs on Fable 5\.2, Opus 5\.5 and Opus 5; this conversation is on Sonnet 5\.5$/);
      rapid().click(); await settle();
      assert.equal(card(), null, 'a sheet for a model rapid does not run on');
      // usage credits off (get_usage): unavailable, and its sheet is the person's usage page and nothing else
      cv._feed({ sid, type: 'model.changed', model: 'opus' });
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: null, windows: [{ kind: 'five_hour', utilization: 0.4, resetsAt: Date.now() + 3600e3 }], credits: { on: false, why: 'out_of_credits', used: 0, cap: 40, currency: 'USD' } });
      tick();
      assert.match(rapid().title, /^Rapid: unavailable: usage credits are off/);
      const before = asked('session.setFast').length;
      rapid().click(); await settle();
      assert.match(card().querySelector('h3.consent-title').textContent, /^Rapid needs usage credits$/);
      assert.match(card().querySelector('p.consent-note').textContent, /y3k never turns them on or buys anything/);
      card().querySelector('button.consent-once').click(); await settle();
      assert.deepEqual(opened, ['https://claude.ai/settings/usage']);
      assert.equal(asked('session.setFast').length, before, 'the usage page switched rapid on');
      // ultracode: its sheet says what it spends; on as read back; off one press
      ultra().click(); await settle();
      const unote = card().querySelector('p.consent-note').textContent;
      assert.match(unote, /\(on this computer, 4 at a time\)/);
      assert.match(unote, /several times faster/);
      assert.match(unote, /keep going holds it off while it speaks for you/);
      card().querySelector('button.consent-once').click(); await settle(); tick();
      assert.deepEqual(asked('session.setUltracode').map((o) => o.on), [true]);
      cv._feed({ sid, type: 'ultracode.changed', on: true, requested: true, available: true }); tick();
      assert.ok(ultra().classList.contains('on'));
      assert.match(ultra().title, /^Ultracode: on/);
      ultra().click(); await settle();
      assert.equal(card(), null);
      assert.deepEqual(asked('session.setUltracode').map((o) => o.on), [true, false]);
      cv._feed({ sid, type: 'ultracode.changed', on: false, requested: false, available: false }); tick();
      assert.match(ultra().title, /not available with this model or plan/);
      // an older y3kode: shown, faint, saying what to update; another tool: hidden
      cv._hello({ version: '0.3.24' });
      cv._feed({ sid, type: 'model.changed', model: 'opus' }); tick();
      assert.match(rapid().title, /Update y3kode to 0\.3\.25/);
      assert.ok(rapid().classList.contains('unavail'));
      cv._feed({ sid: 'rp2', type: 'session.started', provider: 'codex', cwd: '/tmp/rp2', mode: 'ask' });
      $('textarea.cv-input')?.focus();
      cv._show('rp2'); tick(); await settle(); tick();
      assert.ok(rapid().hidden && ultra().hidden, 'rapid and ultracode for a tool that has neither');
      cv.close();
    } finally {
      globalThis.open = realOpen;
      if (hadStore) globalThis.localStorage = realStore; else delete globalThis.localStorage;
      delete window.y3kCode;
    }
  });

  await ok('the view: the meters say when each window resets, a full one as when it is back, the person\'s usage page one press away; a refusal is said once in the room with its reset and the page; the cost chip says billed once a rapid turn ran (slice 4)', async () => {
    bridge();
    try {
      const cv = await viewWith('limits', {});
      cv.open();
      await settle(10);
      cv._hello({ version: '0.3.25' });
      const sid = 'lm1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/lm1', mode: 'ask' });
      const soon = Date.now() + 2 * 3600e3, later = Date.now() + 50 * 3600e3;
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: null, windows: [{ kind: 'five_hour', utilization: 0.5, resetsAt: soon }, { kind: 'seven_day', utilization: 0.72, resetsAt: later },
        { kind: 'seven_day_model', label: 'Fable', utilization: 1, resetsAt: later }] });
      tick(); await settle(); tick();
      const { resetText } = await import('../src/code/render/meters.js');
      const resets = $$('div.mt-lim span.mt-reset').map((r) => r.textContent);
      assert.deepEqual(resets, [resetText(soon, { short: true }), resetText(later, { short: true })]);
      assert.equal($('span.mt-back').textContent, `Fable: back ${resetText(later)}`);
      const a = $('a.mt-usage');
      assert.deepEqual([a.href, a.target, a.rel], ['https://claude.ai/settings/usage', '_blank', 'noopener noreferrer']);
      assert.match(a.title, /y3k never turns credits on or buys anything/);
      // refused: one line in the room, its reset and the page; the turn's raw words are not said again
      cv._feed({ sid, type: 'turn.started' });
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: 'rejected', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: soon }], credits: { on: false, why: 'credits_required', required: true } });
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: 'rejected', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: soon }] });
      cv._feed({ sid, type: 'turn.ended', status: 'error', error: `You've hit your usage limit. It resets at ${new Date(soon).toISOString()}.` });
      tick();
      const lines = $$('div.cv-limitline');
      assert.equal(lines.length, 1, 'a refusal said twice');
      // (both full windows: the 5-hour one refused now, and Fable's own week, known from the reading before)
      const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // "back at 4:30 PM" today, "back Wed 12:12 AM" past midnight (two hours from now, run after ten at night)
      const at = (t) => (/^\d/.test(t) ? 'at ' : '') + esc(t);
      assert.match(lines[0].textContent, new RegExp(`^Your plan's limit is reached: the 5-hour limit is back ${at(resetText(soon))}; the Fable limit is back ${esc(resetText(later))}\\.? Nobody can reset it early, from here or anywhere\\. Usage credits carry work past it; they are off now`));
      assert.equal(lines[0].querySelector('a.cv-usagelink').href, 'https://claude.ai/settings/usage');
      assert.ok(!/You've hit your usage limit/.test($('div.cv-list').textContent), 'Claude Code\'s raw words said again');
      assert.match($('div.cv-list').textContent, /Not sent: your plan's limit is reached \(see above\)\./);
      assert.match($('span.mt-back').textContent, /^5-hour: back /, 'the full 5-hour window is not said as when it is back');
      // one model's own week refused, the plan's two open: that model's limit, not the whole plan's (24 Dec 2026, seen in an
      // installed kode), and the server's working name beside it (seven_day_overage_included) is not a third limit
      cv._feed({ sid, type: 'turn.started' });
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: null, windows: [{ kind: 'five_hour', utilization: 0.1, resetsAt: soon }, { kind: 'seven_day', utilization: 0.8, resetsAt: later }, { kind: 'seven_day_model', label: 'Fable', utilization: 1, resetsAt: later }] });
      cv._feed({ sid, type: 'usage.limits', provider: 'claude', status: 'rejected', windows: [{ kind: 'seven_day_overage_included', utilization: 1, resetsAt: later }] });
      cv._feed({ sid, type: 'turn.ended', status: 'error', error: "You've hit your Fable limit · resets 3pm (America/New_York). Switch to another model, or manage usage credits." });
      tick();
      const own = $$('div.cv-limitline').at(-1).textContent;
      assert.match(own, /^Fable's own limit is reached: the Fable limit is back /);
      assert.ok(!/overage/.test(own) && !/overage/.test($('span.mt-back').textContent), 'the server\'s working name is shown');
      assert.match($('div.cv-list').textContent, /Not sent: this model's limit is reached \(see above\)\./);
      // a rapid turn: the cost chip says billed
      cv._feed({ sid, type: 'session.ready', auth: 'none' });
      cv._feed({ sid, type: 'usage.cost', totalUsd: 0.31, apiEquivalent: true });
      tick();
      assert.match($('div.mt-cost').textContent, /covered$/);
      cv._feed({ sid, type: 'usage.turn', inputTokens: 1, outputTokens: 1, fast: true });
      tick();
      assert.match($('div.mt-cost').textContent, /· billed$/);
      assert.match($('div.mt-cost').title, /Rapid turns are billed to your usage credits \(1 so far/);
      cv.close();
    } finally {
      delete window.y3kCode;
    }
  });

  // FOLLOW UP (slice 5; Colin, 1 Dec 2026: "a follow up button instead of only interrupt would be nice")
  await ok('the view: while the coder works and the box has words, follow up sits beside stop and says them without stopping; the line is drawn waiting until the turn ends (slice 5)', async () => {
    const asked = bridge();
    try {
      const cv = await viewWith('follow', {});
      cv.open();
      await settle(10);
      const sid = 'fu1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/fu1', mode: 'ask' });
      cv._feed({ sid, type: 'session.state', state: 'idle' });
      tick(); await settle(); tick();
      const follow = () => $('button.cv-follow');
      const act = () => $('button.cv-send');
      assert.ok(follow() && follow().hidden, 'follow up while nothing runs');
      assert.equal(follow().querySelector('span.cv-g').dataset.pour, 'follow', 'follow up is not poured');
      cv._feed({ sid, type: 'turn.started' });
      cv._feed({ sid, type: 'session.state', state: 'running' });
      tick();
      assert.equal(act().dataset.kind, 'stop');
      assert.ok(follow().hidden, 'follow up with nothing in the box');
      const ta = $('textarea.cv-input');
      ta.value = 'and then add the tests';
      ta.dispatch('input');
      tick();
      assert.ok(!follow().hidden, 'no follow up beside stop with words in the box');
      assert.match(follow().title, /goes when its turn ends, without stopping it/);
      follow().click();
      await settle(); tick();
      assert.deepEqual(asked('session.send').map((o) => o.text), ['and then add the tests']);
      assert.equal(asked('session.interrupt').length, 0, 'following up stopped the coder');
      // the engine says it as the person's line, while the turn still runs: drawn waiting until that turn ends
      cv._feed({ sid, type: 'message.user', text: 'and then add the tests', images: 0 });
      tick();
      const bubble = () => [...$$('div.it.us')].find((u) => u.querySelector('div.us-text').textContent === 'and then add the tests');
      assert.ok(bubble().classList.contains('queued'));
      assert.match(bubble().textContent, /follows up: it goes when this turn ends/);
      cv._feed({ sid, type: 'turn.ended', status: 'success' });
      tick();
      assert.ok(!bubble().classList.contains('queued'), 'still waiting after its turn came');
      cv.close();
    } finally {
      delete window.y3kCode;
    }
  });

  // THEN COME BACK (2026-11-27). Colin signed Claude Code in, in a terminal, came back, and the folder screen went on
  // telling him to: "Check again" was below the fold. Coming back to the page is the signal now (lookAgain). And a
  // start turned away for the sign-in says the command that works, whatever the engine names (src/code/sign-in.js).
  // The engine here is one from before 0.3.24: it names `claude`, in its catalog and in its refusal; with a LAPSED
  // sign-in, `claude` opens an ordinary prompt and asks for nothing.
  const signInEngine = () => {
    const eng = { signedIn: false, streamFirst: true, sent: [], cv: null };
    eng.claude = () => ({ id: 'claude', label: 'Claude Code', vendor: 'Anthropic', ready: true, installed: true, auth: eng.signedIn ? 'ok' : 'signed-out', method: 'subscription', loginCommand: 'claude' });
    window.y3kCode = {
      cmd: async (o) => {
        eng.sent.push(o);
        if (o.cmd === 'engine.hello') return { ok: true, version: '0.3.23', providers: [eng.claude()], recent: [{ path: '/tmp/back', name: 'back', provider: 'claude', mode: 'ask' }] };
        if (o.cmd === 'provider.refresh') return { ok: true, providers: [eng.claude()] };
        if (o.cmd === 'workspace.open') return { ok: true, path: '/tmp/back', name: 'back', mode: 'ask' };
        if (o.cmd === 'session.start') {
          // as it refuses, the engine says so on its stream too (cannotGetIn); its answer may come first
          if (eng.streamFirst) eng.cv._feed({ type: 'provider.status', providers: [eng.claude()] });
          return { ok: false, code: 'signed-out', loginCommand: 'claude', error: 'Sign in to Claude Code first: run `claude` in a terminal, then come back.' };
        }
        return { ok: true };
      },
      onEvent: () => () => {}, since: async () => [],
    };
    eng.looks = () => eng.sent.filter((o) => o.cmd === 'provider.refresh').length;
    return eng;
  };
  // the page's listeners for being come back to: shown again (the document), brought to the front again (the window)
  const comeBack = () => {
    const vis = [], focus = [];
    const addDoc = document.addEventListener, addWin = window.addEventListener;
    document.addEventListener = (t, fn, c) => { if (t === 'visibilitychange') vis.push(fn); addDoc(t, fn, c); };
    window.addEventListener = (t, fn, c) => { if (t === 'focus') focus.push(fn); addWin.call(window, t, fn, c); };
    return {
      vis, focus,
      listened() { document.addEventListener = addDoc; window.addEventListener = addWin; },
      seen(v) { document.visibilityState = v; vis.forEach((f) => f()); },
      front() { focus.forEach((f) => f()); },
    };
  };
  const SIGN_IN_LINE = 'Sign in to Claude Code first: run `claude auth login` in a terminal, approve the page that opens in your browser, then come back.';

  await ok('the view: the folder screen looks again when it is come back to: still signed out, the step stays; signed in since, it goes by itself; nothing is asked while nothing waits, the room is shut, or the page is hidden (2026-11-27)', async () => {
    const eng = signInEngine();
    const back = comeBack();
    try {
      const cv = eng.cv = await viewWith('lookagain', { lookGapMs: 0, lookLaterMs: [] });
      back.listened();
      assert.equal(back.vis.length, 1, 'one listener for the page being seen again: the tab\'s mark, the turn\'s clock and the look');
      assert.equal(back.focus.length, 1, 'the window brought to the front again is not listened for');
      back.front();
      await settle();
      assert.equal(eng.looks(), 0, 'asked with the room shut');
      cv.open();
      await settle(10); tick();
      const gate = () => $('div.ob-gate');
      assert.ok(gate(), 'the folder screen does not put the sign-in first');
      assert.equal(gate().querySelector('code.cm')?.textContent, 'claude auth login', 'the step names what the engine named');
      assert.match(gate().textContent, /run claude auth login, approve the page that opens in your browser, then come back\./);
      assert.equal(eng.looks(), 0, 'asked before anyone went anywhere');
      // the person in the terminal (the page hidden): nothing; the page seen again: one look; still signed out
      back.seen('hidden');
      await settle();
      assert.equal(eng.looks(), 0, 'asked while the page is hidden');
      back.seen('visible');
      await settle(); tick();
      assert.equal(eng.looks(), 1, 'the page seen again did not ask y3kode to look');
      assert.ok(gate(), 'still signed out: the step stays');
      // signed in, in the terminal; the browser's window brought to the front again: the step goes by itself
      eng.signedIn = true;
      back.front();
      await settle(); tick();
      assert.equal(eng.looks(), 2, 'the window come back to did not ask');
      assert.equal(gate(), null, 'signed in, and the step stays until "Check again" is found');
      assert.match($('button.ob-continue')?.textContent || '', /^Continue in back · /, 'one button back to work');
      // nothing waits on its setup now: coming back asks nothing
      back.front(); back.seen('visible');
      await settle();
      assert.equal(eng.looks(), 2, 'asked with nothing waiting');
      cv.close();
      back.front();
      await settle();
      assert.equal(eng.looks(), 2);
    } finally {
      back.listened();
      delete document.visibilityState;
      delete window.y3kCode;
    }
  });

  await ok('the view: come back to once, it looks twice more a little later while the sign-in is still to do, and stops once nothing waits; a second return within the few seconds asks nothing and leaves the later look where it was (2026-11-27)', async () => {
    const eng = signInEngine();
    const back = comeBack();
    // the view's own clock and its later looks (by their delays, which nothing else uses), moved by hand
    const realSet = globalThis.setTimeout, realClear = globalThis.clearTimeout, realNow = Date.now;
    let clock = realNow();
    const due = [];
    globalThis.setTimeout = (fn, ms, ...a) => { if (ms !== 4321 && ms !== 8765) return realSet(fn, ms, ...a); const t = { fn, at: clock + ms, unref() {} }; due.push(t); return t; };
    globalThis.clearTimeout = (t) => { const i = due.indexOf(t); if (i >= 0) due.splice(i, 1); else realClear(t); };
    Date.now = () => clock;
    const pass = async (ms) => {
      clock += ms;
      for (const t of due.filter((x) => x.at <= clock)) { due.splice(due.indexOf(t), 1); t.fn(); await settle(); }
      tick();
    };
    try {
      const cv = eng.cv = await viewWith('lookslater', { lookGapMs: 3000, lookLaterMs: [4321, 8765] });
      back.listened();
      cv.open();
      await settle(10); tick();
      back.front();
      await settle();
      assert.equal(eng.looks(), 1);
      assert.equal(due.length, 1, 'no later look');
      // back again a second later (the terminal glanced at): nothing more, and the later look still due
      await pass(1000);
      back.front();
      await settle();
      assert.equal(eng.looks(), 1, 'asked twice within the few seconds');
      assert.equal(due.length, 1, 'a second return within the gap dropped the later look');
      await pass(3321);
      assert.equal(eng.looks(), 2, 'the first later look');
      await pass(8765);
      assert.equal(eng.looks(), 3, 'the second later look');
      assert.equal(due.length, 0, 'it goes on looking for good');
      assert.ok($('div.ob-gate'), 'still signed out');
      // come back to again, a while later; signed in before the next look: it is the last
      await pass(5000);
      back.front();
      await settle();
      assert.equal(eng.looks(), 4);
      eng.signedIn = true;
      await pass(4321);
      assert.equal(eng.looks(), 5);
      assert.equal(due.length, 0, 'it looked on with nothing waiting');
      assert.equal($('div.ob-gate'), null);
      cv.close();
    } finally {
      globalThis.setTimeout = realSet; globalThis.clearTimeout = realClear; Date.now = realNow;
      back.listened();
      delete window.y3kCode;
    }
  });

  await ok('the view: a start turned away for the sign-in says the command that works, whatever the engine names; the refusal goes with the step once the tool is ready, and not before it has been seen waiting (2026-11-27)', async () => {
    const eng = signInEngine();
    eng.signedIn = true;   // the look says signed in, as it did on the morning of 27 Nov...
    const back = comeBack();
    try {
      const cv = eng.cv = await viewWith('refusedsignin', { lookGapMs: 0, lookLaterMs: [] });
      back.listened();
      cv.open();
      await settle(10); tick();
      const err = () => $('div.cv-note.err')?.textContent ?? null;
      // ...and the sign-in had lapsed: Continue is pressed, and the engine turns the start away in its own words
      eng.signedIn = false;
      $('button.ob-continue').click();
      await settle(10); tick();
      assert.ok(eng.sent.some((o) => o.cmd === 'session.start'), 'no start was asked for');
      assert.equal(err(), SIGN_IN_LINE, 'the engine\'s own words, which send a lapsed sign-in to an ordinary prompt');
      assert.ok($('div.ob-gate'), 'and the step itself, with the command to copy');
      // signed in since, and the page come back to: the step and the refusal over it go together
      eng.signedIn = true;
      back.front();
      await settle(); tick();
      assert.equal($('div.ob-gate'), null);
      assert.equal(err(), null, 'the refusal stayed over a tool that is ready');
      // THE ANSWER BEFORE THE STREAM'S WORD: the list of tools held here is older than the refusal, and said ready.
      // The refusal stays until the tool has been seen waiting on its sign-in, then seen ready.
      eng.signedIn = false; eng.streamFirst = false;
      $('button.ob-continue').click();
      await settle(10); tick();
      assert.equal(err(), SIGN_IN_LINE, 'the refusal went as it was drawn, under a list of tools older than it');
      cv._feed({ type: 'provider.status', providers: [eng.claude()] });
      await settle(); tick();
      assert.equal(err(), SIGN_IN_LINE);
      assert.ok($('div.ob-gate'));
      eng.signedIn = true;
      back.seen('visible');
      await settle(); tick();
      assert.equal(err(), null);
      assert.equal($('div.ob-gate'), null);
      cv.close();
    } finally {
      back.listened();
      delete document.visibilityState;
      delete window.y3kCode;
    }
  });

  // uuids as Claude Code's transcript has them
  const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const userTexts = () => [...$$('div.it.us')].map((u) => u.querySelector('div.us-text').textContent);

  await ok('the view: going back to before a message — ↶ on it, a question first, then the coder goes on from there and the words come back to the box (2026-10-07)', async () => {
    const asked = bridge();
    const cv = await viewWith('goback', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const plain = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      if (o.cmd !== 'session.rewind') return plain(o);
      await plain(o);
      // as the engine does: the new session is announced before the answer
      cv._feed({ sid: 'gb2', type: 'session.started', provider: 'claude', cwd: '/tmp/gb', mode: 'ask', prior: o.sid, priorCut: o.cut });
      return { ok: true, sid: 'gb2' };
    };
    const sid = 'gb1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/gb', mode: 'ask', model: 'claude-fable-5-1[1m]' });
    cv._feed({ sid, type: 'message.user', text: 'first ask' });
    cv._feed({ sid, type: 'message.anchor', uuid: U(1), after: null });
    cv._feed({ sid, type: 'message.block', id: 'a1', block: 0, kind: 'text', text: 'First answer.' });
    cv._feed({ sid, type: 'turn.ended', status: 'success', lastUuid: U(2) });
    // two sent before the first was echoed (a queued message): anchored in order
    cv._feed({ sid, type: 'message.user', text: 'second ask' });
    cv._feed({ sid, type: 'message.user', text: 'third ask' });
    cv._feed({ sid, type: 'message.anchor', uuid: U(3), after: U(2) });
    cv._feed({ sid, type: 'message.anchor', uuid: U(4), after: U(3) });
    cv._feed({ sid, type: 'message.block', id: 'a2', block: 0, kind: 'text', text: 'Second answer.' });
    cv._feed({ sid, type: 'turn.ended', status: 'success', lastUuid: U(5) });
    cv.open();
    await settle();
    tick();
    const users = cv._state.sessions.get(sid).items.filter((x) => x.kind === 'user');
    assert.deepEqual(users.map((x) => x.after), [null, U(2), U(3)], 'each message stands where it was sent');
    const bubbles = [...$$('div.it.us')];
    assert.equal(bubbles.length, 3);
    assert.ok(bubbles.every((b) => b.querySelector('button.us-back')), '↶ on every message the conversation has a place for');
    // asked first; Cancel goes nowhere
    bubbles[1].querySelector('button.us-back').click();
    await settle();
    assert.equal($('h3.cv-dlg-title')?.textContent, 'Go back to before this message?');
    assert.match($('p.cv-dlg-text').textContent, /not changed back/, 'it says the files stay as they are');
    $('button.cv-dlg-no').click();
    await settle();
    assert.equal(asked('session.rewind').length, 0);
    // Go back
    bubbles[1].querySelector('button.us-back').click();
    await settle();
    $('button.cv-dlg-yes').click();
    await settle();
    tick();
    assert.deepEqual(asked('session.rewind').map((o) => [o.sid, o.at, o.cut, o.model]), [['gb1', U(2), 1, 'claude-fable-5-1[1m]']], 'cut where the second message stood');
    assert.equal($('textarea.cv-input').value, 'second ask', 'the words come back to the box, to change');
    await settle();
    tick();
    assert.deepEqual(userTexts(), ['first ask'], 'the conversation up to it, and nothing after');
    assert.ok($('div.cv-priorline')?.textContent.includes('Gone back to here'), 'and a line where the new one goes on');
    assert.ok([...$$('div.it.as')].some((a) => /First answer/.test(a.textContent)));
    assert.ok(![...$$('div.it.as')].some((a) => /Second answer/.test(a.textContent)));
    // the old one, let go by the engine, ends; the one gone back to stays on screen
    cv._feed({ sid, type: 'session.ended', reason: 'stopped' });
    tick();
    assert.equal(cv._state.sessions.get(sid).state, 'ended');
    assert.equal(cv._state.active, 'gb2');
    // a new message there is anchored past what came from before
    cv._feed({ sid: 'gb2', type: 'message.user', text: 'second ask, better' });
    cv._feed({ sid: 'gb2', type: 'message.anchor', uuid: U(6), after: U(2) });
    const mine = cv._state.sessions.get('gb2').items.filter((x) => x.kind === 'user');
    assert.deepEqual(mine.map((x) => x.after), [null, U(2)], 'the message from before keeps its own place');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: Esc Esc with nothing typed lists your messages to go back to; Esc closes it and stops nothing', async () => {
    const asked = bridge();
    const cv = await viewWith('escesc', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const sid = 'ee1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/ee', mode: 'ask' });
    for (const [k, text] of [[1, 'make the orb blue'], [2, 'now make it\nbreathe']]) {
      cv._feed({ sid, type: 'message.user', text });
      cv._feed({ sid, type: 'message.anchor', uuid: U(10 + k), after: k === 1 ? null : U(20 + k) });
      cv._feed({ sid, type: 'turn.ended', status: 'success' });
    }
    cv.open();
    await settle();
    cv._feed({ sid, type: 'session.state', state: 'idle' });   // (the stand-in engine's hello holds no live sessions)
    tick();
    const ta = $('textarea.cv-input');
    ta.value = 'half typed';
    press(ta, 'Escape'); press(ta, 'Escape');
    assert.ok(!$('div.cv-slash')?.parentNode, 'not with words in the box');
    ta.value = '';
    press(ta, 'Escape'); press(ta, 'Escape');
    const menu = $('div.cv-slash');
    assert.ok(menu?.parentNode && menu.classList.contains('cv-back'), 'the list opens');
    assert.deepEqual(menu.childNodes.map((r) => r.querySelector('span.cv-slashname').textContent), ['make the orb blue', 'now make it'], 'each by its first line');
    assert.deepEqual(menu.childNodes.map((r) => r.querySelector('span.cv-slashdesc').textContent), ['2 messages ago', 'your last message']);
    assert.equal(menu.childNodes.findIndex((r) => r.classList.contains('on')), 1, 'the newest lit');
    press(ta, 'ArrowUp');
    press(ta, 'Enter');
    await settle();
    assert.equal($('h3.cv-dlg-title')?.textContent, 'Go back to before this message?', 'Return asks first');
    $('button.cv-dlg-no').click();
    await settle();
    press(ta, 'Escape'); press(ta, 'Escape');
    assert.ok($('div.cv-slash')?.parentNode);
    press(ta, 'Escape');
    assert.ok(!$('div.cv-slash')?.parentNode, 'Esc closes it');
    assert.equal(asked('session.interrupt').length + asked('session.rewind').length, 0, 'and nothing was stopped or gone back');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: "Continue it" opens on the conversation so far, not an empty page; one read from disk never becomes a tab (2026-10-07)', async () => {
    const asked = bridge();
    const cv = await viewWith('continued', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
    const plain = window.y3kCode.cmd;
    const old = [
      { sid: 'dk1', type: 'session.started', provider: 'claude', cwd: '/tmp/ct', mode: 'ask' },
      { sid: 'dk1', type: 'message.user', text: 'from the file, one' },
      { sid: 'dk1', type: 'message.anchor', uuid: U(31), after: null },
      { sid: 'dk1', type: 'message.block', id: 'f1', block: 0, kind: 'text', text: 'Answer one, from the file.' },
      { sid: 'dk1', type: 'message.user', text: 'from the file, two' },
      { sid: 'dk1', type: 'message.anchor', uuid: U(32), after: U(31) },
    ];
    window.y3kCode.cmd = async (o) => {
      if (o.cmd === 'session.resume') { await plain(o); cv._feed({ sid: 'ct2', type: 'session.started', provider: 'claude', cwd: '/tmp/ct', mode: 'ask', prior: o.sid, priorCut: null }); return { ok: true, sid: 'ct2' }; }
      if (o.cmd === 'session.load' && o.sid === 'dk1') { await plain(o); return { ok: true, sid: 'dk1', meta: null, live: false, events: old }; }
      return plain(o);
    };
    cv._feed({ sid: 'ct1', type: 'session.started', provider: 'claude', cwd: '/tmp/ct', mode: 'ask', providerSessionId: U(40) });
    cv._feed({ sid: 'ct1', type: 'message.user', text: 'what we said before' });
    cv._feed({ sid: 'ct1', type: 'message.block', id: 'c1', block: 0, kind: 'text', text: 'The answer before.' });
    cv._feed({ sid: 'ct1', type: 'turn.ended', status: 'success' });
    cv._feed({ sid: 'ct1', type: 'session.ended', reason: 'stopped' });
    cv.open();
    await settle();
    tick();
    $('button.cv-link').click();   // Continue it
    await settle();
    tick();
    assert.deepEqual(asked('session.resume').map((o) => o.sid), ['ct1']);
    assert.deepEqual(userTexts(), ['what we said before'], 'the conversation so far, above');
    assert.ok($('div.cv-priorline')?.textContent.includes('Continued here'));
    assert.equal($('textarea.cv-input').value, '', 'nothing put in the box');
    // a session whose earlier one the page does not hold: read on the side
    cv._feed({ sid: 'dk2', type: 'session.started', provider: 'claude', cwd: '/tmp/ct', mode: 'ask', prior: 'dk1', priorCut: 1 });
    tick();
    cv._show('dk2');
    tick();
    await settle();
    tick();
    assert.deepEqual(asked('session.load').map((o) => o.sid), ['dk1'], 'its file is read');
    assert.deepEqual(userTexts(), ['from the file, one'], 'up to the message it went back to');
    assert.ok(!cv._state.sessions.has('dk1'), 'and it is not a session of the page\'s');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: what is said aloud is the prose — code, paths, links and markdown taken out, a long reply cut at a sentence', async () => {
    const { spokenProse } = await import('../src/code/code-view.js');
    assert.equal(spokenProse('## Done\n\nI changed `a.js` and [the docs](https://x.y/z).\n\n- Tests pass'), 'Done. I changed and the docs. Tests pass.',
      'a heading and a list item are sentences; a link is its words; inline code is not said');
    const long = spokenProse('This is a sentence that goes on. '.repeat(40));
    assert.ok(long.length < 700 && /The rest is on screen\.$/.test(long), 'a long reply is cut and says so');
    assert.ok(/on\. The rest/.test(long), 'at a sentence');
    assert.equal(spokenProse('```\nonly code\n```'), '', 'nothing to say when it is all code');
  });

  await ok('the view: the context panel is one element while open, redrawn only when what it shows changes, the keyboard kept in it', async () => {
    const asked = bridge();
    const realNow = Date.now;
    Date.now = () => Date.parse('2026-10-01T10:00:30Z');   // one minute throughout: "Resets in" is part of what it shows
    try {
      const cv = await viewWith('panel', {});
      const sid = 'p1';
      const parts = (used) => [{ name: 'Messages', tokens: used, kind: 'used' }, { name: 'Free space', tokens: 200000 - used, kind: 'free' }];
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/p1', mode: 'ask' });
      cv._feed({ sid, type: 'usage.context', used: 30000, limit: 200000, breakdown: parts(30000) });
      cv._feed({ sid, type: 'permission.request', requestId: 'pr1', tool: 'Bash', kind: 'bash', title: 'ls', input: { command: 'ls' }, preview: { command: 'ls' }, risk: 'run' });
      cv.open();
      await settle();
      tick();
      // Enter on the ring opens the panel, and answers nothing else; the keyboard goes into it
      const ring = $('div.mt-ctx');
      ring.focus();
      press(ring, 'Enter');
      $('div.cv-meters').dispatch('keydown', { key: 'Enter', target: ring });
      await settle();
      assert.equal(asked('permission.answer').length, 0, 'Enter on the ring allowed the waiting card');
      const el = $('div.cx-panel');
      assert.ok(el, 'open');
      assert.equal(ring.getAttribute('aria-expanded'), 'true');
      assert.equal(document.activeElement, el.querySelector('button.cx-head'), 'focus went into it');
      // what it does not show changes nothing in it
      const head = el.querySelector('button.cx-head');
      for (const e of [{ type: 'todo.update', items: [{ content: 'a', status: 'in_progress', activeForm: 'doing a' }] }, { type: 'git.status', branch: 'main', files: [] }, { type: 'usage.cost', totalUsd: 0.2 }, { type: 'files.changed', paths: ['a.js'] }]) {
        cv._feed({ sid, ...e });
        tick();
      }
      assert.equal($('div.cx-panel'), el, 'the same panel');
      assert.equal(el.querySelector('button.cx-head'), head, 'nothing in it drawn again');
      assert.equal(document.activeElement, head);
      // new numbers go into the same element, and the keyboard stays on its control
      el.querySelector('button.cx-more').focus();
      cv._feed({ sid, type: 'usage.context', used: 90000, limit: 200000, breakdown: parts(90000) });
      tick();
      assert.equal($('div.cx-panel'), el);
      assert.match(el.textContent, /90k \/ 200k \(45%\)/);
      assert.equal(document.activeElement, el.querySelector('button.cx-more'), 'focus kept on "See detailed breakdown"');
      el.querySelector('button.cx-more').click();
      assert.equal($('div.cx-panel'), el);
      assert.ok(el.querySelector('div.cx-parts'), 'the breakdown, in the same panel');
      assert.equal(document.activeElement, el.querySelector('button.cx-more'));
      // Claude Code's end-of-turn reading has no count: what was shown stays
      cv._feed({ sid, type: 'usage.context', used: null, limit: 200000, percent: null, source: 'modelUsage' });
      tick();
      assert.match(el.textContent, /90k \/ 200k \(45%\)/);
      assert.equal(ring.querySelector('span.mt-num').textContent, '45%');
      // on the panel itself (a click on its glass), the keyboard is left there
      el.focus();
      cv._feed({ sid, type: 'usage.context', used: 92000, limit: 200000, breakdown: parts(92000) });
      tick();
      assert.match(el.textContent, /92k \/ 200k \(46%\)/);
      assert.equal(document.activeElement, el, 'not moved to its head');
      // the room (y3kode 0.3.28): drawn once the engine says it has one; a choice goes to the engine
      assert.equal(el.querySelector('div.cx-room'), null, 'an engine that has said nothing of it');
      cv._feed({ type: 'compact.changed', window: 200000, own: null, choices: [150000, 200000, 300000, 500000], default: 200000 });
      tick();
      const opt = Array.from(el.querySelectorAll('button.cx-roomopt')).find((b) => b.textContent === '300k');
      assert.ok(opt, 'the room is drawn in the panel that is open');
      opt.click();
      await settle();
      assert.deepEqual(asked('compact.set').map((o) => o.window), [300000]);
      // the keyboard stays on the room option through the redraw its own choice causes: it was taken for the Compact
      // button, and the keyboard put there, one Enter from compacting (a reader, 9 Dec 2026)
      const opt2 = Array.from(el.querySelectorAll('button.cx-roomopt')).find((b) => b.textContent === '500k');
      opt2.focus();
      cv._feed({ type: 'compact.changed', window: 500000, own: null, choices: [150000, 200000, 300000, 500000], default: 200000 });
      tick();
      assert.equal(document.activeElement.textContent, '500k', 'the keyboard left the option that was chosen');
      assert.equal(document.activeElement.getAttribute('aria-pressed'), 'true', 'and it shows as chosen');
      assert.equal(asked('session.send').length, 0);
      // staying awake while there is work (y3kode 0.3.52): drawn once the engine says it can; under the switch, what
      // holds at this moment; a press goes to the engine; one that cannot is offered no switch
      assert.equal(el.querySelector('div.cx-awake'), null, 'an engine that has said nothing of it');
      cv._feed({ type: 'awake.changed', able: true, on: true, held: 'wait', why: 'keep', plugged: false });
      tick();
      const awakeRow = () => el.querySelector('div.cx-awake');
      assert.match(awakeRow().textContent, /^Stays awake while there is workonoffOn battery it stays awake only while a turn is running\. Plugged in, it stays awake for work that waits too\. The screen still sleeps, and a closed lid still puts the computer to sleep\.$/);
      assert.deepEqual(Array.from(awakeRow().querySelectorAll('button.cx-roomopt')).map((b) => [b.textContent, b.getAttribute('aria-pressed')]), [['on', 'true'], ['off', 'false']]);
      cv._feed({ type: 'awake.changed', able: true, on: true, held: 'work', why: 'turn', plugged: true });
      tick();
      assert.match(awakeRow().textContent, /Awake now: a turn is running\./);
      Array.from(awakeRow().querySelectorAll('button.cx-roomopt')).find((b) => b.textContent === 'on').click();
      await settle();
      assert.equal(asked('awake.set').length, 0, 'the one already chosen asks nothing');
      Array.from(awakeRow().querySelectorAll('button.cx-roomopt')).find((b) => b.textContent === 'off').click();
      await settle();
      assert.deepEqual(asked('awake.set').map((o) => o.on), [false]);
      cv._feed({ type: 'awake.changed', able: true, on: false, held: null, why: null, plugged: null });
      tick();
      assert.match(awakeRow().textContent, /Off: this computer goes to sleep when it is idle, and the work stops with it\./);
      assert.equal(awakeRow().querySelector('button.cx-roomopt.on').textContent, 'off');
      cv._feed({ type: 'awake.changed', able: true, on: true, held: null, why: null, plugged: null });
      tick();
      assert.match(awakeRow().textContent, /Nothing to stay awake for right now\./);
      cv._feed({ type: 'awake.changed', able: false, on: true, held: null });
      tick();
      assert.equal(awakeRow(), null, 'an engine that cannot hold it awake offers no switch');
      // lighter helpers (2026-12-10): drawn once the engine says them; Claude Code decides until the person chooses
      assert.equal(el.querySelector('div.cx-helpers'), null, 'an engine that has said nothing of them');
      cv._feed({ type: 'helpers.changed', model: null, own: null, choices: ['sonnet', 'haiku', 'opus', 'inherit'] });
      tick();
      const hrow = el.querySelector('div.cx-helpers');
      assert.ok(hrow, 'the helpers\' row is drawn under the room');
      assert.deepEqual(Array.from(hrow.querySelectorAll('button.cx-roomopt')).map((b) => [b.textContent, b.getAttribute('aria-pressed')]),
        [['Claude Code decides', 'true'], ['Sonnet', 'false'], ['Haiku', 'false'], ['Opus', 'false'], ['the coder\'s model', 'false']]);
      Array.from(hrow.querySelectorAll('button.cx-roomopt')).find((b) => b.textContent === 'Sonnet').click();
      await settle();
      assert.deepEqual(asked('helpers.set').map((o) => o.model), ['sonnet']);
      cv._feed({ type: 'helpers.changed', model: 'sonnet', own: null, choices: ['sonnet', 'haiku', 'opus', 'inherit'] });
      tick();
      Array.from(el.querySelectorAll('div.cx-helpers button.cx-roomopt')).find((b) => b.textContent === 'Claude Code decides').click();
      await settle();
      assert.ok(!('model' in asked('helpers.set').at(-1)), 'back to Claude Code: no model sent');
      // set outside y3k: said, and nothing to press
      cv._feed({ type: 'helpers.changed', model: null, own: 'haiku', choices: ['sonnet', 'haiku', 'opus', 'inherit'] });
      tick();
      assert.match(el.querySelector('div.cx-helpers').textContent, /set outside y3k: haiku/);
      assert.ok(Array.from(el.querySelectorAll('div.cx-helpers button.cx-roomopt')).every((b) => b.disabled));
      assert.equal(asked('session.send').length, 0);
      el.focus();
      // Escape closes it, and the keyboard goes back to the ring
      press(document.activeElement, 'Escape');
      assert.equal($('div.cx-panel'), null);
      assert.equal(ring.getAttribute('aria-expanded'), 'false');
      assert.equal(document.activeElement, ring);
      assert.equal(asked('permission.answer').length, 0, 'Escape there closed only the panel');
      // "Compact session" says what to keep, as the page does when it asks by itself (it went bare until 24 Dec 2026)
      press(ring, 'Enter');
      $('div.cv-meters').dispatch('keydown', { key: 'Enter', target: ring });
      Array.from($('div.cx-panel').querySelectorAll('button.cx-btn')).find((b) => b.textContent === 'Compact session').click();
      await settle();
      assert.deepEqual(asked('session.send').map((o) => o.text.slice(0, 40)), ['/compact Keep what matters to continuing']);
      cv.close();
    } finally {
      Date.now = realNow;
      delete window.y3kCode;
    }
  });

  await ok('the view: a reply with nothing in it is not drawn; the model nobody chose is said before the first line (0.3.56)', async () => {
    bridge();
    const cv = await viewWith('quiet', {});
    const sid = 'qt1';
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/qt1', mode: 'ask' });
    cv.open();
    await settle();
    cv._feed({ sid, type: 'model.is', model: 'claude-fable-5-2' });
    tick();
    assert.match($('.cv-who .cv-whoname').textContent, /Fable 5\.2/);
    cv._feed({ sid, type: 'model.changed', model: 'claude-opus-5-5' });
    cv._feed({ sid, type: 'model.is', model: 'claude-fable-5-2' });
    tick();
    assert.match($('.cv-who .cv-whoname').textContent, /Opus 5\.5/, 'one chosen stands');
    const t = Date.now();
    cv._feed({ sid, type: 'message.start', id: 'm1', role: 'assistant', model: 'claude-fable-5-2', t });
    cv._feed({ sid, type: 'message.block', id: 'm1', i: 0, kind: 'thinking', text: '', t });
    tick();
    const el = $('div.cv-list div.it.as');
    assert.ok(el, 'the reply is there'); assert.equal(el.hidden, true, 'an empty bubble with a time in it');
    cv._feed({ sid, type: 'message.block', id: 'm1', i: 1, kind: 'text', text: 'Here it is.', t });
    tick();
    assert.equal($('div.cv-list div.it.as').hidden, false); assert.match($('div.cv-list div.it.as').textContent, /Here it is\./);
    assert.match(read('styles.css'), /\.it\.as\[hidden\] \{ display: none; \}/);
    cv.close();
  });

  await ok('the view: a command the turn itself waits on is said on its card and in the working line, and not a third time beside them (0.3.56)', async () => {
    bridge();
    const cv = await viewWith('beside', {});
    const sid = 'bs1', T = Date.now();
    cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/bs1', mode: 'ask' });
    cv.open();
    await settle();
    cv._feed({ sid, type: 'turn.started', turnId: 1 });
    cv._feed({ sid, type: 'session.state', state: 'running' });
    cv._feed({ sid, type: 'tool.call', callId: 'tf', name: 'Bash', kind: 'bash', title: 'npm test', input: { command: 'npm test' }, t: T });
    cv._feed({ sid, type: 'subagent.started', taskId: 'tf', callId: 'tf', description: 'npm test', kind: 'shell', background: false, t: T });
    await settle(); tick();
    assert.equal($('div.cv-agents'), null, 'a command in the turn was listed beside it');
    // sent to the background, it is: the turn goes on without it
    cv._feed({ sid, type: 'tool.result', callId: 'tf', status: 'running', background: true, output: null, t: T });
    tick();
    assert.equal($('div.cv-agents .ag-count').textContent, '1 shell running');
    cv.close();
  });

  // Colin, 2026-10-21: "make sure that there is a way to display to the user
  // how many subagents are running, progress, etc -- everything that would be
  // shown in claude code"
  await ok('the view: the tasks at work are counted, each with its type, what it is doing and how far it has come; one sent off says when it is done', async () => {
    bridge();
    const realNow = Date.now;
    const T = Date.parse('2026-10-21T10:00:00Z');
    Date.now = () => T + 72500;
    try {
      const cv = await viewWith('tasks', {});
      const sid = 'ag1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/ag1', mode: 'ask' });
      cv.open();
      await settle();
      cv._feed({ sid, type: 'session.state', state: 'idle' });   // (the stand-in engine's hello ended it)
      cv._feed({ sid, type: 'tool.call', callId: 'ta', name: 'Agent', kind: 'task', title: 'Count the tests', input: { description: 'Count the tests', prompt: 'count' }, t: T });
      cv._feed({ sid, type: 'subagent.started', taskId: 'ta', callId: 'ta', description: 'Count the tests', agentType: 'general-purpose', kind: 'agent', background: true, t: T });
      cv._feed({ sid, type: 'tool.result', callId: 'ta', status: 'running', background: true, output: null, t: T + 100 });
      cv._feed({ sid, type: 'subagent.progress', taskId: 'ta', text: 'Finding test/*.mjs', tool: 'Glob', tokens: 12722, tools: 1, ms: 1485 });
      cv._feed({ sid, type: 'tool.call', callId: 'tb', name: 'Bash', kind: 'bash', title: 'sleep 9', input: { command: 'sleep 9', run_in_background: true }, t: T + 60000 });
      cv._feed({ sid, type: 'subagent.started', taskId: 'tb', callId: 'tb', description: 'sleep 9', kind: 'shell', background: true, t: T + 60000 });
      await settle();
      tick();
      assert.equal($('div.cv-agents .ag-count').textContent, '1 agent · 1 shell running');
      const rows = $$('div.cv-agents button.ag-row');
      assert.equal(rows.length, 2);
      assert.deepEqual(['.ag-desc', '.ag-chip', '.ag-now', '.ag-stats'].map((q) => rows[0].querySelector(q).textContent),
        ['Count the tests', 'general-purpose', 'Finding test/*.mjs', '1 tool use · 12.7k tokens · 1m 12s']);
      assert.deepEqual(['.ag-chip', '.ag-stats'].map((q) => rows[1].querySelector(q).textContent), ['shell', '12s']);
      // its card says the same in its head, open or folded, and is still running
      const card = $('div.cv-list div.it.tl.tk-task');
      assert.ok(card.classList.contains('st-running'), 'its launch did not end it');
      assert.equal(card.querySelector('.tl-sum').textContent, 'in the background · 1 tool use · 12.7k tokens · 1m 12s');
      // done: the strip counts one fewer, and a line says so where the conversation is
      cv._feed({ sid, type: 'subagent.ended', taskId: 'ta', status: 'completed', summary: 'There are 2 test files.', tokens: 14123, tools: 1, ms: 10464, t: T + 72600 });
      cv._feed({ sid, type: 'tool.result', callId: 'ta', status: 'ok', output: { text: 'There are 2 test files.' }, t: T + 72600 });
      tick();
      assert.equal($('div.cv-agents .ag-count').textContent, '1 shell running');
      const line = $('div.cv-list div.cv-taskdone');
      assert.ok(line, 'a line where the conversation is');
      assert.ok(line.classList.contains('st-ok'));
      assert.match(line.textContent, /^Count the tests finished\s*general-purpose\s*1 tool use · 14\.1k tokens · 10\.5s\s*\d{1,2}:\d{2} [ap]m$/, 'and when');
      cv._feed({ sid, type: 'subagent.ended', taskId: 'tb', status: 'killed', summary: 'stopped', t: T + 73000 });
      tick();
      assert.equal($('div.cv-agents'), null, 'nothing running: no strip');
      assert.ok($$('div.cv-list div.cv-taskdone')[1].classList.contains('st-stopped'));
      cv.close();
    } finally {
      Date.now = realNow;
      delete window.y3kCode;
    }
  });

  // A companion (y3k-code on 127.0.0.1) this browser is paired with, whose
  // event stream and answers are in the test's hands: `send` writes to the
  // open stream, `end` drops it, and each command waits in `cmds` for `answer`
  // (or is answered at once by `auto`, by its name).
  const companionEngine = () => {
    const enc = new TextEncoder();
    const eng = { cmds: [], stream: null, streams: 0, auto: {} };
    globalThis.localStorage = { getItem: (k) => (k === 'y3k-code:pair' ? JSON.stringify({ port: 47821, token: 'tok' }) : null), setItem() {}, removeItem() {} };
    globalThis.fetch = async (url, o = {}) => {
      if (url.startsWith('http://127.0.0.1:47821/v1/events')) {
        eng.streams += 1;
        return new Response(new ReadableStream({ start(c) { eng.stream = c; } }), { status: 200 });
      }
      if (url === 'http://127.0.0.1:47821/v1/cmd') {
        const c = JSON.parse(o.body);
        return new Promise((resolve) => {
          c.answer = (j) => resolve(new Response(JSON.stringify(j), { status: 200 }));
          if (eng.auto[c.cmd]) c.answer(eng.auto[c.cmd](c)); else eng.cmds.push(c);
        });
      }
      throw new TypeError('Failed to fetch');
    };
    eng.send = (data, ev) => eng.stream.enqueue(enc.encode(`${ev ? `event: ${ev}\n` : ''}data: ${JSON.stringify(data)}\n\n`));
    eng.end = () => eng.stream.close();
    eng.waiting = (name) => eng.cmds.filter((c) => c.cmd === name);
    return eng;
  };
  const until = async (pred, ms = 3000) => {
    for (const t = Date.now(); !pred() && Date.now() - t < ms;) await new Promise((r) => setTimeout(r, 2));
    assert.ok(pred(), 'timed out');
  };
  const offline = () => { delete globalThis.localStorage; delete globalThis.fetch; };
  const realFetch = globalThis.fetch;
  const sid = 'a1b2c3d4e5f60718';
  const EPOCH = 'e1';
  // what the engine's file has for the session: its start, a request, a
  // reply, and an edit waiting on the person
  const onDisk = [
    { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', seq: 101 },
    { type: 'turn.started', seq: 102 },
    { type: 'message.user', text: 'change world to y3k', seq: 103 },
    { type: 'message.start', id: 'm1', seq: 104 },
    { type: 'message.block', id: 'm1', block: 0, kind: 'text', text: 'Looking at hello.txt first.', seq: 106 },
    { type: 'message.end', id: 'm1', seq: 107 },
    { type: 'tool.call', callId: 'c1', name: 'Edit', kind: 'edit', title: 'hello.txt', input: { file_path: 'hello.txt' }, seq: 108 },
    { type: 'permission.request', requestId: 'r1', callId: 'c1', tool: 'Edit', kind: 'edit', title: 'hello.txt', input: { file_path: 'hello.txt' }, preview: {}, risk: 'write', seq: 109 },
  ].map((e) => ({ sid, ...e }));
  const live = (e) => ({ v: 1, epoch: EPOCH, sid, t: Date.now(), ...e });
  const count = (s, kind) => s.items.filter((i) => i.kind === kind).length;

  await ok('the view: a page loaded while the engine\'s ring has rolled shows a live session once, and a later gap adds only what it missed, keeping what only the page had', async () => {
    const eng = companionEngine();
    const disk = onDisk.slice();
    // and a second session, in the other tab: a Gemini CLI one
    const sid2 = 'f0e1d2c3b4a59687';
    const disk2 = [
      { type: 'session.started', provider: 'gemini', cwd: '/tmp/live2', mode: 'ask', seq: 90 },
      { type: 'message.user', text: 'look around', seq: 91 },
    ].map((e) => ({ sid: sid2, ...e }));
    const running = [{ sid: sid2, state: 'idle' }, { sid, state: 'waiting' }];
    const files = { [sid]: () => disk.slice(), [sid2]: () => disk2.slice() };
    eng.auto['engine.hello'] = () => ({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: running.slice() });
    eng.auto['session.load'] = (c) => ({ ok: true, sid: c.sid, live: true, meta: null, events: files[c.sid]() });
    const asks = [];
    try {
      const cv = await viewWith('reset-a', { link: { voice: () => new Promise((resolve) => asks.push(resolve)), companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      await until(() => eng.stream);
      // a fresh load with a rolled ring: 'connected', and at once a reset
      eng.send({ epoch: EPOCH, seq: 120 }, 'reset');
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length && !eng.cmds.length);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.deepEqual(['user', 'permission'].map((k) => count(s, k)), [1, 1], 'each card once');
      assert.equal(count(s, 'assistant'), 1);
      assert.equal(s.waiting, 1);
      assert.equal(s.cwd, '/tmp/live1');
      assert.equal($$('div.cv-list > div.it.us').length, 1, 'drawn once');
      assert.equal($$('div.cv-list div.it.pm').length, 1);
      // answered on the computer: nothing is left waiting
      eng.send(live({ type: 'permission.resolved', requestId: 'r1', decision: 'allow', seq: 121 }));
      await until(() => s.waiting === 0);
      assert.equal(cv.needsYou(), false);
      // a reply, said over in the presence's voice; and the other tab read
      eng.send(live({ type: 'message.start', id: 'm3', seq: 122 }));
      eng.send(live({ type: 'message.block', id: 'm3', block: 0, kind: 'text', text: 'I changed the greeting and the tests pass now.', seq: 123 }));
      eng.send(live({ type: 'message.end', id: 'm3', seq: 124 }));
      await until(() => asks.length === 1);
      asks[0]({ text: 'The greeting is changed, and the tests pass.' });
      await settle();
      tick();
      assert.ok($$('div.cv-list > div.it.as').pop().querySelector('.voiced'));
      // a reply that is only ever streamed, as Gemini CLI's are over ACP: its
      // words are never in the file
      eng.send(live({ type: 'message.start', id: 'g1', seq: 125 }));
      eng.send(live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: 'This repo is ', seq: 126 }));
      eng.send(live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: 'a social site.', seq: 127 }));
      eng.send(live({ type: 'message.end', id: 'g1', seq: 128 }));
      await until(() => s.byKey.get('m:g1')?.done);
      // and a line to the presence, never sent to the engine
      $('button.cv-who').click();
      const ta = $('textarea.cv-input');
      ta.value = 'what is this repo?';
      ta.dispatch('keydown', { key: 'Enter' });
      $('button.cv-who').click();
      await settle();
      tick();
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'assistant', 'assistant', 'orion']);
      const other = S.sessions.get(sid2);
      other.unread = false;
      // the stream drops, and comes back after more than the ring holds. The
      // file has what was missed, and none of the streamed words; the other
      // tab's has grown past the 5000 events session.load sends back, so its
      // start is not in what comes back. A third session began meanwhile;
      // its file is as long, and the engine's index says how it began.
      disk.push(...[
        { type: 'permission.resolved', requestId: 'r1', decision: 'allow', seq: 121 },
        { type: 'message.start', id: 'm3', seq: 122 },
        { type: 'message.block', id: 'm3', block: 0, kind: 'text', text: 'I changed the greeting and the tests pass now.', seq: 123 },
        { type: 'message.end', id: 'm3', seq: 124 },
        { type: 'message.start', id: 'g1', seq: 125 },
        { type: 'message.end', id: 'g1', seq: 128 },
        { type: 'message.user', text: 'now add a test', seq: 5000 },
        { type: 'notice', level: 'info', text: 'compacted', seq: 5001 },
      ].map((e) => ({ sid, ...e })));
      files[sid2] = () => disk2.slice(1);
      const sid3 = '0123456789abcdef';
      running.push({ sid: sid3, state: 'running' });
      files[sid3] = () => [{ sid: sid3, type: 'message.user', text: 'tidy the docs', seq: 11000 }];
      const loadOne = eng.auto['session.load'];
      eng.auto['session.load'] = (c) => (c.sid === sid3 ? { ...loadOne(c), meta: { sid: sid3, provider: 'codex', cwd: '/tmp/live3', mode: 'ask', title: 'tidy the docs', started: 1 } } : loadOne(c));
      const streams = eng.streams;
      eng.end();
      await until(() => eng.streams > streams && eng.stream, 3000);
      eng.send({ epoch: EPOCH, seq: 12000 }, 'reset');
      await until(() => count(S.sessions.get(sid), 'user') === 2 && S.sessions.has(sid3));
      await settle(20);
      tick();
      const again = S.sessions.get(sid);
      assert.equal(again, s, 'the session on screen is the one it was, not one read over it');
      assert.deepEqual(again.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'assistant', 'assistant', 'orion', 'user', 'notice'], 'what it missed, after what it had');
      assert.equal(again.waiting, 0);
      assert.equal(S.order.filter((x) => x === sid).length, 1, 'one tab');
      assert.equal($$('div.cv-list > div.it.us').length, 2);
      // what the page knew and the file does not: the presence's words over
      // the reply, the streamed reply's own, the line to the presence, and
      // that the other tab has nothing new
      assert.equal(again.byKey.get('m:m3').blocks[0].voice, 'The greeting is changed, and the tests pass.');
      const said = [...$$('div.cv-list > div.it.as')].find((el) => /greeting/.test(el.textContent));
      assert.ok(said.querySelector('.voiced'));
      assert.match(said.textContent, /The greeting is changed/);
      assert.deepEqual(again.byKey.get('m:g1').blocks.map((b) => b.text), ['This repo is a social site.']);
      assert.ok([...$$('div.cv-list > div.it.as')].some((el) => /This repo is a social site\./.test(el.textContent)), 'the streamed reply still drawn');
      assert.equal(again.items.find((i) => i.kind === 'orion').text, 'what is this repo?');
      assert.equal($$('div.cv-list > div.it.or').length, 1, 'the line to the presence still drawn');
      const two = S.sessions.get(sid2);
      assert.equal(two, other, 'the other tab is the one it was');
      assert.deepEqual([two.provider, two.cwd, two.mode], ['gemini', '/tmp/live2', 'ask'], 'its tool and folder, though its start was not read back');
      assert.equal(two.unread, false, 'and is not lit as unread');
      const three = S.sessions.get(sid3);
      assert.deepEqual([three.provider, three.cwd, three.mode, three.title], ['codex', '/tmp/live3', 'ask', 'tidy the docs'], 'begun as the index says');
      assert.deepEqual(three.items.map((i) => i.kind), ['user']);
      assert.deepEqual(S.order, [sid2, sid, sid3], 'each tab where it was');
      // a fragment held across the reset for a reply its file only closed
      // (Gemini CLI's, again) is the only copy of its words, and goes in
      eng.send(live({ type: 'message.start', id: 'g2', seq: 12001 }));
      eng.send(live({ type: 'message.delta', id: 'g2', block: 1, kind: 'text', text: 'Added.', seq: 12002 }));
      await until(() => again.byKey.get('m:g2')?.blocks.length);
      const streams2 = eng.streams;
      eng.end();
      await until(() => eng.streams > streams2 && eng.stream, 3000);
      eng.send({ epoch: EPOCH, seq: 13000 }, 'reset');
      eng.send(live({ type: 'message.delta', id: 'g2', block: 1, kind: 'text', text: ' The test passes.', seq: 13001 }));
      disk.push(...[
        { type: 'message.start', id: 'g2', seq: 12001 },
        { type: 'message.end', id: 'g2', seq: 13002 },
      ].map((e) => ({ sid, ...e })));
      eng.send(live({ type: 'message.end', id: 'g2', seq: 13002 }));
      await until(() => again.byKey.get('m:g2')?.done);
      await settle(20);
      assert.equal(S.sessions.get(sid), again);
      assert.deepEqual(again.byKey.get('m:g2').blocks.map((b) => b.text), ['Added. The test passes.']);
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  // THE RELOAD THAT LEFT A COLUMN OF "thinking…" (2026-11-15), and what was
  // found beside it. The tests below drive the page with an engine whose
  // answers and stream are in their hands, and with the page's long waits
  // too: the fifteen seconds and the two minutes of the hold after a reset,
  // the hello asked for again, the redraw after an event that threw.
  const helloOf = (...rows) => ({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: rows });
  const answer = (eng, name, j) => {
    const i = eng.cmds.findIndex((c) => c.cmd === name);
    assert.ok(i >= 0, `no ${name} is waiting`);
    eng.cmds.splice(i, 1)[0].answer(j);
  };
  // kept, not timed, and fired by name (`release` is what the hold's wait was
  // called before that day)
  const longWaits = () => {
    const set = globalThis.setTimeout, clear = globalThis.clearTimeout;
    const waits = [];
    globalThis.setTimeout = (fn, ms, ...a) => {
      if (!(ms >= 1000 && ['holdOver', 'release', 'helloOnceMore', 'mend'].includes(fn?.name))) return set(fn, ms, ...a);
      const w = { fn, ms, unref() {} };
      waits.push(w);
      return w;
    };
    globalThis.clearTimeout = (w) => { const i = waits.indexOf(w); if (i >= 0) waits.splice(i, 1); else clear(w); };
    return {
      has: (...names) => waits.some((w) => names.includes(w.fn.name)),
      ms: (...names) => waits.filter((w) => names.includes(w.fn.name)).map((w) => w.ms),
      fire: (...names) => { const i = waits.findIndex((w) => names.includes(w.fn.name)); if (i < 0) return false; waits.splice(i, 1)[0].fn(); return true; },
      restore: () => { globalThis.setTimeout = set; globalThis.clearTimeout = clear; },
    };
  };
  // a move of the orb is never held: one sent after other events says that
  // they have all reached the page
  const reached = async (eng, marks, seq) => {
    eng.send({ v: 1, epoch: EPOCH, seq, t: Date.now(), type: 'orb.move', id: 'k' + seq, kommand: 'k' + seq });
    await until(() => marks.includes('k' + seq));
  };
  const orbLink = (marks, more = {}) => ({ kommand: (k) => { marks.push(k); return { ok: true }; }, ...more });
  const thinking = () => [...$$('span.th-shimmer')].filter((x) => x.textContent === 'thinking…').length;
  const drawn = () => $('div.cv-list').childNodes.map((n) => ['us', 'as', 'tl', 'pm', 'or', 'sys'].find((c) => n.classList?.contains(c)) || '?');
  // (the words of the last reply drawn, without the "pass to" button a finished one carries)
  const lastReply = () => $$('div.cv-list > div.it.as').pop().childNodes.filter((n) => !n.classList?.contains('pass-row') && !n.classList?.contains('as-at')).map((n) => n.textContent).join('');
  const sayToPresence = async (words) => {
    $('button.cv-who').click();
    const ta = $('textarea.cv-input');
    ta.value = words;
    ta.dispatch('keydown', { key: 'Enter' });
    $('button.cv-who').click();
    await settle();
    tick();
  };
  const dropAndReturn = async (eng) => {
    const streams = eng.streams;
    eng.end();
    await until(() => eng.streams > streams && eng.stream, 3000);
  };
  const indexed = { sid, provider: 'claude', cwd: '/tmp/live1', mode: 'ask', title: 'change world to y3k', started: 1 };
  // what the session's file hands over later on: its newest events, beginning
  // at ones the page already has
  const laterWindow = () => ({ ok: true, sid, live: true, meta: indexed, events: [...onDisk.slice(5), ...[
    { type: 'permission.resolved', requestId: 'r1', decision: 'allow', seq: 150 },
    { type: 'message.user', text: 'second', seq: 151 },
    { type: 'message.start', id: 'm2', seq: 152 },
    { type: 'message.block', id: 'm2', block: 0, kind: 'text', text: 'Changed.', seq: 153 },
    { type: 'message.end', id: 'm2', seq: 154 },
    { type: 'turn.ended', status: 'success', seq: 155 },
    { type: 'message.user', text: 'third', seq: 299 },
    { type: 'message.start', id: 'b', seq: 301 },
  ].map((e) => ({ sid, ...e }))] });

  await ok('a reply that is over never says "thinking…": its end, its turn\'s end and its session\'s end each close what it left open, and a fragment that arrives after is born closed (2026-11-15)', () => {
    for (const end of [{ type: 'message.end', id: 'a' }, { type: 'turn.ended', status: 'success' }, { type: 'session.ended', reason: 'exited' }]) {
      const S = createState();
      const feed = (e) => apply(S, { sid: 'th1', ...e });
      feed({ type: 'session.started', provider: 'claude', cwd: '/tmp/th', mode: 'ask' });
      feed({ type: 'turn.started' });
      feed({ type: 'message.start', id: 'a' });
      feed({ type: 'message.delta', id: 'a', block: 0, kind: 'thinking', text: '' });
      const a = S.sessions.get('th1').byKey.get('m:a');
      assert.deepEqual([a.done, a.blocks.map((b) => b.done)], [false, [false]], 'open while it thinks');
      assert.equal(renderItem(a, noCtx).querySelectorAll('span.th-shimmer').length, 1);
      feed(end);
      assert.deepEqual([a.done, a.blocks.map((b) => b.done)], [true, [true]], end.type + ' closes it');
      // fragments that were on their way when it ended
      feed({ type: 'message.delta', id: 'a', block: 2, kind: 'thinking', text: '' });
      feed({ type: 'message.delta', id: 'a', block: 3, kind: 'text', text: 'late words' });
      assert.deepEqual(a.blocks.map((b) => [b.i, b.done, b.text]), [[0, true, ''], [2, true, ''], [3, true, 'late words']], 'after ' + end.type);
      assert.equal(renderItem(a, noCtx).querySelectorAll('span.th-shimmer').length, 0, 'drawn without "thinking…"');
    }
    // and one as an older page could leave it: over, with blocks still open
    const left = { uid: 9300, kind: 'assistant', id: 'x', blocks: [{ i: 0, kind: 'thinking', text: '', done: false }, { i: 1, kind: 'thinking', text: 'hmm', done: false }], done: true };
    const el = renderItem(left, noCtx);
    assert.equal(el.querySelectorAll('span.th-shimmer').length, 0);
    assert.equal(el.querySelector('span.th-head').textContent, 'thought');
  });

  await ok('one reply at a time is open in a thread: the next one closes it though its end was never heard, and a subagent\'s replies are a thread of their own (2026-11-15)', () => {
    const S = createState();
    const feed = (e) => apply(S, { sid: 'th2', ...e });
    feed({ type: 'session.started', provider: 'claude', cwd: '/tmp/th', mode: 'ask' });
    feed({ type: 'turn.started' });
    feed({ type: 'message.start', id: 'a' });
    feed({ type: 'message.delta', id: 'a', block: 0, kind: 'thinking', text: '' });
    feed({ type: 'tool.call', callId: 'task1', name: 'Task', kind: 'task', title: 'look around', input: { description: 'look around' } });
    feed({ type: 'message.start', id: 'sub1', parentCallId: 'task1' });
    feed({ type: 'message.delta', id: 'sub1', block: 0, kind: 'thinking', text: '' });
    const s = S.sessions.get('th2');
    const open = (id) => { const it = s.byKey.get('m:' + id); return [it.done, it.blocks.map((b) => b.done)]; };
    assert.deepEqual(open('a'), [false, [false]], 'a subagent\'s reply does not close the main one');
    feed({ type: 'message.start', id: 'b' });
    feed({ type: 'message.delta', id: 'b', block: 0, kind: 'thinking', text: '' });
    assert.deepEqual(open('a'), [true, [true]], 'the one before it is over');
    assert.deepEqual(open('sub1'), [false, [false]], 'the subagent\'s is not');
    assert.deepEqual(open('b'), [false, [false]]);
    feed({ type: 'message.start', id: 'sub2', parentCallId: 'task1' });
    assert.deepEqual(open('sub1'), [true, [true]], 'until its own next one');
    assert.deepEqual(open('b'), [false, [false]]);
  });

  await ok('the view: a page loaded while the engine still remembers replies older than the history it reads does not draw them again as "thinking…" at the foot of the conversation (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    const marks = [];
    try {
      const cv = await viewWith('stale-a', { link: orbLink(marks) });
      cv.open();
      await until(() => eng.stream && eng.waiting('engine.hello').length);
      // the engine's ring is still whole, so the stream begins with all it
      // has sent since it started, fragments too
      const ring = [
        { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', seq: 1 },
        { type: 'message.user', text: 'first', seq: 2 },
        { type: 'message.start', id: 'old1', seq: 3 },
        { type: 'message.delta', id: 'old1', block: 0, kind: 'thinking', text: '', seq: 4 },
        { type: 'message.block', id: 'old1', block: 0, kind: 'thinking', text: '', seq: 5 },
        { type: 'tool.call', callId: 'c7', messageId: 'old1', name: 'Read', kind: 'read', title: 'a.js', input: { file_path: 'a.js' }, seq: 6 },
        { type: 'message.end', id: 'old1', seq: 7 },
        { type: 'tool.result', callId: 'c7', status: 'ok', output: { text: 'x' }, seq: 8 },
        { type: 'message.start', id: 'old2', seq: 9 },
        { type: 'message.delta', id: 'old2', block: 0, kind: 'thinking', text: '', seq: 10 },
        { type: 'message.delta', id: 'old2', block: 1, kind: 'text', text: 'An old ', seq: 11 },
        { type: 'message.delta', id: 'old2', block: 1, kind: 'text', text: 'answer.', seq: 12 },
        { type: 'message.block', id: 'old2', block: 1, kind: 'text', text: 'An old answer.', seq: 13 },
        { type: 'message.end', id: 'old2', seq: 14 },
        { type: 'turn.ended', status: 'success', seq: 15 },
        // …and thousands of events later:
        { type: 'message.user', text: 'and now?', seq: 5210 },
        { type: 'message.start', id: 'n1', seq: 5211 },
        { type: 'message.delta', id: 'n1', block: 0, kind: 'thinking', text: '', seq: 5212 },
        { type: 'message.block', id: 'n1', block: 0, kind: 'thinking', text: '', seq: 5213 },
        { type: 'message.delta', id: 'n1', block: 1, kind: 'text', text: 'Here it is.', seq: 5214 },
        { type: 'message.block', id: 'n1', block: 1, kind: 'text', text: 'Here it is.', seq: 5215 },
        { type: 'message.end', id: 'n1', seq: 5216 },
        { type: 'turn.ended', status: 'success', seq: 5217 },
      ];
      for (const e of ring) eng.send(live(e));
      await reached(eng, marks, 5218);
      const S = cv._state;
      assert.equal(S.sessions.size, 0, 'held until the hello has read the session');
      // its file hands over only its newest events, and never a fragment:
      // the old replies are not among them
      let loads = 0;
      eng.auto['session.load'] = () => { loads += 1; return { ok: true, sid, live: true, meta: indexed, events: ring.filter((e) => e.seq >= 5210 && e.type !== 'message.delta').map((e) => ({ sid, ...e })) }; };
      answer(eng, 'engine.hello', helloOf({ sid, state: 'idle' }));
      await until(() => loads === 1 && S.sessions.get(sid)?.items.length);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.equal(thinking(), 0, 'nothing says "thinking…"');
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant'], 'the history its file handed over, and nothing made of what the engine remembered');
      assert.ok(!s.byKey.has('m:old1') && !s.byKey.has('m:old2'));
      assert.deepEqual(s.byKey.get('m:n1').blocks.map((b) => b.text), ['', 'Here it is.'], 'a fragment of a reply it does hold changes nothing either');
      assert.deepEqual(drawn(), ['us', 'as']);
      assert.equal(s.cwd, '/tmp/live1');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: after a reset an engine that is only slow tears nothing: the events of a session that is owed a reading wait for the hello on its way, past the fifteen seconds, and the reading adds what was missed (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'waiting' });
    const sid2 = 'f0e1d2c3b4a59687';
    const began2 = { sid: sid2, type: 'session.started', provider: 'codex', cwd: '/tmp/live2', mode: 'ask', seq: 303 };
    const files = { [sid]: { ok: true, sid, live: true, meta: null, events: onDisk }, [sid2]: { ok: true, sid: sid2, live: true, meta: null, events: [began2] } };
    let loads = 0;
    eng.auto['session.load'] = (c) => { loads += 1; return files[c.sid]; };
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('slow-a', { link: orbLink(marks) });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      // the stream drops and comes back past the ring, and the engine is long
      // in answering the hello
      eng.auto['engine.hello'] = null;
      await dropAndReturn(eng);
      await until(() => eng.waiting('engine.hello').length);
      eng.send({ epoch: EPOCH, seq: 300 }, 'reset');
      eng.send(live({ type: 'message.start', id: 'b', seq: 301 }));
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'Third ', seq: 302 }));
      eng.send({ v: 1, epoch: EPOCH, t: Date.now(), ...began2 });
      await reached(eng, marks, 304);
      assert.ok(!s.byKey.has('m:b') && !S.sessions.has(sid2), 'held from the reset');
      // fifteen seconds on: what is owed no reading goes in, the session's
      // own events go on waiting for theirs
      assert.ok(W.fire('holdOver', 'release'));
      assert.ok(S.sessions.has(sid2), 'another session\'s start is let in');
      assert.ok(!s.byKey.has('m:b'), 'the session owed a reading waits for it');
      assert.ok(W.has('holdOver'), '…two minutes in all');
      // the hello comes, and the file's newest events meet what the page has
      files[sid] = laterWindow();
      answer(eng, 'engine.hello', helloOf({ sid, state: 'running' }, { sid: sid2, state: 'idle' }));
      await until(() => loads === 3 && s.byKey.get('m:b')?.blocks.length);
      await settle(20);
      tick();
      assert.equal(S.sessions.get(sid), s, 'the session is the one it was');
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'user', 'assistant', 'user', 'assistant'], 'what it missed, then the reply in progress');
      assert.deepEqual(s.items.filter((i) => i.kind === 'user').map((i) => i.text), ['change world to y3k', 'second', 'third']);
      assert.deepEqual(s.byKey.get('m:b').blocks.map((b) => b.text), ['Third '], 'its streamed words, once');
      assert.deepEqual(drawn(), ['us', 'as', 'tl', 'pm', 'us', 'as', 'us', 'as']);
      assert.ok(!W.has('holdOver', 'release'), 'the hold is over');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a session the hold let go of before its reading, two minutes after a reset, is read whole when the engine answers: no hole, the reply in progress keeps its words, and a line to the presence stands where it was said (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'waiting' });
    let file = { ok: true, sid, live: true, meta: null, events: onDisk };
    let loads = 0;
    eng.auto['session.load'] = () => { loads += 1; return file; };
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('torn-a', { link: orbLink(marks, { companion: () => ({ name: 'Orion' }), talk: () => {} }) });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      await sayToPresence('is this edit safe?');
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'orion']);
      eng.auto['engine.hello'] = null;
      await dropAndReturn(eng);
      await until(() => eng.waiting('engine.hello').length);
      eng.send({ epoch: EPOCH, seq: 300 }, 'reset');
      eng.send(live({ type: 'message.start', id: 'b', seq: 301 }));
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'Third ', seq: 302 }));
      await reached(eng, marks, 303);
      // the engine says nothing for two minutes: the hold lets go
      W.fire('holdOver', 'release');
      W.fire('holdOver', 'release');
      assert.ok(s.byKey.has('m:b'), 'an engine that does not answer never holds the screen for good');
      // then it answers; its file has what the page missed
      file = laterWindow();
      answer(eng, 'engine.hello', helloOf({ sid, state: 'running' }));
      await until(() => loads === 2);
      await settle(20);
      tick();
      const now = S.sessions.get(sid);
      assert.deepEqual(now.items.filter((i) => i.kind === 'user').map((i) => i.text), ['second', 'third'], 'the lines it missed are there: no hole');
      assert.deepEqual(now.items.map((i) => i.kind), ['tool', 'permission', 'orion', 'user', 'assistant', 'user', 'assistant'], 'read as a page just loaded reads it, with the line to the presence after the card it followed');
      assert.deepEqual(drawn(), ['tl', 'pm', 'or', 'us', 'as', 'us', 'as']);
      assert.equal(now.items.find((i) => i.kind === 'orion').text, 'is this edit safe?');
      assert.deepEqual(now.byKey.get('m:b').blocks.map((b) => b.text), ['Third '], 'the streamed words of the reply in progress');
      assert.deepEqual([now.cwd, now.provider], ['/tmp/live1', 'claude'], 'its folder and tool, from the engine\'s index');
      assert.equal(S.order.filter((x) => x === sid).length, 1, 'one tab');
      // and it goes on from there
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'answer.', seq: 304 }));
      eng.send(live({ type: 'message.end', id: 'b', seq: 305 }));
      await until(() => now.byKey.get('m:b').done);
      tick();
      assert.equal(lastReply(), 'Third answer.');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a gap wider than what a session\'s file hands over leaves no hole: it is read whole, the reply that was open across the gap is not left "thinking…", and a line to the presence from before stands above (2026-11-15)', async () => {
    const eng = companionEngine();
    let state = 'waiting';
    eng.auto['engine.hello'] = () => helloOf({ sid, state });
    let file = { ok: true, sid, live: true, meta: null, events: onDisk };
    let loads = 0;
    eng.auto['session.load'] = () => { loads += 1; return file; };
    try {
      const cv = await viewWith('wide-a', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      await sayToPresence('what is this repo?');
      eng.send(live({ type: 'permission.resolved', requestId: 'r1', decision: 'allow', seq: 110 }));
      eng.send(live({ type: 'message.start', id: 'a', seq: 111 }));
      eng.send(live({ type: 'message.delta', id: 'a', block: 0, kind: 'thinking', text: '', seq: 112 }));
      await until(() => s.byKey.get('m:a')?.blocks.length === 1);
      tick();
      assert.equal(thinking(), 1, 'the reply in progress says so');
      // the computer sleeps; hours of work later the file's newest events
      // begin long after the last the page saw
      file = { ok: true, sid, live: true, meta: indexed, events: [
        { type: 'message.user', text: 'much later', seq: 9000 },
        { type: 'message.start', id: 'z', seq: 9001 },
        { type: 'message.block', id: 'z', block: 0, kind: 'text', text: 'All done.', seq: 9002 },
        { type: 'message.end', id: 'z', seq: 9003 },
        { type: 'turn.ended', status: 'success', seq: 9004 },
      ].map((e) => ({ sid, ...e })) };
      state = 'idle';
      await dropAndReturn(eng);
      eng.send({ epoch: EPOCH, seq: 9100 }, 'reset');
      await until(() => loads === 2);
      await settle(20);
      tick();
      const now = S.sessions.get(sid);
      assert.equal(thinking(), 0, 'nothing is left thinking');
      assert.deepEqual(now.items.map((i) => i.kind), ['orion', 'user', 'assistant'], 'what a page just loaded would show, below what was said to the presence before it');
      assert.deepEqual(drawn(), ['or', 'us', 'as']);
      assert.equal(lastReply(), 'All done.');
      assert.equal(now.cwd, '/tmp/live1', 'its folder, from the engine\'s index');
      assert.equal(S.order.filter((x) => x === sid).length, 1, 'one tab');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a conversation read whole again still stands below the one it continues, and what was said to the presence up there is not said again under the line (2026-11-15)', async () => {
    const eng = companionEngine();
    const next = 'b2c3d4e5f6071829';
    let rows = [{ sid, state: 'waiting' }];
    eng.auto['engine.hello'] = () => helloOf(...rows);
    const files = { [sid]: { ok: true, sid, live: true, meta: null, events: onDisk } };
    const loads = [];
    eng.auto['session.load'] = (c) => { loads.push(c.sid); return files[c.sid] || { ok: false, error: 'Unknown session.' }; };
    try {
      const cv = await viewWith('wide-prior', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      await sayToPresence('what is this repo?');
      // it ends and the engine continues it: a new session there, the same
      // conversation here, drawn below the one it continues
      const on = (e) => eng.send(live({ sid: next, ...e }));
      eng.send(live({ type: 'session.ended', reason: 'exited', seq: 119 }));
      on({ type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', prior: sid, priorCut: null, seq: 120 });
      on({ type: 'message.user', text: 'go on', seq: 121 });
      on({ type: 'message.start', id: 'a', seq: 122 });
      on({ type: 'message.delta', id: 'a', block: 0, kind: 'thinking', text: '', seq: 123 });
      await until(() => S.sessions.get(next)?.byKey.get('m:a')?.blocks.length === 1);
      await settle(20);
      tick();
      assert.deepEqual(userTexts(), ['change world to y3k', 'go on'], 'the conversation so far, above');
      const above = drawn().slice(0, -2);
      assert.equal(above.filter((c) => c === 'or').length, 1, 'with what was said to the presence in it');
      // the computer sleeps; hours of work later its file's newest events
      // begin long after the last the page saw, and after its own start
      files[next] = { ok: true, sid: next, live: true, meta: { ...indexed, sid: next }, events: [
        { type: 'message.user', text: 'much later', seq: 9000 },
        { type: 'message.start', id: 'z', seq: 9001 },
        { type: 'message.block', id: 'z', block: 0, kind: 'text', text: 'All done.', seq: 9002 },
        { type: 'message.end', id: 'z', seq: 9003 },
        { type: 'turn.ended', status: 'success', seq: 9004 },
      ].map((e) => ({ sid: next, ...e })) };
      rows = [{ sid: next, state: 'idle' }];
      await dropAndReturn(eng);
      eng.send({ epoch: EPOCH, seq: 9100 }, 'reset');
      await until(() => loads.includes(next));
      await settle(20);
      tick();
      const now = S.sessions.get(next);
      assert.equal(thinking(), 0, 'nothing is left thinking');
      assert.ok($('div.cv-priorline')?.textContent.includes('Continued here'), 'the one it continues is still above it');
      assert.deepEqual(userTexts(), ['change world to y3k', 'much later']);
      assert.equal(count(now, 'orion'), 1, 'said once');
      assert.deepEqual(drawn(), [...above, 'us', 'as'], 'above the line as it was, and what a page just loaded would show below it');
      assert.equal(lastReply(), 'All done.');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a conversation read whole again while the one it continues was still on its way from its file has that one above it all the same (2026-11-16)', async () => {
    const eng = companionEngine();
    const next = 'b2c3d4e5f6071829';
    let rows = [{ sid: next, state: 'running' }];
    eng.auto['engine.hello'] = () => helloOf(...rows);
    // each file is handed over by hand here, when the story wants it
    const asked = (which) => eng.cmds.filter((c) => c.cmd === 'session.load' && c.sid === which);
    const give = (which, j) => { for (const c of asked(which)) { eng.cmds.splice(eng.cmds.indexOf(c), 1); c.answer(j); } };
    const mine = (events) => ({ ok: true, sid: next, live: true, meta: { ...indexed, sid: next }, events: events.map((e) => ({ sid: next, ...e })) });
    const before = { ok: true, sid, live: false, meta: indexed, events: [...onDisk.slice(0, 6),
      { sid, type: 'turn.ended', status: 'success', seq: 110 }, { sid, type: 'session.ended', reason: 'exited', seq: 111 }] };
    try {
      const cv = await viewWith('link-on-its-way', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      const S = cv._state;
      // a page just loaded on a conversation that continues another: its own
      // file comes at once, the long one it continues is slow in coming
      await until(() => asked(next).length === 1);
      give(next, mine([
        { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', prior: sid, priorCut: null, seq: 120 },
        { type: 'message.user', text: 'go on', seq: 121 },
        { type: 'message.start', id: 'a', seq: 122 },
        { type: 'message.block', id: 'a', block: 0, kind: 'text', text: 'On it.', seq: 123 },
        { type: 'message.end', id: 'a', seq: 124 },
      ]));
      await until(() => asked(sid).length === 1);
      assert.ok(!S.sessions.get(next).priorLinked, 'the one it continues is still on its way');
      // the stream drops, and is back at a reset with this conversation's
      // file beginning long after all the page has: it is read whole
      rows = [{ sid: next, state: 'idle' }];
      await dropAndReturn(eng);
      eng.send({ epoch: EPOCH, seq: 9100 }, 'reset');
      await until(() => asked(next).length === 1);
      give(next, mine([
        { type: 'message.user', text: 'much later', seq: 9000 },
        { type: 'message.start', id: 'z', seq: 9001 },
        { type: 'message.block', id: 'z', block: 0, kind: 'text', text: 'All done.', seq: 9002 },
        { type: 'message.end', id: 'z', seq: 9003 },
        { type: 'turn.ended', status: 'success', seq: 9004 },
      ]));
      await until(() => S.sessions.get(next)?.items.some((it) => it.kind === 'user' && it.text === 'much later'));
      await settle(20);
      // only now does the long one arrive, to each that asked for it
      give(sid, before);
      await settle(20);
      give(sid, before);
      await settle(20);
      tick();
      assert.equal(thinking(), 0, 'nothing is left thinking');
      assert.equal($$('div.cv-priorline').length, 1, 'the one it continues is above it, once');
      assert.deepEqual(userTexts(), ['change world to y3k', 'much later']);
      assert.equal(lastReply(), 'All done.');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: in a session the page held only bare, a line said to the presence goes below the history it had not read yet, above what came after it (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: [...onDisk, live({ type: 'message.start', id: 'g1', seq: 130 })] });
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('bare-b', { link: orbLink(marks, { companion: () => ({ name: 'Orion' }), talk: () => {} }) });
      cv.open();
      const S = cv._state;
      // the engine is long in answering the first hello, and the hold lets go
      await until(() => eng.waiting('engine.hello').length && eng.stream);
      eng.send(live({ type: 'session.state', state: 'running', seq: 129 }));
      await reached(eng, marks, 129.5);
      assert.equal(S.sessions.size, 0, 'held until the hello, or fifteen seconds');
      assert.ok(W.fire('holdOver', 'release'));
      assert.ok(S.sessions.has(sid) && !S.sessions.get(sid).cwd, 'a bare session: no folder, no history');
      cv._show(sid);
      tick();
      await sayToPresence('what is this repo?');
      eng.send(live({ type: 'message.start', id: 'g1', seq: 130 }));
      eng.send(live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: 'This repo is ', seq: 131 }));
      await until(() => S.sessions.get(sid).byKey.get('m:g1')?.blocks.length);
      assert.deepEqual(S.sessions.get(sid).items.map((i) => i.kind), ['orion', 'assistant']);
      // the hello comes, and the session is read for the first time
      answer(eng, 'engine.hello', helloOf({ sid, state: 'running' }));
      await until(() => S.sessions.get(sid)?.cwd === '/tmp/live1');
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'orion', 'assistant'], 'after everything the page had not seen yet, before the reply that followed it');
      assert.deepEqual(s.byKey.get('m:g1').blocks.map((b) => b.text), ['This repo is '], 'the streamed words, never in its file');
      assert.deepEqual(drawn(), ['us', 'as', 'tl', 'pm', 'or', 'as']);
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: what the hold lets go of while a session is being read goes in ahead of what that reading has held since: a reply\'s words stay in the order they came (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('order-a', { link: orbLink(marks) });
      cv.open();
      await until(() => eng.stream && eng.waiting('engine.hello').length);
      // a reply is streaming as the page loads: two fragments before the
      // hello is answered…
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'Hel', seq: 201 }));
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'lo', seq: 202 }));
      await reached(eng, marks, 203);
      answer(eng, 'engine.hello', helloOf({ sid, state: 'running' }));
      await until(() => eng.waiting('session.load').length === 1);
      // …and one while its file is read, which takes the engine longer than
      // the hold lasts
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: ' world', seq: 204 }));
      await reached(eng, marks, 205);
      assert.ok(W.fire('holdOver', 'release'));
      answer(eng, 'session.load', { ok: true, sid, live: true, meta: null, events: [
        { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', seq: 190 },
        { type: 'message.user', text: 'say hello', seq: 191 },
        { type: 'message.start', id: 'b', seq: 199 },
      ].map((e) => ({ sid, ...e })) });
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.byKey.get('m:b')?.blocks.length);
      await settle(20);
      tick();
      assert.deepEqual(S.sessions.get(sid).byKey.get('m:b').blocks.map((b) => b.text), ['Hello world']);
      assert.equal(lastReply(), 'Hello world');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a hello the engine could not answer is asked for again, a little later (2026-11-15)', async () => {
    const eng = companionEngine();
    let hellos = 0;
    let said = { ok: false, error: 'busy' };
    eng.auto['engine.hello'] = () => { hellos += 1; return said; };
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: onDisk });
    const W = longWaits();
    try {
      const cv = await viewWith('retry-a', {});
      cv.open();
      const S = cv._state;
      await until(() => hellos === 1);
      await settle(20);
      assert.equal(S.sessions.size, 0);
      assert.ok(W.has('helloOnceMore'), 'it used to be left at that, with the stream up and nothing on screen');
      said = helloOf({ sid, state: 'waiting' });
      W.fire('helloOnceMore');
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      assert.equal(hellos, 2);
      assert.equal(S.active, sid);
      assert.deepEqual(drawn(), ['us', 'as', 'tl', 'pm']);
      assert.ok(!W.has('helloOnceMore'), 'and no more once it has answered');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a hello that goes on failing is asked for three more times, 3, 10 and 30 seconds apart, and then left to the next thing that asks; one that is answered starts the count again (2026-11-15)', async () => {
    const eng = companionEngine();
    let hellos = 0;
    let said = { ok: false, error: 'busy' };
    eng.auto['engine.hello'] = () => { hellos += 1; return said; };
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: onDisk });
    const W = longWaits();
    try {
      const cv = await viewWith('retry-b', {});
      cv.open();
      const S = cv._state;
      await until(() => hellos === 1);
      await settle(20);
      const waited = [];
      for (let n = 2; n <= 4; n++) {
        waited.push(...W.ms('helloOnceMore'));
        assert.ok(W.fire('helloOnceMore'), 'asked for again');
        await until(() => hellos === n);
        await settle(20);
      }
      assert.deepEqual(waited, [3000, 10000, 30000], 'a little later each time');
      assert.ok(!W.has('helloOnceMore'), 'and not a fifth time: the engine is not asked without end');
      // the next thing that asks is a stream that comes back
      said = helloOf({ sid, state: 'waiting' });
      await dropAndReturn(eng);
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      assert.equal(hellos, 5);
      assert.deepEqual(drawn(), ['us', 'as', 'tl', 'pm']);
      assert.ok(!W.has('helloOnceMore'));
      // and after an answer, a hello that fails is asked for again from the start
      said = { ok: false, error: 'busy' };
      eng.send({ epoch: EPOCH, seq: 500 }, 'reset');
      await until(() => hellos === 6);
      await settle(20);
      assert.deepEqual(W.ms('helloOnceMore'), [3000]);
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a running conversation whose file could not be read is still the one in the room, known by its line in the hello: an older one is never continued beside it, and its reading is asked for again (2026-11-15)', async () => {
    const eng = companionEngine();
    const asked = { list: 0, resume: 0 };
    let file = { ok: false, error: 'could not read it' };
    let loads = 0;
    eng.auto['engine.hello'] = () => helloOf({ sid, provider: 'claude', cwd: '/tmp/live1', mode: 'ask', title: 'change world to y3k', state: 'running', started: 5 });
    eng.auto['session.load'] = () => { loads += 1; return file; };
    eng.auto['session.list'] = () => { asked.list += 1; return { ok: true, sessions: [{ sid: '00aa11bb22cc33dd', provider: 'claude', cwd: '/tmp/older', title: 'an older one', providerSessionId: 'p-older', live: false }] }; };
    eng.auto['session.resume'] = () => { asked.resume += 1; return { ok: false, error: 'not in this test' }; };
    const W = longWaits();
    try {
      const cv = await viewWith('unread-a', {});
      cv.open();
      const S = cv._state;
      await until(() => loads === 1);
      await settle(20);
      tick();
      assert.deepEqual([asked.list, asked.resume], [0, 0], 'no older conversation is picked up beside the one at work');
      assert.equal(S.active, sid, 'the running conversation is the one in the room');
      assert.deepEqual([S.sessions.get(sid).cwd, S.sessions.get(sid).state], ['/tmp/live1', 'running'], 'as its line in the hello says');
      assert.ok(W.has('helloOnceMore'), 'its reading is asked for again');
      // and then it can be read
      file = { ok: true, sid, live: true, meta: null, events: onDisk };
      W.fire('helloOnceMore');
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      assert.equal(S.active, sid);
      assert.deepEqual(drawn(), ['us', 'as', 'tl', 'pm']);
      assert.equal(S.order.filter((x) => x === sid).length, 1, 'one tab');
      assert.ok(!W.has('helloOnceMore'));
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: nor is an older conversation continued when the one that could not be read has nothing to stand in for it (2026-11-15)', async () => {
    const eng = companionEngine();
    const asked = { list: 0, resume: 0 };
    let loads = 0;
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'running' });   // (a line that names no folder)
    eng.auto['session.load'] = () => { loads += 1; return { ok: false, error: 'could not read it' }; };
    eng.auto['session.list'] = () => { asked.list += 1; return { ok: true, sessions: [{ sid: '00aa11bb22cc33dd', provider: 'claude', cwd: '/tmp/older', title: 'an older one', providerSessionId: 'p-older', live: false }] }; };
    eng.auto['session.resume'] = () => { asked.resume += 1; return { ok: false, error: 'not in this test' }; };
    const W = longWaits();
    try {
      const cv = await viewWith('unread-b', {});
      cv.open();
      const S = cv._state;
      await until(() => loads === 1);
      await settle(20);
      tick();
      assert.equal(S.sessions.size, 0, 'nothing to show of it yet');
      assert.deepEqual([asked.list, asked.resume], [0, 0], 'and no older conversation is picked up meanwhile');
      assert.ok(W.has('helloOnceMore'), 'its reading is asked for again');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: after a reset, a session whose reading failed is read when the engine can, though the page holds it: what it missed is not left out (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'running' });
    let file = { ok: true, sid, live: true, meta: null, events: onDisk };
    let loads = 0;
    eng.auto['session.load'] = () => { loads += 1; return file; };
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('unread-c', { link: orbLink(marks) });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 4);
      await settle(20);
      tick();
      // the stream drops and comes back past the ring, and this time the
      // file cannot be read
      file = { ok: false, error: 'could not read it' };
      await dropAndReturn(eng);
      eng.send({ epoch: EPOCH, seq: 300 }, 'reset');
      eng.send(live({ type: 'message.start', id: 'b', seq: 301 }));
      eng.send(live({ type: 'message.delta', id: 'b', block: 1, kind: 'text', text: 'Third ', seq: 302 }));
      await reached(eng, marks, 303);
      await until(() => loads === 2 && S.sessions.get(sid).byKey.has('m:b'));
      await settle(20);
      assert.deepEqual(S.sessions.get(sid).items.filter((i) => i.kind === 'user').map((i) => i.text), ['change world to y3k'], 'for now, what it missed is missing');
      assert.ok(W.has('helloOnceMore'), 'its reading is asked for again');
      // then it can be read
      file = laterWindow();
      assert.ok(W.fire('helloOnceMore'));
      await until(() => loads === 3);
      await settle(20);
      tick();
      const now = S.sessions.get(sid);
      assert.deepEqual(now.items.filter((i) => i.kind === 'user').map((i) => i.text), ['second', 'third'], 'the lines it missed are there');
      assert.deepEqual(now.byKey.get('m:b').blocks.map((b) => b.text), ['Third '], 'and the reply in progress has its words');
      assert.deepEqual(drawn(), ['tl', 'pm', 'us', 'as', 'us', 'as']);
      assert.ok(!W.has('helloOnceMore', 'holdOver', 'release'), 'nothing is left waiting');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  // a conversation at rest: one request, answered
  const calm = [
    { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', seq: 101 },
    { type: 'message.user', text: 'change world to y3k', seq: 103 },
    { type: 'message.start', id: 'm1', seq: 104 },
    { type: 'message.block', id: 'm1', block: 0, kind: 'text', text: 'Done.', seq: 106 },
    { type: 'message.end', id: 'm1', seq: 107 },
    { type: 'turn.ended', status: 'success', seq: 108 },
  ].map((e) => ({ sid, ...e }));
  // what the room says of an error it caught: to the house's log, and to this
  // computer's console
  const hearErrors = () => {
    const realReport = globalThis.reportError, realError = console.error;
    const heard = { reports: [], logged: [] };
    globalThis.reportError = (err) => { heard.reports.push(String(err?.message)); };
    console.error = (...a) => { heard.logged.push(a); };
    heard.restore = () => { if (realReport) globalThis.reportError = realReport; else delete globalThis.reportError; console.error = realError; };
    return heard;
  };

  await ok('the view: an event whose handling throws does not stop the stream or the screen; it is said once, as what kind of error and where, without a word of it, and the conversation is drawn again a second later (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'idle' });
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: calm });
    const heard = hearErrors();
    const marks = [];
    let threw = 0;
    const W = longWaits();
    try {
      const cv = await viewWith('throws-a', { link: orbLink(marks, { react: (st) => { if (st === 'running') { threw += 1; throw new Error('the orb choked on: change world to y3k'); } } }) });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 2);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      const streams = eng.streams;
      // a turn begins, and the house's reaction to it throws
      eng.send(live({ type: 'turn.started', seq: 120 }));
      await until(() => heard.reports.length === 1 || eng.streams > streams);
      assert.equal(eng.streams, streams, 'the stream is not taken for one that dropped');
      assert.equal(s.state, 'running', 'the event is in');
      // the conversation goes on, on the same stream
      eng.send(live({ type: 'message.start', id: 'm9', seq: 121 }));
      eng.send(live({ type: 'message.block', id: 'm9', block: 0, kind: 'text', text: 'Still here.', seq: 122 }));
      eng.send(live({ type: 'message.end', id: 'm9', seq: 123 }));
      await until(() => s.byKey.get('m:m9')?.done);
      tick();
      assert.equal(lastReply(), 'Still here.', 'and is drawn');
      assert.equal(eng.streams, streams);
      // said once: its kind and its place go to the house's log, its words
      // stay on this computer
      assert.equal(heard.reports.length, 1);
      assert.match(heard.reports[0], /^kode: Error at [\w.-]+\.mjs:\d+:\d+$/);
      assert.equal(heard.logged.length, 1, 'in full on this computer\'s console');
      assert.match(String(heard.logged[0][0]?.message), /the orb choked on: change world to y3k/);
      // the same thing breaking again is not said again
      eng.send(live({ type: 'turn.ended', status: 'success', seq: 124 }));
      eng.send(live({ type: 'turn.started', seq: 125 }));
      await reached(eng, marks, 126);
      assert.equal(threw, 2, 'it broke again, in the same place');
      assert.equal(s.state, 'running');
      assert.deepEqual([heard.reports.length, heard.logged.length], [1, 1], 'said once');
      // and a second later the conversation is drawn again from what the page holds
      const before = $('div.cv-list').childNodes.slice();
      assert.ok(W.fire('mend'), 'a redraw was asked for');
      tick();
      const after = $('div.cv-list').childNodes;
      assert.deepEqual(drawn(), ['us', 'as', 'as', 'sys'], 'the request, its answer, the reply that came after the throw, and what that turn amounted to');
      assert.ok(after.every((el) => !before.includes(el)), 'drawn anew');
      cv.close();
    } finally { W.restore(); heard.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a line that cannot be drawn says so in its place, and everything after it is drawn (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'idle' });
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: calm });
    const heard = hearErrors();
    const W = longWaits();
    try {
      const cv = await viewWith('undrawn-a', {});
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 2);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      // a question whose list of questions is not a list
      eng.send(live({ type: 'question.request', requestId: 'q1', questions: 5, seq: 120 }));
      eng.send(live({ type: 'message.start', id: 'm9', seq: 121 }));
      eng.send(live({ type: 'message.block', id: 'm9', block: 0, kind: 'text', text: 'Still here.', seq: 122 }));
      eng.send(live({ type: 'message.end', id: 'm9', seq: 123 }));
      await until(() => s.byKey.get('m:m9')?.done);
      assert.doesNotThrow(() => tick(), 'the frame goes on');
      assert.deepEqual(drawn(), ['us', 'as', 'sys', 'as']);
      assert.match($('div.cv-list > div.it.sys.st-error').textContent, /^A line here could not be drawn\.$/);
      assert.equal(lastReply(), 'Still here.');
      assert.ok(heard.reports.length >= 1, 'said');
      for (const r of heard.reports) assert.match(r, /^kode: \w+ at [\w.-]+\.js:\d+:\d+$/);
      cv.close();
    } finally { W.restore(); heard.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a part of the frame that throws does not leave the rest undrawn: the conversation goes on though the composer could not be drawn (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'idle' });
    eng.auto['session.load'] = () => ({ ok: true, sid, live: true, meta: null, events: calm });
    const heard = hearErrors();
    const W = longWaits();
    let deaf = false;
    try {
      // (the composer asks the house whether this browser can hear)
      const cv = await viewWith('dock-a', { link: { dictate: () => () => {}, canDictate: () => { if (deaf) throw new Error('could not ask about the microphone'); return true; } } });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 2);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.deepEqual([drawn(), heard.reports.length], [['us', 'as'], 0]);
      deaf = true;
      eng.send(live({ type: 'turn.started', seq: 120 }));
      eng.send(live({ type: 'message.start', id: 'm9', seq: 121 }));
      eng.send(live({ type: 'message.block', id: 'm9', block: 0, kind: 'text', text: 'Still here.', seq: 122 }));
      await until(() => s.byKey.get('m:m9')?.blocks.length);
      assert.doesNotThrow(() => tick(), 'the frame goes on');
      assert.deepEqual(drawn(), ['us', 'as', 'as'], 'what came is drawn');
      assert.equal(lastReply(), 'Still here.');
      assert.equal(heard.reports.length, 1, 'said, once');
      assert.match(heard.reports[0], /^kode: Error at [\w.-]+\.mjs:\d+:\d+$/);
      // and the composer is drawn again as soon as it can be
      deaf = false;
      eng.send(live({ type: 'message.end', id: 'm9', seq: 123 }));
      eng.send(live({ type: 'turn.ended', status: 'success', seq: 124 }));
      await until(() => s.byKey.get('m:m9').done && s.state !== 'running');
      assert.doesNotThrow(() => tick());
      assert.equal(heard.reports.length, 1);
      cv.close();
    } finally { W.restore(); heard.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: after a whole re-reading, an older line that changes off screen is not drawn again at the foot of the conversation (2026-11-15)', async () => {
    const eng = companionEngine();
    eng.auto['orb.done'] = () => ({ ok: true });
    // a long conversation: a build still running near its start, then more
    // lines than the screen keeps drawn
    const long = [
      { type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'ask', seq: 1 },
      { type: 'tool.call', callId: 'c0', name: 'Bash', kind: 'shell', title: 'make', input: { command: 'make' }, seq: 2 },
      ...Array.from({ length: 420 }, (_, k) => ({ type: 'message.user', text: 'line ' + k, seq: 3 + k })),
      { type: 'message.start', id: 'z', seq: 430 },
      { type: 'message.block', id: 'z', block: 0, kind: 'text', text: 'The newest words.', seq: 431 },
      { type: 'message.end', id: 'z', seq: 432 },
    ].map((e) => ({ sid, ...e }));
    let loads = 0;
    eng.auto['engine.hello'] = () => helloOf({ sid, state: 'running' });
    eng.auto['session.load'] = () => { loads += 1; return { ok: true, sid, live: true, meta: null, events: long }; };
    const marks = [];
    const W = longWaits();
    try {
      const cv = await viewWith('foot-a', { link: orbLink(marks, { companion: () => ({ name: 'Orion' }), talk: () => {} }) });
      cv.open();
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.items.length === 422);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      await sayToPresence('how long will the build take?');
      assert.equal(s.items[s.items.length - 1].kind, 'orion');
      // a reset the engine is two minutes in answering, with an event of the
      // session let in meanwhile: read whole
      eng.auto['engine.hello'] = null;
      await dropAndReturn(eng);
      await until(() => eng.waiting('engine.hello').length);
      eng.send({ epoch: EPOCH, seq: 500 }, 'reset');
      eng.send(live({ type: 'session.state', state: 'running', seq: 501 }));
      await reached(eng, marks, 502);
      W.fire('holdOver', 'release');
      W.fire('holdOver', 'release');
      answer(eng, 'engine.hello', helloOf({ sid, state: 'running' }));
      await until(() => loads === 2);
      await settle(20);
      tick();
      const now = S.sessions.get(sid);
      assert.notEqual(now, s, 'read whole');
      assert.equal(now.items.length, 423);
      assert.equal(now.items[422].kind, 'orion', 'the line to the presence is still the last thing said');
      const foot = () => $('div.cv-list').childNodes.slice(-1)[0];
      assert.ok(foot().classList.contains('or'));
      // the build near the start of the conversation ends
      eng.send(live({ type: 'tool.result', callId: 'c0', status: 'ok', output: { text: 'built' }, seq: 503 }));
      await until(() => now.byKey.get('t:c0').status === 'ok');
      tick();
      assert.ok(foot().classList.contains('or'), 'nothing is added below the last thing said');
      assert.equal($$('div.cv-list > div.it.tl').length, 0, 'its card is not drawn at the foot');
      cv.close();
    } finally { W.restore(); offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a session the engine no longer lists has ended, and is never picked as the one to show', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = null;
    try {
      const cv = await viewWith('gone', {});
      cv.open();
      await until(() => eng.stream && eng.waiting('engine.hello').length);
      // the first hello: one session running, read from its file
      for (const c of eng.waiting('engine.hello')) c.answer({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [{ sid, state: 'waiting' }] });
      eng.cmds = eng.cmds.filter((c) => c.cmd !== 'engine.hello');
      await until(() => eng.waiting('session.load').length);
      for (const c of eng.waiting('session.load')) c.answer({ ok: true, sid, live: true, events: onDisk });
      eng.cmds = [];
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.cwd === '/tmp/live1');
      // the person starts over: /new (the session is mid-turn, so it asks first)
      const ta = $('textarea.cv-input');
      ta.value = '/new';
      ta.dispatch('keydown', { key: 'Enter' });
      await settle();
      $('button.cv-dlg-yes').click();
      await until(() => eng.waiting('session.stop').length);
      for (const c of eng.waiting('session.stop')) c.answer({ ok: true });
      eng.cmds = [];
      await until(() => S.active === null);
      tick();
      // another engine answers now (a restart, or this browser paired again):
      // it runs nothing, and the old session is not chosen in its place
      eng.send({ epoch: 'e2', seq: 3 }, 'reset');
      await until(() => eng.waiting('engine.hello').length);
      for (const c of eng.waiting('engine.hello')) c.answer({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [] });
      eng.cmds = [];
      await until(() => S.sessions.get(sid)?.state === 'ended');
      await settle(10);
      tick();
      assert.equal(S.active, null, 'the folders stay on screen');
      assert.equal(S.sessions.get(sid).items.find((i) => i.kind === 'permission').resolved, 'cancelled', 'its question can no longer be answered');
      assert.ok(!$('div.cv-home').hidden, 'the folders are showing');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: what streams in while a reset reads a session is played after its history, once', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = null;
    try {
      const cv = await viewWith('reset-b', {});
      cv.open();
      await until(() => eng.stream && eng.waiting('engine.hello').length);
      eng.send({ epoch: EPOCH, seq: 120 }, 'reset');
      // the reply in progress: a fragment before the hello is answered…
      eng.send(live({ type: 'message.start', id: 'm2', seq: 121 }));
      eng.send(live({ type: 'message.delta', id: 'm2', block: 0, kind: 'text', text: 'Done: hello.txt ', seq: 122 }));
      await settle(10);
      for (const c of eng.waiting('engine.hello')) c.answer({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [{ sid, state: 'running' }] });
      eng.cmds = eng.cmds.filter((c) => c.cmd !== 'engine.hello');
      await until(() => eng.waiting('session.load').length);
      // …and while the file is read: the rest of that block, the block itself
      // finished (the file will have it), the next block begun, and a notice
      // the file will have too
      eng.send(live({ type: 'message.delta', id: 'm2', block: 0, kind: 'text', text: 'now says y3k.', seq: 123 }));
      eng.send(live({ type: 'message.block', id: 'm2', block: 0, kind: 'text', text: 'Done: hello.txt now says y3k.', seq: 124 }));
      eng.send(live({ type: 'message.delta', id: 'm2', block: 1, kind: 'text', text: 'Running the tests', seq: 125 }));
      eng.send(live({ type: 'notice', level: 'info', text: 'hooks ran', seq: 126 }));
      await settle(10);
      const disk = [...onDisk, ...[
        { type: 'message.start', id: 'm2', seq: 121 },
        { type: 'message.block', id: 'm2', block: 0, kind: 'text', text: 'Done: hello.txt now says y3k.', seq: 124 },
        { type: 'notice', level: 'info', text: 'hooks ran', seq: 126 },
      ].map((e) => ({ sid, ...e }))];
      for (const c of eng.waiting('session.load')) c.answer({ ok: true, sid, live: true, events: disk });
      eng.cmds = [];
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.cwd === '/tmp/live1');
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.equal(s.cwd, '/tmp/live1', 'its folder, from the file');
      assert.equal(s.provider, 'claude');
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'assistant', 'notice'], 'its history first, then the reply in progress, each once');
      assert.deepEqual(s.items[4].blocks.map((b) => b.text), ['Done: hello.txt now says y3k.', 'Running the tests'], 'the streamed words, once each');
      assert.equal(s.waiting, 1);
      assert.match($$('div.cv-list > div.it.as').pop().textContent, /^Done: hello\.txt now says y3k\.Running the tests$/);
      assert.equal(S.order.filter((x) => x === sid).length, 1, 'one tab');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a reset that lands while a session is read keeps its streamed words in the order they came', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = () => ({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [{ sid, state: 'running' }] });
    const disk = [...onDisk, ...[
      { type: 'message.start', id: 'm2', seq: 121 },
      { type: 'notice', level: 'info', text: 'hooks ran', seq: 124 },
    ].map((e) => ({ sid, ...e }))];
    const moved = [];
    try {
      const cv = await viewWith('reset-c', { link: { kommand: (k) => { moved.push(k); return { ok: true, said: k }; } } });
      cv.open();
      // a fresh load: the running session is read from its file, and streams
      // on while it is
      await until(() => eng.waiting('session.load').length === 1);
      eng.send(live({ type: 'message.start', id: 'm2', seq: 121 }));
      eng.send(live({ type: 'message.delta', id: 'm2', block: 0, kind: 'text', text: 'Done: ', seq: 122 }));
      // the coder moves the orb meanwhile: never in the file, so never "read
      // from it already", and not kept waiting
      eng.send(live({ type: 'orb.move', id: 'o1', kommand: 'color/gold', at: Date.now(), seq: 123 }));
      await settle(10);
      assert.deepEqual(moved, ['color/gold'], 'the orb moved at once');
      // the stream drops before the file comes back, and returns past the ring
      const streams = eng.streams;
      eng.end();
      await until(() => eng.streams > streams && eng.stream, 3000);
      eng.send({ epoch: EPOCH, seq: 12000 }, 'reset');
      eng.send(live({ type: 'message.delta', id: 'm2', block: 0, kind: 'text', text: 'hello.txt says y3k.', seq: 12001 }));
      await settle(10);
      eng.auto['session.load'] = () => ({ ok: true, sid, live: true, events: disk.slice() });
      for (const c of eng.waiting('session.load')) c.answer({ ok: true, sid, live: true, events: disk.slice() });
      eng.cmds = [];
      const S = cv._state;
      await until(() => S.sessions.get(sid)?.byKey.get('m:m2')?.blocks.length);
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'assistant', 'notice'], 'its history first, then the reply in progress');
      assert.deepEqual(s.byKey.get('m:m2').blocks.map((b) => b.text), ['Done: hello.txt says y3k.'], 'in order, once');
      assert.match($$('div.cv-list > div.it.as').pop().textContent, /^Done: hello\.txt says y3k\.$/);
      assert.deepEqual(moved, ['color/gold'], 'and once');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a live session that streamed in ahead of its start (the desktop app, its ring rolled) is held until the first hello has read its file, then keeps its streamed words and the lines to the presence', async () => {
    let push = null;
    let answerHello = null;
    const sent = [];
    const disk = [...onDisk, { sid, type: 'message.start', id: 'g1', seq: 130 }];
    window.y3kCode = {
      cmd: async (o) => {
        sent.push(o);
        if (o.cmd === 'engine.hello') return new Promise((resolve) => { answerHello = () => resolve({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [{ sid, state: 'running' }] }); });
        if (o.cmd === 'session.load') return { ok: true, sid: o.sid, live: true, meta: null, events: disk.slice() };
        return { ok: true };
      },
      onEvent: (fn) => { push = fn; return () => {}; },
      // the ring has rolled past the session's start: its newest events only,
      // a reply only ever streamed (Gemini CLI's, over ACP)
      since: async () => [
        live({ type: 'message.start', id: 'g1', seq: 130 }),
        live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: 'This repo is ', seq: 131 }),
        live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: 'a social site.', seq: 132 }),
      ],
    };
    try {
      const cv = await viewWith('bare', { link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
      cv.open();
      const S = cv._state;
      await until(() => answerHello);
      tick();
      // (2026-10-29: the backlog is held until the first hello has read the
      // live sessions — nothing bare on screen ahead of its folder and history)
      assert.equal(S.sessions.get(sid), undefined, 'held: nothing of it before the hello');
      answerHello();
      await until(() => S.sessions.get(sid)?.cwd === '/tmp/live1');
      await settle(20);
      tick();
      const s = S.sessions.get(sid);
      assert.deepEqual(s.items.map((i) => i.kind), ['user', 'assistant', 'tool', 'permission', 'assistant'], 'its history, then the reply only ever streamed');
      assert.deepEqual(s.byKey.get('m:g1').blocks.map((b) => b.text), ['This repo is a social site.'], 'the streamed words, never in its file');
      assert.equal(s.waiting, 1);
      assert.equal(sent.filter((o) => o.cmd === 'session.load').length, 1, 'read once');
      // opened, and a line said to the presence there
      cv._show(sid);
      tick();
      $('button.cv-who').click();
      const ta = $('textarea.cv-input');
      ta.value = 'what is this repo?';
      ta.dispatch('keydown', { key: 'Enter' });
      $('button.cv-who').click();
      await settle();
      tick();
      assert.equal(s.items.at(-1).kind, 'orion', 'what the page had, after its history');
      assert.equal(s.items.at(-1).text, 'what is this repo?');
      // what streams on goes in after it, once
      push(live({ type: 'message.delta', id: 'g1', block: 1, kind: 'text', text: ' Mostly.', seq: 133 }));
      push(live({ type: 'message.end', id: 'g1', seq: 134 }));
      await settle();
      tick();
      assert.deepEqual(s.byKey.get('m:g1').blocks.map((b) => b.text), ['This repo is a social site. Mostly.']);
      assert.ok([...$$('div.cv-list > div.it.as')].some((el) => /This repo is a social site\. Mostly\./.test(el.textContent)));
      assert.equal($$('div.cv-list > div.it.or').length, 1);
      cv.close();
    } finally { delete window.y3kCode; }
  });

  // A NEWER y3kode, OFFERED IN THE ROOM (2026-10-30).
  await ok('the view: a newer y3kode the site offers is said under the toolbar with "update y3kode" (engine.update with the site\'s token, then the page waits for the new version) and "not now" (that version put away); an engine that is current, or cannot update itself, is offered nothing', async () => {
    const asked = bridge();
    const plain = window.y3kCode.cmd;
    let version = '0.3.8', able = true;
    window.y3kCode.cmd = async (o) => {
      const r = await plain(o);
      if (o.cmd === 'engine.hello') return { ok: true, name: 'y3k-code', version, update: able, providers: [], recent: [], sessions: [] };
      if (o.cmd === 'engine.update') return { ok: true, restarting: true, version: o.version };
      return r;
    };
    const toasts = [], waited = [];
    const link = { companion: () => null, setup: async () => ({ token: 'tok-1', engine: '0.3.10' }) };
    // the browser's store for "not now" (the view's pref): a stand-in where node has none
    const hadStore = 'localStorage' in globalThis;
    if (!hadStore) { const m = new Map(); globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }
    let cv = await viewWith('update-offer', { toast: (m) => toasts.push(m), link, waitFor: async (v) => { waited.push(v); version = v; return true; } });   // (the engine that came back is that version: the page says hello to it)
    cv.open();
    await settle(); tick();
    assert.deepEqual(cv._offer(), { version: '0.3.10', token: 'tok-1' }, 'the newer version is on offer');
    const note = $('div.cv-note.cv-update');
    assert.ok(note && /0\.3\.8 is answering, and 0\.3\.10 is out/.test(note.textContent), 'said under the toolbar: ' + note?.textContent);
    note.querySelectorAll('button')[0].click();
    await settle(); tick();
    assert.deepEqual(asked('engine.update').map((o) => [o.token, o.version]), [['tok-1', '0.3.10']], 'the update is the engine\'s own, with the site\'s token');
    assert.deepEqual(waited, ['0.3.10'], 'then the page waits for the new version');
    assert.equal(cv._offer(), null);
    assert.equal(toasts.at(-1), 'y3kode 0.3.10 is here.');
    cv.close();
    version = '0.3.8';
    // not now: that version is put away for this browser
    cv = await viewWith('update-later', { toast: () => {}, link, waitFor: async () => true });
    cv.open();
    await settle(); tick();
    assert.ok($('div.cv-note.cv-update'));
    $('div.cv-note.cv-update').querySelectorAll('button')[1].click();
    tick();
    assert.equal(cv._offer(), null);
    assert.equal(localStorage.getItem('y3k-code:update-later'), '0.3.10');
    cv.close();
    cv = await viewWith('update-later2', { toast: () => {}, link, waitFor: async () => true });
    cv.open();
    await settle(); tick();
    assert.equal(cv._offer(), null, 'put away stays put away');
    assert.equal($('div.cv-note.cv-update'), null);
    cv.close();
    localStorage.removeItem('y3k-code:update-later');
    // current, or unable: nothing offered
    version = '0.3.10';
    cv = await viewWith('update-current', { toast: () => {}, link, waitFor: async () => true });
    cv.open(); await settle(); tick();
    assert.equal(cv._offer(), null, 'current: nothing offered');
    cv.close();
    version = '0.3.8'; able = false;
    cv = await viewWith('update-unable', { toast: () => {}, link, waitFor: async () => true });
    cv.open(); await settle(); tick();
    assert.equal(cv._offer(), null, 'unable: nothing offered');
    cv.close();
    delete window.y3kCode;
    if (!hadStore) delete globalThis.localStorage;
  });

  // THE ROOM'S OWN COMMANDS (2026-10-30): what a terminal answers itself.
  await ok('the view: the room answers its own commands (/help /status /model /thinking /mode /stop /exit /export), sends the coder\'s own as typed, and `!` runs a line in the folder\'s shell on y3kode 0.3.10 — or says to update', async () => {
    const asked = bridge();
    const plain = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => { const r = await plain(o); return o.cmd === 'shell.run' ? { ok: true, code: 0, output: 'hi\n', ms: 12 } : r; };
    const toasts = [];
    const cv = await viewWith('local-cmds', { toast: (m) => toasts.push(m) });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    cv._feed({ sid: 'lc', type: 'session.started', provider: 'claude', cwd: '/tmp/lc', mode: 'ask', model: 'claude-fable-5-1', providerSessionId: U(90) });
    cv._feed({ sid: 'lc', type: 'session.state', state: 'idle' });
    cv._feed({ sid: 'lc', type: 'message.user', text: 'hello there' });
    cv._feed({ sid: 'lc', type: 'message.delta', id: 'r1', block: 0, kind: 'text', text: 'Hi.' });
    cv._feed({ sid: 'lc', type: 'message.end', id: 'r1' });
    tick();
    assert.equal(S.active, 'lc');
    const say = async (text) => { const ta = $('textarea.cv-input'); ta.value = text; ta.dispatch('keydown', { key: 'Enter' }); await settle(); tick(); };
    const sent = () => asked('session.send').map((o) => o.text);
    await say('/help');
    assert.ok($('div.cv-keys'), '/help shows the keys');
    assert.deepEqual(sent(), [], 'nothing went to the coder');
    await say('/status');
    const note = [...$$('div.cv-list > div.it.cv-localnote')].at(-1);
    assert.ok(note && /Fable 5\.1/.test(note.textContent) && /\/tmp\/lc/.test(note.textContent) && /ask/i.test(note.textContent), 'the status names the model, the folder and the mode: ' + note?.textContent);
    await say('/model claude-opus-5-5');
    assert.deepEqual(asked('session.setModel').map((o) => o.model), ['claude-opus-5-5']);
    await say('/thinking MAX');
    assert.deepEqual(asked('session.setEffort').map((o) => o.effort), ['max']);
    await say('/mode accept edits');
    assert.deepEqual(asked('session.setMode').map((o) => o.mode), ['acceptEdits']);
    await say('/stop');
    assert.equal(toasts.at(-1), 'Nothing is running.');
    assert.deepEqual(asked('session.interrupt'), []);
    const md = cv._markdown('lc');
    assert.ok(/\*\*You:\*\* hello there/.test(md) && /\nHi\.\n/.test(md), '/export has both sides: ' + md);
    // the coder's own commands still go to it, as typed
    await say('/compact keep the names');
    assert.deepEqual(sent(), ['/compact keep the names']);
    // `!`: on an engine before 0.3.10, a word; on 0.3.10, the line runs and its output is drawn
    cv._hello({ version: '0.3.9' });
    await say('! ls');
    assert.match(toasts.at(-1), /update y3kode \(0\.3\.10\)/);
    assert.deepEqual(asked('shell.run'), []);
    cv._hello({ version: '0.3.10' });
    await say('! echo hi');
    assert.deepEqual(asked('shell.run').map((o) => [o.cwd, o.command]), [['/tmp/lc', 'echo hi']]);
    const sh = [...$$('div.cv-list > div.it.cv-shell')].at(-1);
    assert.ok(sh && /\$ echo hi/.test(sh.textContent) && sh.querySelector('pre.cv-shellout')?.textContent === 'hi\n' && /done/.test(sh.textContent), 'the line and its output, drawn: ' + sh?.textContent);
    assert.deepEqual(sent(), ['/compact keep the names'], 'the output never went to the coder on its own');
    assert.ok(/```\n\$ echo hi\nhi\n\n```/.test(cv._markdown('lc')), 'and it is in the export');
    await say('/exit');
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['lc']);
    cv.close();
    delete window.y3kCode;
  });

  // 2026-10-08: four sessions is never a dead end. The engine had
  // session.stop; nothing on the screen sent it. 2026-10-29: the tabs and
  // their × went (one conversation, forever); what stops a session is the
  // person's own /clear or /new, and the Stop beside each on the folder
  // screen when four are running (the next test).
  await ok('the view: /clear stops the session it leaves: at rest at once, mid-turn it asks first and Cancel stops nothing; stopped is kept; a stop the engine refuses says why (2026-10-08, 2026-10-29)', async () => {
    const asked = bridge();
    const toasts = [];
    const cv = await viewWith('closetab', { toast: (m) => toasts.push(m) });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    // at rest: stopped at once, said so, and the folders
    cv._feed({ sid: 'cf', type: 'session.started', provider: 'claude', cwd: '/tmp/cf', mode: 'ask', providerSessionId: U(80) });
    cv._feed({ sid: 'cf', type: 'message.user', text: 'look at cf' });
    tick();
    assert.equal(S.active, 'cf');
    let ta = $('textarea.cv-input');
    ta.value = '/clear';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['cf'], '/clear stopped it');
    assert.equal($('h3.cv-dlg-title'), null, 'nothing asked');
    assert.equal(toasts.at(-1), 'Stopped. Say more and it goes on from here.');
    assert.equal(S.active, null, 'and went to the folders');
    assert.equal($('div.cv-home').hidden, false);
    cv._feed({ sid: 'cf', type: 'session.ended', reason: 'stopped' });   // as the engine then says
    tick();
    assert.equal(S.active, null, 'the folders stay');
    // mid-turn: /new asks first, and Cancel stops nothing
    cv._feed({ sid: 'cg', type: 'session.started', provider: 'claude', cwd: '/tmp/cg', mode: 'ask' });
    cv._feed({ sid: 'cg', type: 'turn.started', t: Date.now() });
    tick();
    assert.equal(S.active, 'cg');
    ta = $('textarea.cv-input');
    ta.value = '/new';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    assert.equal($('h3.cv-dlg-title')?.textContent, 'Stop Claude in cg?');
    assert.equal($('p.cv-dlg-text').textContent, 'It is in the middle of a turn. What it has done to files stays done, and the conversation is kept.');
    assert.deepEqual([$('button.cv-dlg-no').textContent, $('button.cv-dlg-yes').textContent], ['Cancel', 'Stop']);
    // Enter on the focused Cancel is Cancel, not the dialog's yes (review,
    // 2026-10-08: a keyboard user heard 'Cancel', pressed Enter, and it stopped)
    const enter = press($('button.cv-dlg-no'), 'Enter');
    assert.equal(enter.defaultPrevented, false, 'Enter on a button is left to the button');
    await settle();
    assert.ok($('h3.cv-dlg-title'), 'the question is still up');
    $('button.cv-dlg-no').click();
    await settle();
    tick();
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['cf'], 'Cancel: it goes on');
    assert.equal(S.active, 'cg', 'Cancel: still here, still working');
    // asked again, and Stop: stopped, and the folders
    ta.value = '/new';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    $('button.cv-dlg-yes').click();
    await settle();
    tick();
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['cf', 'cg']);
    assert.equal(toasts.at(-1), 'Stopped.', 'nothing of the coder\'s to go on from: just stopped');
    assert.equal(S.active, null, 'none left running: the folders');
    assert.equal($('div.cv-home').hidden, false);
    // a stop the engine refuses leaves it on screen, and says why
    const plain = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => (o.cmd === 'session.stop' ? (await plain(o), { ok: false, error: 'That session is not running.' }) : plain(o));
    cv._feed({ sid: 'ch', type: 'session.started', provider: 'claude', cwd: '/tmp/ch', mode: 'ask' });
    tick();
    ta = $('textarea.cv-input');
    ta.value = '/clear';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.equal(toasts.at(-1), 'That session is not running.');
    assert.equal(S.active, 'ch', 'it stays');
    assert.ok(!toasts.some((m) => /—/.test(m)), 'no dashes for breaks in what it says');
    cv.close();
    delete window.y3kCode;
  });

  // THE THREAD HOLDS ON A FRESH PAGE (2026-10-29): the stream's backlog is
  // held until the first hello has read the live sessions; a reading played
  // back never asks to compact; a conversation the coder has no transcript of
  // is passed over for the one before it.
  await ok('the view: a fresh page holds the stream until its first hello has read the live session: one begun and stopped hours before never takes the screen, and a reading played back never asks to compact (2026-10-29)', async () => {
    const eng = companionEngine();
    eng.auto['engine.hello'] = null;
    const sent = [];
    eng.auto['session.send'] = (c) => { sent.push(c); return { ok: true }; };
    const ghost = '3e2b933128f0474d';
    try {
      const cv = await viewWith('first-hello', { toast: () => {} });
      cv.open();
      await until(() => eng.stream && eng.waiting('engine.hello').length);
      const S = cv._state;
      // the engine answers `after=0` with all its ring holds, oldest first: a
      // session begun and stopped at once that morning, then the live one's
      // day — its window at 88% before the compaction that brought it to 15
      const old = Date.now() - 3 * 3600 * 1000;
      const ring = (e) => ({ v: 1, epoch: EPOCH, t: old, ...e });
      const day = [
        { sid, type: 'usage.context', used: 176000, limit: 200000, seq: 110 },
        { sid, type: 'turn.ended', status: 'success', seq: 111 },
        { sid, type: 'session.state', state: 'idle', seq: 112 },
        { sid, type: 'usage.context', used: 30000, limit: 200000, seq: 113 },
      ];
      eng.send(ring({ sid: ghost, type: 'session.started', provider: 'claude', cwd: '/tmp/live1', mode: 'auto', providerSessionId: U(66), seq: 3 }));
      eng.send(ring({ sid: ghost, type: 'session.ended', reason: 'stopped', seq: 8 }));
      for (const e of [...onDisk, ...day]) eng.send(ring(e));
      await settle(10);
      assert.equal(S.sessions.size, 0, 'nothing taken before the hello has read the live sessions');
      for (const c of eng.waiting('engine.hello')) c.answer({ ok: true, name: 'y3k-code', providers: [], recent: [], sessions: [{ sid, state: 'idle' }] });
      eng.cmds = eng.cmds.filter((c) => c.cmd !== 'engine.hello');
      await until(() => eng.waiting('session.load').length);
      for (const c of eng.waiting('session.load')) c.answer({ ok: true, sid, live: true, events: [...onDisk, ...day] });
      eng.cmds = [];
      await until(() => S.active === sid);
      await settle(20);
      tick();
      assert.equal(S.active, sid, 'the live conversation is the one on screen');
      assert.equal(S.sessions.get(ghost)?.state, 'ended', 'the one stopped that morning is known, not shown');
      assert.equal(S.sessions.get(sid).usage.context.percent, 15, 'the newest reading');
      assert.equal(sent.length, 0, 'nothing asked from a reading played back');
      assert.ok(!/Stopped\. Continue it/.test(room().textContent), 'not "Stopped"');
      // a fresh reading at rest, later: asked
      eng.send(live({ type: 'usage.context', used: 170000, limit: 200000, seq: 114 }));
      eng.send(live({ type: 'session.state', state: 'idle', seq: 115 }));
      await until(() => sent.length === 1);
      assert.equal(sent[0].sid, sid);
      assert.match(sent[0].text, /^\/compact /);
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a reading older than a minute never asks to compact; a second page of the room does not ask again within ten minutes (2026-10-29)', async () => {
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    try {
      const asked = bridge();
      const cv = await viewWith('compact-fresh', { toast: () => {} });
      cv.open();
      await settle();
      tick();
      cv._feed({ sid: 'cf', type: 'session.started', provider: 'claude', cwd: '/tmp/cf', mode: 'ask', providerSessionId: U(80) });
      const old = Date.now() - 2 * 60 * 1000;
      cv._feed({ sid: 'cf', type: 'usage.context', used: 176000, limit: 200000, t: old });
      cv._feed({ sid: 'cf', type: 'session.state', state: 'idle', t: old });
      tick();
      await settle();
      assert.equal(asked('session.send').length, 0, '88% two minutes ago: history, not acted on');
      cv._feed({ sid: 'cf', type: 'usage.context', used: 176000, limit: 200000, t: Date.now() });
      cv._feed({ sid: 'cf', type: 'session.state', state: 'idle', t: Date.now() });
      tick();
      await settle();
      assert.equal(asked('session.send').length, 1, 'a fresh reading at rest: asked');
      assert.match(store.get('y3k-code:compacted') || '', /^cf:\d+$/, 'remembered for the browser');
      cv.close();
      // the same conversation in another page (a reload, a second tab)
      const asked2 = bridge();
      const cv2 = await viewWith('compact-fresh2', { toast: () => {} });
      cv2.open();
      await settle();
      tick();
      cv2._feed({ sid: 'cf', type: 'session.started', provider: 'claude', cwd: '/tmp/cf', mode: 'ask', providerSessionId: U(80) });
      cv2._feed({ sid: 'cf', type: 'usage.context', used: 176000, limit: 200000, t: Date.now() });
      cv2._feed({ sid: 'cf', type: 'session.state', state: 'idle', t: Date.now() });
      tick();
      await settle();
      assert.equal(asked2('session.send').length, 0, 'asked once for the browser; the coder takes a moment');
      cv2.close();
    } finally { delete globalThis.localStorage; delete window.y3kCode; }
  });

  await ok('the view: a conversation Claude Code has no transcript of is passed over for the one before it, and never picked again (2026-10-29)', async () => {
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    const asked = bridge();
    const base = window.y3kCode.cmd;
    let cv = null;
    // the engine's index, newest first: a resume that crashed, the one it
    // resumed (stopped twelve seconds after it started, before a first word,
    // so Claude Code wrote no transcript), and the day's real conversation
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.list') return { ok: true, sessions: [
        { sid: 'crash1', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(66), live: false, resumeOf: 'ghost' },
        { sid: 'ghost', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(66), live: false },
        { sid: 'real', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(80), live: false },
      ] };
      if (o.cmd === 'session.resume') {
        const sid = o.providerSessionId === U(66) ? 'crash2' : 'cont';
        queueMicrotask(() => {
          cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/one', mode: 'auto', providerSessionId: o.providerSessionId, prior: o.sid });
          if (sid === 'crash2') cv._feed({ sid, type: 'session.ended', reason: 'crashed', exitCode: 1, detail: `No conversation found with session ID: ${o.providerSessionId}` });
          else cv._feed({ sid, type: 'session.ready', providerSessionId: o.providerSessionId });
        });
        return { ok: true, sid };
      }
      return { ok: true };
    };
    try {
      cv = await viewWith('lost', { toast: () => {} });
      const S = cv._state;
      cv.open();
      await until(() => asked('session.resume').length === 2 && S.active === 'cont');
      assert.deepEqual(asked('session.resume').map((o) => [o.sid, o.providerSessionId]), [['crash1', U(66)], ['real', U(80)]], 'the lost one once, then the one before it');
      assert.equal(S.sessions.get('crash2')?.state, 'ended');
      assert.deepEqual(JSON.parse(store.get('y3k-code:lost')), [U(66)], 'remembered for the browser');
      await settle();
      tick();
      assert.equal($('div.cv-home').hidden, true, 'the conversation, not the folders');
      cv.close();
      // the room opened again: the lost one is not tried at all
      cv = await viewWith('lost2', { toast: () => {} });
      cv.open();
      await until(() => asked('session.resume').length === 3);
      assert.deepEqual(asked('session.resume').slice(2).map((o) => o.providerSessionId), [U(80)]);
      cv.close();
    } finally { window.y3kCode.cmd = base; delete window.y3kCode; delete globalThis.localStorage; }
  });

  await ok('the view: an engine that knows a conversation is lost — a row marked, or a resume answered lost — is believed: passed over without a process; Continue it on one it then refuses goes on to the one before it (2026-10-29)', async () => {
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    const asked = bridge();
    const base = window.y3kCode.cmd;
    let cv = null;
    let refuseReal = false;
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.list') return { ok: true, sessions: [
        { sid: 'marked', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(66), live: false, lost: true },
        { sid: 'refused', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(67), live: false },
        { sid: 'real', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(80), live: false },
      ] };
      if (o.cmd === 'session.resume') {
        if (o.providerSessionId === U(67) || refuseReal) return { ok: false, code: 'lost', error: 'Claude Code has no transcript of that conversation.' };
        queueMicrotask(() => {
          cv._feed({ sid: 'cont', type: 'session.started', provider: 'claude', cwd: '/tmp/one', mode: 'auto', providerSessionId: o.providerSessionId, prior: o.sid });
          cv._feed({ sid: 'cont', type: 'session.ready', providerSessionId: o.providerSessionId });
        });
        return { ok: true, sid: 'cont' };
      }
      return { ok: true };
    };
    try {
      cv = await viewWith('lost-engine', { toast: () => {} });
      const S = cv._state;
      cv.open();
      await until(() => S.active === 'cont');
      assert.deepEqual(asked('session.resume').map((o) => o.providerSessionId), [U(67), U(80)], 'the marked row never asked for; the refused one once, then the one before it');
      assert.deepEqual(JSON.parse(store.get('y3k-code:lost')), [U(67)], 'what the engine refused is remembered too');
      // it ends; Continue it, and the engine now refuses that one as well
      cv._feed({ sid: 'cont', type: 'session.ended', reason: 'stopped' });
      await settle();
      tick();
      refuseReal = true;
      $('div.cv-hint button.cv-link').click();
      await until(() => S.active === null && !cv._state.sessions.get('cont').closing && asked('session.resume').length === 3);
      await settle(10);
      tick();
      assert.deepEqual(asked('session.resume').slice(2).map((o) => o.providerSessionId), [U(80)], 'asked once more, refused');
      assert.deepEqual(JSON.parse(store.get('y3k-code:lost')), [U(67), U(80)]);
      assert.equal(S.active, null, 'nothing left to continue');
      assert.equal($('div.cv-home').hidden, false, 'the folders ask where it begins');
      cv.close();
    } finally { window.y3kCode.cmd = base; delete window.y3kCode; delete globalThis.localStorage; }
  });

  // ONE CONVERSATION, FOREVER (2026-10-29): opened, the room continues the
  // newest conversation the engine holds; a line said to one that has ended
  // continues it first; one that fills up is compacted, with what to keep.
  await ok('the view: opened with nothing running, it continues the newest conversation the engine holds, on its own; never a second opinion (2026-10-29)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    let listed;
    const list = new Promise((resolve) => { listed = resolve; });
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.list') { await list; return { ok: true, sessions: [
        { sid: 'asd', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(81), live: false, aside: true },
        { sid: 'old1', provider: 'claude', cwd: '/tmp/one', providerSessionId: U(80), live: false },
        { sid: 'old0', provider: 'claude', cwd: '/tmp/zero', providerSessionId: U(79), live: false },
      ] }; }
      if (o.cmd === 'session.resume') return { ok: true, sid: 'cont1' };
      return { ok: true };
    };
    const cv = await viewWith('continue', { toast: () => {} });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    // while it is picked up: not the folders, a quiet line
    assert.equal(asked('session.list').length, 1);
    assert.equal($('div.cv-home').hidden, false);
    assert.equal($('div.cv-home div.th-shimmer')?.textContent, 'Picking up where we were…', 'not the folders while it is picked up');
    assert.equal($('button.cv-folderrow'), null);
    listed();
    await settle();
    tick();
    assert.deepEqual(asked('session.resume').map((o) => [o.sid, o.providerSessionId, o.cwd, o.provider]), [['old1', U(80), '/tmp/one', 'claude']], 'the newest that is not a second opinion');
    assert.equal(S.active, 'cont1');
    cv._feed({ sid: 'cont1', type: 'session.started', provider: 'claude', cwd: '/tmp/one', mode: 'ask', prior: 'old1', providerSessionId: U(80) });
    tick();
    assert.equal(S.active, 'cont1');
    assert.equal($('div.cv-home').hidden, true, 'not the folders');
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  await ok('the view: with no conversation to continue, the folders ask where it begins (2026-10-29)', async () => {
    const asked = bridge();
    const cv = await viewWith('firsttime', { toast: () => {} });
    cv.open();
    await settle();
    tick();
    assert.equal(asked('session.list').length, 1, 'asked');
    assert.equal(asked('session.resume').length, 0, 'nothing to continue');
    assert.equal($('div.cv-home').hidden, false, 'the folders');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: a line said to a conversation that has ended continues it first, then goes on from there (2026-10-29)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => { await base(o); return o.cmd === 'session.resume' ? { ok: true, sid: 'ce2' } : { ok: true }; };
    const cv = await viewWith('goeson', { toast: () => {} });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    cv._feed({ sid: 'ce1', type: 'session.started', provider: 'claude', cwd: '/tmp/ce', mode: 'ask', providerSessionId: U(80) });
    cv._feed({ sid: 'ce1', type: 'message.user', text: 'before' });
    cv._feed({ sid: 'ce1', type: 'session.ended', reason: 'stopped' });
    tick();
    const ta = $('textarea.cv-input');
    assert.equal(ta.disabled, false, 'the box stays open');
    assert.equal(ta.placeholder, 'Say more — it goes on from here…');
    assert.equal($('button.cv-send').disabled, false);
    ta.value = 'and after';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.deepEqual(asked('session.resume').map((o) => [o.sid, o.providerSessionId, o.cwd]), [['ce1', U(80), '/tmp/ce']], 'continued first');
    assert.deepEqual(asked('session.send').map((o) => [o.sid, o.text]), [['ce2', 'and after']], 'then the line, to the continued one');
    assert.equal(S.active, 'ce2');
    assert.equal(ta.value, '', 'sent');
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  // THE WHOLE OF IT, as it went on 2026-11-01. y3kode updated under an open
  // room. The old process ended its stream and stayed on as the new one's
  // parent, with a browser's socket still open to it; the page's next stream
  // went down that socket and heard pings and nothing else, while every
  // command reached the new engine. The conversation was continued, the room
  // never heard, and it fell back to the folders, whose one button said
  // "Continue in p-vs-np" and started a new conversation.
  await ok('the view: an update under the room: a stream left on the engine that went is dropped, and the conversation goes on; nothing new is started (2026-11-01)', async () => {
    const eng = companionEngine();
    // (these streams die with their AbortSignal, as a browser's do)
    const stub = globalThis.fetch;
    const opened = [];
    globalThis.fetch = async (url, o = {}) => {
      const r = await stub(url, o);
      if (url.includes('/v1/events')) {
        const c = eng.stream;
        opened.push(url);
        o.signal?.addEventListener('abort', () => { try { c.error(new DOMException('aborted', 'AbortError')); } catch { /* ended */ } });
      }
      return r;
    };
    const S1 = 'b1b1b1b1b1b1b1b1', S2 = 'b2b2b2b2b2b2b2b2', P = U(91);
    let epoch = 'old';
    let liveNow = [{ sid: S1, provider: 'claude', cwd: '/tmp/bl', title: null, mode: 'auto', state: 'idle', started: 1 }];
    const resumes = [], starts = [];
    eng.auto['engine.hello'] = () => ({ ok: true, version: '0.3.12', epoch, providers: [], recent: [], sessions: liveNow });
    eng.auto['session.load'] = (c) => ({ ok: true, sid: c.sid, meta: null, live: true, events: [
      { sid: c.sid, seq: 2, type: 'session.started', provider: 'claude', cwd: '/tmp/bl', mode: 'auto', providerSessionId: P },
      { sid: c.sid, seq: 3, type: 'message.user', text: 'the long thread' },
    ] });
    eng.auto['session.list'] = () => ({ ok: true, sessions: [{ sid: S1, provider: 'claude', cwd: '/tmp/bl', providerSessionId: P, live: false }] });
    eng.auto['session.resume'] = (c) => { resumes.push(c); return { ok: true, sid: S2, providerSessionId: P, mode: 'auto' }; };
    eng.auto['session.start'] = (c) => { starts.push(c); return { ok: true, sid: 'b3b3b3b3b3b3b3b3' }; };
    try {
      const cv = await viewWith('blind-stream', { toast: () => {}, settleMs: 20 });
      const S = cv._state;
      cv.open();
      await until(() => eng.streams === 1);
      eng.send({ v: 1, epoch: 'old', seq: 1, sid: null, t: 1, type: 'engine.hello', version: '0.3.11' });
      await until(() => S.active === S1 && S.sessions.get(S1)?.cwd);
      // the update: another engine answers every command, and the stream ends…
      epoch = 'new';
      liveNow = [];
      eng.end();
      // …and comes back on the one that left: it answers, and says nothing
      await until(() => opened.length === 2);
      assert.match(opened[1], /epoch=old/);
      // the hello named another engine; after its moment that stream is dropped
      await until(() => opened.length === 3, 4000);
      await until(() => S.sessions.get(S1)?.state === 'ended');
      assert.equal(resumes.length, 0, 'still waiting to hear which engine this is');
      // on a new socket, the new engine: its first word says so
      eng.send({ epoch: 'new', seq: 4 }, 'reset');
      await until(() => resumes.length === 1);
      assert.deepEqual([resumes[0].sid, resumes[0].providerSessionId, resumes[0].cwd], [S1, P, '/tmp/bl'], 'the same conversation');
      eng.send({ v: 1, epoch: 'new', seq: 5, sid: S2, t: 2, type: 'session.started', provider: 'claude', cwd: '/tmp/bl', mode: 'auto', providerSessionId: P, prior: S1 });
      await until(() => S.active === S2 && S.sessions.get(S2)?.cwd);
      tick();
      assert.equal($('div.cv-home').hidden, true, 'not the folders');
      // the good stream is left alone once it has named its engine
      await new Promise((r) => setTimeout(r, 1400));
      assert.equal(opened.length, 3, 'not dropped again');
      assert.equal(starts.length, 0, 'no new conversation');
      assert.equal(resumes.length, 1, 'continued once');
      cv.close();
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  // DONE FROM HERE (Colin, 18 Nov 2026: "it would be cool if orion could actually do stuff straight from the home
  // screen too"): a line said with a yes outside the room runs in the conversation with the room shut (main.js homeRun)
  await ok('the view: a line run from the home screen is sent with the room shut, and its turn followed: what it is doing, the card that waits (answered from there), how it ended; a turn still running before it is not it', async () => {
    const eng = companionEngine();
    const H = 'a7a7a7a7a7a7a7a7';
    eng.auto['engine.hello'] = () => ({ ok: true, version: '0.3.12', epoch: 'e', providers: [], recent: [], sessions: [{ sid: H, provider: 'claude', cwd: '/tmp/home', title: null, mode: 'auto', state: 'running', started: 1 }] });
    eng.auto['session.load'] = (c) => ({ ok: true, sid: c.sid, meta: null, live: true, events: [
      { sid: c.sid, seq: 2, type: 'session.started', provider: 'claude', cwd: '/Users/someone/code/home', mode: 'auto', providerSessionId: 'p-home' },
      { sid: c.sid, seq: 3, type: 'turn.started' },
      { sid: c.sid, seq: 4, type: 'message.user', text: 'the turn before' },
    ] });
    const sent = [], answers = [];
    eng.auto['session.send'] = (c) => { sent.push(c); return { ok: true }; };
    eng.auto['permission.answer'] = (c) => { answers.push(c); return { ok: true }; };
    const stops = [];
    eng.auto['session.interrupt'] = (c) => { stops.push(c.sid); return { ok: true }; };
    try {
      const cv = await viewWith('home-run', { toast: () => {}, settleMs: 20 });
      const S = cv._state;
      const ticks = [];
      const last = () => ticks[ticks.length - 1];
      const going = cv.run('  fix the far plane  ', (x) => ticks.push(x));
      await until(() => eng.streams === 1);
      eng.send({ v: 1, epoch: 'e', seq: 1, sid: null, t: 1, type: 'engine.hello', version: '0.3.12' });
      const r = await going;
      assert.deepEqual(r, { ok: true, sid: H, project: 'home' });
      assert.equal(cv.isOpen(), false, 'the room stays shut');
      assert.deepEqual(sent.map((c) => [c.sid, c.text]), [[H, 'fix the far plane']], 'said to the conversation as typed, in its own mode');
      assert.ok(cv.homeRunning() && last() && !last().done, 'followed from the start');
      const ev = (seq, e) => eng.send({ v: 1, epoch: 'e', seq, sid: H, t: 1000 + seq, ...e });
      // the turn that was running when the line went ends: not this one
      ev(5, { type: 'turn.ended', status: 'success' });
      await until(() => S.sessions.get(H)?.state !== 'running');
      assert.equal(ticks.filter((x) => x.done).length, 0, 'the turn before is not this one');
      ev(6, { type: 'turn.started' });
      ev(7, { type: 'message.user', text: 'fix the far plane' });
      ev(8, { type: 'tool.call', callId: 'c1', name: 'Bash', kind: 'bash', title: 'npm test', input: { command: 'npm test' } });
      await until(() => last()?.doing === 'Running npm test');
      assert.equal(last().project, 'home');
      ev(9, { type: 'permission.request', requestId: 'r1', callId: 'c1', tool: 'Bash', kind: 'bash', title: 'npm test', input: { command: 'npm test' }, preview: {}, risk: 'run' });
      await until(() => last()?.request);
      assert.deepEqual(last().request, { kind: 'permission', requestId: 'r1', tool: 'Bash', title: 'Bash: npm test' });
      assert.equal(last().doing, 'Waiting on you');
      assert.deepEqual(await cv.stop(H), { ok: true, error: undefined });
      assert.deepEqual(stops, [H], 'stopped from there as Esc stops it: the turn, by interrupt');
      assert.deepEqual(await cv.answer(H, 'r1', 'allow'), { ok: true, error: undefined });
      assert.deepEqual(answers.map((c) => [c.sid, c.requestId, c.decision, c.scope]), [[H, 'r1', 'allow', 'once']], 'answered this once, from the home screen');
      ev(10, { type: 'permission.resolved', requestId: 'r1', decision: 'allow' });
      ev(11, { type: 'tool.result', callId: 'c1', status: 'ok', output: { text: 'ok' } });
      await until(() => !last()?.request);
      // a host a command asks to reach (y3kode 0.3.31): the snapshot says what a yes lasts, and the host by its name;
      // one that does not read as a host is not named as one
      ev(12, { type: 'permission.request', requestId: 'r2', callId: null, tool: 'SandboxNetworkAccess', kind: 'other', title: 'Allow network connection to registry.npmjs.org?', input: { host: 'registry.npmjs.org' }, preview: {}, suggestions: [], risk: 'network', lasts: 'session' });
      await until(() => last()?.request);
      assert.deepStrictEqual(last().request, { kind: 'permission', requestId: 'r2', tool: 'SandboxNetworkAccess', title: 'SandboxNetworkAccess: Allow network connection to registry.npmjs.org?', lasts: 'session', host: 'registry.npmjs.org' });
      ev(13, { type: 'permission.resolved', requestId: 'r2', decision: 'allow', scope: 'session' });
      await until(() => !last()?.request);
      ev(14, { type: 'permission.request', requestId: 'r3', callId: null, tool: 'SandboxNetworkAccess', kind: 'other', title: 'Allow network connection?', input: { host: 'not a host' }, preview: {}, suggestions: [], risk: 'network', lasts: 'session' });
      await until(() => last()?.request);
      assert.deepStrictEqual(last().request, { kind: 'permission', requestId: 'r3', tool: 'SandboxNetworkAccess', title: 'SandboxNetworkAccess: Allow network connection?', lasts: 'session', host: '' });
      ev(15, { type: 'permission.resolved', requestId: 'r3', decision: 'deny' });
      await until(() => !last()?.request);
      ev(16, { type: 'message.start', id: 'm9' });
      ev(17, { type: 'message.block', id: 'm9', block: 0, kind: 'text', text: 'The far plane is **fixed**: it was clipping at 500 m.\n\n```js\nfar = 5000;\n```\nThe tests pass.' });
      ev(18, { type: 'message.end', id: 'm9' });
      ev(19, { type: 'turn.ended', status: 'success' });
      await until(() => last()?.done);
      const end = last().done;
      assert.deepEqual([end.outcome, end.project, end.ask], ['done', 'home', 'fix the far plane']);
      assert.match(end.did, /^The far plane is fixed: it was clipping at 500 m\./);
      assert.ok(/The tests pass\./.test(end.reply) && !/far = 5000|```/.test(end.reply), 'said aloud: the prose, never the code: ' + end.reply);
      assert.equal(last().request, null);
      assert.equal(cv.homeRunning(), false, 'ended once');
      const n = ticks.length;
      ev(20, { type: 'turn.started' });
      await new Promise((res) => setTimeout(res, 30));
      assert.equal(ticks.length, n, 'what comes after is not followed');
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a quick coder\'s whole turn over the stream before the send\'s own answer still ends the run from the home screen', async () => {
    const eng = companionEngine();
    const Q = 'b8b8b8b8b8b8b8b8';
    eng.auto['engine.hello'] = () => ({ ok: true, version: '0.3.12', epoch: 'e', providers: [], recent: [], sessions: [{ sid: Q, provider: 'claude', cwd: '/tmp/quick', title: null, mode: 'auto', state: 'idle', started: 1 }] });
    eng.auto['session.load'] = (c) => ({ ok: true, sid: c.sid, meta: null, live: true, events: [
      { sid: c.sid, seq: 2, type: 'session.started', provider: 'claude', cwd: '/tmp/quick', mode: 'auto', providerSessionId: 'p-quick' },
    ] });
    try {
      const cv = await viewWith('home-quick', { toast: () => {}, settleMs: 20 });
      const ticks = [];
      const going = cv.run('say hello', (x) => ticks.push(x));
      await until(() => eng.streams === 1);
      eng.send({ v: 1, epoch: 'e', seq: 1, sid: null, t: 1, type: 'engine.hello', version: '0.3.12' });
      await until(() => eng.waiting('session.send').length === 1);
      const ev = (seq, e) => eng.send({ v: 1, epoch: 'e', seq, sid: Q, t: 2000 + seq, ...e });
      ev(3, { type: 'turn.started' });
      ev(4, { type: 'message.user', text: 'say hello' });
      ev(5, { type: 'message.start', id: 'q1' });
      ev(6, { type: 'message.block', id: 'q1', block: 0, kind: 'text', text: 'Hello.' });
      ev(7, { type: 'message.end', id: 'q1' });
      ev(8, { type: 'turn.ended', status: 'success' });
      await until(() => ticks.some((x) => x.done));
      eng.waiting('session.send')[0].answer({ ok: true });
      assert.deepEqual(await going, { ok: true, sid: Q, project: 'quick' });
      assert.equal(ticks.filter((x) => x.done).length, 1, 'ended once');
      assert.equal(ticks[ticks.length - 1].done.did, 'Hello.');
      assert.equal(cv.homeRunning(), false);
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: a line from the home screen that cannot run from there says why: not paired here, or no conversation begun yet (the folders, in kode)', async () => {
    offline();
    const alone = await viewWith('home-unpaired', { toast: () => {} });
    assert.deepEqual(await alone.run('fix the far plane'), { ok: false, why: 'unpaired' });
    assert.deepEqual(await alone.run('   '), { ok: false, why: 'empty' });
    const eng = companionEngine();
    eng.auto['engine.hello'] = () => ({ ok: true, version: '0.3.12', epoch: 'e', providers: [], recent: [], sessions: [] });
    eng.auto['session.list'] = () => ({ ok: true, sessions: [] });
    const sent = [];
    eng.auto['session.send'] = (c) => { sent.push(c); return { ok: true }; };
    try {
      const cv = await viewWith('home-none', { toast: () => {}, settleMs: 20 });
      const going = cv.run('fix the far plane');
      await until(() => eng.streams === 1);
      eng.send({ v: 1, epoch: 'e', seq: 1, sid: null, t: 1, type: 'engine.hello', version: '0.3.12' });
      assert.deepEqual(await going, { ok: false, why: 'none' });
      assert.equal(sent.length, 0, 'nothing sent');
    } finally { offline(); globalThis.fetch = realFetch; }
  });

  await ok('the view: in the desktop app too, an engine that came back new goes on with the conversation on screen, by itself (2026-11-01)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    let push = null;
    window.y3kCode.onEvent = (fn) => { push = fn; return () => {}; };
    let liveNow = [{ sid: 'nw1', provider: 'claude', cwd: '/tmp/nw', title: null, mode: 'auto', state: 'idle', started: 1 }];
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'engine.hello') return { ok: true, version: '0.3.12', sessions: liveNow };
      if (o.cmd === 'session.load') return { ok: true, sid: o.sid, meta: null, live: true, events: [{ sid: o.sid, seq: 2, type: 'session.started', provider: 'claude', cwd: '/tmp/nw', mode: 'auto', providerSessionId: U(90) }] };
      if (o.cmd === 'session.list') return { ok: true, sessions: [{ sid: 'nw1', provider: 'claude', cwd: '/tmp/nw', providerSessionId: U(90), live: false }] };
      if (o.cmd === 'session.resume') return { ok: true, sid: 'nw2' };
      return { ok: true };
    };
    const cv = await viewWith('reborn', { toast: () => {}, settleMs: 5 });
    const S = cv._state;
    cv.open();
    await until(() => S.active === 'nw1');
    push({ v: 1, epoch: 'e1', seq: 3, sid: null, t: 1, type: 'notice', text: 'x' });
    liveNow = [];
    push({ v: 1, epoch: 'e2', seq: 1, sid: null, t: 2, type: 'engine.hello' });
    await until(() => S.active === 'nw2' && S.sessions.get('nw2')?.cwd);
    assert.deepEqual(asked('session.resume').map((o) => [o.sid, o.providerSessionId]), [['nw1', U(90)]]);
    assert.equal(asked('session.start').length, 0, 'no new conversation');
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  await ok('the view: a conversation continued that never comes over the stream is read from the engine: the room shows it, not the folders (2026-11-01)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.list') return { ok: true, sessions: [{ sid: 'rd1', provider: 'claude', cwd: '/tmp/rd', providerSessionId: U(92), live: false }] };
      if (o.cmd === 'session.resume') return { ok: true, sid: 'rd2' };
      if (o.cmd === 'session.load') return { ok: true, sid: o.sid, meta: null, live: o.sid === 'rd2', events: o.sid === 'rd2'
        ? [{ sid: 'rd2', seq: 1, type: 'session.started', provider: 'claude', cwd: '/tmp/rd', mode: 'auto', providerSessionId: U(92), prior: 'rd1' }]
        : [{ sid: 'rd1', seq: 1, type: 'session.started', provider: 'claude', cwd: '/tmp/rd', mode: 'auto', providerSessionId: U(92) }, { sid: 'rd1', seq: 2, type: 'message.user', text: 'the long thread' }] };
      return { ok: true };
    };
    const cv = await viewWith('read-it', { toast: () => {}, settleMs: 5 });
    const S = cv._state;
    cv.open();
    await until(() => S.sessions.get('rd2')?.cwd === '/tmp/rd');
    await until(() => asked('session.load').length === 2);
    assert.deepEqual(asked('session.load').map((o) => o.sid), ['rd2', 'rd1'], 'and the conversation it continues, to draw above it');
    await settle();
    tick();
    assert.equal(S.active, 'rd2');
    assert.equal($('div.cv-home').hidden, true, 'not the folders');
    assert.match($('div.cv-list').textContent, /the long thread/, 'the thread is on screen');
    assert.equal(asked('session.start').length, 0);
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  await ok('the view: "Continue it" on a conversation that never comes over the stream: read from the engine and drawn, with no folders to press (2026-11-01)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.resume') return { ok: true, sid: 'cl2' };
      if (o.cmd === 'session.load') return { ok: true, sid: o.sid, meta: null, live: o.sid === 'cl2', events: [{ sid: o.sid, seq: 1, type: 'session.started', provider: 'claude', cwd: '/tmp/cl', mode: 'auto', providerSessionId: U(97) }] };
      return { ok: true };
    };
    const cv = await viewWith('continue-it-late', { toast: () => {}, settleMs: 5 });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    cv._feed({ sid: 'cl1', type: 'session.started', provider: 'claude', cwd: '/tmp/cl', mode: 'auto', providerSessionId: U(97) });
    cv._feed({ sid: 'cl1', type: 'session.ended', reason: 'stopped' });
    tick();
    const go = $$('button.cv-link').find((b) => b.textContent === 'Continue it');
    assert.ok(go, 'the button');
    go.click();
    await until(() => S.sessions.get('cl2')?.cwd === '/tmp/cl');
    await settle();
    tick();
    assert.equal(S.active, 'cl2');
    assert.equal($('div.cv-home').hidden, true, 'the conversation, not the folders');
    assert.equal(asked('session.start').length, 0);
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  // THE CONVERSATION'S NAME (2026-11-02, y3kode 0.3.13). Colin: "give us an
  // option to name and rename the chat while keeping the singular thread".
  await ok('the view: the conversation is named in place — its name on the toolbar, pressed to write it, or /rename; nothing starts (2026-11-02)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.rename') { const t = o.name.trim().replace(/\s+/g, ' ') || null; return { ok: true, sid: o.sid, title: t, named: !!t }; }
      return { ok: true };
    };
    const toasts = [];
    const cv = await viewWith('name-it', { toast: (m) => toasts.push(m) });
    const S = cv._state;
    cv.open();
    await settle();
    tick();
    cv._hello({ version: '0.3.13' });
    cv._feed({ sid: 'nm1', type: 'session.started', provider: 'claude', cwd: '/tmp/nm', mode: 'auto', providerSessionId: U(98) });
    cv._feed({ sid: 'nm1', type: 'session.state', state: 'idle' });
    // the coder has a /rename of its own: the room's is the one that answers
    cv._feed({ type: 'provider.status', provider: 'claude', commands: [{ name: 'rename', description: 'the coder\'s' }, { name: 'compact', description: 'x' }] });
    // the engine's first-line title is not a name
    cv._feed({ sid: 'nm1', type: 'session.title', title: 'first thing I said' });
    tick();
    let chip = $('button.cv-name');
    assert.ok(chip, 'on the toolbar');
    assert.ok(chip.classList.contains('unnamed'));
    assert.equal(chip.textContent, 'name it');
    // pressed: written in place; Esc leaves it as it was
    chip.click();
    let input = $('input.cv-nameinput');
    assert.ok(input, 'written in place');
    assert.equal(input.value, '');
    input.value = 'not this';
    input.dispatch('keydown', { key: 'Escape' });
    await settle();
    tick();
    assert.equal(asked('session.rename').length, 0, 'Esc: nothing said');
    assert.equal($('input.cv-nameinput'), null);
    // Enter keeps it
    $('button.cv-name').click();
    input = $('input.cv-nameinput');
    input.value = 'orion and me';
    input.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.deepEqual(asked('session.rename').map((o) => [o.sid, o.name]), [['nm1', 'orion and me']]);
    chip = $('button.cv-name');
    assert.equal(chip.textContent, 'orion and me');
    assert.ok(!chip.classList.contains('unnamed'));
    assert.match(toasts.at(-1), /Named “orion and me”\. The same conversation\./);
    // /rename: the room's own, never sent to the coder
    const ta = $('textarea.cv-input');
    ta.value = '/rename  the long one ';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.deepEqual(asked('session.rename').at(-1).name.trim(), 'the long one');
    assert.equal($('button.cv-name').textContent, 'the long one');
    assert.equal(asked('session.send').length, 0, 'not sent to the coder');
    // another page renamed it: said here too
    cv._feed({ sid: 'nm1', type: 'session.title', title: 'from the other tab', named: true });
    tick();
    assert.equal($('button.cv-name').textContent, 'from the other tab');
    // nothing was started, nothing resumed, nothing stopped
    assert.equal(asked('session.start').length + asked('session.resume').length + asked('session.stop').length, 0);
    assert.equal(S.active, 'nm1');
    // a continuation carries the name it was given (the engine says so)
    cv._feed({ sid: 'nm2', type: 'session.started', provider: 'claude', cwd: '/tmp/nm', mode: 'auto', providerSessionId: U(98), prior: 'nm1', title: 'from the other tab', named: true });
    tick();
    assert.equal(S.active, 'nm2');
    assert.equal($('button.cv-name').textContent, 'from the other tab');
    // an engine before 0.3.13 says what it needs
    cv._hello({ version: '0.3.12' });
    $('button.cv-name').click();
    assert.equal($('input.cv-nameinput'), null);
    assert.match(toasts.at(-1), /needs y3kode 0\.3\.13/);
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  // CAPTIONS IN KODE ARE MESSAGES, AND THE PRESENCE THINKS ON THE MODEL IN USE (2026-11-02).
  // Colin: "text that gets output to the screen doesn't disappear and conflicts in kode -- in
  // kode, let's always have messages show up as a chat message"; "the 'plan with orion' feature
  // got caught stuck in fable ... it should always route to whatever the user is currently using".
  await ok('the view: a caption is a message in kode — grown in place, finished by the reply, a notice its own line, the person\'s words not repeated, the planning thread when there is no conversation; and the conversation\'s model is the presence\'s (2026-11-02)', async () => {
    bridge();
    const listeners = {};
    const realAdd = window.addEventListener;
    window.addEventListener = (t, fn) => { (listeners[t] ||= []).push(fn); };
    const store = new Map();
    const hadStore = 'localStorage' in globalThis;
    const realStore = globalThis.localStorage;
    globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    try {
      const cv = await viewWith('captions', { toast: () => {}, link: { companion: () => ({ name: 'orion' }), talk: () => {} } });
      const S = cv._state;
      cv.open();
      await settle();
      tick();
      const reply = (text) => (listeners['y3k:chat'] || []).forEach((fn) => fn({ detail: { role: 'presence', text } }));
      // no conversation yet: the planning thread is the conversation
      assert.equal(cv.caption('Let me', 'y3k'), true, 'kode did not take it');
      cv.caption('Let me think about that', 'y3k');
      reply('Let me think about that first.');
      assert.deepEqual(cv._plan().items.map((i) => [i.who, i.text]), [['presence', 'Let me think about that first.']], 'one line, finished by the reply');
      // a conversation on screen
      cv._feed({ sid: 'cp1', type: 'session.started', provider: 'claude', cwd: '/tmp/cp', mode: 'auto', model: 'opus' });
      cv._feed({ sid: 'cp1', type: 'session.state', state: 'idle' });
      tick();
      const ors = () => S.sessions.get('cp1').items.filter((i) => i.kind === 'orion').map((i) => i.text);
      cv.caption('Hello', 'y3k');
      cv.caption('Hello there, I', 'y3k');
      tick();
      assert.deepEqual(ors(), ['Hello there, I'], 'grown in place');
      reply('Hello there, I read it.');
      tick();
      assert.deepEqual(ors(), ['Hello there, I read it.'], 'the reply finished it, and was not written twice');
      // the next line is its own message; the person's own words are not repeated
      cv.caption('Claude Code on your computer did not answer; it said: limit.', 'y3k');
      assert.equal(cv.caption('what I just said', 'you'), true);
      tick();
      assert.deepEqual(ors(), ['Hello there, I read it.', 'Claude Code on your computer did not answer; it said: limit.']);
      assert.ok($('div.cv-list').textContent.includes('did not answer'), 'not drawn in the conversation');
      // the conversation's model goes to the presence (own-brain.js liveModel)
      assert.deepEqual(JSON.parse(store.get('y3k.liveModel')), { claude: 'opus' });
      cv._feed({ sid: 'cp1', type: 'model.changed', model: 'claude-fable-5-1' });
      tick();
      assert.deepEqual(JSON.parse(store.get('y3k.liveModel')), { claude: 'claude-fable-5-1' });
      cv.close();
      assert.equal(cv.caption('after', 'y3k'), false, 'a closed room takes captions');
    } finally {
      window.addEventListener = realAdd;
      if (hadStore) globalThis.localStorage = realStore; else delete globalThis.localStorage;
      delete window.y3kCode;
    }
  });

  await ok('source: the house hands captions to kode first, the overlay is hidden in kode, the presence thinks on the model in use, and a long prompt stays in the bar (2026-11-02)', () => {
    const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
    const css = readFileSync(join(ROOT, 'styles.css'), 'utf8');
    const own = readFileSync(join(ROOT, 'src/own-brain.js'), 'utf8');
    const social = readFileSync(join(ROOT, 'src/social.js'), 'utf8');
    assert.match(main, /if \(document\.body\.classList\.contains\('in-code'\) && social\.kodeCaption\?\.\(text, who\)\) return;/);
    assert.match(social, /kodeCaption: \(t, w\) => \(codeView \? codeView\.caption\(t, w\) : false\)/);
    assert.match(css, /body\.in-code #caption \{ display: none !important; \}/);
    assert.match(css, /body\.kode-chat \.cv-input \{ max-height: calc\(4\.5em \+ 12px\); overflow-y: auto; \}/);
    // kode's model still reaches the turn, now through the room's one answer (own-brain.js roomPick, 6 Dec 2026):
    // a model chosen for the room on the orb screen comes first, then kode's, then Settings' old choice
    // (test/own-brain-page.test.mjs holds the order)
    // (and the model a turn names, chosen where the person talks, comes before all of them: test/own-brain-page.test.mjs)
    assert.match(own, /const model = named \? \(named === 'default' \? null : named\) : roomModel\(job\.provider\);/);
    // (the room's own choice alone is roomChosen, what a page that shows no name says: since 7 Dec 2026)
    assert.match(own, /export function roomPick\(provider = 'claude'\) \{ return roomChosen\(provider\) \|\| liveModel\(provider\) \|\| ownModel\(provider\); \}/);
    assert.match(own, /export function roomChosen\(provider = 'claude'\) \{ return readModel\(ROOM_KEY, provider\); \}/);
  });

  await ok('the view: a second opinion is never the conversation picked up, marked or only titled (a row from before 0.3.12) (2026-11-01)', async () => {
    const asked = bridge();
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      await base(o);
      if (o.cmd === 'session.list') return { ok: true, sessions: [
        { sid: 'as2', provider: 'claude', cwd: '/tmp/as', providerSessionId: U(96), live: false, title: 'Compare: which is better?' },
        { sid: 'as1b', provider: 'claude', cwd: '/tmp/as', providerSessionId: U(99), live: false, title: 'Compare: these two files', aside: false, started: 0 },
        { sid: 'as1', provider: 'claude', cwd: '/tmp/as', providerSessionId: U(95), live: false, aside: true },
        { sid: 'as0', provider: 'claude', cwd: '/tmp/as', providerSessionId: U(94), live: false },
      ] };
      if (o.cmd === 'session.resume') return { ok: true, sid: 'as3' };
      return { ok: true };
    };
    const cv = await viewWith('not-aside', { toast: () => {}, settleMs: 5 });
    cv.open();
    await until(() => asked('session.resume').length === 1);
    // (one that says it is not one is the conversation, whatever its first line said: 2026-11-02)
    assert.deepEqual(asked('session.resume').map((o) => o.sid), ['as1b']);
    cv.close();
    window.y3kCode.cmd = base;
    delete window.y3kCode;
  });

  // The folders' one button said "Continue in <folder>" and started a new
  // conversation: every time the room fell back to them, that press lost the
  // thread. Nothing else on the page starts one.
  await ok('the view: "Continue in <folder>" continues that folder\'s conversation; a new one begins only when it has none, or after the person\'s /clear (2026-11-01)', async () => {
    const tool = { id: 'claude', label: 'Claude Code', installed: true, auth: 'ok', ready: true, modes: ['ask', 'auto'] };
    const recent = [{ path: '/tmp/fc', name: 'fc', provider: 'claude', mode: 'auto', lastUsed: 1 }];
    const room = async (tag, rows) => {
      const asked = bridge();
      const base = window.y3kCode.cmd;
      window.y3kCode.cmd = async (o) => {
        await base(o);
        if (o.cmd === 'engine.hello') return { ok: true, version: '0.3.12', providers: [tool], recent, sessions: [] };
        // (nothing is continued as the room opens, so the folders are what it shows)
        if (o.cmd === 'session.list') return { ok: true, sessions: o.cwd ? rows.filter((x) => x.cwd === o.cwd) : [] };
        if (o.cmd === 'workspace.open') return { ok: true, path: o.path, name: 'fc', findings: [], mode: 'auto' };
        if (o.cmd === 'session.resume') return { ok: true, sid: 'fc2' };
        if (o.cmd === 'session.start') return { ok: true, sid: 'fc3' };
        if (o.cmd === 'session.load') return { ok: true, sid: o.sid, meta: null, live: true, events: [{ sid: o.sid, seq: 1, type: 'session.started', provider: 'claude', cwd: '/tmp/fc', mode: 'auto', providerSessionId: U(93) }] };
        return { ok: true };
      };
      const cv = await viewWith(tag, { toast: () => {}, settleMs: 5 });
      cv.open();
      await until(() => asked('session.list').length === 1);
      await settle();
      tick();
      await until(() => { tick(); return !!$('button.ob-continue'); });
      return { asked, cv, end() { cv.close(); window.y3kCode.cmd = base; delete window.y3kCode; } };
    };

    // a folder with a conversation: it goes on
    const one = await room('folder-goes-on', [{ sid: 'fc1', provider: 'claude', cwd: '/tmp/fc', providerSessionId: U(93), live: false }]);
    assert.match($('button.ob-continue').textContent, /^Continue in fc/);
    $('button.ob-continue').click();
    await until(() => one.asked('session.resume').length === 1);
    assert.deepEqual(one.asked('session.resume').map((o) => [o.sid, o.providerSessionId, o.cwd]), [['fc1', U(93), '/tmp/fc']], 'the folder\'s own conversation');
    assert.deepEqual(one.asked('session.list').map((o) => o.cwd), [undefined, '/tmp/fc']);
    await until(() => one.cv._state.sessions.get('fc2')?.cwd === '/tmp/fc');
    await settle();
    tick();
    assert.equal(one.cv._state.active, 'fc2');
    assert.equal(one.asked('session.start').length, 0, 'nothing new was started');
    // the person's own /clear: the folders say so, and a press starts a new one
    const ta = $('textarea.cv-input');
    ta.value = '/clear';
    ta.dispatch('keydown', { key: 'Enter' });
    await until(() => { tick(); return !!$('button.ob-continue'); });
    assert.match($('button.ob-continue').textContent, /^Start in fc/, 'says what it does');
    $('button.ob-continue').click();
    await until(() => one.asked('session.start').length === 1);
    assert.equal(one.asked('session.resume').length, 1, 'not continued');
    one.end();

    // a folder with none: it begins
    const two = await room('folder-begins', []);
    $('button.ob-continue').click();
    await until(() => two.asked('session.start').length === 1);
    assert.equal(two.asked('session.resume').length, 0);
    two.end();
  });

  await ok('the view: a conversation that fills up is compacted on its own, at rest, once, told what to keep (2026-10-29)', async () => {
    const asked = bridge();
    const cv = await viewWith('compact', { toast: () => {} });
    cv.open();
    await settle();
    tick();
    cv._feed({ sid: 'cp', type: 'session.started', provider: 'claude', cwd: '/tmp/cp', mode: 'ask', providerSessionId: U(80) });
    cv._feed({ sid: 'cp', type: 'session.state', state: 'idle' });
    cv._feed({ sid: 'cp', type: 'usage.context', used: 150000, limit: 200000 });
    tick();
    await settle();
    assert.equal(asked('session.send').length, 0, '75%: not yet');
    cv._feed({ sid: 'cp', type: 'turn.started', t: Date.now() });
    cv._feed({ sid: 'cp', type: 'usage.context', used: 170000, limit: 200000 });
    tick();
    await settle();
    assert.equal(asked('session.send').length, 0, '85% mid-turn: not now');
    cv._feed({ sid: 'cp', type: 'turn.ended', status: 'success', t: Date.now() });
    cv._feed({ sid: 'cp', type: 'session.state', state: 'idle' });
    tick();
    await settle();
    const sent = asked('session.send');
    assert.equal(sent.length, 1, 'at rest: compacted');
    assert.equal(sent[0].sid, 'cp');
    assert.match(sent[0].text, /^\/compact Keep what matters to continuing this one conversation/);
    assert.match(sent[0].text, /how this person likes to work and what they have asked for; and what has passed between us/);
    cv._feed({ sid: 'cp', type: 'usage.context', used: 172000, limit: 200000 });
    cv._feed({ sid: 'cp', type: 'session.state', state: 'idle' });
    tick();
    await settle();
    assert.equal(asked('session.send').length, 1, 'asked once; the coder takes a moment to do it');
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: with a room chosen, it asks to make room before Claude Code would by itself, at nine tenths of where that is (y3kode 0.3.28)', async () => {
    const asked = bridge();
    const cv = await viewWith('compact-room', { toast: () => {} });
    cv.open();
    await settle();
    tick();
    cv._feed({ sid: 'cr', type: 'session.started', provider: 'claude', cwd: '/tmp/cr', mode: 'ask', providerSessionId: U(81) });
    cv._feed({ sid: 'cr', type: 'session.state', state: 'idle' });
    cv._feed({ sid: 'cr', type: 'usage.context', used: 140000, limit: 200000, percent: 70, threshold: 167000 });
    tick();
    await settle();
    assert.equal(asked('session.send').length, 0, '140k, and Claude Code would make room at 167k: not yet');
    cv._feed({ sid: 'cr', type: 'usage.context', used: 151000, limit: 200000, percent: 76, threshold: 167000 });
    cv._feed({ sid: 'cr', type: 'session.state', state: 'idle' });
    tick();
    await settle();
    const sent = asked('session.send');
    assert.equal(sent.length, 1, '151k: nine tenths of the way there, and still under 80% of the room');
    assert.match(sent[0].text, /^\/compact Keep what matters to continuing this one conversation/);
    cv.close();
    delete window.y3kCode;
  });

  // (24 Dec 2026, an hour of using kode: a hundred folders side by side)
  await ok('the view: the folder list is typed into: the rest hide, a redraw keeps it, and Enter opens the one left (24 Dec)', async () => {
    delete window.y3kCode;   // a browser, paired: only there is the list the page's own
    const had = 'localStorage' in globalThis, realStore = globalThis.localStorage, realFetch = globalThis.fetch;
    const kept = new Map([['y3k-code:pair',JSON.stringify({ port: 47821, token: 'tok' })]]);
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    const asked = [];
    const dirs = { '/h': ['y3k', 'y3k-wt-door', 'y3k-wt-worn', 'Lean'], '/h/y3k-wt-worn': ['src', 'test'], '/h/y3k': [] };
    globalThis.fetch = async (url, o = {}) => {
      if (String(url).includes('/v1/events')) return { ok: true, status: 200, body: new ReadableStream({}) };
      const c = o.body ? JSON.parse(o.body) : {};
      if (c.cmd !== 'workspace.browse') return { ok: true, status: 200, json: async () => ({ ok: true }) };
      asked.push(c.path || null);
      const path = c.path || '/h';
      return { ok: true, status: 200, json: async () => ({ ok: true, home: '/h', path, parent: path === '/h' ? null : '/h', entries: dirs[path].map((name) => ({ name, path: `${path}/${name}` })) }) };
    };
    const cv = await viewWith('findfolder', { toast: () => {} });
    try {
      cv.open();
      await settle();
      tick();
      $('button.cv-pick').click();
      await settle();
      tick();
      const find = () => $('div.cv-keyrow > input.cv-keyin');
      const shown = () => $$('button.cv-folderrow').filter((b) => !b.hidden).map((b) => b.querySelector('span.cv-fname').textContent);
      const type = (v) => { find().value = v; find().dispatch('input'); };
      const enter = async () => { find().dispatch('keydown', { key: 'Enter' }); await settle(); tick(); };
      assert.deepEqual(shown(), ['y3k', 'y3k-wt-door', 'y3k-wt-worn', 'Lean']);
      await enter();
      type('wt');
      assert.deepEqual(shown(), ['y3k-wt-door', 'y3k-wt-worn']);
      await enter();
      type('nothing like it');
      assert.deepEqual(shown(), []);
      await enter();
      assert.deepEqual(asked, [null], 'Enter opens nothing with none typed, two left, or none left');
      type('WORN');
      cv._feed({ type: 'workspace.recent', folders: [{ path: '/h/x', name: 'x' }] });   // the screen is drawn again
      tick();
      assert.equal(find().value, 'WORN', 'what was typed is still there');
      assert.deepEqual(shown(), ['y3k-wt-worn'], 'whatever the case');
      await enter();
      assert.deepEqual(asked, [null, '/h/y3k-wt-worn']);
      assert.equal(find().value, '', 'the folder stepped into begins empty');
      type('test');
      assert.deepEqual(shown(), ['..', 'test'], 'the way up stays');
      $('button.cv-folderrow').click();
      await settle();
      tick();
      type('y3k');
      await enter();
      assert.equal(asked.at(-1), '/h/y3k', 'a whole name opens its folder though longer names hold it too');
      assert.equal(find(), null, 'no folders inside: nothing to find');
      assert.ok(read('styles.css').includes('.cv-folderrow[hidden] { display: none; }'), 'a hidden grid row is really gone');
    } finally {
      cv.close();
      globalThis.fetch = realFetch;
      if (had) globalThis.localStorage = realStore; else delete globalThis.localStorage;
    }
  });

  await ok('the view: when y3kode runs as many sessions as it can, the folder screen lists them, each with a Stop (2026-10-08)', async () => {
    const asked = bridge();
    const cv = await viewWith('toomany', { toast: () => {} });
    const plain = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      if (o.cmd === 'workspace.open') { await plain(o); return { ok: true, path: '/tmp/f5', name: 'f5', mode: 'ask' }; }
      if (o.cmd === 'session.start') { await plain(o); return { ok: false, code: 'too-many', error: 'At most 4 sessions at once — stop one first.' }; }
      return plain(o);
    };
    cv.open();
    await settle();
    tick();
    cv._feed({ type: 'workspace.recent', folders: [{ path: '/tmp/f5', name: 'f5', mode: 'ask' }] });
    cv._feed({ sid: 'm0', type: 'session.started', provider: 'claude', cwd: '/tmp/m0', mode: 'ask' });   // the one on screen
    for (const [k, title] of [['m1', 'fix the tests'], ['m2', null], ['m3', 'write docs'], ['m4', 'refactor']]) cv._feed({ sid: k, type: 'session.started', provider: 'claude', cwd: '/tmp/' + k, mode: 'ask', title });
    cv._feed({ sid: 'm3', type: 'turn.started', t: Date.now() });
    tick();
    // to the folders, for a fifth: /clear on the one on screen (the way there now)
    const ta = $('textarea.cv-input');
    ta.value = '/clear';
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    tick();
    assert.equal(cv._state.active, null);
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['m0']);
    $('button.cv-folderrow').click();
    await settle();
    tick();
    assert.equal(asked('session.start').length, 1);
    assert.equal($('div.cv-note.err')?.textContent, 'y3kode is running as many sessions as it can at once. Stop one here, then choose the folder again.');
    let rows = [...$$('div.cv-fullrow')];
    assert.deepEqual(rows.map((r) => r.querySelector('span.cv-fulltitle').textContent), ['fix the tests', 'new session', 'write docs', 'refactor']);
    assert.deepEqual(rows.map((r) => r.querySelector('i.cv-live').className), ['cv-live ok', 'cv-live ok', 'cv-live run', 'cv-live ok'], 'each with its light');
    assert.equal(rows[0].querySelector('button.btn').textContent, 'Stop');
    assert.equal(rows[1].querySelector('button.btn').getAttribute('aria-label'), 'Stop m2');
    // a row keeps up with its session: one that starts working pulses
    cv._feed({ sid: 'm4', type: 'turn.started', t: Date.now() });
    tick();
    assert.equal([...$$('div.cv-fullrow')][3].querySelector('i.cv-live').className, 'cv-live run');
    // Stop on one mid-turn asks first, as /new does; Cancel stops nothing
    [...$$('div.cv-fullrow')][2].querySelector('button.btn').click();
    await settle();
    assert.equal($('h3.cv-dlg-title')?.textContent, 'Stop Claude in m3?');
    $('button.cv-dlg-no').click();
    await settle();
    tick();
    assert.equal(asked('session.stop').length, 1);
    assert.equal($$('div.cv-fullrow').length, 4);
    // Stop on one at rest: the same stop as /clear; then there is room, and the refusal goes
    [...$$('div.cv-fullrow')][0].querySelector('button.btn').click();
    await settle();
    tick();
    assert.deepEqual(asked('session.stop').map((o) => o.sid), ['m0', 'm1']);
    assert.equal($('div.cv-full'), null);
    assert.equal($('div.cv-note.err'), null);
    assert.equal(cv._state.active, null, 'still on the folders, to choose it again');
    // refused again (this engine always refuses): the three left are listed;
    // then one ends on its own, and there is room again, so the refusal goes too
    $('button.cv-folderrow').click();
    await settle();
    tick();
    rows = [...$$('div.cv-fullrow')];
    assert.deepEqual(rows.map((r) => r.querySelector('span.cv-fulltitle').textContent), ['new session', 'write docs', 'refactor']);
    cv._feed({ sid: 'm2', type: 'session.ended', reason: 'exited' });
    tick();
    assert.equal($('div.cv-full'), null, 'one ended on its own: room, no list');
    assert.equal($('div.cv-note.err'), null, 'and no refusal that is out of date');
    assert.equal(asked('session.stop').length, 2);
    cv.close();
    delete window.y3kCode;
  });

  await ok('the view: the turn\'s own line says for how long and at what; its clock runs only while a session on screen works and the page can be seen (2026-10-08)', async () => {
    const timers = new Map();
    let next = 1;
    const realSet = globalThis.setInterval, realClear = globalThis.clearInterval;
    globalThis.setInterval = (fn, ms) => { const id = next++; timers.set(id, { fn, ms }); return id; };
    globalThis.clearInterval = (id) => { timers.delete(id); };
    const vis = [];
    const add = document.addEventListener;
    document.addEventListener = (t, fn, c) => { if (t === 'visibilitychange') vis.push(fn); add(t, fn, c); };
    bridge();
    try {
      const cv = await viewWith('working', {});
      document.addEventListener = add;
      const seen = (v) => { document.visibilityState = v; vis.forEach((f) => f()); };
      const line = () => $('div.cv-working span.cv-worktext')?.textContent;
      const sec = () => [...timers.values()][0].fn();   // the clock's next second
      cv.open();
      await settle();
      tick();
      const sid = 'w1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/w1', mode: 'ask' });
      cv._feed({ sid: 'w2', type: 'session.started', provider: 'claude', cwd: '/tmp/w2', mode: 'ask' });
      tick();
      assert.equal(timers.size, 0, 'at rest: no clock');
      assert.equal($('div.cv-working'), null);
      cv._feed({ sid, type: 'turn.started', t: Date.now() - 65000 });
      tick();
      assert.equal(timers.size, 1, 'working, on screen, seen: one clock');
      assert.equal([...timers.values()][0].ms, 1000);
      assert.match(line(), /^Working 1:0[56]$/);
      assert.equal($('div.cv-strip').firstChild, $('div.cv-working'), 'at the head of the strip');
      cv._feed({ sid, type: 'tool.call', callId: 'b1', name: 'Bash', kind: 'bash', input: { command: 'npm test' } });
      tick();
      const text = $('div.cv-working span.cv-worktext').firstChild;
      sec();
      assert.match(line(), /^Working 1:0[567] · Running npm test$/);
      assert.equal($('div.cv-working span.cv-worktext').firstChild, text, 'one text node, rewritten');
      // waiting on you: the light goes amber and still
      cv._feed({ sid, type: 'permission.request', requestId: 'r1', callId: 'b1', tool: 'Bash', kind: 'bash', input: { command: 'npm test' }, preview: {} });
      tick();
      assert.match(line(), / · Waiting on you$/);
      assert.equal($('div.cv-working i.cv-live').className, 'cv-live ask');
      cv._feed({ sid, type: 'permission.resolved', requestId: 'r1', decision: 'allow' });
      tick();
      sec();
      assert.equal($('div.cv-working i.cv-live').className, 'cv-live run');
      // out of sight: no clock; seen again: the clock
      seen('hidden');
      assert.equal(timers.size, 0, 'the page hidden: stopped');
      seen('visible');
      assert.equal(timers.size, 1);
      // a session at rest on screen: no clock; back to the working one: the clock
      cv._show('w2');
      tick();
      assert.equal(timers.size, 0, 'the session on screen is at rest: stopped');
      assert.equal($('div.cv-working'), null);
      cv._show('w1');
      tick();
      assert.equal(timers.size, 1);
      // the turn lands: the clock stops, the line goes, its summary comes
      cv._feed({ sid, type: 'tool.result', callId: 'b1', status: 'ok' });
      cv._feed({ sid, type: 'turn.ended', status: 'success', t: Date.now() });
      tick();
      assert.equal(timers.size, 0, 'the turn landed: stopped');
      assert.equal($('div.cv-working'), null);
      assert.match($('div.cv-turnsum')?.textContent || '', /^Worked 1m [56]s$/);
      // a turn read back from the engine's file has no stamp: no time is made up
      cv._feed({ sid, type: 'turn.started' });
      tick();
      assert.equal(line(), 'Working');
      // /clear on the working session, Stop confirmed: home, and no clock
      // (review, 2026-10-08: the home screen never asked the clock again)
      assert.equal(timers.size, 1);
      const ta = $('textarea.cv-input');
      ta.value = '/clear';
      ta.dispatch('keydown', { key: 'Enter' });
      await settle();
      $('button.cv-dlg-yes')?.click();
      await settle();
      tick();
      assert.equal($('div.cv-home').hidden, false, 'home');
      assert.equal(timers.size, 0, 'left for home: stopped');
      cv.close();
      assert.equal(timers.size, 0, 'the room closed: stopped');
    } finally {
      globalThis.setInterval = realSet; globalThis.clearInterval = realClear;
      document.addEventListener = add;
      delete document.visibilityState;
      delete window.y3kCode;
    }
  });

  // KEEP GOING (2026-10-31, y3kode 0.3.11): the switch in the toolbar. Colin:
  // "a system that when a switch is turned on in the kode screen, you
  // intelligently continue working as soon as rates refresh, and if you have
  // nothing to work on, you have free reign". The engine keeps the
  // conversation (test/code-engine.test.mjs); the page has the switch, the
  // consent, the note under the toolbar, and draws the switch's lines as its own.
  console.log('\nkeep going:');
  {
    const hadStore = 'localStorage' in globalThis;
    if (!hadStore) { const m = new Map(); globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }
    const sent = [];
    // (the hello answers nothing of sessions — an answer with none would end the one on screen; the version comes by cv._hello)
    window.y3kCode = { cmd: async (o) => { sent.push(o); if (o.cmd === 'keep.set') return { ok: true, on: !!o.on, sid: o.sid || null, since: Date.now(), waiting: o.on ? { until: Date.now() + 300000, reason: 'idle' } : null, paused: null, fails: 0 }; return { ok: true }; }, onEvent: () => () => {}, since: async () => [] };
    const asked = (c) => sent.filter((o) => o.cmd === c);

    await ok('the switch asks once, in the site\'s words, then keeps the conversation on the screen; its note says what it waits for; its lines are drawn as its own; off is one press', async () => {
      const toasts = [];
      const cv = await viewWith('keep', { toast: (m) => toasts.push(m), link: { companion: () => null } });
      const sid = 'kp1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/kp1', mode: 'auto' });
      cv._feed({ sid, type: 'session.state', state: 'idle' });
      cv.open();
      await settle();
      tick();
      cv._hello({ version: '0.3.11' });   // an engine with the switch
      const sw = $('button.cv-keep');
      assert.ok(sw, 'no switch in the toolbar');
      assert.equal(sw.getAttribute('aria-pressed'), 'false');
      assert.ok(/plan.s limit lifts/.test(sw.title), sw.title);
      sw.click();
      await settle();
      const card = document.querySelector('div.consent-card');   // the site's own dialog, outside the room
      assert.ok(card, 'turning it on did not ask (' + JSON.stringify(toasts) + ')');
      assert.equal(card.querySelector('h3.consent-title').textContent, 'Keep going on its own?');
      assert.match(card.querySelector('p.consent-note').textContent, /spending your plan/);
      assert.match(card.querySelector('p.consent-note').textContent, /in ask or plan it waits for you/);
      assert.equal(asked('keep.set').length, 0, 'switched on before the answer');
      card.querySelector('button.consent-cancel').click();
      await settle();
      assert.equal(asked('keep.set').length, 0, 'cancel switched it on');
      sw.click();
      await settle();
      document.querySelector('div.consent-card button.consent-once').click();
      await settle();
      assert.deepEqual(asked('keep.set').map((o) => [o.on, o.sid]), [[true, sid]], 'on keeps the conversation on the screen');
      tick();
      assert.equal(cv._keep()?.on, true);
      assert.equal($('button.cv-keep').getAttribute('aria-pressed'), 'true');
      assert.match($('div.cv-keepnote').textContent, /Keeping going · nothing is waiting; it chooses what to do next at/);
      // (y3kode 0.3.52) a turn the connection cut off: it says when it tries again; and, beside whatever it waits
      // for, that the computer would be asleep by then, when it would be
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 60e3, reason: 'net' }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /^Keeping going · the connection dropped; it tries again at \S+ ?\S* · switch off$/);
      cv._feed({ type: 'awake.changed', able: true, on: true, held: 'wait', why: 'keep', plugged: false });
      tick();
      assert.match($('div.cv-keepnote').textContent, / · on battery this computer sleeps when it is idle: plug it in to keep going · switch off$/);
      cv._feed({ type: 'awake.changed', able: true, on: false, held: null, why: null, plugged: null });
      tick();
      assert.match($('div.cv-keepnote').textContent, / · this computer may be asleep by then: staying awake is switched off · switch off$/);
      cv._feed({ type: 'awake.changed', able: true, on: true, held: 'wait', why: 'keep', plugged: true });
      tick();
      assert.doesNotMatch($('div.cv-keepnote').textContent, /asleep|battery/, 'plugged in and held: nothing to warn of');
      cv._feed({ type: 'awake.changed', able: false, on: true, held: null });
      tick();
      // the engine says what it waits for: the limit, then the line it sent
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 3600e3, reason: 'limit' }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /your plan's limit lifts at .*; it goes on then/);
      // (0.3.34) one model's own limit: the step it is about to take, then the model it goes on with, and until when
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 3e3, reason: 'step', from: 'fable', to: 'opus' }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /Keeping going · Fable's own limit was reached; it goes on with Opus in a moment/);
      // the person chose the default while the step was coming; a move the picker refused waits for Fable's own limit
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 3e3, reason: 'step', from: 'fable', to: null, picked: null }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /Keeping going · Fable's own limit was reached; it goes on with the model you chose in a moment/);
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 3600e3, reason: 'limit', fam: 'fable', known: true }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /Keeping going · Fable's own limit resets at .*; it goes on then/);
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 900e3, reason: 'limit', fam: 'fable', known: false }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /Keeping going · Fable's own limit was reached; it tries again at /);
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 300e3, reason: 'idle' }, paused: null, fails: 0, stepped: { from: null, steps: [{ fam: 'fable', until: null, at: Date.now() }], now: 'opus' } });
      tick();
      assert.match($('div.cv-keepnote').textContent, /nothing is waiting; it chooses what to do next at .* · on Opus until Fable's limit resets/);
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 300e3, reason: 'idle' }, paused: null, fails: 0, stepped: { from: 'fable', steps: [{ fam: 'fable', until: null, at: Date.now() }, { fam: 'opus', until: null, at: Date.now() }], now: 'sonnet' } });
      tick();
      assert.match($('div.cv-keepnote').textContent, / · on Sonnet until Fable's or Opus's limit resets/);
      cv._feed({ type: 'keep.changed', on: true, sid, since: Date.now(), waiting: { until: Date.now() + 3600e3, reason: 'limit' }, paused: null, fails: 0 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /your plan's limit lifts at .*; it goes on then/);
      assert.ok(!/ · on /.test($('div.cv-keepnote').textContent), 'a step that is over is still said');
      cv._feed({ sid, type: 'message.user', text: '[keep going] The plan\'s limit has lifted. Go on from where you stopped.', auto: 'keep' });
      tick();
      const line = $('div.it.us.auto');
      assert.ok(line, 'the switch\'s line is drawn as the person\'s');
      assert.equal(line.querySelector('div.us-note').textContent, 'keep going, on its own');
      assert.match(line.querySelector('div.us-text').textContent, /^\[keep going\]/);
      cv._feed({ sid, type: 'message.user', text: 'wait, me' });
      tick();
      const own = [...room().querySelectorAll('div.it.us')].find((n) => !n.classList.contains('auto'));
      assert.ok(own && !own.querySelector('div.us-note'), 'the person\'s own line is labelled');
      // the engine revived the conversation on its own (after a restart): the room follows it under its new id
      cv._feed({ sid, type: 'session.ended', reason: 'exit' });
      cv._feed({ sid: 'kp2', type: 'session.started', provider: 'claude', cwd: '/tmp/kp1', mode: 'auto', prior: sid });
      cv._feed({ type: 'keep.changed', on: true, sid: 'kp2', waiting: null, paused: null, fails: 0 });
      await settle(); tick();
      assert.equal(cv._state.active, 'kp2', 'the room stayed on the ended conversation while the switch went on in its continuation');
      cv._feed({ sid: 'kp2', type: 'session.state', state: 'idle' });
      // paused, it says so; off is one press, no question asked
      cv._feed({ type: 'keep.changed', on: true, sid, waiting: null, paused: 'errors', fails: 3 });
      tick();
      assert.match($('div.cv-keepnote').textContent, /paused: three turns of its own failed/);
      $('div.cv-keepnote button.cv-link').click();
      await settle();
      assert.deepEqual(asked('keep.set').map((o) => o.on), [true, false], 'off is not one press');
      assert.ok(!document.querySelector('div.consent-card'), 'off asked a question');
      cv._feed({ type: 'keep.changed', on: false, sid: null, waiting: null, paused: null, fails: 0 });
      tick();
      assert.ok(!$('div.cv-keepnote'), 'the note stays when it is off');
      assert.equal($('button.cv-keep').getAttribute('aria-pressed'), 'false');
      // an engine from before the switch is told to update, and not asked
      sent.length = 0;
      cv._hello({ version: '0.3.10' });
      $('button.cv-keep').click();
      await settle();
      assert.ok(!document.querySelector('div.consent-card') && asked('keep.set').length === 0, 'an older engine was asked to keep going');
      cv.close();
    });

    // AFTER A LIMIT, GO ON BY ITSELF (y3kode 0.3.27, wake.mjs). Colin, 7 Dec 2026: "we need a way to automatically
    // keep u going when the rate resets". One line in the dock when the plan's limit stops the conversation; the
    // choice in the site's words (always · just this time · no); armed, when it goes, with cancel one press away.
    await ok('after a limit: one line where the person types, the choice in the site\'s words, and when it goes on by itself', async () => {
      sent.length = 0;
      const toasts = [];
      const cv = await viewWith('wake', { toast: (m) => toasts.push(m), link: { companion: () => null } });
      const sid = 'wk1';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/wk1', mode: 'auto' });
      cv._feed({ sid, type: 'session.state', state: 'idle' });
      cv.open();
      await settle();
      tick();
      cv._hello({ version: '0.3.27', wake: true });
      assert.ok(!$('div.cv-wake'), 'nothing to say before a refusal');
      // (on the minute: armed, it goes at the reset plus 20 seconds of grace, the same minute)
      const resetsAt = Math.floor((Date.now() + 2 * 3600e3) / 60000) * 60000;
      const said = new Date(resetsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/[\s\u202f]*([AaPp])\.?\s?[Mm]\.?$/, (m, x) => ` ${x.toLowerCase()}m`);
      const offered = () => cv._feed({ sid, type: 'wake.changed', state: 'offered', resetsAt, until: resetsAt + 20000, by: null });
      offered();
      tick();
      const line = $('div.cv-wake');
      assert.ok(line, 'the refusal is not said where the person types');
      assert.equal(line.querySelector('span.cv-small').textContent, `The plan's limit is reached. It resets at ${said}.`);
      if (/^\d{1,2}:\d{2} [ap]m$/.test(said)) assert.match(said, /^\d{1,2}:\d{2} [ap]m$/, 'as 12:20 am');
      // "just this time"
      line.querySelector('button.cv-link').click();
      await settle();
      let card = document.querySelector('div.consent-card');
      assert.ok(card, 'it went on by itself without asking');
      assert.equal(card.querySelector('h3.consent-title').textContent, 'Go on by itself when the limit resets?');
      assert.match(card.querySelector('p.consent-note').textContent, /spends your plan as it would if you wrote it, and it works with this page closed/);
      assert.deepEqual([...card.querySelectorAll('button')].map((b) => b.textContent), ['no', 'just this time', 'always']);
      card.querySelector('button.consent-once').click();
      await settle();
      // (the reset's sheet names no model: it never arms a step)
      assert.deepEqual(asked('wake.arm').map((o) => [o.sid, o.to]), [[sid, undefined]]);
      assert.equal(asked('wake.set').length, 0, 'once is not always');
      cv._feed({ sid, type: 'wake.changed', state: 'armed', resetsAt, until: resetsAt + 20000, by: 'once' });
      tick();
      assert.equal($('div.cv-wake').querySelector('span.cv-small').textContent, `Going on by itself at ${said}`);
      assert.deepEqual([...$('div.cv-wake').querySelectorAll('button')].map((b) => b.textContent), ['cancel'], 'just this time: cancel, and nothing about always');
      $('div.cv-wake button.cv-link').click();
      await settle();
      assert.deepEqual(asked('wake.cancel').map((o) => o.sid), [sid], 'cancel is one press');
      cv._feed({ sid, type: 'wake.changed', state: 'none', resetsAt: null, until: null, by: null, why: 'no' });
      tick();
      assert.ok(!$('div.cv-wake'), 'the line stays after it is called off');
      // "no"
      offered(); tick();
      $('div.cv-wake button.cv-link').click();
      await settle();
      document.querySelector('div.consent-card button.consent-cancel').click();
      await settle();
      assert.equal(asked('wake.cancel').length, 2, 'no is no');
      assert.equal(asked('wake.arm').length, 1);
      // "always": kept by the engine for the account; armed, the line can turn it back to asking
      offered(); tick();
      $('div.cv-wake button.cv-link').click();
      await settle();
      document.querySelector('div.consent-card button.consent-always').click();
      await settle();
      assert.deepEqual(asked('wake.set').map((o) => o.always), [true]);
      cv._feed({ sid, type: 'wake.changed', state: 'armed', resetsAt, until: resetsAt + 20000, by: 'always' });
      tick();
      const each = [...$('div.cv-wake').querySelectorAll('button')].find((b) => b.textContent === 'ask me each time');
      assert.ok(each, 'always, with no way back to asking');
      each.click();
      await settle();
      assert.deepEqual(asked('wake.set').map((o) => o.always), [true, false]);
      assert.equal(globalThis.localStorage.getItem('y3k.consent.kode-wake'), null, 'this browser still answers always without asking');
      // a browser that remembers "always" (another account's, or before "ask me each time" on another device) is not
      // taken for it: the engine says always is off for this account, so the sheet is shown
      globalThis.localStorage.setItem('y3k.consent.kode-wake', 'always');
      const sets = asked('wake.set').length;
      offered(); tick();
      $('div.cv-wake button.cv-link').click();
      await settle();
      assert.ok(document.querySelector('div.consent-card'), 'the browser\'s remembered always answered for the account');
      document.querySelector('div.consent-card button.consent-cancel').click();
      await settle();
      assert.equal(asked('wake.set').length, sets, 'always turned on with no sheet');
      // what it sends is drawn as its own, never the person's
      // (the wake's own line since 8 Dec, y3k-code/wake.mjs WAKE_LINE; drawn by its auto mark, not its words)
      cv._feed({ sid, type: 'message.user', text: '[after the limit] The plan\'s limit has reset. Go on from where it stopped you.', auto: 'wake' });
      cv._feed({ sid, type: 'wake.changed', state: 'none', resetsAt: null, until: null, by: null, why: 'sent' });
      tick();
      const auto = $('div.it.us.auto');
      assert.ok(auto, 'its line is drawn as the person\'s');
      assert.equal(auto.querySelector('div.us-note').textContent, 'went on by itself, after the limit');
      assert.ok(!$('div.cv-wake'));
      // another conversation's refusal is not said in this one
      cv._feed({ sid: 'wk-other', type: 'wake.changed', state: 'offered', resetsAt, until: resetsAt + 20000, by: null });
      tick();
      assert.ok(!$('div.cv-wake'), 'another conversation\'s refusal is said here');
      cv.close();
    });
    // (y3kode 0.3.37) ONE MODEL'S OWN LIMIT: the step named where the person types, its own sheet and its own always
    // (kept by the engine as steps); armed, it goes a few seconds on; "ask me each time" takes back both
    await ok('one model\'s own limit: the step said where the person types, its own sheet and always, and ask me each time takes back both', async () => {
      sent.length = 0;
      const cv = await viewWith('wakestep', { toast: () => {}, link: { companion: () => null } });
      const sid = 'wk2';
      cv._feed({ sid, type: 'session.started', provider: 'claude', cwd: '/tmp/wk2', mode: 'auto' });
      cv._feed({ sid, type: 'session.state', state: 'idle' });
      cv.open();
      await settle();
      tick();
      cv._hello({ version: '0.3.37', wake: true });
      const step = { from: 'fable', to: 'opus' };
      const offered = () => cv._feed({ sid, type: 'wake.changed', state: 'offered', resetsAt: null, until: Date.now() + 900000, by: null, step });
      offered(); tick();
      const line = $('div.cv-wake');
      assert.ok(line, 'the step is not said where the person types');
      assert.equal(line.querySelector('span.cv-small').textContent, 'Fable\'s own limit is reached.');
      assert.deepEqual([...line.querySelectorAll('button')].map((b) => b.textContent), ['Go on, on Opus']);
      // a browser that remembers the step's "always" is not taken for it: the engine says it is off for this account
      globalThis.localStorage.setItem('y3k.consent.kode-wake-step', 'always');
      line.querySelector('button.cv-link').click();
      await settle();
      const card = document.querySelector('div.consent-card');
      assert.ok(card, 'it moved the model without asking');
      assert.equal(card.querySelector('h3.consent-title').textContent, 'Go on by itself on Opus?');
      const note = card.querySelector('p.consent-note').textContent;
      assert.match(note, /"Fable's own limit was reached, so y3kode moved this conversation to Opus\. Go on from where it stopped you/);
      assert.match(note, /It does not move the conversation back by itself/);
      assert.deepEqual([...card.querySelectorAll('button')].map((b) => b.textContent), ['no', 'just this time', 'always']);
      card.querySelector('button.consent-once').click();
      await settle();
      // (its yes names the step it showed: the engine arms nothing else on it)
      assert.deepEqual(asked('wake.arm').map((o) => [o.sid, o.to]), [[sid, 'opus']]);
      assert.equal(asked('wake.set').length, 0, 'once is not always');
      cv._feed({ sid, type: 'wake.changed', state: 'armed', resetsAt: null, until: Date.now() + 3000, by: 'once', step });
      tick();
      assert.equal($('div.cv-wake').querySelector('span.cv-small').textContent, 'Moving to Opus and going on, in a moment');
      assert.deepEqual([...$('div.cv-wake').querySelectorAll('button')].map((b) => b.textContent), ['cancel']);
      $('div.cv-wake button.cv-link').click();
      await settle();
      assert.deepEqual(asked('wake.cancel').map((o) => o.sid), [sid], 'cancel is one press');
      cv._feed({ sid, type: 'wake.changed', state: 'none', resetsAt: null, until: null, by: null, why: 'no' });
      tick();
      assert.ok(!$('div.cv-wake'));
      // "always": the step's own, said to the engine as the step's
      offered(); tick();
      $('div.cv-wake button.cv-link').click();
      await settle();
      document.querySelector('div.consent-card button.consent-always').click();
      await settle();
      assert.deepEqual(asked('wake.set').map((o) => [o.always, o.step]), [[true, true]]);
      cv._feed({ sid, type: 'wake.changed', state: 'armed', resetsAt: null, until: Date.now() + 3000, by: 'always', step });
      tick();
      const each = [...$('div.cv-wake').querySelectorAll('button')].find((b) => b.textContent === 'ask me each time');
      assert.ok(each, 'always, with no way back to asking');
      globalThis.localStorage.setItem('y3k.consent.kode-wake', 'always');
      each.click();
      await settle();
      assert.deepEqual(asked('wake.set').map((o) => o.always), [true, false]);
      assert.equal(asked('wake.set')[1].step, undefined, 'ask me each time is said for both, not the step alone');
      assert.equal(globalThis.localStorage.getItem('y3k.consent.kode-wake-step'), null, 'this browser still answers the step always');
      assert.equal(globalThis.localStorage.getItem('y3k.consent.kode-wake'), null, 'this browser still answers the reset always');
      cv.close();
    });
    if (!hadStore) delete globalThis.localStorage;
  }
}

await ok('the stylesheet: a rise only on entry, a pane frosted only at the top tier, motion on the compositor, stilled in smooth', () => {
  const css = read('styles.css');
  const code = css.slice(css.indexOf('/* ===== y3k CODE'));
  assert.match(code, /\n\.it \{ min-width: 0; \}/, '.it itself does not animate');
  assert.match(code, /\n\.it\.enter \{ animation: cv-rise /);
  // 2026-10-06: the room runs behind the pane now, so the pane is glass — but
  // the blur is a viewport-scale one and follows the tier: only at
  // data-glass="all", never in the base rule, solid in smooth.
  const pane = code.slice(code.indexOf('.cv-pane {'), code.indexOf('}', code.indexOf('.cv-pane {')));
  assert.ok(!/backdrop-filter/.test(pane), 'the pane blurs at every tier — gfx.js measured that at 12 → 20 fps');
  // 2026-10-29, THE FRESH LOOK: there is no pane — the glass is each bubble's
  // own, under the same rules (the frost at the top tier only, solid in smooth).
  assert.match(code, /\.cv-pane \{ background: none; \}/, 'the pane paints a ground behind the bubbles again');
  assert.match(code, /html\[data-glass="all"\] \.code-root \.it:is\(\.as, \.us, \.tl, \.or, \.pm, \.qs, \.pl\) \{[^}]*backdrop-filter: blur/, 'the bubbles are not frosted at the top tier');
  assert.match(code, /html\[data-gfx="smooth"\] \.code-root \.it:is\(\.as, \.us, \.tl, \.or, \.pm, \.qs, \.pl\) \{ background-color: #13161d !important; \}/, 'the bubbles are not solid in smooth');
  // and the last word on the ground is the room's: the liquid-glass block
  // paints its own still ground, and this rule, after it, takes it away
  const last = code.lastIndexOf('.code-root { background: transparent; }');
  assert.ok(last > code.indexOf('y3kode IN LIQUID GLASS'), 'the kode root has a ground of its own again, after the glass — the hard break at the orb\'s column');
  assert.ok(!/@property --cv-ang/.test(css), 'no registered-property orbit');
  assert.match(code, /@keyframes cv-orbit \{ from \{ transform: [^}]*\} to \{ transform: [^}]*rotate\(360deg\)/);
  assert.match(code, /@keyframes cv-ring \{ from \{ transform: scale\(1\); opacity: 1; \}/);
  assert.match(code, /\.th-shimmer \{[^}]*animation: cv-breathe/);
  assert.ok(!/@keyframes cv-shimmer/.test(code), 'the shimmer is not a moving background');
  const still = ':root:is([data-gfx="smooth"], [data-motion="less"])';
  for (const sel of [' .cv-orbit::before', ' .code-root .pm-pulse::after', ' .code-root :is(.th-shimmer, .cv-live)']) assert.ok(code.includes(still + sel), sel);
  // 2026-11-17 (Colin: "when a shell is running, the loading icon doesn't move at all"): the smooth tier keeps the small
  // spinners turning (a running shell read as halted); less motion, chosen, stills them, as a ring round a dot
  assert.ok(!code.includes(still + ' .code-root :is(.th-shimmer, .td-spin'), 'the smooth tier stills the spinners again');
  assert.ok(code.includes(':root[data-motion="less"] .code-root :is(.td-spin, .tl-status i)'), 'less motion no longer stills them');
  assert.match(code, /:root\[data-motion="less"\] \.code-root :is\(\.td-spin, \.tl-status\.st-running i\) \{ border-right-color: #ffbd2e; background: radial-gradient/, 'stilled, a running ring is not drawn as a whole ring round a dot');
  assert.match(code, /\.tl-status\.st-running i \{[^}]*animation: cv-spin/, 'a running tool is not a turning ring');
  assert.match(code, /\.cv-scroll \{ contain: strict; \}/);
  assert.match(code, /content-visibility: auto; contain-intrinsic-size: auto 160px;/);
  assert.match(code, /body\.code-shifting #stage \{ opacity: 0; \}/);
  assert.match(code, /body:is\(\.code-shifting, \.code-settling\) #stage \{ transition: opacity 0\.2s ease; \}/);
  assert.match(code, /animation: cv-in 0\.2s ease; \}/);
  assert.match(code, /\.code-root\.leaving \{ opacity: 0; transition: opacity 0\.2s ease;/);
});

await ok('liquid glass: every action its own panel, drawn not blurred, settling in on the compositor, stilled for less motion', () => {
  const css = read('styles.css');
  const lg = css.slice(css.indexOf('/* ===== y3kode IN LIQUID GLASS'), css.indexOf('/* ===== A FINGER IS NOT A CURSOR'));
  assert.ok(lg.length > 2000, 'the glass block is there');
  // every kind of item wears the rim, and so does the composer. Send, stop and the maker's mark wear none since 30 Nov
  // 2026: they are glyphs poured in unimat, with no bead to ring (the block "kode IN UNIMAT"; Colin, 29 Nov 2026)
  const rim = lg.slice(0, lg.indexOf('{', lg.indexOf('/* the rim:')));
  for (const sel of ['.it.us::after', '.it.as::after', '.it.tl::after', '.it.or::after', '.it.sys::after', '.it.pm::after', '.it.qs::after', '.it.pl::after',
    '.cv-pane::after', '.cv-bar::after', '.cv-composer::after']) assert.ok(rim.includes(sel), sel + ' has no rim');
  for (const sel of ['.cv-whoface::after', '.cv-send::after']) assert.ok(!rim.includes(sel), sel + ' is a bead of glass again');
  // drawn, not computed: the one live blur is the drawer's, and only where the
  // glass is all. It runs the pane's full height over a transcript that moves on
  // every frame of a turn, so it is a viewport-scale blur, and small (mid, the
  // default tier) drops those.
  const blurs = (lg.match(/[^;{}]*backdrop-filter:[^;]*/g) || []).filter((b) => !/backdrop-filter: none$/.test(b));
  assert.ok(blurs.every((b) => /blur\(24px\)/.test(b)) && blurs.length === 2, 'a panel blurs: ' + blurs.join(' | '));
  assert.match(lg, /\n\.cv-drawer \{[^}]*backdrop-filter: blur\(24px\)/);
  const unfrosted = /\n:root:is\(\[data-glass="small"\], \[data-glass="none"\]\) \.cv-drawer \{([^}]*)\}/.exec(lg);
  assert.ok(unfrosted, 'the drawer still re-blurs a streaming turn at small, every frame');
  assert.match(unfrosted[1], /backdrop-filter: none; -webkit-backdrop-filter: none;/);
  // drawn glass, dense: a thin body would show the transcript through it sharp
  const body = [...unfrosted[1].matchAll(/rgba\((?!255, 255, 255)\d+, \d+, \d+, ([\d.]+)\)/g)].map((m) => +m[1]);
  assert.ok(body.length >= 2 && body.every((a) => a >= 0.94), 'the unfrosted drawer is see-through: ' + body.join(', '));
  // settling in moves only transform and opacity (the blur-melt only on high, never with less motion)
  const kf = (name) => (lg.match(new RegExp(`@keyframes ${name} \\{[^\\n]*`)) || [''])[0];
  assert.ok(kf('lg-in') && !/filter|top|left|height|width|margin/.test(kf('lg-in').replace(/@keyframes lg-in/, '')), kf('lg-in'));
  assert.match(lg, /:root\[data-gfx="high"\]:not\(\[data-motion="less"\]\) \.code-root \.it\.enter \{ animation-name: lg-melt; \}/);
  assert.match(lg, /:root\[data-motion="less"\] \.code-root \.it\.enter::before \{ display: none; \}/);
  // less motion and Smooth still the entry (the Code block's own list covers .it)
  assert.ok(css.includes(':root:is([data-gfx="smooth"], [data-motion="less"]) :is(.code-root, .code-root .it, .cv-drawer),'));
  // the glint is not the item's settling: enter() waits for the item's own animation
  assert.match(read('src/code/code-view.js'), /e\.target !== el \|\| e\.pseudoElement/);
  // send and stop are glyphs poured in unimat, no bead under either (30 Nov 2026; they were a clear bead and a red one):
  // the arrow, and stop in the thought tab's close red, poured with that light's own tint
  // (…in the pane, and in the site's chat bar, where the composer lives since 2026-10-29)
  assert.match(lg, /:is\(\.cv-pane, \.cv-composer\) \.cv-send \{[^}]*background: none; box-shadow: none;/);
  assert.match(lg, /:is\(\.cv-pane, \.cv-composer\) \.cv-send\.stop \{[^}]*background: none; box-shadow: none; \}/);
  assert.ok(!/\.cv-send[^{]*\{[^}]*radial-gradient/.test(lg), 'send or stop is a bead of glass again');
});

await ok('the stylesheet: no tab strip, no "+", no × (one conversation, forever; 2026-10-29); the turn\'s light stills with the rest (2026-10-08)', () => {
  const css = read('styles.css');
  for (const gone of ['.cv-tabs', '.cv-tab ', '.cv-tab.', '.cv-tabx', '.cv-tabwrap', '.cv-new', '.cv-tabdot']) assert.ok(!css.includes(gone), gone + ' is gone');
  assert.ok(!/cv-tab|cv-new|renderTabs|closeTab|Past sessions/.test(read('src/code/code-view.js')), 'and nothing draws one');
  // the turn's light is the running light, which Smooth, less motion and reduced motion still
  assert.match(read('src/code/code-view.js'), /work\.dot = h\('i\.cv-live\.run'\)/);
  assert.match(css, /\n\.cv-live\.ask \{ background: #ffbd2e; \}/);
  assert.match(css, /\n\.cv-worktext \{[^}]*white-space: nowrap;/, 'one line, cut, never wrapped as its words change');
  assert.match(css, /\.code-root \.it\.sys\.cv-turnsum::after \{ display: none; \}/, 'the summary is a hairline, not a pill');
});

await ok('who answers: the maker\'s mark and the model; pressed, a small orb — the presence alone', async () => {
  const { makerOf, modelName, makerMark } = await import('../src/code/render/maker.js');
  assert.equal(makerOf('claude'), 'anthropic');
  assert.equal(makerOf('codex'), 'openai');
  assert.equal(makerOf('gemini'), 'google');
  assert.equal(makerOf('opencode', 'anthropic/claude-x'), 'anthropic', 'OpenCode wears the mark of the model it runs');
  assert.equal(makerOf('opencode', 'openai/gpt-x'), 'openai');
  assert.equal(makerOf('opencode', 'ollama/some-model'), 'opencode');
  assert.equal(modelName('claude-sonnet-7-2-20990101'), 'Sonnet 7.2');
  assert.equal(modelName('claude-opus-8[1m]'), 'Opus 8');
  assert.equal(modelName('gpt-9-codex'), 'GPT-9 Codex');
  assert.equal(modelName('gemini-9.5-pro'), '9.5 Pro');
  assert.equal(modelName('anthropic/claude-haiku-6-1'), 'Haiku 6.1');
  assert.equal(modelName(null), 'default');
  assert.equal(modelName('default'), 'default');
  for (const m of ['anthropic', 'openai', 'google', 'opencode']) assert.equal(makerMark(m).tagName.toLowerCase(), 'svg');
  const view = read('src/code/code-view.js');
  assert.ok(!/cv-tobtn|'div\.cv-to'/.test(view), 'the two-way switch is gone');
  assert.match(view, /talkTo = talkTo === 'orion' \? 'coder' : 'orion'/, 'one press each way');
  assert.match(view, /who\.classList\.toggle\('orion', toOrion\)/, 'the same button turns, so the turn is a transition');
  const css = read('styles.css');
  assert.match(css, /\.cv-who\.orion \.cv-whomark \{ opacity: 0;/);
  assert.match(css, /\.cv-who\.orion \.cv-whoorb \{ opacity: 1; transform: none; \}/);
  assert.match(css, /:root\[data-motion="less"\] \.cv-who\.orion \.cv-whoorb::before \{ animation: none; \}/);
});

await ok('the coder moving the orb: a bead in the orb\'s colours, with why when it did not', () => {
  const ok1 = renderItem({ uid: 9200, kind: 'tool', tkind: 'mcp', name: 'mcp__y3k__orb', title: 'y3k · orb', input: { kommand: 'color/gold/form/heart' }, status: 'ok', output: { text: 'The orb moved: color/gold/form/heart' } }, noCtx);
  assert.ok(ok1.classList.contains('orbcall'));
  assert.match(ok1.textContent, /moved the orb/);
  assert.equal(ok1.querySelector('.orb-k').textContent, 'color/gold/form/heart');
  const long = 'make: ' + 'ball 0 0 0 1 gold | '.repeat(20);
  const made = renderItem({ uid: 9203, kind: 'tool', tkind: 'mcp', name: 'mcp__y3k__orb', title: 'y3k · orb', input: { kommand: long }, status: 'ok', output: { text: '' } }, noCtx).querySelector('.orb-k');
  assert.ok(made.textContent.length < 95 && made.textContent.endsWith('…')); assert.equal(made.title || made.getAttribute('title'), long.trim(), 'the whole under the pointer');
  const no = renderItem({ uid: 9201, kind: 'tool', tkind: 'mcp', name: 'y3k_orb', input: { kommand: 'form/blob' }, status: 'error', output: { text: 'The orb did not move: there is no form called blob — try sphere' } }, noCtx);
  assert.match(no.textContent, /the orb did not move/);
  assert.equal(no.querySelector('.orb-why').textContent, 'there is no form called blob — try sphere');
  // anyone else's tool that happens to be called orb is still a tool card
  const other = renderItem({ uid: 9202, kind: 'tool', tkind: 'mcp', name: 'mcp__weather__orb', input: { kommand: 'x' }, status: 'ok' }, noCtx);
  assert.ok(!other.classList.contains('orbcall'));
  // and a move from the engine goes to the house's kommands, answered back; replays are not played again
  const view = read('src/code/code-view.js');
  assert.match(view, /if \(e\.type === 'orb\.move'\) \{ moveOrb\(e\); return; \}/);
  assert.match(view, /cmd\(\{ cmd: 'orb\.done', move:/);
  assert.match(view, /Math\.abs\(Date\.now\(\) - e\.at\) > 10000/);
  const main = read('src/main.js');
  const k = main.slice(main.indexOf('  kommand(text) {'), main.indexOf('  async setup() {'));
  assert.match(k, /if \(busy\) return \{ ok: false/, 'never over the presence\'s own turn');
  assert.match(k, /isHosting\(\)\) return \{ ok: false/, 'never over a broadcast');
  assert.match(k, /applyKommand\(/);
});

await ok('the coder showing a picture: drawn where it was shown, fetched by the engine\'s name for it, opened large by a press; with why when it was not', async () => {
  const ID = '0123456789abcdef', URL1 = 'data:image/png;base64,iVBORw0KGgo=';
  const shown = { uid: 9210, kind: 'tool', tkind: 'mcp', name: 'mcp__y3k__show', title: 'y3k · show', input: { path: '/Users/someone/work/shots/door.png', caption: 'The  door,\nmended' }, status: 'ok',
    output: { text: `Shown in the conversation (1280 by 800, 239 KB). [picture ${ID} 1280x800]` } };
  assert.deepEqual(shownPicture(shown), { id: ID, w: 1280, h: 800 });
  assert.deepEqual(shownPicture({ output: { text: `Shown in the conversation (1.2 MB). [picture ${ID}]` } }), { id: ID, w: 0, h: 0 });
  assert.equal(shownPicture({ output: { text: 'Not shown: there is no file there that can be read.' } }), null);
  assert.equal(shownPicture({ output: { text: '[picture ../../etc/passwd]' } }), null, 'only the engine\'s own kind of name');
  // fetched: asked once, by the name in the tool's answer, and drawn from what came back
  const asked = [], opened = [];
  let give;
  const ctx = { ...noCtx, picture: (id) => { asked.push(id); return new Promise((r) => { give = r; }); }, openPicture: (p) => opened.push(p) };
  const fig = renderItem(shown, ctx);
  assert.equal(fig.tagName.toLowerCase(), 'figure'); assert.ok(fig.classList.contains('picture'));
  const img = fig.querySelector('img.pic-img'), frame = fig.querySelector('button.pic-frame');
  assert.deepEqual([img.getAttribute('width'), img.getAttribute('height')], ['1280', '800'], 'its room is held before it comes, so nothing jumps');
  assert.equal(fig.querySelector('.pic-said').textContent, 'The door, mended');
  assert.equal(fig.querySelector('.pic-name').textContent, 'door.png', 'the file\'s name, not where it is');
  assert.match(fig.textContent, /fetching the picture…/);
  assert.equal(frame.disabled, true);
  frame.click(); assert.deepEqual(opened, [], 'nothing to open before it is there');
  assert.deepEqual(asked, [ID]);
  give({ url: URL1 }); await Promise.resolve(); await Promise.resolve();
  assert.equal(img.src, URL1); assert.equal(frame.disabled, false);
  assert.doesNotMatch(fig.textContent, /fetching/);
  frame.click(); assert.deepEqual(opened, [{ url: URL1, caption: 'The door, mended' }]);
  // one the page already holds is drawn at once; one that cannot be fetched says why, in its place
  const held = renderItem({ ...shown, uid: 9211, input: { path: 'chart.png' } }, { ...noCtx, picture: () => ({ url: URL1 }) });
  assert.equal(held.querySelector('img.pic-img').src, URL1); assert.equal(held.querySelector('.pic-said'), null);
  assert.doesNotMatch(held.textContent, /fetching/);
  const gone = renderItem({ ...shown, uid: 9212 }, { ...noCtx, picture: () => ({ why: 'this picture is no longer kept on this computer' }) });
  assert.equal(gone.querySelector('.pic-why').textContent, 'this picture is no longer kept on this computer');
  assert.equal(gone.querySelector('button.pic-frame').disabled, true);
  assert.match(renderItem({ ...shown, uid: 9213 }, noCtx).textContent, /this page cannot fetch a picture/);
  const broke = renderItem({ ...shown, uid: 9214 }, { ...noCtx, picture: () => Promise.reject(new Error('x')) });
  await Promise.resolve(); await Promise.resolve();
  assert.equal(broke.querySelector('.pic-why').textContent, 'the picture could not be fetched');
  // while it is being shown, and when it was not
  const going = renderItem({ ...shown, uid: 9215, status: 'running', output: null }, ctx);
  assert.ok(going.classList.contains('showcall')); assert.match(going.textContent, /showing a picture/);
  assert.equal(going.querySelector('img'), null);
  const no = renderItem({ ...shown, uid: 9216, status: 'error', output: { text: 'Not shown: it is not a png, jpg, gif or webp picture (a picture is told by its first bytes, not by its name).' } }, ctx);
  assert.match(no.textContent, /the picture was not shown/);
  assert.equal(no.querySelector('.orb-why').textContent, 'it is not a png, jpg, gif or webp picture (a picture is told by its first bytes, not by its name).');
  assert.equal(no.querySelector('img'), null);
  assert.deepEqual(asked, [ID], 'and nothing is fetched for either');
  // an answer that names no picture draws none, whatever its status says
  assert.equal(renderItem({ ...shown, uid: 9217, output: { text: 'Shown.' } }, ctx).querySelector('img'), null);
  // anyone else's tool that happens to be called show is still a tool card
  const other = renderItem({ uid: 9218, kind: 'tool', tkind: 'mcp', name: 'mcp__gallery__show', input: { path: 'a.png' }, status: 'ok', output: { text: `[picture ${ID}]` } }, ctx);
  assert.ok(!other.classList.contains('picture') && !other.classList.contains('showcall'));
  assert.ok(isShowCall(shown) && !isShowCall({ kind: 'tool', name: 'mcp__y3k__show', input: {} }));
  assert.deepEqual(asked, [ID]);
});

await ok('the person\'s own pictures (y3kode 0.3.65): drawn in their own words by the engine\'s names for them, a press opens one large; those past what is kept are counted, and one no longer kept is said in words', async () => {
  const A = '0123456789abcdef', B = 'fedcba9876543210', URL1 = 'data:image/png;base64,iVBORw0KGgo=', URL2 = 'data:image/jpeg;base64,/9j/4AAQ';
  // the state takes only names of the engine's own kind, eight at most, and whole numbers for their measure
  const S = createState(), sid = 'pics1';
  apply(S, { type: 'session.started', sid, title: 't' });
  apply(S, { type: 'message.user', sid, text: 'look', images: 3, pics: [{ id: A, w: 1280, h: 800 }, { id: '../../etc/passwd', w: 2, h: 2 }, { id: B, w: -4, h: 'x' }, null, 7, { id: A.toUpperCase() }] });
  apply(S, { type: 'message.user', sid, text: 'many', images: 12, pics: Array.from({ length: 12 }, (_, i) => ({ id: i.toString(16).padStart(16, '0'), w: 10, h: 10.5 })) });
  apply(S, { type: 'message.user', sid, text: 'an older y3kode', images: 2 });
  apply(S, { type: 'message.user', sid, text: 'not a list', images: 1, pics: 'abc' });
  const [it, many, old, odd] = S.sessions.get(sid).items.filter((i) => i.kind === 'user');
  assert.deepEqual(it.pics, [{ id: A, w: 1280, h: 800 }, { id: B, w: 0, h: 0 }]);
  assert.equal(many.pics.length, 8); assert.deepEqual(many.pics[0], { id: '0'.repeat(16), w: 10, h: 0 });
  assert.ok(!('pics' in old) && !('pics' in odd));
  // drawn: one place for each, asked by its name, nothing to open before it is there
  const asked = [], opened = [], give = {};
  const ctx = { ...noCtx, picture: (id) => { asked.push(id); return new Promise((r) => { give[id] = r; }); }, openPicture: (p) => opened.push(p) };
  const el = renderItem(it, ctx);
  assert.ok(el.classList.contains('us'));
  assert.equal(el.querySelector('.us-text').textContent, 'look');
  const frames = [...el.querySelectorAll('button.us-pic')];
  assert.equal(frames.length, 2); assert.deepEqual(asked, [A, B]);
  assert.ok(frames.every((f) => f.disabled && f.classList.contains('pic-frame') && f.parentNode === el.querySelector('.us-pics')));
  assert.deepEqual([frames[0].style.width, frames[0].style.aspectRatio], ['150px', '1.6'], 'its place is there before the picture, in its own shape');
  assert.deepEqual([frames[1].style.width, frames[1].style.aspectRatio], ['96px', '1'], 'a square, where its measure was not said');
  assert.equal(frames[0].querySelector('img.pic-img').getAttribute('alt'), 'Picture 1 of 2 in this message');
  frames[0].click(); assert.deepEqual(opened, []);
  const lines = () => [...el.querySelectorAll('.us-img')].filter((n) => !n.hidden).map((n) => n.textContent);
  assert.deepEqual(lines(), ['and 1 more image'], 'three were sent and two are kept: the third is counted');
  give[A]({ url: URL1 }); await Promise.resolve(); await Promise.resolve();
  assert.equal(frames[0].querySelector('img').src, URL1); assert.equal(frames[0].disabled, false);
  frames[0].click(); assert.deepEqual(opened, [{ url: URL1, caption: '' }], 'a press opens it large');
  // one that is no longer kept goes, and is said in words where the rest are counted
  give[B]({ why: 'this picture is no longer kept on this computer', code: 'gone' }); await Promise.resolve(); await Promise.resolve();
  assert.equal(el.querySelectorAll('button.us-pic').length, 1);
  assert.deepEqual(lines(), ['and 1 more image', '1 picture no longer kept on this computer']);
  // all of them gone: no empty row is left, and the words say how many and why
  const gone = renderItem({ ...many, uid: 9302 }, { ...noCtx, picture: () => ({ why: 'x', code: 'gone' }) });
  assert.equal(gone.querySelector('.us-pics'), null); assert.equal(gone.querySelector('button.us-pic'), null);
  assert.deepEqual([...gone.querySelectorAll('.us-img')].filter((n) => !n.hidden).map((n) => n.textContent), ['and 4 more images', '8 pictures no longer kept on this computer']);
  const mixed = renderItem({ ...it, uid: 9303 }, { ...noCtx, picture: (id) => (id === A ? Promise.reject(new Error('x')) : { why: 'x', code: 'other-account' }) });
  await Promise.resolve(); await Promise.resolve();
  assert.match(mixed.querySelector('.us-lost').textContent, /^1 picture kept for another account on this site · 1 picture could not be fetched$/);
  // one alone is drawn larger; one this page already holds is drawn at once, and not asked for again
  const held = [];
  const one = renderItem({ ...it, uid: 9304, images: 1, pics: [{ id: A, w: 1280, h: 800 }] }, { ...noCtx, pictureHeld: (id) => (id === A ? { url: URL2 } : null), picture: (id) => { held.push(id); return { url: URL1 }; } });
  const f1 = one.querySelector('button.us-pic');
  assert.deepEqual([f1.style.width, f1.style.aspectRatio, f1.querySelector('img').src, f1.disabled, held.length], ['320px', '1.6', URL2, false, 0]);
  assert.equal(f1.querySelector('img').getAttribute('alt'), 'The picture in this message');
  assert.deepEqual([...one.querySelectorAll('.us-img')].filter((n) => !n.hidden).length, 0, 'and nothing is counted when all of them are drawn');
  // asked when its place comes near, where the view can tell (its own item is the place watched)
  const near = [];
  const lazy = renderItem({ ...it, uid: 9305 }, { ...noCtx, whenNear: (place, ask) => near.push({ place, ask }), picture: (id) => { held.push(id); return { url: URL1 }; } });
  assert.equal(held.length, 0, 'nothing is fetched when it is drawn');
  assert.ok(near.length === 2 && near.every((n) => n.place === lazy));
  near[0].ask(); assert.deepEqual(held, [A]);
  assert.equal(lazy.querySelector('button.us-pic img').src, URL1);
  // the place of each: never larger than it is nor too small to press, and a very long or tall one shows its middle
  assert.deepEqual(picPlace({ w: 1280, h: 800 }, true), { width: '320px', aspectRatio: '1.6' });
  assert.deepEqual(picPlace({ w: 1170, h: 2532 }, true), { width: '110px', aspectRatio: '0.5' });
  assert.deepEqual(picPlace({ w: 4000, h: 200 }, false), { width: '150px', aspectRatio: '3' });
  assert.deepEqual(picPlace({ w: 16, h: 16 }, false), { width: '48px', aspectRatio: '1' });
  assert.deepEqual(picPlace({ w: 200, h: 100 }, true), { width: '200px', aspectRatio: '2' });
  assert.deepEqual(picPlace({}, true), { width: '160px', aspectRatio: '1' });
  // with none named (an older y3kode, a line the switch sent), the count as it always was
  const plain = renderItem({ ...old, uid: 9306 }, ctx);
  assert.equal(plain.querySelector('.us-pics'), null);
  assert.deepEqual([...plain.querySelectorAll('.us-img')].map((n) => n.textContent), ['2 images']);
  assert.equal(renderItem({ ...old, uid: 9307, images: 0 }, ctx).querySelector('.us-img'), null);
  // the coder's shown picture is asked for the same way
  const shown = { uid: 9308, kind: 'tool', tkind: 'mcp', name: 'mcp__y3k__show', title: 'y3k · show', input: { path: 'a.png' }, status: 'ok', output: { text: `Shown in the conversation. [picture ${A} 10x10]` } };
  const near2 = [];
  const fig = renderItem(shown, { ...noCtx, whenNear: (place, ask) => near2.push({ place, ask }), picture: () => ({ url: URL1 }) });
  assert.ok(near2.length === 1 && near2[0].place === fig && !fig.querySelector('img').src);
  near2[0].ask(); assert.equal(fig.querySelector('img').src, URL1);
  // the view: one that could not be had says which kind of not, a held one is handed over without asking, and the watching ends with the room
  const view = read('src/code/code-view.js');
  assert.match(view, /pictureHeld: \(id\) => \{ const v = pictures\.get\(id\); return v && typeof v\.then !== 'function' \? v : null; \},/);
  assert.match(view, /new IntersectionObserver\(nearSeen, \{ root: ui\.scroll, rootMargin: '700px 0px' \}\), new IntersectionObserver\(nearSeen\)/);
  assert.match(view, /if \(typeof IntersectionObserver !== 'function' \|\| !ui\?\.scroll\) \{ ask\(\); return; \}/, 'a browser with no such watcher asks at once');
  assert.match(view, /closePicture\(\);[^\n]*\n\s+forgetNear\(\);/);
  const css = read('styles.css');
  assert.match(css, /\.code-root \.us-pic \.pic-img \{ position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; object-fit: cover; \}/);
  assert.match(css, /\.code-root \.us-pic \.pic-img:not\(\[src\]\) \{ visibility: hidden; \}/, 'no words flash in an empty place');
});

await ok('entering or leaving Code: the orb column hides in the same task that moves it, and comes back when the orb has drawn', () => {
  const social = read('src/social.js');
  const at = social.indexOf("b.classList.add('code-shifting')");
  assert.ok(at > 0 && at < social.indexOf("toggle('in-code', v === 'code')"), 'code-shifting is set before in-code');
  assert.match(social, /window\.addEventListener\('y3k:orb-resized', onDrawn\)/);
  assert.match(social, /setTimeout\(\(\) => \{ window\.removeEventListener\('y3k:orb-resized', onDrawn\); drawn = true; show\(\); \}, 500\)/, 'and a timeout, if it never says');
  assert.ok(!/classList\.add\('code-shifting'\)/.test(read('src/code/code-view.js')), 'no second, later hide from the view');
});

await ok('the view: one composer; flush writes and never reads the layout; no idle callbacks', () => {
  const view = read('src/code/code-view.js');
  assert.equal(view.split("h('textarea.cv-input'").length, 2, 'the composer\'s textarea is made in one place');
  assert.ok(view.indexOf("h('textarea.cv-input'") > view.indexOf('function buildDock()'));
  const flushSrc = view.slice(view.indexOf('  function flush() {'), view.indexOf('\n  }\n', view.indexOf('  function flush() {')));
  assert.ok(!/getBoundingClientRect|nearBottom|offsetHeight|clientHeight/.test(flushSrc), 'flush reads no layout');
  assert.match(flushSrc, /if \(!ro && atBottom\)/, 'scrollHeight only where there is no ResizeObserver');
  for (const f of CODE_FILES) assert.ok(!/requestIdleCallback\(/.test(read(f).replace(/^\s*\/\/.*$/gm, '')), f);
});

// --- y3k's dropdown (src/glass-select.js) ---------------------------------------
// The toolbar's Model and Thinking, and every select in Settings, under the same
// stand-in DOM. Keys arrive as a browser delivers them: at the focused element,
// then up through its parents until a listener stops them.
console.log('\ny3k\'s dropdown:');
{
  const realWindow = globalThis.window;
  globalThis.window = { addEventListener() {}, removeEventListener() {}, innerWidth: 1200, innerHeight: 800 };
  // a value set from code goes through the select's own setter, as in a browser
  const elProto = Object.getPrototypeOf(document.createElement('select'));
  globalThis.HTMLSelectElement = function HTMLSelectElement() {};
  Object.defineProperty(globalThis.HTMLSelectElement.prototype, 'value', Object.getOwnPropertyDescriptor(elProto, 'value'));
  const { glassSelect } = await import('../src/glass-select.js');
  const press = (key) => {
    let stopped = false;
    const at = document.activeElement;
    const ev = { type: 'keydown', key, target: at, preventDefault() {}, stopPropagation() { stopped = true; } };
    for (let n = at; n && !stopped; n = n.parentNode) for (const fn of [...(n.listeners?.keydown || [])]) fn({ ...ev, currentTarget: n });
  };
  const dropdown = (n, { label = 'Model', row = null, other = null } = {}) => {
    const sel = document.createElement('select');
    if (label) sel.setAttribute('aria-label', label);
    for (let k = 0; k < n; k++) { const o = document.createElement('option'); o.value = 'm' + k; o.textContent = 'Model ' + k; sel.appendChild(o); }
    sel.value = 'm0';
    const changes = [];
    sel.dispatchEvent = (e) => { changes.push(sel.value); sel.dispatch(e.type); };
    // the stand-in has no replaceChild; a row in Settings holds its select already
    if (row) { row.replaceChild = (n, was) => { row.insertBefore(n, was); return row.removeChild(was); }; row.appendChild(sel); }
    const wrap = glassSelect(sel, other ? { other } : {});
    if (!row) document.body.appendChild(wrap);
    return { sel, wrap, btn: wrap.querySelector('button.gs-btn'), changes };
  };
  const pop = () => document.querySelector('div.gs-pop');
  const optRows = () => [...document.querySelectorAll('div.gs-pop div.gs-opt')];
  const lit = () => optRows().findIndex((r) => r.classList.contains('active'));

  await ok('the dropdown: arrows move one row at a time, from the filter of a long list as from the button of a short one', () => {
    const long = dropdown(12);
    long.btn.click();
    assert.equal(document.activeElement.className, 'gs-filter', 'twelve options grow a filter, and it has focus');
    assert.equal(lit(), 0);
    press('ArrowDown'); assert.equal(lit(), 1, 'one ArrowDown, one row');
    press('ArrowDown'); assert.equal(lit(), 2);
    press('ArrowUp'); assert.equal(lit(), 1);
    press('Enter');
    assert.deepEqual(long.changes, ['m1'], 'Enter picks the lit row, once');
    assert.ok(!pop() && document.activeElement === long.btn, 'the list closes back to its button');
    long.btn.click();
    const f = document.activeElement;
    f.value = 'model 1';
    f.dispatch('input');
    assert.deepEqual(optRows().map((r) => r.textContent), ['Model 1', 'Model 10', 'Model 11']);
    press('ArrowDown'); assert.equal(lit(), 1, 'filtered, still one row');
    press('Escape');
    const short = dropdown(5);
    short.btn.focus();
    press('ArrowDown');
    assert.ok(pop() && document.activeElement === short.btn, 'five options: no filter, focus stays on the button');
    press('ArrowDown'); assert.equal(lit(), 1);
    press('ArrowDown'); assert.equal(lit(), 2);
    press('ArrowUp'); assert.equal(lit(), 1);
    press('Escape');
    long.wrap.remove(); short.wrap.remove();
  });

  await ok('the dropdown is heard: its name carries the choice, the arrows name the row, Tab goes on from the button', () => {
    const d = dropdown(12, { other: { label: 'Another model…', placeholder: 'a model name', pick() {} } });
    assert.equal(d.btn.getAttribute('role'), 'combobox');
    assert.equal(d.btn.getAttribute('aria-label'), 'Model, Model 0', 'the label and the value it shows');
    d.sel.value = 'm3';
    assert.equal(d.btn.getAttribute('aria-label'), 'Model, Model 3', 'a value set from code renames it');
    d.btn.click();
    const list = document.querySelector('div.gs-pop div.gs-list');
    assert.equal(pop().getAttribute('role'), null, 'the filter is not inside the listbox');
    assert.equal(list.getAttribute('role'), 'listbox');
    assert.equal(list.getAttribute('aria-label'), 'Model');
    assert.equal(d.btn.getAttribute('aria-controls'), list.getAttribute('id'));
    const f = document.activeElement;
    assert.deepEqual([f.getAttribute('role'), f.getAttribute('aria-controls'), f.getAttribute('aria-autocomplete')], ['combobox', list.getAttribute('id'), 'list']);
    press('ArrowDown');
    const row = optRows()[lit()];
    assert.equal(f.getAttribute('aria-activedescendant'), row.getAttribute('id'), 'the focused filter names the lit row');
    assert.equal(row.getAttribute('role'), 'option');
    const ids = optRows().map((r) => r.getAttribute('id'));
    assert.ok(ids.every(Boolean) && new Set(ids).size === ids.length, 'every row, "Another model…" too, has its own id');
    assert.equal(optRows().at(-1).getAttribute('aria-selected'), 'false');
    press('Tab');
    assert.ok(!pop() && document.activeElement === d.btn, 'Tab from the filter leaves from the button, not from nowhere');
    assert.equal(d.btn.getAttribute('aria-expanded'), 'false');
    assert.equal(d.btn.getAttribute('aria-activedescendant'), null);
    // a short list: the button itself is the one that names the row
    const s = dropdown(4, { label: 'Thinking effort' });
    s.btn.focus();
    press('ArrowDown'); press('ArrowDown');
    assert.equal(s.btn.getAttribute('aria-activedescendant'), optRows()[1].getAttribute('id'));
    press('Enter');
    assert.equal(s.btn.getAttribute('aria-label'), 'Thinking effort, Model 1', 'a pick renames it');
    // typing "Another model…" and tabbing away closes the list too
    d.btn.click();
    optRows().at(-1).click();
    const typed = document.activeElement;
    assert.equal(typed.className, 'gs-input');
    assert.ok(typed.getAttribute('aria-label'));
    press('Tab');
    assert.ok(!pop() && document.activeElement === d.btn);
    // in Settings the words beside a select are its label
    const r = document.createElement('div');
    r.className = 'row';
    const words = document.createElement('span');
    words.textContent = 'Frame rate';
    r.appendChild(words);
    document.body.appendChild(r);
    const fps = dropdown(3, { label: null, row: r });
    assert.equal(fps.btn.getAttribute('aria-label'), 'Frame rate, Model 0');
    d.wrap.remove(); s.wrap.remove(); r.remove();
  });

  // A SHORT LIST FIRST (Colin, 29 Nov 2026: "the first click on the model dropdown should only list the top model
  // tiers -- a second click or 'more models' option lists a longer, scrollable list of all offered models")
  await ok('the dropdown, a short list first: the kept rows and the one chosen, then "More models"; that row or a second click opens the whole list under its groups; a third closes; all by keyboard too', () => {
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Model');
    const group = (label, list) => {
      const g = document.createElement('optgroup');
      g.setAttribute('label', label);
      for (const [v, t, top] of list) { const o = document.createElement('option'); o.value = v; o.textContent = t; if (top) o.dataset.brief = '1'; g.appendChild(o); }
      sel.appendChild(g);
    };
    group('Fable', [['f52', 'Fable 5.2', 1], ['f51', 'Fable 5.1']]);
    group('Opus', [['o55', 'Opus 5.5', 1], ['o5', 'Opus 5'], ['o48', 'Opus 4.8']]);
    group('Sonnet', [['s55', 'Sonnet 5.5', 1], ['s46', 'Sonnet 4.6']]);
    group('Haiku', [['h55', 'Haiku 5.5', 1], ['h45', 'Haiku 4.5']]);
    // the session is on an older one
    sel.querySelectorAll('option').find((o) => o.value === 'o48').selected = true;
    sel.value = 'o48';
    const changes = [];
    sel.dispatchEvent = (e) => { changes.push(sel.value); sel.dispatch(e.type); };
    const wrap = glassSelect(sel, { brief: { more: 'More models', keep: (o) => o.dataset.brief === '1' }, other: { label: 'Another model…', placeholder: 'a model name', pick() {} } });
    document.body.appendChild(wrap);
    const btn = wrap.querySelector('button.gs-btn');
    const names = () => optRows().map((r) => r.querySelector('span.gs-label')?.textContent || r.textContent);
    assert.equal(btn.getAttribute('aria-label'), 'Model, Opus 4.8', 'the button names the one chosen, an older one too');
    btn.click();
    assert.deepEqual(names(), ['Fable 5.2', 'Opus 5.5', 'Opus 4.8', 'Sonnet 5.5', 'Haiku 5.5', 'More models']);
    assert.ok(optRows()[2].classList.contains('on') && optRows()[2].getAttribute('aria-selected') === 'true', 'the one chosen is not marked');
    assert.equal(lit(), 2, 'the lit row is not the one chosen');
    assert.ok(!document.querySelector('div.gs-pop input.gs-filter') && !document.querySelector('div.gs-pop div.gs-group'), 'a short list has a filter or groups');
    assert.equal(optRows().at(-1).getAttribute('role'), 'option');
    // a second click: the whole list, under its groups' names, each a group a screen reader hears
    btn.click();
    assert.ok(pop(), 'a second click closed it');
    const groups = document.querySelectorAll('div.gs-pop div.gs-group');
    assert.deepEqual(groups.map((g) => [g.getAttribute('role'), g.getAttribute('aria-label')]), [['group', 'Fable'], ['group', 'Opus'], ['group', 'Sonnet'], ['group', 'Haiku']]);
    assert.deepEqual(groups.map((g) => g.querySelectorAll('div.gs-opt').map((r) => r.textContent)), [['Fable 5.2', 'Fable 5.1'], ['Opus 5.5', 'Opus 5', 'Opus 4.8'], ['Sonnet 5.5', 'Sonnet 4.6'], ['Haiku 5.5', 'Haiku 4.5']]);
    assert.ok(groups.every((g) => g.querySelector('div.gs-ghead')?.getAttribute('aria-hidden') === 'true'), 'a heading is read twice');
    assert.equal(names().at(-1), 'Another model…');
    assert.ok(document.querySelector('div.gs-pop input.gs-filter'), 'nine options and no filter');
    assert.equal(names()[lit()], 'Opus 4.8', 'the whole list does not light the one chosen');
    // the filter narrows it, and a group with nothing left goes
    const f = document.activeElement;
    f.value = 'sonnet';
    f.dispatch('input');
    assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-group').map((g) => g.getAttribute('aria-label')), ['Sonnet']);
    // a third click closes
    btn.click();
    assert.ok(!pop(), 'a third click did not close it');
    // by keyboard: ArrowDown opens the short list, the arrows reach "More models", Enter opens the whole list, Enter picks
    btn.focus();
    press('ArrowDown');
    assert.ok(pop() && !document.querySelector('div.gs-pop div.gs-group'));
    for (let k = 0; k < 6; k++) press('ArrowDown');
    assert.equal(names()[lit()], 'More models');
    assert.equal(btn.getAttribute('aria-activedescendant'), optRows()[lit()].getAttribute('id'), 'the row is not heard');
    press('Enter');
    assert.ok(document.querySelector('div.gs-pop div.gs-group'), 'Enter on "More models" did not open the whole list');
    assert.equal(document.activeElement.className, 'gs-filter', 'the whole list\'s filter does not have the keys');
    press('ArrowUp');   // from Opus 4.8 to Opus 5
    press('Enter');
    assert.deepEqual(changes, ['o5']);
    assert.ok(!pop() && document.activeElement === btn, 'the list does not close back to its button');
    // Escape closes either
    btn.click(); press('Escape'); assert.ok(!pop());
    btn.click(); btn.click(); press('Escape'); assert.ok(!pop() && document.activeElement === btn);
    // a dropdown without a short list: a second click closes, as it always did
    const plain = dropdown(5);
    plain.btn.click(); plain.btn.click();
    assert.ok(!pop(), 'a dropdown without a short list opened anything on a second click');
    wrap.remove(); plain.wrap.remove();
  });
  delete globalThis.HTMLSelectElement;
  globalThis.window = realWindow;
}

// --- y3kode's front door (src/code/onboard.js) --------------------------------
// The first-run card, the copied command, the watch that pairs by itself, and
// sign-in over keys — drawn into a small stand-in DOM (enough for dom.js's h()).
console.log('\ny3kode\'s front door:');
{
  class FakeNode {
    constructor() { this.childNodes = []; this.parentNode = null; }
    appendChild(c) { c.parentNode?.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
    removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
    remove() { this.parentNode?.removeChild(this); }
    get firstChild() { return this.childNodes[0] || null; }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === fakeBody; }
    get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
    set textContent(v) { this.childNodes = []; this.appendChild(new FakeText(String(v))); }
  }
  class FakeText extends FakeNode { constructor(t) { super(); this.data = t; } get textContent() { return this.data; } }
  class FakeEl extends FakeNode {
    constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.attrs = {}; this.className = ''; this.style = {}; this.dataset = {}; this.on = {}; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    removeEventListener() {}
    click() { for (const f of this.on.click || []) f({ currentTarget: this, preventDefault() {} }); }
    select() {}
  }
  const fakeBody = new FakeEl('body');
  globalThis.Node = FakeNode;
  globalThis.document = { body: fakeBody, createElement: (t) => new FakeEl(t), createElementNS: (ns, t) => new FakeEl(t), createTextNode: (t) => new FakeText(t), execCommand: () => false, addEventListener() {}, removeEventListener() {} };
  const opened = [];
  globalThis.window = { open: (url, name) => { opened.push([url, name]); return {}; }, addEventListener() {}, removeEventListener() {} };
  const clipboard = [];
  Object.defineProperty(globalThis.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { clipboard.push(t); } } });
  const all = (el, pred, out = []) => { for (const c of el.childNodes || []) { if (c instanceof FakeEl) { if (pred(c)) out.push(c); all(c, pred, out); } } return out; };
  const byClass = (el, cls) => all(el, (e) => e.className.split(' ').includes(cls));
  const byText = (el, tag, text) => all(el, (e) => e.tagName === tag && e.textContent.includes(text));
  const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));

  const { createOnboard, authOf, needsSetup, startCommand, watchForEngine, SIGN_IN_TOOLS } = await import('../src/code/onboard.js');
  const { randomCode, PAIR_ALPHABET } = await import('../src/code/transport.js');
  const CODE8 = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

  await ok('the laptop glyph\'s hover name is "kode"; the product is y3kode', () => {
    const btn = /<button id="nav-code"[^>]*>/.exec(read('index.html'))[0];
    assert.match(btn, /title="kode"/);
    assert.match(btn, /aria-label="kode"/);
    // Line by line, not by pairing quotes across the file: one stray quote or
    // backtick (a regex, an apostrophe in a template) shifts every pair after it.
    const code = (f) => read(f).split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/\s.*$/, ''));
    for (const l of code('src/code/onboard.js')) assert.ok(!/y3k Code/.test(l), `onboard.js: ${l.trim()}`);
    const view = code('src/code/code-view.js').join('\n');
    for (const s of ['Not connected to y3kode on this computer.', 'Connecting to y3kode on this computer…', 'y3kode is not answering on this computer',
      'The first time, you are asked there', 'y3kode remembers it for this folder.', 'y3kode starts the tool you signed into']) assert.ok(view.includes(s), s);
    const tr = code('src/code/transport.js').join('\n');
    assert.ok(tr.includes('Could not reach y3kode on this computer.') && tr.includes('y3kode on this computer is not answering.'));
    assert.ok(!/'[^'\n]*y3k Code[^'\n]*'/.test(tr), 'transport.js shows no "y3k Code"');
  });

  await ok('the page makes the pairing code: 8 letters from the alphabet, every letter equally likely', () => {
    assert.equal(PAIR_ALPHABET.length, 31);
    for (let i = 0; i < 200; i++) assert.match(randomCode(), CODE8);
    // bytes of 248 and up are dropped (256 is not a multiple of 31)
    const feed = [[255, 248, 0, 30, 31, 61, 62, 247, 1, 2, 3, 4, 5, 6, 7, 8]];
    // 255, 248 dropped · 0 A · 30 9 · 31 A · 61 9 · 62 A · 247 9 · 1 B · 2 C
    assert.equal(randomCode(() => feed.shift() || new Array(16).fill(0)), 'A9A9A9BC');
  });

  await ok('a tool\'s state: signed in, signed out (and the older signin-off), not installed, checking', () => {
    assert.equal(authOf({ id: 'claude', installed: true, auth: 'ok' }), 'ok');
    assert.equal(authOf({ id: 'claude', installed: true, auth: 'signed-out' }), 'signed-out');
    assert.equal(authOf({ id: 'claude', installed: true, auth: 'signin-off' }), 'signed-out');
    assert.equal(authOf({ id: 'codex', installed: false, auth: 'signed-out' }), 'not-installed');
    assert.equal(authOf({ id: 'gemini', installed: null, auth: ['apiKey'] }), 'checking');
    assert.equal(authOf({ id: 'claude', installed: true, auth: ['apiKey', 'subscription'], account: { state: 'signed-in' } }), 'ok');
    assert.equal(authOf({ id: 'claude', installed: true, auth: ['apiKey', 'subscription'], account: { state: 'signed-out' } }), 'signed-out');
    assert.ok(needsSetup({ id: 'claude', installed: true, auth: 'signed-out' }));
    assert.ok(!needsSetup({ id: 'opencode', installed: true, auth: 'unknown' }), 'an unknown state never blocks a start');
    assert.deepEqual([...SIGN_IN_TOOLS].sort(), ['claude', 'codex', 'gemini']);
  });

  await ok('the watch pairs with the code only where the engine says it was started with one', async () => {
    const asked = [];
    let polls = 0;
    const probeFn = async (port, o = {}) => {
      if (o.token) return null;
      if (port === 5001) return { port, name: 'y3k-code' };                         // started some other way
      if (port === 5002 && polls >= 2) return { port, name: 'y3k-code', preapproved: true };
      return null;
    };
    const found = await new Promise((resolve) => {
      watchForEngine({ code: 'ABCD2345', ports: [5001, 5002], every: 1, probeFn, wait: async () => { polls++; await tick(1); },
        pairFn: async (port, code) => { asked.push([port, code]); return { ok: true, token: 't0k' }; }, onFound: resolve });
    });
    assert.deepEqual(found, { port: 5002, token: 't0k', how: 'code' });
    assert.deepEqual(asked, [[5002, 'ABCD2345']], 'the engine not started with the code is never sent it');
    const back = await new Promise((resolve) => {
      watchForEngine({ code: 'ABCD2345', token: 'saved', ports: [5003], probeFn: async (port, o = {}) => ({ port, name: 'y3k-code', paired: o.token === 'saved' }),
        pairFn: async () => assert.fail('a saved token that still works needs no code'), onFound: resolve });
    });
    assert.deepEqual(back, { port: 5003, token: 'saved', how: 'token' });
    let ended = false;
    let now = 0;
    await new Promise((resolve) => {
      watchForEngine({ code: 'ABCD2345', ports: [5004], probeFn: async () => null, now: () => now, forMs: 10, wait: async () => { now += 5; }, onEnd: () => { ended = true; resolve(); } });
    });
    assert.ok(ended, 'it stops looking after its time');
  });

  const setupAnswer = { ok: true, command: 'npx -y https://site.test/code/dl/T0KEN/y3k-code.tgz', download: '/api/code/engine.tgz', appUrl: null };
  const mkOb = (extra = {}) => {
    const box = new FakeEl('div');
    fakeBody.appendChild(box);
    const watches = [];
    const env = { setup: async () => setupAnswer, cmd: async () => ({ ok: true }), toast() {}, redraw: () => { draw(); }, redrawTools() {}, providersChanged() {},
      connected() {}, pairWith() {}, forgetPairing() {}, retryDesktop() {}, watchFn: (o) => { watches.push(o); return { live: true, stop() {} }; },
      platformFn: async () => ({ os: 'mac', arch: 'arm64', sure: true }), accessFn: async () => 'ok', ...extra };
    const ob = createOnboard(env);
    let view = () => ob.firstRun();
    function draw() { box.childNodes = []; box.appendChild(view()); }
    return { ob, box, watches, draw, show(fn) { view = fn; draw(); } };
  };

  await ok('the first-run card offers both ways in, one button each', async () => {
    const t = mkOb();
    t.draw();
    await tick();
    const text = t.box.textContent;
    assert.match(text, /Get y3kode on this computer/);
    assert.match(text, /y3kode is better on desktop/);
    assert.match(text, /Or start it from Terminal/);
    assert.equal(byText(t.box, 'BUTTON', 'Open the y3k app').length, 1);
    assert.equal(byText(t.box, 'BUTTON', 'Copy the start command').length, 1);
    assert.match(text, /Needs Node\.js 20 or newer/);
    assert.equal(all(t.box, (e) => e.tagName === 'A' && e.attrs.href === 'https://nodejs.org').length, 1, 'Get Node.js');
    assert.equal(all(t.box, (e) => e.tagName === 'A' && e.attrs.href === '/api/code/engine.tgz' && /Download the file instead/.test(e.textContent)).length, 1);
  });

  const BUILDS = [
    ['mac', 'arm64', 'Mac · Apple silicon', 'y3k-mac-arm64.dmg'], ['mac', 'x64', 'Mac · Intel', 'y3k-mac-x64.dmg'],
    ['win', 'x64', 'Windows', 'y3k-win-x64.exe'], ['win', 'arm64', 'Windows on Arm', 'y3k-win-arm64.exe'],
    ['linux', 'x64', 'Linux', 'y3k-linux-x64.AppImage'], ['linux', 'arm64', 'Linux on Arm', 'y3k-linux-arm64.AppImage'],
  ];
  const builds = (base) => BUILDS.map(([os, arch, label, file]) => ({ os, arch, label, url: base ? base + '/' + file : null }));
  const dlLink = (box) => all(box, (e) => e.tagName === 'A' && /\bob-dl\b/.test(e.className || ''))[0];

  await ok('y3kode is better on desktop: the build for this computer is chosen, the other five one click away', async () => {
    const t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds('https://dl.test/latest') }),
      platformFn: async () => ({ os: 'mac', arch: 'x64', sure: true }) });
    t.draw();
    await tick(); await tick();
    let a = dlLink(t.box);
    assert.equal(a.attrs.href, 'https://dl.test/latest/y3k-mac-x64.dmg', 'the Intel Mac got another build');
    assert.equal(a.textContent, 'Download for Mac · Intel');
    const chips = all(t.box, (e) => e.tagName === 'BUTTON' && /\bob-build\b/.test(e.className || ''));
    assert.equal(chips.length, 6);
    assert.deepEqual(chips.filter((c) => c.attrs['aria-pressed'] === 'true').map((c) => c.textContent), ['Mac · Intelthis computer']);
    assert.match(t.box.textContent, /Chosen for this computer\./);
    // another computer, one click
    chips.find((c) => c.textContent.startsWith('Windows on Arm')).click();
    a = dlLink(t.box);
    assert.equal(a.attrs.href, 'https://dl.test/latest/y3k-win-arm64.exe');
    assert.equal(a.textContent, 'Download for Windows on Arm');
    // downloading says what the first open will say (the builds are not signed yet)
    a.click();
    assert.match(t.box.textContent, /Downloading y3k for Windows on Arm\. If Windows says it protected your PC, press More info, then Run anyway\./);
    assert.equal(byText(t.box, 'BUTTON', 'Open the y3k app').length, 1, 'having it already is still one click');
  });

  await ok('a guess says how to check; nothing published says so; a phone is told to use a computer', async () => {
    let t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds('https://dl.test') }), platformFn: async () => ({ os: 'mac', arch: 'arm64', sure: false }) });
    t.draw(); await tick(); await tick();
    assert.equal(dlLink(t.box).attrs.href, 'https://dl.test/y3k-mac-arm64.dmg');
    assert.match(t.box.textContent, /Our best guess for this computer\. To check: Apple menu → About This Mac/);
    t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds(null) }) });
    t.draw(); await tick(); await tick();
    const off = all(t.box, (e) => e.tagName === 'BUTTON' && /\bob-dl\b/.test(e.className || ''))[0];
    assert.ok(off && off.disabled, 'an unpublished build is a link to nothing');
    assert.match(t.box.textContent, /The desktop app isn’t published yet|The desktop app isn't published yet/);
    assert.equal(dlLink(t.box), undefined);
    t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds('https://dl.test') }), platformFn: async () => ({ os: 'ios', arch: null, sure: true }) });
    t.draw(); await tick(); await tick();
    assert.match(t.box.textContent, /open yearthreethousand\.com on your Mac or PC/);
    assert.equal(all(t.box, (e) => /\bob-(dl|build)\b/.test(e.className || '')).length, 0, 'a phone is offered a desktop download');
    assert.doesNotMatch(t.box.textContent, /Or start it from Terminal/, 'a phone is told to paste into a Terminal it does not have');
    // a url the page would not trust is never a link
    t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds(null).map((b) => ({ ...b, url: 'javascript:alert(1)' })) }) });
    t.draw(); await tick(); await tick();
    assert.equal(dlLink(t.box), undefined);
  });

  await ok('when the browser is the wall, the page says so: Safari never, Chrome after a No, and a heads-up before it asks', async () => {
    let t = mkOb({ accessFn: async () => 'blocked' });
    t.draw(); await tick(); await tick();
    assert.match(t.box.textContent, /Safari can't connect this page to y3kode\./);
    assert.match(t.box.textContent, /Open yearthreethousand\.com in Chrome, Edge or Firefox/);
    t = mkOb({ accessFn: async () => 'denied' });
    t.draw(); await tick(); await tick();
    assert.match(t.box.textContent, /Your browser is blocking this page from reaching y3kode\./);
    assert.match(t.box.textContent, /"Local network access"/);
    assert.equal(byText(t.box, 'BUTTON', 'Reload this page').length, 1);
    t = mkOb({ accessFn: async () => 'ok' });
    t.draw(); await tick(); await tick();
    assert.equal(all(t.box, (e) => /\bob-access\b/.test(e.className || '')).length, 0, 'a browser that lets it through is warned anyway');
  });

  await ok('a paired browser whose y3kode is not running is offered the desktop app too', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    try {
      const t = mkOb({ setup: async () => ({ ...setupAnswer, builds: builds('https://dl.test') }), accessFn: async () => 'denied' });
      t.show(() => t.ob.notRunning({ transport: { kind: 'http', port: 47821 } }));
      await tick(); await tick();
      const text = t.box.textContent;
      assert.match(text, /y3kode isn't running on this computer/);
      assert.match(text, /y3kode is better on desktop/);
      assert.equal(dlLink(t.box).attrs.href, 'https://dl.test/y3k-mac-arm64.dmg');
      assert.match(text, /Your browser is blocking this page from reaching y3kode\./);
      assert.equal(byText(t.box, 'BUTTON', 'Try again').length, 1);
      assert.equal(byText(t.box, 'BUTTON', 'Open the y3k app').length, 1, 'once, in the card');
    } finally { globalThis.fetch = realFetch; }
  });

  await ok('Copy the start command copies the command ending in --pair <its own code>, then waits by itself', async () => {
    const t = mkOb();
    t.draw();
    await tick();
    clipboard.length = 0;
    byText(t.box, 'BUTTON', 'Copy the start command')[0].click();
    await tick();
    assert.equal(clipboard.length, 1);
    const m = /^npx -y https:\/\/site\.test\/code\/dl\/T0KEN\/y3k-code\.tgz --pair ([A-Z2-9]{8})$/.exec(clipboard[0]);
    assert.ok(m && CODE8.test(m[1]), clipboard[0]);
    assert.equal(t.watches.length, 1, 'the watch starts on the click');
    assert.equal(t.watches[0].code, m[1], 'and pairs with the code it copied');
    assert.equal(byClass(t.box, 'ob-steps')[0].childNodes.length, 3, 'Open Terminal · Paste · Press Return');
    assert.match(t.box.textContent, /Waiting for y3kode to start/);
    assert.equal(byClass(t.box, 'ob-cmd')[0].textContent, clipboard[0]);
    assert.equal(startCommand({ command: ' npx -y x ' }, 'ABCD2345'), 'npx -y x --pair ABCD2345');
  });

  await ok('no start command from the site: the older way, with its code box', async () => {
    const t = mkOb({ setup: async () => null });
    t.draw();
    await tick();
    assert.match(t.box.textContent, /node y3k-code\/bin\/y3k-code\.mjs/);
    assert.equal(byText(t.box, 'BUTTON', 'Copy the start command').length, 0);
    assert.equal(byClass(t.box, 'cv-code').length, 1, 'the code box');
  });

  const claudeOut = { id: 'claude', label: 'Claude Code', vendor: 'Anthropic', ready: true, installed: true, auth: 'signed-out', loginCommand: 'claude', keySet: false, keyUrl: 'https://console.anthropic.com/settings/keys' };
  await ok('the line about whose sign-in is Claude Code\'s alone: another tool\'s step does not carry it', async () => {
    const t = mkOb();
    t.show(() => t.ob.toolRow({ id: 'codex', label: 'Codex', vendor: 'OpenAI', ready: true, installed: true, auth: 'signed-out', loginCommand: 'codex login', keySet: false }));
    assert.match(t.box.textContent, /Sign in to Codex first/);
    assert.equal(byClass(t.box, 'ob-whose').length, 0);
  });
  await ok('a signed-out Claude Code shows the sign-in steps with `claude` — and no key field', async () => {
    const t = mkOb();
    t.show(() => t.ob.toolRow(claudeOut));
    const text = t.box.textContent;
    // (claudeOut is an engine before 0.3.24, naming `claude`: the page shows the command that works)
    // one click first (24 Dec 2026), and the command for whoever would rather
    assert.match(text, /Or do it by hand: open Terminal, run claude auth login, approve the page that opens in your browser, then come back\./);
    assert.equal(byClass(t.box, 'ob-opensignin').length, 1, 'no button opens the sign-in');
    assert.equal(byClass(byClass(t.box, 'ob-signin')[0], 'cm')[0].textContent, 'claude auth login');
    // whose sign-in: a person signed in to the Claude app all day reads "sign
    // in to Claude Code" as y3kode having lost it (Colin, 2026-11-27)
    const whose = byClass(t.box, 'ob-whose');
    assert.equal(whose.length, 1, 'nothing says this is the terminal\'s own sign-in');
    assert.match(whose[0].textContent, /terminal's own sign-in/);
    assert.match(whose[0].textContent, /Claude app or claude\.ai does not count here/);
    assert.equal(all(t.box, (e) => e.tagName === 'INPUT').length, 0, 'no key field');
    assert.equal(byText(t.box, 'BUTTON', 'Check again').length, 1);
    assert.equal(byText(t.box, 'BUTTON', 'Copy').length, 1);
    assert.equal(byClass(t.box, 'ob-usekey').length, 1, 'a key only if they ask for one');
    t.show(() => t.ob.toolGate(claudeOut));
    assert.match(t.box.textContent, /^Sign in to Claude Code first/);
    assert.equal(all(t.box, (e) => e.tagName === 'INPUT').length, 0);
    t.show(() => t.ob.toolRow({ ...claudeOut, auth: 'ok' }));
    assert.match(t.box.textContent, /Signed in ✓/);
    assert.equal(byClass(t.box, 'ob-renew').length, 0, 'asked to renew a sign-in with no end in sight');
    t.show(() => t.ob.toolRow({ ...claudeOut, auth: 'ok', account: { state: 'signed-in', endsAt: Date.now() + 2 * 86400000 } }));
    assert.match(byClass(t.box, 'ob-renew')[0].textContent, /ends .*Renew it/);
  });

  await ok('a key chosen for Claude Code and none saved: the key field, and the way back to the sign-in', async () => {
    const sent = [];
    let got = null;
    const t = mkOb({ cmd: async (o) => { sent.push(o); return { ok: true, providers: [{ ...claudeOut, auth: 'ok' }] }; }, providersChanged: (l) => { got = l; } });
    t.show(() => t.ob.toolRow({ ...claudeOut, auth: 'needs-key' }));
    assert.equal(all(t.box, (e) => e.tagName === 'INPUT' && e.attrs.type === 'password').length, 1, 'the key they chose to use');
    byText(t.box, 'BUTTON', 'Use my sign-in instead')[0].click();
    await tick();
    assert.deepEqual(sent, [{ cmd: 'provider.clearKey', provider: 'claude' }]);
    assert.equal(got?.[0]?.auth, 'ok');
    const oc = { id: 'opencode', label: 'OpenCode', vendor: 'OpenCode', ready: true, installed: true, auth: 'needs-key', keySet: false };
    t.show(() => t.ob.toolSetup(oc));
    assert.equal(byText(t.box, 'BUTTON', 'Use my sign-in instead').length, 0, 'the open models have no sign-in to go back to');
  });

  await ok('an open-model provider through OpenCode still asks for its key', async () => {
    const t = mkOb();
    const oc = { id: 'opencode', label: 'OpenCode', vendor: 'OpenCode', ready: true, installed: true, auth: 'needs-key', via: [
      { id: 'openrouter', label: 'OpenRouter', keySet: false, keyUrl: 'https://openrouter.ai/keys' }, { id: 'deepseek', label: 'DeepSeek', keySet: false }, { id: 'ollama', label: 'Ollama', local: true }] };
    t.show(() => t.ob.toolRow(oc));
    const keys = all(t.box, (e) => e.tagName === 'INPUT' && e.attrs.type === 'password');
    assert.equal(keys.length, 2, 'one per keyed provider, none for Ollama');
    t.show(() => t.ob.toolGate(oc));
    assert.equal(all(t.box, (e) => e.tagName === 'INPUT').length, 2);
  });

  await ok('a consent pending on a companion offers the approval window; the app says look at your computer', async () => {
    const t = mkOb();
    t.show(() => t.ob.consentNote({ kind: 'folder.trust' }, { kind: 'companion', port: 47823 }));
    const b = byText(t.box, 'BUTTON', 'Open the approval window');
    assert.equal(b.length, 1);
    opened.length = 0;
    b[0].click();
    assert.deepEqual(opened, [['http://127.0.0.1:47823/approve', 'y3k-approve']]);
    t.show(() => t.ob.consentNote({ kind: 'folder.trust' }, { kind: 'desktop' }));
    assert.equal(byText(t.box, 'BUTTON', 'Open the approval window').length, 0);
    assert.match(t.box.textContent, /Look at your computer/);
    t.show(() => t.ob.pairingScreen({ status: 'asking', port: 47824 }, { retry() {}, back() {} }));
    opened.length = 0;
    byText(t.box, 'BUTTON', 'Open the approval window')[0].click();
    assert.deepEqual(opened, [['http://127.0.0.1:47824/approve', 'y3k-approve']]);
  });

  await ok('the pairing screen keeps its error, and tries again with the port it had', async () => {
    const t = mkOb();
    const tried = [];
    t.show(() => t.ob.pairingScreen({ status: 'error', port: 47825, code: 'ABCD2345', msg: 'That code expired.', http: 410 }, { retry: (c) => tried.push(c), back() {} }));
    assert.match(t.box.textContent, /That code expired\./);
    byText(t.box, 'BUTTON', 'Try again')[0].click();
    assert.deepEqual(tried, ['ABCD2345']);
    assert.match(t.box.textContent, /port 47825/);
  });

  await ok('one click back to work: Continue in <folder> · <tool> · <mode>', () => {
    const t = mkOb();
    let went = 0;
    t.show(() => t.ob.continueButton({ folder: 'y3k', tool: 'Claude', mode: 'ask', onGo: () => { went++; } }));
    const b = byClass(t.box, 'ob-continue')[0];
    assert.equal(b.textContent, 'Continue in y3k · Claude · ask');
    b.click();
    assert.equal(went, 1);
  });

  await ok('Open the y3k app: the app taking the front says so (late is fine); Firefox goes through a hidden frame', async () => {
    const heard = {};
    const realAdd = globalThis.window.addEventListener;
    globalThis.window.addEventListener = (type, f) => { (heard[type] ||= []).push(f); };
    try {
      const t = mkOb({ setup: async () => ({ ...setupAnswer, appUrl: 'https://site.test/app' }) });
      t.draw();
      await tick();
      byText(t.box, 'BUTTON', 'Open the y3k app')[0].click();
      assert.match(t.box.textContent, /Opening the y3k app…/);
      for (const f of heard.blur) f();
      assert.match(t.box.textContent, /The y3k app is open/);
      byText(t.box, 'BUTTON', 'Didn\'t open?')[0].click();
      assert.equal(all(t.box, (e) => e.tagName === 'A' && e.attrs.href === 'https://site.test/app' && e.textContent === 'Download the y3k app').length, 1);
      for (const f of heard.blur) f();   // the browser's own "Open y3k?" answered late
      assert.match(t.box.textContent, /The y3k app is open/);
      Object.defineProperty(globalThis.navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Macintosh) Gecko/20100101 Firefox/131.0' });
      byText(t.box, 'BUTTON', 'Open the y3k app')[0].click();
      const frames = all(fakeBody, (e) => e.tagName === 'IFRAME');
      assert.equal(frames.length, 1);
      assert.equal(frames[0].attrs.src, 'y3k://code');
      frames[0].remove();
    } finally {
      globalThis.window.addEventListener = realAdd;
      delete globalThis.navigator.userAgent;
    }
  });

  await ok('"Try again" finds the paired engine on another port, and forgets the pairing only when an engine says so', async () => {
    const { findPaired } = await import('../src/code/transport.js');
    const realFetch = globalThis.fetch;
    let tokenAnswer = 'reply';   // reply | hang (the answer with the token never comes back in time)
    globalThis.fetch = async (url, o = {}) => {
      if (!url.startsWith('http://127.0.0.1:47826/v1/hello')) throw new TypeError('Failed to fetch'); // nobody on the other nine
      const bearer = o.headers?.authorization;
      if (bearer && tokenAnswer === 'hang') throw new DOMException('aborted', 'AbortError');
      return { json: async () => ({ name: 'y3k-code', paired: bearer === 'Bearer good' }) };
    };
    try {
      const hit = await findPaired('good');
      assert.equal(hit.engine?.port, 47826, 'the engine came back on another of the ten');
      assert.deepEqual(await findPaired('stale'), { refused: true }, 'it answered, and does not know this token');
      tokenAnswer = 'hang';
      assert.deepEqual(await findPaired('good'), {}, 'a slow answer is not a no: the pairing stays');
      assert.deepEqual(await findPaired(null), {});
    } finally { globalThis.fetch = realFetch; }
  });

  await ok('main.js: #code opens y3kode after sign-in; its modules are fetched soon after the glyph shows', () => {
    const main = read('src/main.js');
    assert.match(main, /let codeAsked = location\.hash === '#code';/);
    // `history` in main.js is the conversation (createHistory), so the bare name
    // made dropHash and the ?auth_error cleanup a TypeError: #code stayed, and
    // every reload opened Code again (2026-10-02)
    assert.match(main, /const dropHash = \(\) => \{ try \{ window\.history\.replaceState\(/);
    assert.match(main, /showLoginError\(err\);\s*window\.history\.replaceState\(null, '', location\.pathname\);/);
    assert.ok(!/(?<![\w.])history\.(replaceState|pushState|back|forward|go)\(/.test(main), 'a History call through the conversation\'s name');
    assert.match(main, /if \(pendingPairing\(\) \|\| codeAsked\) \{ codeAsked = false; openCodeRoom\(\); return; \}/);
    // y3k://code into an app window already on the room: the fragment changes, no reload
    const onHash = main.slice(main.indexOf("window.addEventListener('hashchange'"));
    assert.ok(onHash.length < main.length, 'a hashchange listener');
    assert.match(onHash.slice(0, 800), /location\.hash !== '#code'[\s\S]*hidden === false\) openCodeRoom\(\); else codeAsked = true;/);
    assert.match(onHash.slice(0, 800), /y3k-code=[\s\S]*takePairingFromHash\(\)/, 'a pairing link landing on an open tab is taken too');
    assert.match(main, /setTimeout\(\(\) => \{ import\('\.\/code\/code-view\.js'\)/);
    assert.ok(!/requestIdleCallback/.test(main.slice(main.indexOf('async function revealCode'), main.indexOf('function openCodeRoom')).replace(/^\s*\/\/.*$/gm, '')));
    assert.match(main, /fetch\('\/api\/code\/setup'/, 'the site is asked from main.js, never from src/code');
  });
  await ok('the microphone (2026-10-06): one button in the composer, the words go to the composer and nowhere else', () => {
    const main = read('src/main.js');
    const cv = read('src/code/code-view.js');
    // THE DICTATION LEASE. While Code holds it, a transcript goes to Code's
    // handler and returns BEFORE the caption and the presence's turn: the
    // coder's words never become a turn of orion's, and orion never hears them.
    const onT = main.slice(main.indexOf('onTranscript: ({ text, final }) => {'), main.indexOf('onTranscript: ({ text, final }) => {') + 400);
    assert.ok(onT.indexOf('if (dictation)') > 0 && onT.indexOf('if (dictation)') < onT.indexOf("showCaption(text, 'you')"), 'a dictated word reaches the caption or the presence');
    assert.match(onT, /if \(dictation\) \{[^\n]*dictation\.onText\(\{ text, final \}\)[^\n]*return; \}/, 'the lease does not take the words');
    assert.match(main, /^let dictation = null;/m, 'no lease');
    assert.match(main, /^function dictate\(handlers\) \{/m, 'nothing hands the lease out');
    assert.match(main, /stopVoiceMode\(\);\s*\/\/ the chat's continuous mode/, 'taking the lease does not end the chat\'s own voice mode — two owners of one microphone');
    assert.match(main, /^  dictate,\n  listenAgain: \(\) => armDictation\(\),\n  canDictate: \(\) => voice\.sttSupported,/m, 'the lease is not on the code link');
    // the composer: a mic button, lit while listening, hands-free on shift
    assert.match(cv, /h\('button\.cv-iconbtn\.cv-mic'/, 'no microphone in the composer');
    assert.match(cv, /micBtn\.addEventListener\('click', \(e\) => toggleMic\(e\.shiftKey\)\);/, 'shift-click is not hands-free');
    assert.match(cv, /if \(mic\.loop\) \{\s*if \(target\) \{ mic\.base = ''; target\.send\(\); return; \}\s*const s = currentSession\(\);\s*if \(s\) \{ mic\.base = ''; send\(s, ta\); \}/, 'hands-free does not send a finished utterance');
    assert.match(cv, /if \(mic\.release\) stopMic\(\);\s*\/\/ the microphone is never left open behind a closed room/, 'leaving Code can leave the microphone open');
    assert.match(cv, /if \(e\.key === 'Escape'\) \{\s*if \(e\.isComposing \|\| e\.keyCode === 229\) return;\s*if \(mic\.release\) \{ e\.preventDefault\(\); stopMic\(\); return; \}/, 'Esc does not stop the microphone first (after the IME guard)');
    // a hand can press it once the page has been touched (2026-10-19)
    assert.ok(read('src/reach.js').match(/const ONCE_TOUCHED = '([^']+)'/)[1].includes('.cv-mic'), 'a hand cannot press the microphone button');
  });

  await ok('the model menu marks the session\'s own model, not every id it contains; mid-session it asks first (2026-10-07)', async () => {
    const cv = read('src/code/code-view.js');
    // the matcher, run against what Claude Code's initialize actually returned on
    // this machine on 2026-10-06. (It was cut out of code-view.js and run; since
    // 6 Dec 2026 kode's picker is src/model-picker.js, shared with the orb
    // screen, and the matcher is exported from there, so it is imported.)
    const picker = read('src/model-picker.js');
    const { pickOption } = await import('../src/model-picker.js');
    assert.match(cv, /import \{ modelPicker, pickOption \} from '\.\.\/model-picker\.js';/, 'kode has a matcher of its own again');
    assert.ok(!/function pickOption|function locate|const MORE_MODELS/.test(cv), 'kode keeps a second copy of the picker');
    const opts = [
      { id: 'default', label: 'Default (recommended)', resolved: 'claude-opus-5-5' },
      { id: 'opus', label: 'Opus', resolved: 'claude-opus-5-5' },
      { id: 'claude-fable-5-1[1m]', label: 'Fable', resolved: 'claude-fable-5-1' },
      { id: 'sonnet', label: 'Sonnet', resolved: 'claude-sonnet-5-5' },
      { id: 'haiku', label: 'Haiku', resolved: 'claude-haiku-4-5-20251001' },
    ];
    assert.equal(pickOption(opts, 'claude-fable-5-1[1m]')?.label, 'Fable', 'the id as the menu sent it');
    assert.equal(pickOption(opts, 'claude-fable-5-1')?.label, 'Fable', 'the id without its window suffix');
    assert.equal(pickOption(opts, 'claude-sonnet-5-5')?.label, 'Sonnet', 'the resolved id of an alias');
    assert.equal(pickOption(opts, 'opus')?.label, 'Opus');
    // the bug: a longer id containing a shorter one lit both, and the last won
    const two = [{ id: 'claude-fable-5', label: 'Fable 5' }, { id: 'claude-fable-5-1', label: 'Fable 5.1' }];
    assert.equal(pickOption(two, 'claude-fable-5-1')?.label, 'Fable 5.1', 'Fable 5.1 drawn as Fable 5');
    assert.equal(pickOption([...two].reverse(), 'claude-fable-5-1')?.label, 'Fable 5.1', 'the order of the list decides it');
    assert.equal(pickOption(two, 'claude-fable-5-1-20991231')?.label, 'Fable 5.1', 'a dated id is matched by the longest option it contains');
    assert.equal(pickOption(two, 'gpt-9'), null, 'a model the list does not have is not guessed');
    // exact only (the picker places the rest by version): no containment
    assert.equal(pickOption(two, 'claude-fable-5-1-20991231', true), null, 'exactOnly guesses');
    assert.equal(pickOption(opts, 'claude-opus-5-5', true)?.label, 'Default (recommended)', 'exactOnly misses a resolved id');
    // only one option is ever selected (the picker's drawing: src/model-picker.js)
    assert.ok(/if \(on\) op\.selected = true;/.test(picker) && /f\.stops\.forEach\(\(x, i\) => g\.appendChild\(option\(x\.id, x\.label, x\.description, at\.stop === x, i === 0\)\)\);/.test(picker), 'the menu marks more than one option');
    // mid-session, a change is asked first, and Cancel puts the menu back: kode's own answer to a pick (choose),
    // and the picker putting the menu back on a no
    const set = cv.slice(cv.indexOf('      choose: async (model, { label, keep }) => {'), cv.indexOf("    return h('span.cv-sel', icon('agent'), wrap);"));
    assert.ok(set.length > 100, 'kode\'s answer to a pick is gone');
    assert.match(set, /const spoken = s\.items\.some\(\(i\) => i\.kind === 'user'\);/, 'the warning is not tied to there being a conversation');
    assert.match(set, /if \(spoken\) \{[\s\S]*?await confirmDialog\(/, 'a change mid-session is not asked');
    assert.match(set, /if \(!go\) return false;/, 'Cancel goes on to change the model');
    assert.match(set, /cancel: 'Keep ' \+ keep,/, 'Cancel does not name the model it keeps');
    assert.ok(set.indexOf('confirmDialog') < set.indexOf("cmd({ cmd: 'session.setModel'"), 'the model changes before the question is answered');
    assert.match(picker, /if \(!\(await choose\(model, \{ label, keep \}\)\)\) \{ back\(\); return; \}/, 'a no does not put the menu back');
    // the dialog has the keyboard while open, and is never left behind
    assert.match(cv, /function onKey\(e\) \{\n    if \(!root\) return;\n    if \(onDialogKey\(e\)\) return;/, 'the room\'s keys act behind an open question');
    assert.match(cv, /arrange\(d\.box, \[slash\.items\.length \? slash\.wrap : shortcuts\.open \? shortcuts\.el : null,/, 'the composer is arranged around the list, not its glass — arrange() would pull the list out of its wrap and drop the wrap');
  assert.match(cv, /if \(dialog\.el\) closeDialog\(false\);\n    closeSlash\(\); slash\.el = null; slash\.wrap = null;\n    shortcuts\.open = false; shortcuts\.el = null;\n    closePanel\(\);/, 'leaving Code can leave a question (or the slash menu, or the keys) open');
    // and the adapter passes the resolved id along, for the match above
    assert.match(read('y3k-code/adapters/claude.mjs'), /resolved: m\.resolvedModel \|\| ''/, 'the resolved id is dropped');
  });

  await ok('planning with the presence (2026-10-06): a thread before there is a coder, and a line of it becomes the prompt by the person\'s hand', () => {
    const cv = read('src/code/code-view.js');
    assert.match(cv, /^  let plan = \{ items: \[\], draft: '', waiting: false, rev: 0/m, 'no planning thread');
    assert.match(cv, /function planCard\(\) \{/, 'no planning card');
    // every screen without a session carries it: planning needs no engine
    assert.match(cv, /const withPlan = \(screen\) => \{ const card = planCard\(\);/, 'the card is not on the setup screens');
    assert.match(cv, /return withPlan\(ob\.firstRun\(/, 'the first-run screen has no planning card');
    assert.match(cv, /draft\.trim\(\) \? h\('div\.cv-note'[\s\S]{0,2400}h\('div\.cv-acts', gh, browse\)\),\s*planCard\(\)\);/, 'the folders screen has no planning card under its folders, or does not say a prompt is waiting');
    // what is said goes to the presence as a private turn, through the link — never to the engine
    const send = cv.slice(cv.indexOf('function planSend()'), cv.indexOf('function planUse('));
    assert.match(send, /link\.talk\(text\);/, 'the plan does not talk to the presence');
    assert.ok(!/cmd\(/.test(send), 'the planning thread reaches the engine');
    // the reply lands in the thread only when no session is on screen
    const chat = cv.slice(cv.indexOf('function onChat(ev)'), cv.indexOf('function schedule('));
    assert.match(chat, /if \(!s\) \{[\s\S]*?if \(!plan\.waiting\) return;[\s\S]*?plan\.items\.push\(\{ who: 'presence'/, 'a reply with no session on screen is dropped, or lands when nothing was asked');
    // a line becomes the prompt by being copied into the draft — the person sends it
    const use = cv.slice(cv.indexOf('function planUse('), cv.indexOf('function planMicDraw('));
    assert.match(use, /setDraft\(String\(text \|\| ''\)\.trim\(\)\);/, 'use-as-prompt does not go into the composer');
    assert.ok(!/send\(|cmd\(/.test(use), 'use-as-prompt sends on its own');
    assert.match(cv, /`In the message box for the coder — pick a folder and send it\.`/, 'the person is not told where the words went');
    // it never thinks forever
    assert.match(send, /plan\.timer = setTimeout\(/, 'no timeout on the presence\'s answer');
  });
  delete globalThis.document; delete globalThis.window; delete globalThis.Node;
}
console.log(`\n${passed} checks passed.`);
process.exit(0);
