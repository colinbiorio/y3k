// YOUR ORB, USING YOUR COMPUTER (2026-10-19). The engine's verbs
// (y3k-code/computer.mjs) and the page's loop (src/computer.js), with every
// outside thing faked: no screen is captured and no key is pressed here.
import assert from 'node:assert';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createComputer, checkAction, parseKey, script, ACTIONS, MAX_TYPE, IDLE_MS, WAITING, ACT_MS, ASKING, PROBE, TYPE_CHUNK, TYPE_MS, chunks, ASK_HINT_MS, HOLD_GRACE_MS, SHOW_MS, holdFor, stepMs } from '../y3k-code/computer.mjs';
import { run as runProc } from '../y3k-code/proc.mjs';
import { createComputerUse, createComputerChat, goalOf, honestLine, onSwitched, setEnabled, enabled, FLAG, RESTARTED_LINE, ASK_MS, POLL_MS } from '../src/computer.js';
import { COMMANDS, EVENTS, validateCommand } from '../y3k-code/protocol.mjs';
import { KINDS, describe } from '../y3k-code/consent.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const SHOT = { w: 1280, h: 720, screenW: 1920, screenH: 1080 };

await ok('one language: the commands, events and the question are known to the engine', () => {
  for (const c of ['computer.status', 'computer.look', 'computer.act', 'computer.stop']) assert.ok(COMMANDS[c], c);
  for (const e of ['computer.action', 'computer.stopped', 'computer.acted', 'computer.asking']) assert.ok(EVENTS.includes(e), e);
  assert.ok(KINDS.includes('computer.control'));
  assert.match(describe('computer.control'), /Esc/);
});

await ok('an action is checked against the last picture, and its position becomes screen points', () => {
  assert.match(checkAction({ action: 'fly' }, SHOT).error, /Unknown action/);
  assert.match(checkAction({ action: 'click', x: 10, y: 10 }, null).error, /Look first/);
  assert.match(checkAction({ action: 'click', x: 2000, y: 10 }, SHOT).error, /not on the picture/);
  const c = checkAction({ action: 'click', x: 640, y: 360, label: 'Send\u0007' }, SHOT).action;
  assert.deepEqual([c.x, c.y], [960, 540]);
  assert.equal(c.label, 'Send ');
  assert.match(checkAction({ action: 'type', text: 'x'.repeat(MAX_TYPE + 1) }, SHOT).error, /At most/);
  assert.match(checkAction({ action: 'scroll', x: 1, y: 1, dy: 99 }, SHOT).error, /Scroll by/);
  assert.match(checkAction({ action: 'key', key: 'hyper+q' }, SHOT).error, /A key like/);
});

await ok('keys: named keys, characters and modifiers, nothing else', () => {
  assert.deepEqual(parseKey('return'), { code: 36, using: [] });
  assert.deepEqual(parseKey('cmd+t'), { char: 't', using: ['command down'] });
  assert.deepEqual(parseKey('cmd+shift+tab'), { code: 48, using: ['command down', 'shift down'] });
  assert.equal(parseKey('rm -rf'), null);
  assert.equal(parseKey(''), null);
});

await ok('the script for each action is CoreGraphics or System Events, and text is quoted, never spliced', () => {
  const c = script(checkAction({ action: 'double', x: 10, y: 10 }, SHOT).action);
  assert.match(c, /CGEventCreateMouseEvent/);
  assert.equal((c.match(/CGEventPost/g) || []).length, 5, 'move, down, up, down, up');
  const t = script(checkAction({ action: 'type', text: '"); doShellScript("rm' }, SHOT).action);
  assert.equal(t, `const se=Application('System Events');for(const c of ${JSON.stringify(['"); doShellScript("r', 'm'])})se.keystroke(c);`, 'each piece quoted (21 characters: two pieces)');
  assert.ok(script(checkAction({ action: 'type', text: 'x'.repeat(45) }, SHOT).action).includes(JSON.stringify(['x'.repeat(20), 'x'.repeat(20), 'x'.repeat(5)])), 'typed in pieces');
  assert.equal(PROBE, `Application('System Events').keystroke("");`, 'the empty keystroke: the same event, nothing typed');
  for (const a of ACTIONS) assert.ok(typeof script({ action: a, x: 1, y: 1, dy: 1, text: 'a', parsed: { code: 36, using: [] } }) === 'string');
});

await ok('(0.3.39) text is typed TYPE_CHUNK characters at a time, never splitting what a person sees as one character', () => {
  assert.equal(TYPE_CHUNK, 20);
  const x = chunks('x'.repeat(45));
  assert.deepEqual(x.map((p) => p.length), [20, 20, 5]);
  assert.equal(x.join(''), 'x'.repeat(45));
  const thumb = String.fromCodePoint(0x1F44D, 0x1F3FD), accent = 'e' + String.fromCodePoint(0x301), family = String.fromCodePoint(0x1F468, 0x200D, 0x1F469, 0x200D, 0x1F467);
  const G = [thumb, accent, family, 'a', thumb, accent, family];
  assert.deepEqual(chunks(G.join(''), 3), [G.slice(0, 3).join(''), G.slice(3, 6).join(''), G.slice(6).join('')], 'an emoji, an accent and a family stay whole');
  assert.deepEqual(chunks(''), []);
});

const fakeRun = (log) => async (bin, args) => {
  log.push([bin, ...args].join(' ').slice(0, 80));
  if (bin === 'sips' && args.includes('pixelWidth')) return { code: 0, stdout: 'pixelWidth: 1280\npixelHeight: 720\n', stderr: '' };
  if (bin === 'osascript' && String(args[3]).includes('NSScreen')) return { code: 0, stdout: '{"w":1920,"h":1080}\n', stderr: '' };
  if (bin === 'screencapture') { const { writeFileSync } = await import('node:fs'); writeFileSync(args.at(-1), 'jpegbytes'); }
  return { code: 0, stdout: '', stderr: '' };
};

await ok('nothing happens until the computer says yes, and the yes is asked once, then again after idling', async () => {
  const events = [], log = [];
  let asked = 0, answer = false, t = 1000;
  const c = createComputer({ ask: async () => { asked += 1; return answer; }, emit: (e) => events.push(e), tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), now: () => t, wait: async () => {} });
  const no = await c.look();
  assert.equal(no.code, 'declined');
  assert.equal(log.length, 0, 'nothing ran on a no');
  answer = true;
  const yes = await c.look();
  assert.equal(yes.ok, true);
  assert.equal(yes.image, Buffer.from('jpegbytes').toString('base64'));
  await c.act({ action: 'click', x: 640, y: 360, label: 'Send' });
  assert.equal(asked, 2, 'asked again only after the no');
  const shown = events.find((e) => e.type === 'computer.action');
  assert.deepEqual([shown.action, shown.x, shown.y, shown.label], ['click', 960, 540, 'Send']);
  t += IDLE_MS + 1;
  await c.act({ action: 'move', x: 1, y: 1 });
  assert.equal(asked, 3, 'an idle yes is asked again');
});

await ok('stop is immediate and sticky, and other systems are told plainly', async () => {
  const events = [];
  const c = createComputer({ ask: async () => true, emit: (e) => events.push(e), tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  await c.look();
  c.stop();
  assert.ok(events.some((e) => e.type === 'computer.stopped'));
  assert.equal((await c.act({ action: 'click', x: 1, y: 1 })).code, 'stopped');
  const w = createComputer({ ask: async () => true, emit: () => {}, tmpDir: tmpdir(), os: 'win32' });
  assert.equal((await w.look()).code, 'unsupported');
});

// OPEN (0.3.27; Colin, 6 Dec 2026: "i asked orion to open up my instagram and tiktok from komputer but it wasn't
// able to"): a public page in the person's own browser, where they are signed in, through the engine's one checked
// opener (browser.mjs). No position, so no picture first; shown by its host before it happens; still asked first.
await ok('open: a public page in the person\'s own browser, with no picture needed, shown by its host, after the yes', async () => {
  const c = checkAction({ action: 'open', url: 'https://www.instagram.com/colin/', label: 'your bank' }, null).action;
  assert.deepEqual([c.action, c.url, c.label], ['open', 'https://www.instagram.com/colin/', 'www.instagram.com'], 'shown by where it goes, whatever it is called');
  for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'https://a:b@example.com/', 'http://localhost:47821/approve', 'http://192.168.1.1/', 'https://example.com/' + 'x'.repeat(2100), undefined]) {
    assert.ok(checkAction({ action: 'open', url }, SHOT).error, String(url).slice(0, 40));
  }
  assert.equal(validateCommand({ cmd: 'computer.act', action: 'open', url: 'https://www.tiktok.com/' }).ok, true);
  assert.ok(COMMANDS['browser.open'] && EVENTS.includes('browser.opened'));
  const events = [], log = [], opened = [];
  let asked = 0;
  const comp = createComputer({ ask: async () => { asked += 1; return true; }, emit: (e) => events.push(e), tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: async () => {},
    open: async (url) => { opened.push(url); return { ok: true, host: 'www.tiktok.com' }; } });
  assert.deepEqual(await comp.act({ action: 'open', url: 'https://www.tiktok.com/' }), { ok: true });
  assert.equal(asked, 1, 'asked on the computer first');
  assert.deepEqual(opened, ['https://www.tiktok.com/']);
  assert.equal(log.length, 0, 'no picture, no script: only the opener');
  const shown = events.find((e) => e.type === 'computer.action');
  assert.deepEqual([shown.action, shown.label], ['open', 'www.tiktok.com']);
  const refusedBy = createComputer({ ask: async () => true, emit: () => {}, tmpDir: tmpdir(), os: 'darwin', wait: async () => {}, open: async () => ({ ok: false, code: 'too-many', error: 'At most 3 pages in 10 seconds: try again in a moment.' }) });
  assert.deepEqual(await refusedBy.act({ action: 'open', url: 'https://example.com/' }), { ok: false, code: 'too-many', error: 'At most 3 pages in 10 seconds: try again in a moment.' });
  const none = createComputer({ ask: async () => true, emit: () => {}, tmpDir: tmpdir(), os: 'darwin', wait: async () => {} });
  assert.equal((await none.act({ action: 'open', url: 'https://example.com/' })).code, 'unsupported');
});

await ok('the page: "do:" and "use my computer to" start it; ordinary sentences do not', () => {
  assert.equal(goalOf('do: open my calendar'), 'open my calendar');
  assert.equal(goalOf('please use my computer to play jazz'), 'play jazz');
  assert.equal(goalOf('do you like jazz?'), null);
  assert.equal(goalOf('I do: sometimes'), null);
});

const pageWith = (steps, { status = { ok: true, able: true } } = {}) => {
  const cmds = [], said = [];
  const cmd = async (o) => { cmds.push(o.cmd); if (o.cmd === 'computer.status') return status; if (o.cmd === 'computer.look') return { ok: true, image: 'img', w: 1280, h: 720 }; return { ok: true }; };
  const fetchFn = async () => ({ json: async () => ({ ok: true, step: steps.shift() }) });
  return { cmds, said, use: createComputerUse({ cmd, fetchFn, onSay: (s) => said.push(s) }) };
};

await ok('the loop: look, think, act, until it is done, and it says what it does', async () => {
  const p = pageWith([{ action: 'click', x: 1, y: 2, label: 'Calendar', say: 'opening your calendar' }, { action: 'done', say: 'it is open' }]);
  const r = await p.use.run('open my calendar');
  assert.equal(r.done, true);
  assert.deepEqual(p.cmds, ['computer.status', 'computer.look', 'computer.act', 'computer.look']);
  assert.deepEqual(p.said, ['opening your calendar', 'it is open']);
});

await ok('the loop stops when the presence asks, and when there is no y3kode or no Mac', async () => {
  const a = pageWith([{ action: 'ask', say: 'which account?' }]);
  assert.equal((await a.use.run('send it')).asked, true);
  assert.ok(!a.cmds.includes('computer.act'), 'an ask acts on nothing');
  const off = pageWith([], { status: { ok: false, code: 'offline' } });
  await off.use.run('x');
  assert.match(off.said[0], /y3k app/);
  const pc = pageWith([], { status: { ok: true, able: false } });
  await pc.use.run('x');
  assert.match(pc.said[0], /macOS/);
});

// KOMPUTER'S WINDOW (15 Dec 2026; Colin, 6 Dec: "show what it's doing from a y3k window"): the loop tells the
// room's window each step as it happens (src/screen-card.js draws it). Nothing here answers the computer's yes.
const watch = (steps, { status = { ok: true, able: true, granted: false }, look = { ok: true, image: 'img', w: 1280, h: 720 },
  act = { ok: true }, where = 'app', brain, maxSteps, hook } = {}) => {
  const views = [], said = [], cmds = [], bodies = [];
  let use = null;
  const cmd = async (o) => {
    cmds.push(o.cmd);
    if (o.cmd === 'computer.status') return status;
    if (o.cmd === 'computer.look') return look;
    if (o.cmd === 'computer.act') return typeof act === 'function' ? act(o) : act;
    return { ok: true };
  };
  const fetchFn = async (_u, init) => { try { bodies.push(JSON.parse(init.body)); } catch { bodies.push(null); } return { json: brain || (async () => ({ ok: true, step: steps.shift() })) }; };
  use = createComputerUse({ cmd, fetchFn, onSay: (s) => said.push(s), onStep: (v) => { views.push(v); hook?.(v, use); }, where: () => where, ...(maxSteps ? { maxSteps } : {}) });
  return { views, said, cmds, bodies, use, phases: () => views.map((v) => v.phase) };
};
const SHOT_NO = { ok: false, code: 'no-picture', error: 'The screen could not be captured. Give the y3k app Screen Recording in System Settings → Privacy & Security.' };
const ACCESS_NO = { ok: false, code: 'no-access', error: 'macOS blocked it: give the y3k app Accessibility in System Settings → Privacy & Security.' };

await ok('the window hears each step: the computer asks first, then a look, a thought, the act with its place, and the end', async () => {
  const p = watch([{ action: 'click', x: 640, y: 360, label: 'Calendar', say: 'opening it' }, { action: 'done', say: 'it is open' }]);
  assert.equal((await p.use.run('open my calendar')).done, true);
  assert.deepEqual(p.phases(), ['asking', 'thinking', 'acting', 'looking', 'thinking', 'done']);
  assert.equal(p.views[0].shot, null, 'no picture before the first look');
  const a = p.views[2];
  assert.deepEqual([a.goal, a.i, a.max, a.act.action, a.act.x, a.act.y, a.act.label, a.act.say], ['open my calendar', 0, 30, 'click', 640, 360, 'Calendar', 'opening it']);
  assert.deepEqual(a.shot, { image: 'img', w: 1280, h: 720 }, 'the picture the act was decided on');
  assert.deepEqual([p.views[3].i, p.views[5].say], [1, 'it is open']);
  // once the computer has said yes (a grant still fresh), the first step is a look, not a question
  const g = watch([{ action: 'ask', say: 'which one?' }], { status: { ok: true, able: true, granted: true } });
  assert.equal((await g.use.run('x')).asked, true);
  assert.deepEqual(g.phases(), ['looking', 'thinking', 'asked']);
  assert.equal(g.views[2].say, 'which one?');
});

await ok('the window hears how it ended: a no on the computer, a stop, the step limit, and trouble', async () => {
  const no = watch([], { look: { ok: false, code: 'declined', error: 'Not allowed on the computer.' } });
  await no.use.run('x');
  assert.deepEqual(no.phases(), ['asking', 'declined']);
  assert.deepEqual([no.said, no.views[1].error], [['Not allowed on the computer.'], 'Not allowed on the computer.']);
  // stop pressed while it thinks: the decided act is never sent
  const halt = watch([{ action: 'click', x: 1, y: 1, label: 'Send' }], { hook: (v, use) => { if (v.phase === 'thinking') use.stop(); } });
  assert.equal((await halt.use.run('x')).stopped, true);
  assert.deepEqual(halt.phases(), ['asking', 'thinking', 'stopped']);
  assert.ok(!halt.cmds.includes('computer.act') && halt.cmds.includes('computer.stop'));
  assert.ok(halt.said.includes('Stopped.'));
  // stop pressed while the computer still asks (here just before the look is sent; on a computer, while it waits on the
  // person's answer: the same branch): whatever it answers, the run is stopped, and a yes given after the stop is withdrawn
  for (const answer of [{ ok: false, code: 'declined', error: 'Not allowed on the computer.' }, { ok: true, image: 'late', w: 1280, h: 720 }]) {
    const late = watch([{ action: 'click', x: 1, y: 1, label: 'Send' }], { look: answer, hook: (v, use) => { if (v.phase === 'asking') use.stop(); } });
    assert.equal((await late.use.run('x')).stopped, true, answer.code || 'a yes');
    assert.deepEqual(late.phases(), ['asking', 'stopped']);
    assert.equal(late.views[1].shot, null, 'the picture taken after the stop is not kept');
    assert.deepEqual(late.said, ['Stopped.']);
    assert.equal(late.cmds.filter((c) => c === 'computer.stop').length, answer.ok ? 2 : 1, 'a yes after the stop leaves no grant');
    assert.ok(!late.cmds.includes('computer.act'));
  }
  // the engine's own stop (Esc on the computer) ends it the same way
  const esc = watch([{ action: 'key', key: 'return' }], { act: { ok: false, code: 'stopped', error: 'Stopped.' }, status: { ok: true, able: true, granted: true } });
  await esc.use.run('x');
  assert.deepEqual(esc.phases(), ['looking', 'thinking', 'acting', 'stopped']);
  const lim = watch([{ action: 'key', key: 'return' }], { maxSteps: 1, status: { ok: true, able: true, granted: true } });
  assert.equal((await lim.use.run('x')).limit, true);
  assert.deepEqual(lim.phases(), ['looking', 'thinking', 'acting', 'limit']);
  assert.equal(lim.views[3].max, 1);
  // (0.3.41, second read) a stop that lands during the last step is said as a stop, not as the step limit
  const last = watch([{ action: 'key', key: 'return' }], { maxSteps: 1, status: { ok: true, able: true, granted: true },
    hook: (v, use) => { if (v.phase === 'acting') use.stop(); } });
  assert.equal((await last.use.run('x')).stopped, true, 'stopped, not paused at the limit');
  assert.deepEqual(last.phases(), ['looking', 'thinking', 'acting', 'stopped']);
  assert.ok(last.said.includes('Stopped.') && !last.said.some((s) => s.startsWith('I stopped after')));
  const busy = watch([], { brain: async () => ({ ok: false, error: 'it could not think about the screen just now' }) });
  await busy.use.run('x');
  assert.deepEqual(busy.phases(), ['asking', 'thinking', 'failed']);
  assert.equal(busy.views[2].error, 'it could not think about the screen just now');
});

await ok('a step y3kode did not do is said on the window at once, and stays said until the next step is shown', async () => {
  const NOPE = { ok: false, code: 'invalid', error: 'That position is not on the picture.' };
  let n = 0;
  const p = watch([{ action: 'click', x: 1, y: 1, label: 'Send', say: 'sending it' }, { action: 'key', key: 'return' }, { action: 'done', say: 'sent' }],
    { status: { ok: true, able: true, granted: true }, act: () => (n++ === 0 ? NOPE : { ok: true }) });
  assert.equal((await p.use.run('send it')).done, true);
  assert.deepEqual(p.phases(), ['looking', 'thinking', 'acting', 'missed', 'looking', 'thinking', 'acting', 'looking', 'thinking', 'done']);
  const m = p.views[3];
  assert.deepEqual([m.act.action, m.act.label, m.i], ['click', 'Send', 0]);
  assert.deepEqual(m.missed, { act: p.views[2].act, why: NOPE.error, code: 'invalid' }, 'the act, y3kode\'s why, and its code');
  assert.equal(p.views[2].missed, undefined, 'not before it is known');
  for (const k of [4, 5]) assert.deepEqual(p.views[k].missed, m.missed, `carried by ${p.views[k].phase}`);
  for (const k of [6, 7, 8, 9]) assert.equal(p.views[k].missed, undefined, `gone once the next step is shown (${p.views[k].phase})`);
  // the presence reads why in its own steps, as before
  assert.deepEqual(p.bodies[1].steps, [{ did: 'click Send', ok: false, why: NOPE.error }]);
  assert.deepEqual(p.said, ['sending it', 'sent']);
  // with no words from y3kode, and with the run ending right after it: carried to the end
  const q = watch([{ action: 'key', key: 'return' }], { status: { ok: true, able: true, granted: true }, act: { ok: false }, maxSteps: 1 });
  assert.equal((await q.use.run('x')).limit, true);
  assert.deepEqual(q.phases(), ['looking', 'thinking', 'acting', 'missed', 'limit']);
  assert.deepEqual(q.views[4].missed, { act: q.views[2].act, why: '', code: '' });
  // an answer of no shape at all is a missed step too (it may have been done), not a break
  const u = watch([{ action: 'key', key: 'return' }], { status: { ok: true, able: true, granted: true }, act: () => undefined, maxSteps: 1 });
  assert.equal((await u.use.run('x')).limit, true);
  assert.deepEqual(u.phases(), ['looking', 'thinking', 'acting', 'missed', 'limit']);
  assert.deepEqual(u.views[4].missed, { act: u.views[2].act, why: '', code: '' });
  // one that ends the run is said as its end, and is no missed step
  const esc = watch([{ action: 'key', key: 'return' }], { act: { ok: false, code: 'stopped', error: 'Stopped.' }, status: { ok: true, able: true, granted: true } });
  await esc.use.run('x');
  assert.deepEqual(esc.phases(), ['looking', 'thinking', 'acting', 'stopped']);
  assert.equal(esc.views[3].missed, undefined);
});

await ok('a step y3kode did not do is told the moment its answer comes, not after the pause before the next look', async () => {
  let acted = false;
  const p = watch([{ action: 'click', x: 1, y: 1, label: 'Send' }, { action: 'done' }],
    { status: { ok: true, able: true, granted: true }, act: () => { acted = true; return { ok: false, code: 'invalid', error: 'no' }; } });
  const run = p.use.run('x');
  for (let k = 0; k < 400 && !acted; k++) await new Promise((go) => setTimeout(go, 5));
  assert.ok(acted);
  await new Promise((go) => setTimeout(go, 100));   // well inside the 900 ms a click leaves the screen to answer
  assert.equal(p.views.at(-1).phase, 'missed');
  assert.equal((await run).done, true);
});

// what the console is told while fn runs (the page's own record of what broke)
const warnings = async (fn) => {
  const seen = [], was = console.warn;
  console.warn = (...a) => { seen.push(a); };
  try { await fn(); } finally { console.warn = was; }
  return seen;
};

await ok('a run that breaks on this page ends saying so, never frozen on its last step, and the console keeps what broke', async () => {
  let p, r;
  const warned = await warnings(async () => {
    p = watch([], { status: { ok: true, able: true, granted: true }, brain: async () => ({ ok: true }) });   // an answer with no step in it
    r = await p.use.run('x');
  });
  assert.equal(r.ok, false);
  assert.deepEqual(p.phases(), ['looking', 'thinking', 'failed']);
  assert.match(p.views[2].error, /^Something on this page went wrong, so I stopped\. Ask again to go on\.$/);
  assert.equal(p.said.at(-1), p.views[2].error);
  assert.equal(p.use.running(), false, 'and a new run may start');
  assert.equal(warned.length, 1);
  assert.equal(warned[0][0], '[komputer] the run broke:');
  assert.ok(warned[0][1] instanceof TypeError, 'with what broke');
  // the chat's own trouble does not keep the window from being told
  const views = [];
  const use = createComputerUse({ cmd: async (o) => (o.cmd === 'computer.status' ? { ok: true, able: true, granted: true } : { ok: true, image: 'img', w: 1, h: 1 }),
    fetchFn: async () => ({ json: async () => ({ ok: true }) }), onSay: () => { throw new Error('the chat broke'); }, onStep: (v) => views.push(v.phase) });
  let r2;
  const warned2 = await warnings(async () => { r2 = await use.run('x').catch((e) => ({ threw: String(e?.message || e) })); });
  assert.equal(r2.threw, undefined, 'the run ends without throwing');
  assert.equal(r2.ok, false);
  assert.deepEqual(views, ['looking', 'thinking', 'failed']);
  assert.equal(use.running(), false);
  assert.equal(warned2.length, 1);
});

await ok('the chat\'s and the room\'s own trouble never stops the work, nor changes how it ends', async () => {
  const views = [];
  const broke = { onSay: () => { throw new Error('the chat broke'); }, onState: () => { throw new Error('the room broke'); } };
  const use = createComputerUse({ cmd: async (o) => (o.cmd === 'computer.status' ? { ok: true, able: true, granted: true } : { ok: true, image: 'img', w: 1, h: 1 }),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done', say: 'all sent' } }) }), ...broke, onStep: (v) => views.push(v.phase) });
  let r;
  const warned = await warnings(async () => { r = await use.run('x').catch((e) => ({ threw: String(e?.message || e) })); });
  assert.equal(r.threw, undefined, 'the run ends without throwing');
  assert.deepEqual(r, { ok: true, done: true }, 'done, as the presence said');
  assert.deepEqual(views, ['looking', 'thinking', 'done']);
  assert.equal(use.running(), false, 'and a new run may start');
  assert.deepEqual(warned, [], 'not taken for a break');
  // one at a time, said through the same guard
  let release;
  const held = new Promise((go) => { release = go; });
  const busy = createComputerUse({ ...broke,
    cmd: async (o) => { if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true }; if (o.cmd === 'computer.look') { await held; return { ok: false, code: 'declined', error: 'no' }; } return { ok: true }; } });
  const first = busy.run('x');
  await new Promise((go) => setTimeout(go, 0));
  assert.deepEqual(await busy.run('y').catch((e) => ({ threw: String(e?.message || e) })), { ok: false });
  release();
  assert.equal((await first).ok, false);
  assert.equal(busy.running(), false);
});

await ok('(15 Dec) the switch is heard: each listener once a switch, one that breaks not stopping the rest; off is told even when the flag cannot be kept', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); } };
  try {
    const heard = [], after = [];
    const quitA = onSwitched((on) => heard.push(on));
    const quitB = onSwitched(() => { throw new Error('a listener broke'); });
    const quitC = onSwitched((on) => after.push(on));
    setEnabled(true);
    assert.equal(store.get(FLAG), '1');
    assert.equal(enabled(), true);
    setEnabled(false);
    assert.equal(store.has(FLAG), false);
    assert.equal(enabled(), false);
    assert.deepEqual(heard, [true, false]);
    assert.deepEqual(after, [true, false], 'one that breaks does not stop the rest');
    quitA(); quitB(); quitC();
    setEnabled(false);
    assert.deepEqual(heard, [true, false], 'one that stopped listening hears nothing more');
    onSwitched(null)();   // nothing to hear with: nothing kept, and nothing to stop
    // the flag cannot be kept (private mode): switched off is told all the same
    const denied = () => { throw new Error('denied'); };
    globalThis.localStorage = { getItem: denied, setItem: denied, removeItem: denied };
    const told = [];
    const quitD = onSwitched((on) => told.push(on));
    setEnabled(false);
    assert.deepEqual(told, [false]);
    assert.equal(enabled(), false);
    quitD();
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

await ok('(15 Dec) switched in another tab or window of this browser, it is heard here as if switched here', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const heard = {};
  globalThis.window = { addEventListener: (type, fn) => { (heard[type] ||= []).push(fn); } };
  const told = [];
  const quit = onSwitched((on) => told.push(on));
  try {
    assert.equal(heard.storage?.length, 1, 'the page listens for it');
    onSwitched(() => {})();
    assert.equal(heard.storage.length, 1, 'once, however many hear the switch');
    const storage = heard.storage[0];
    assert.equal(storage({ key: FLAG, newValue: null, oldValue: '1' }), true);   // switched off there
    assert.equal(storage({ key: FLAG, newValue: '1', oldValue: null }), true);   // switched on there
    assert.equal(storage({ key: null, newValue: null }), true);   // the whole store cleared there: off
    assert.equal(storage({ key: 'y3k.other', newValue: null }), false);
    assert.equal(storage({ key: FLAG, newValue: null, storageArea: {} }), false, 'another store is not the switch');
    assert.equal(storage(undefined), false);
    assert.deepEqual(told, [false, true, false]);
  } finally {
    quit();
    if (was) Object.defineProperty(globalThis, 'window', was); else delete globalThis.window;
  }
});

await ok('(15 Dec) a "do:" while it is still stopping is told so, not told to stop it first; once stopped, a new run starts', async () => {
  let release;
  const held = new Promise((go) => { release = go; });
  const said = [];
  const use = createComputerUse({ onSay: (s) => said.push(s),
    cmd: async (o) => { if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true }; if (o.cmd === 'computer.look') { await held; return { ok: true, image: 'img', w: 1, h: 1 }; } return { ok: true }; },
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done', say: 'it is done' } }) }) });
  const first = use.run('x');
  await new Promise((go) => setTimeout(go, 0));
  assert.deepEqual(await use.run('y'), { ok: false });
  assert.equal(said.at(-1), 'I am already using the computer. Say "stop" to stop me first.');
  await use.stop();
  assert.deepEqual(await use.run('z'), { ok: false });
  assert.equal(said.at(-1), 'I am still stopping. Ask again in a moment.');
  release();
  assert.equal((await first).stopped, true);
  assert.equal(use.running(), false);
  assert.equal((await use.run('w')).done, true, 'the stop is behind it');
  assert.equal(said.at(-1), 'it is done');
});

await ok('(15 Dec) a stop while the presence thinks cuts the thinking short, so the stop lands at once', async () => {
  let signal = null, asked;
  const thinking = new Promise((go) => { asked = go; });
  const sent = [];
  const use = createComputerUse({
    cmd: async (o) => { sent.push(o.cmd); if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true }; if (o.cmd === 'computer.look') return { ok: true, image: 'img', w: 1, h: 1 }; return { ok: true }; },
    // a model call that takes long: it answers only when it is cut short
    fetchFn: (url, init) => new Promise((resolve, reject) => {
      signal = init?.signal || null;
      signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
      asked();
    }),
  });
  const run = use.run('x');
  await thinking;
  assert.ok(signal, 'the thinking can be cut short');
  assert.equal(signal.aborted, false);
  await use.stop();
  assert.equal(signal.aborted, true);
  const end = await Promise.race([run, new Promise((go) => setTimeout(() => go('still thinking'), 500))]);
  assert.notEqual(end, 'still thinking', 'the stop landed at once');
  assert.equal(end.stopped, true);
  assert.ok(!sent.includes('computer.act'));
  assert.equal(use.running(), false);
});

await ok('(15 Dec) the room\'s lines: "stop" stops a run going on whatever the switch, through its window; "do:" starts one only while switched on; switched off, it stops saying why', () => {
  const runs = [], stops = [], captions = [];
  let running = false, on = true, shows = true;
  const use = { running: () => running, run: (g) => { runs.push(g); running = true; }, stop: () => { stops.push('loop'); } };
  const card = { stop: (why) => { stops.push(why ? `window: ${why}` : 'window'); return shows; } };
  const chat = createComputerChat({ use, card, isOn: () => on, caption: (t, who) => captions.push(`${who}: ${t}`) });
  try {
    assert.equal(chat.line('stop'), false, 'no run: "stop" is the presence\'s');
    assert.equal(chat.stop('switched off'), false);
    setEnabled(false);   // switched off with no run going on: nothing to stop
    assert.equal(chat.line('hello there'), false, 'not a "do:"');
    assert.equal(chat.line('do: open my calendar'), true);
    assert.deepEqual(runs, ['open my calendar']);
    on = false;
    assert.equal(chat.line('Stop it.'), true, 'switched off, "stop" still stops the run going on');
    setEnabled(false);   // the switch, off: the run stops, saying why
    shows = false;   // no run on the window yet: the loop is stopped here
    assert.equal(chat.line('enough'), true);
    assert.deepEqual(stops, ['window', 'window: switched off', 'window', 'loop']);
    running = false;
    assert.equal(chat.line('do: open my calendar'), false, 'switched off: a "do:" is the presence\'s');
    assert.deepEqual(runs, ['open my calendar']);
    assert.deepEqual(captions, ['you: do: open my calendar', 'y3k: stopping.', 'y3k: switched off: stopping.', 'y3k: stopping.']);
  } finally { chat.close(); }
  running = true;
  setEnabled(false);
  assert.equal(stops.length, 4, 'once closed, it hears the switch no more');
  // the chat's and the window's own trouble never stops the stop
  const loud = createComputerChat({ use, card: { stop: () => { throw new Error('the window broke'); } }, isOn: () => true, caption: () => { throw new Error('the chat broke'); } });
  try {
    assert.equal(loud.line('stop'), true);
    assert.equal(stops.at(-1), 'loop');
  } finally { loud.close(); }
});

await ok('(15 Dec) "stop" said to the presence in kode stops a run going on, and only a "stop", and only a run going on', () => {
  const runs = [], stops = [];
  let running = false;
  const use = { running: () => running, run: (g) => { runs.push(g); }, stop: () => { stops.push('loop'); } };
  const chat = createComputerChat({ use, card: { stop: () => false }, isOn: () => true });
  try {
    assert.equal(chat.stopLine('stop'), false, 'no run: the presence hears it');
    running = true;
    assert.equal(chat.stopLine('do: open my calendar'), false, 'not a stop');
    assert.equal(chat.stopLine('please stop the coder'), false, 'not a stop of its own');
    assert.deepEqual(stops, []);
    assert.equal(chat.stopLine(' Stop! '), true);
    assert.deepEqual(stops, ['loop']);
    assert.deepEqual(runs, [], 'it never starts one');
  } finally { chat.close(); }
});

await ok('a stop given while it thinks is the end, whatever the presence answers', async () => {
  const answers = [
    async () => ({ ok: true, step: { action: 'done', say: 'finished anyway' } }),
    async () => ({ ok: true, step: { action: 'ask', say: 'which one?' } }),
    async () => ({ ok: true, step: { action: 'click', x: 1, y: 1, label: 'Send', say: 'sending it' } }),
    async () => ({ ok: false, error: 'it could not think about the screen just now' }),
    async () => { throw new Error('the line dropped'); },
  ];
  for (const [k, answer] of answers.entries()) {
    let p = null;
    p = watch([], { status: { ok: true, able: true, granted: true }, brain: async () => { await p.use.stop(); return answer(); } });
    const r = await p.use.run('x');
    assert.equal(r.stopped, true, `answer ${k}`);
    assert.deepEqual(p.phases(), ['looking', 'thinking', 'stopped'], `answer ${k}`);
    assert.deepEqual(p.said, ['Stopped.'], `answer ${k}: its words after the stop are not said`);
    assert.ok(!p.cmds.includes('computer.act'), `answer ${k}`);
  }
});

await ok('the permission words name the app y3kode runs in when it was started on the computer, not "the y3k app"', async () => {
  assert.equal(honestLine(SHOT_NO, 'app'), SHOT_NO.error);
  assert.equal(honestLine(ACCESS_NO), ACCESS_NO.error);
  assert.match(honestLine(SHOT_NO, 'companion'), /^The screen could not be captured\. Give the app y3kode runs in \(Terminal, if you started it there\) Screen Recording in System Settings → Privacy & Security, then ask again\.$/);
  assert.match(honestLine(ACCESS_NO, 'companion'), /^macOS blocked it: give the app y3kode runs in \(Terminal, if you started it there\) Accessibility in System Settings/);
  for (const other of [{ ok: false, code: 'no-picture', error: 'Something else.' }, { ok: false, code: 'declined', error: 'Not allowed on the computer.' }]) {
    assert.equal(honestLine(other, 'companion'), other.error);
  }
  assert.equal(honestLine(null, 'companion'), '');
  const tab = watch([], { look: SHOT_NO, where: 'companion' });
  await tab.use.run('x');
  assert.match(tab.said[0], /Terminal, if you started it there/);
  assert.equal(tab.views.at(-1).phase, 'failed');
  assert.equal(tab.views.at(-1).error, tab.said[0]);
  const app = watch([], { look: SHOT_NO, where: 'app' });
  await app.use.run('x');
  assert.equal(app.said[0], SHOT_NO.error);
  const hands = watch([{ action: 'key', key: 'return' }], { act: ACCESS_NO, where: 'companion', status: { ok: true, able: true, granted: true } });
  await hands.use.run('x');
  assert.deepEqual(hands.phases(), ['looking', 'thinking', 'acting', 'failed']);
  assert.match(hands.said.at(-1), /\(Terminal, if you started it there\) Accessibility/);
  // (0.3.38) typing and keys: Automation, for System Events
  const AUTO_NO = { ok: false, code: 'no-access', need: 'automation', error: 'macOS blocked it: let the y3k app control System Events in System Settings → Privacy & Security → Automation.' };
  assert.equal(honestLine(AUTO_NO), AUTO_NO.error);
  assert.equal(honestLine(AUTO_NO, 'companion'), 'macOS blocked it: let the app y3kode runs in (Terminal, if you started it there) control System Events in System Settings → Privacy & Security → Automation, then ask again.');
  const typing = watch([{ action: 'key', key: 'return' }], { act: AUTO_NO, where: 'companion', status: { ok: true, able: true, granted: true } });
  await typing.use.run('x');
  assert.deepEqual(typing.phases(), ['looking', 'thinking', 'acting', 'failed']);
  assert.match(typing.said.at(-1), /control System Events in System Settings → Privacy & Security → Automation, then ask again\.$/);
  // (0.3.39) and when macOS may still be asking, the first time: the run ends there, with nothing looked at again
  const ASK_OPEN = { ok: false, code: 'no-access', need: 'automation', asking: true, error: ASKING };
  assert.equal(honestLine(ASK_OPEN), ASKING, 'the app says the engine words');
  const askLine = honestLine(ASK_OPEN, 'companion');
  assert.equal(askLine, 'Nothing was done: macOS may be asking whether the app y3kode runs in (Terminal, if you started it there) can control System Events (no answer came within 15 seconds). If it is, answer it yourself, then ask again.');
  assert.equal(askLine.slice(askLine.indexOf('System Events')), ASKING.slice(ASKING.indexOf('System Events')), 'the same time and words as the engine says');
  const asked = watch([{ action: 'type', text: 'hello', label: 'the note' }, { action: 'done' }], { act: ASK_OPEN, where: 'companion', status: { ok: true, able: true, granted: true } });
  await asked.use.run('x');
  assert.deepEqual(asked.phases(), ['looking', 'thinking', 'acting', 'failed']);
  assert.equal(asked.said.at(-1), askLine);
  assert.equal(asked.cmds.filter((k) => k === 'computer.look').length, 1, 'no look again with the question of macOS on the screen');
});

await ok('with no y3kode in reach, the words say what to do from where the person is', async () => {
  const said = async (status, where) => { const p = watch([], { status, where }); await p.use.run('x'); assert.deepEqual(p.phases(), ['failed']); return p.said[0]; };
  assert.equal(await said({ ok: false, code: 'unpaired' }, 'companion'), 'y3kode is not connected in this browser yet. Open kode once to connect it, then ask again.');
  assert.match(await said({ ok: false, code: 'unpaired' }, 'app'), /through the y3k app or y3kode on it/);
  assert.match(await said({ ok: false, code: 'offline' }, 'companion'), /start y3kode, and ask again/);
  assert.equal(await said({ ok: false, error: 'Unknown command.' }, 'app'), 'Unknown command.');
  assert.match(await said({ ok: false }, 'app'), /update it in Settings → Brain/);
});

await ok('the window\'s own trouble never stops the work, nor does not knowing how the page reaches y3kode', async () => {
  const said = [];
  let told = 0;
  const use = createComputerUse({
    cmd: async (o) => (o.cmd === 'computer.status' ? { ok: true, able: true } : o.cmd === 'computer.look' ? SHOT_NO : { ok: true }),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done' } }) }), onSay: (s) => said.push(s),
    onStep: () => { told += 1; throw new Error('the window broke'); }, where: () => { throw new Error('no idea'); },
  });
  await assert.doesNotReject(() => use.run('x'), 'the window\'s trouble stopped the work');
  assert.equal(told, 2);
  assert.deepEqual(said, [SHOT_NO.error], 'read as the app when unknown');
  const fine = createComputerUse({
    cmd: async (o) => (o.cmd === 'computer.status' ? { ok: true, able: true } : o.cmd === 'computer.look' ? { ok: true, image: 'i', w: 1, h: 1 } : { ok: true }),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done', say: 'done anyway' } }) }), onSay: () => {},
    onStep: () => { throw new Error('the window broke'); },
  });
  let end;
  await assert.doesNotReject(async () => { end = await fine.run('x'); }, 'the window\'s trouble stopped the work');
  assert.equal(end.done, true);
});

// KOMPUTER WAITS FOR THE PERSON (0.3.36, 15 Dec 2026): while a question waits for the person's answer (a card in y3k,
// or y3kode's own question on the computer), nothing is clicked, pressed or typed, so a click can never answer one.
// A look on a yes it has is not held (a picture clicks nothing); with no yes standing it is held too, rather than ask
// on top. (The engine's own test drives the real cards: code-engine.test.mjs.)
const HELD = { ok: false, code: 'question-open', error: WAITING };
const SAMPLE = { move: { x: 1, y: 1 }, click: { x: 1, y: 1 }, double: { x: 1, y: 1 }, right: { x: 1, y: 1 }, scroll: { x: 1, y: 1, dy: 3 },
  type: { text: 'yes' }, key: { key: 'return' }, open: { url: 'https://example.com/' } };
const hands = (over = {}) => {
  const t = { events: [], log: [], audits: [], opened: [], asked: 0 };
  t.c = createComputer({ ask: async () => { t.asked += 1; return true; }, emit: (e) => t.events.push(e), audit: { write: (k, d) => t.audits.push([k, d]) },
    tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(t.log), wait: async () => {},
    open: async (url) => { t.opened.push(url); return { ok: true, host: 'example.com' }; }, ...over });
  t.shown = () => t.events.filter((e) => e.type === 'computer.action').length;
  return t;
};

await ok('nothing is clicked, pressed, typed or opened while a question waits for the person, and it adds no question of its own', async () => {
  let waiting = true;
  const fresh = hands({ busy: () => waiting });
  assert.deepEqual(await fresh.c.act({ action: 'key', key: 'return' }), HELD, 'held with no yes yet');
  assert.deepEqual(await fresh.c.look(), HELD, 'a look too, with no yes yet: its question would come on top of the one waiting');
  assert.equal(fresh.asked, 0, 'and its own question is not asked on top of the one waiting');
  const t = hands({ busy: () => waiting });
  waiting = false;
  assert.equal((await t.c.look()).ok, true, 'nothing waiting: it asks, then looks');
  waiting = true;   // a card comes
  assert.equal((await t.c.look()).ok, true, 'a picture clicks nothing, so a look on the yes it has is not held');
  assert.equal(t.asked, 1);
  const before = t.log.length;
  for (const action of ACTIONS) {
    assert.ok(SAMPLE[action], `a new action (${action}) needs its line here`);
    assert.deepEqual(await t.c.act({ action, ...SAMPLE[action] }), HELD, action);
  }
  assert.deepEqual([t.log.length, t.opened.length, t.asked, t.shown()], [before, 0, 1, 0], 'nothing ran, opened, was asked or was shown');
  assert.deepEqual(t.audits.filter(([k]) => k === 'computer.held'), ACTIONS.map(() => ['computer.held', { why: 'question-open' }]), 'the record says why');
  waiting = false;   // answered
  assert.deepEqual(await t.c.act({ action: 'key', key: 'return' }), { ok: true });
  assert.ok(t.log.slice(before).some((l) => l.startsWith('osascript')), 'then it acts');
  assert.equal(t.asked, 1, 'on the yes it already had');
});

await ok('a question that comes while the computer asks, or while the act is shown, holds it too, and the act never lands', async () => {
  let card = false;
  const t = hands({ busy: () => card, ask: async () => { card = true; return true; } });
  assert.deepEqual(await t.c.act({ action: 'key', key: 'return' }), HELD, 'a card came while the computer asked');
  assert.deepEqual([t.log.length, t.shown()], [0, 0]);
  card = false;
  assert.deepEqual(await t.c.act({ action: 'key', key: 'return' }), { ok: true }, 'its yes stands once the card is answered');
  for (const action of ['type', 'open']) {
    let soon = false;
    const s = hands({ busy: () => soon, wait: async () => { soon = true; } });
    assert.deepEqual(await s.c.act({ action, ...SAMPLE[action] }), HELD, action + ': a card came while it was shown');
    assert.equal(s.shown(), 1, 'it was shown');
    assert.deepEqual([s.log.length, s.opened.length], [0, 0], 'but nothing was typed or opened');
  }
  // (and while its opener looks the page's name up, which can take seconds: the opener asks the last check again)
  let late = false;
  const o = hands({ busy: () => late, open: async (url, ctx, last) => { late = true; const h = last?.(); if (h) return h; o.opened.push(url); return { ok: true, host: 'example.com' }; } });
  assert.deepEqual(await o.c.act({ action: 'open', ...SAMPLE.open }), HELD, 'a card came during the lookup');
  const q = hands({ open: async (url, ctx, last) => { q.c.stop(); const h = last?.(); if (h) return h; q.opened.push(url); return { ok: true, host: 'example.com' }; } });
  assert.deepEqual(await q.c.act({ action: 'open', ...SAMPLE.open }), { ok: false, code: 'stopped', error: 'Stopped.' }, 'stopped during the lookup');
  assert.deepEqual([o.opened.length, q.opened.length], [0, 0], 'nothing opened');
});

await ok('a yes to the computer\'s question asked before a stop is no yes: stopped, nothing granted, and the next run asks afresh', async () => {
  let answer = null, asked = 0;
  const log = [];
  const c = createComputer({ ask: () => { asked += 1; return new Promise((r) => { answer = r; }); }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: async () => {} });
  const first = c.look();
  c.stop();
  answer(true);
  assert.deepEqual(await first, { ok: false, code: 'stopped', error: 'Stopped.' });
  assert.deepEqual([c.status().granted, c.status().stopped, log.length], [false, true, 0], 'nothing granted, still stopped, nothing seen');
  assert.equal((await c.act({ action: 'key', key: 'return' })).code, 'stopped');
  const next = c.look();
  assert.equal(asked, 2, 'asked afresh');
  answer(true);
  assert.equal((await next).ok, true, 'and that yes is a yes');
  assert.deepEqual([c.status().granted, c.status().stopped], [true, false]);
  const d = createComputer({ ask: () => new Promise((r) => { answer = r; }), emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  const no = d.look();
  d.stop();
  answer(false);
  assert.equal((await no).code, 'stopped', 'a no after a stop is the stopped run\'s too (0.3.38: the stop took the question back)');
  // a new run that starts while the stopped run's question is still open waits for it, then asks its own
  let jAsked = 0, jAnswer = null;
  const fresh = () => createComputer({ ask: () => { jAsked += 1; return new Promise((r) => { jAnswer = r; }); }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  const settle = async () => { for (let i = 0; i < 50; i++) await Promise.resolve(); };
  const j = fresh();
  const old = j.look();
  j.stop();
  const next2 = j.look();
  jAnswer(true);   // to the old question
  assert.equal((await old).code, 'stopped', 'the old run stays stopped');
  await settle();
  assert.equal(jAsked, 2, 'the new run asks its own question');
  const also = j.look();   // (another look while that one is open shares it)
  jAnswer(true);
  assert.equal((await next2).ok, true, 'and its yes is a yes');
  await settle();
  assert.equal(jAsked, 2, 'asked once for both');
  assert.equal((await also).ok, true);
  // (stopped as well while it waits, it is stopped, and asks nothing)
  jAsked = 0;
  const k = fresh();
  const old2 = k.look();
  k.stop();
  const waits = k.look();
  k.stop();
  jAnswer(true);
  assert.equal((await old2).code, 'stopped');
  await settle();
  assert.equal(jAsked, 1, 'no new question after the second stop');
  assert.equal((await waits).code, 'stopped');
});

await ok('a stop takes the computer\'s question back: its signal reaches the engine, and the run ends as stopped', async () => {
  let signal = null, answer = null;
  const log = [];
  const c = createComputer({ ask: (kind, detail, o) => { signal = o?.signal || null; return new Promise((r) => { answer = r; }); }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: async () => {} });
  const first = c.act({ action: 'key', key: 'return' });
  assert.ok(signal instanceof AbortSignal, 'the question carries the way to take it back');
  assert.equal(signal.aborted, false);
  c.stop();
  assert.equal(signal.aborted, true, 'the stop takes it back');
  answer(false);   // what the engine answers for a question taken back
  assert.deepEqual(await first, { ok: false, code: 'stopped', error: 'Stopped.' }, 'stopped, not "not allowed"');
  assert.deepEqual([c.status().granted, log.length], [false, 0], 'nothing granted, nothing run');
  // a question answered before the stop is not taken back by it
  const d = createComputer({ ask: (kind, detail, o) => { signal = o.signal; return Promise.resolve(true); }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  assert.equal((await d.look()).ok, true);
  const answered = signal;
  d.stop();
  assert.equal(answered.aborted, false, 'nothing open, nothing taken back');
});

await ok('macOS\'s Automation refusal (-1743) is said as itself and ends the run; Accessibility\'s stays its own', async () => {
  const refusing = (stderr) => { const base = fakeRun([]); return async (bin, args) => (bin === 'osascript' && /System Events/.test(String(args[3])) ? { code: 1, stdout: '', stderr } : base(bin, args)); };
  const make = (stderr) => createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: refusing(stderr), wait: async () => {} });
  const AUTOMATION = { ok: false, code: 'no-access', need: 'automation', error: 'macOS blocked it: let the y3k app control System Events in System Settings → Privacy & Security → Automation.' };
  for (const stderr of ['execution error: Error: Error: Not authorized to send Apple events to System Events. (-1743)\n', '0:120: execution error: Not authorised to send Apple events to System Events.', 'execution error: An error of type -1743 has occurred. (-1743)']) {
    assert.deepEqual(await make(stderr).act({ action: 'type', text: 'hi' }), AUTOMATION, stderr);
  }
  assert.deepEqual(await make('execution error: Not authorized to send Apple events to System Events. (-1743)').act({ action: 'key', key: 'cmd+t' }), AUTOMATION, 'keys too');
  assert.deepEqual(await make('execution error: System Events got an error: osascript is not allowed to send keystrokes. (1002)').act({ action: 'type', text: 'hi' }), ACCESS_NO, 'Accessibility is told as before');
  assert.equal((await make('execution error: Can\'t get object. (-1728)').act({ action: 'type', text: 'hi' })).code, 'failed', 'anything else is a failed step');
  assert.equal((await make('execution error: An error of type -17430 has occurred. (-17430)').act({ action: 'type', text: 'hi' })).code, 'failed', 'only -1743 itself, never a longer number');
});

await ok('(0.3.39) until System Events has answered here, a typing or key step first sends it an empty keystroke; one still waiting at its time ends the run saying macOS may be asking, and nothing else was sent', async () => {
  const OK = { code: 0, stdout: '', stderr: '' };
  const TIMED = { code: null, stdout: '', stderr: '', timedOut: true };   // proc's run, when its time ended the command
  const CRASH = { code: null, stdout: '', stderr: '' };                  // …and when something else did
  const NO = { code: 1, stdout: '', stderr: 'execution error: Not authorized to send Apple events to System Events. (-1743)' };
  const SAID = { ok: false, code: 'no-access', need: 'automation', asking: true, error: ASKING };
  const AUTOMATION = { ok: false, code: 'no-access', need: 'automation', error: 'macOS blocked it: let the y3k app control System Events in System Settings → Privacy & Security → Automation.' };
  const SLOW = { ok: false, code: 'failed', error: 'That did not finish within 15 seconds.' };
  const TYPE_HI = script(checkAction({ action: 'type', text: 'hi' }, SHOT).action);
  const KEY_T = script(checkAction({ action: 'key', key: 'cmd+t' }, SHOT).action);
  const make = (answers) => {
    const base = fakeRun([]);
    const scripts = [], opts = [], audits = [];
    const runner = async (bin, args, o) => {
      if (bin === 'osascript' && /System Events|CGEvent/.test(String(args[3]))) { scripts.push(String(args[3])); opts.push(o); return answers.shift() ?? OK; }
      return base(bin, args);
    };
    const c = createComputer({ ask: async () => true, emit: () => {}, audit: { write: (k, v) => audits.push([k, v]) }, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
    return { c, scripts, opts, audits };
  };
  assert.equal(ACT_MS, 15000);
  assert.equal(TYPE_MS, 100);
  assert.equal(ASKING, 'Nothing was done: macOS may be asking whether the y3k app can control System Events (no answer came within 15 seconds). If it is, answer it yourself, then ask again.');
  // the first typing: only the empty keystroke went, and it can be ended
  let { c, scripts, opts, audits } = make([TIMED]);
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID, 'the first typing');
  assert.deepEqual(scripts, [PROBE], 'the text was never sent');
  assert.equal(opts[0].timeout, ACT_MS);
  assert.ok(opts[0].signal instanceof AbortSignal, 'a stop can end the empty keystroke');
  assert.deepEqual(audits.filter(([k]) => k === 'computer.held'), [['computer.held', { why: 'os-asking' }]], 'the record says why nothing was done');
  ({ c, scripts } = make([TIMED]));
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), SAID, 'a key too');
  assert.deepEqual(scripts, [PROBE]);
  // an answer: the step goes on, and no more empty keystrokes
  ({ c, scripts } = make([OK]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: true });
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), { ok: true });
  assert.deepEqual(scripts, [PROBE, TYPE_HI, KEY_T]);
  // macOS's no, to the empty keystroke: said as itself, and nothing typed
  ({ c, scripts } = make([NO]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), AUTOMATION);
  assert.deepEqual(scripts, [PROBE]);
  // any other answer is an answer: the step runs
  ({ c, scripts } = make([{ code: 1, stdout: '', stderr: 'execution error: Can\'t get object. (-1728)' }]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: true });
  assert.deepEqual(scripts, [PROBE, TYPE_HI]);
  // after an answer, a slow step is only slow; typing's time grows with its length, and it may have typed part
  ({ c, scripts, opts } = make([OK, TIMED, TIMED, CRASH]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: false, code: 'failed', error: 'That did not finish within 15 seconds. Part of the text may have been typed.' });
  assert.equal(opts[1].timeout, ACT_MS + 2 * TYPE_MS);
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), SLOW, 'a key');
  assert.equal(opts[2].timeout, ACT_MS);
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: false, code: 'failed', error: 'It ended before finishing. Part of the text may have been typed.' }, 'ended some other way');
  assert.deepEqual(scripts, [PROBE, TYPE_HI, KEY_T, TYPE_HI]);
  ({ c, opts } = make([OK, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'x'.repeat(1000) }), { ok: false, code: 'failed', error: 'That did not finish within 115 seconds. Part of the text may have been typed.' });
  assert.equal(opts[1].timeout, 115000);
  // an empty keystroke ended some other way teaches nothing: the next step sends another
  ({ c, scripts } = make([CRASH, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: false, code: 'failed', error: 'It ended before finishing.' });
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID);
  assert.deepEqual(scripts, [PROBE, PROBE]);
  // …and a click after it sends one too: macOS may still be asking
  ({ c, scripts } = make([CRASH, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: false, code: 'failed', error: 'It ended before finishing.' });
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SAID, 'a click after a crashed empty keystroke');
  assert.deepEqual(scripts, [PROBE, PROBE], 'and no click landed');
  // one proc could not start is no answer either: said in proc's words, and the next click sends another
  ({ c, scripts } = make([{ code: -1, stdout: '', stderr: 'spawn osascript EAGAIN' }, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: false, code: 'failed', error: 'spawn osascript EAGAIN' });
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SAID, 'a click after an empty keystroke that never started');
  assert.deepEqual(scripts, [PROBE, PROBE], 'and no click landed');
  // a click on a fresh computer is not System Events: no empty keystroke, slow is only slow, and it is left to finish
  ({ c, scripts, opts } = make([TIMED]));
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SLOW, 'a click');
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], /CGEvent/);
  assert.equal(opts[0].signal, undefined, 'a click is not ended by a stop');
  // while macOS may still be asking, a click sends an empty keystroke first, and lands only after an answer
  ({ c, scripts } = make([TIMED, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID);
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SAID, 'a click, while macOS may be asking');
  assert.deepEqual(scripts, [PROBE, PROBE], 'and no click landed');
  ({ c, scripts } = make([TIMED, OK, OK]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID);
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), { ok: true }, 'an answer came: the click goes on');
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), { ok: true });
  assert.equal(scripts.length, 4);
  assert.deepEqual(scripts.slice(0, 2), [PROBE, PROBE]);
  assert.ok(scripts.slice(2).every((s) => /CGEvent/.test(s)), 'and the next click sends none');
  // macOS's no is an answer too: a click goes on, and typing is said as refused
  ({ c, scripts } = make([TIMED, NO, OK, NO]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID);
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), { ok: true });
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), AUTOMATION);
  assert.equal(scripts.length, 4);
  assert.deepEqual([scripts[0], scripts[1], scripts[3]], [PROBE, PROBE, TYPE_HI]);
  // a stop does not forget that System Events has answered
  ({ c, scripts } = make([OK]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), { ok: true });
  c.stop();
  assert.equal((await c.look()).ok, true, 'a new run, a new yes');
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), { ok: true });
  assert.deepEqual(scripts, [PROBE, TYPE_HI, KEY_T]);
  // …nor that macOS may be asking: the next run's click sends an empty keystroke first
  ({ c, scripts } = make([TIMED, TIMED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID);
  c.stop();
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SAID, 'a click after the stop, while macOS may still be asking');
  assert.deepEqual(scripts, [PROBE, PROBE], 'and no click landed');
  // an empty keystroke ended by a stop is no answer: the stop ends it, and the next step, a click too, sends another
  {
    const base = fakeRun([]);
    const sent = [];
    let began; const inProbe = new Promise((r) => { began = r; });
    const runner = async (bin, args, o) => {
      if (bin !== 'osascript' || !/System Events|CGEvent/.test(String(args[3]))) return base(bin, args);
      sent.push(String(args[3]));
      if (sent.length === 1) { began(o); return o?.signal ? new Promise((res) => o.signal.addEventListener('abort', () => res(CRASH), { once: true })) : OK; }
      return OK;
    };
    const s = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
    const step = s.act({ action: 'type', text: 'hi' });
    const o = await Promise.race([inProbe, step.then(() => null)]);
    assert.ok(o?.signal && !o.signal.aborted, 'the empty keystroke is waiting');
    s.stop();
    assert.equal(o.signal.aborted, true, 'the stop ends it');
    assert.deepEqual(await step, { ok: false, code: 'stopped', error: 'Stopped.', asking: true }, '(0.3.43) and its answer says macOS may still be asking: the keystroke had none');
    assert.equal((await s.look()).ok, true);
    assert.deepEqual(await s.act({ action: 'click', x: 10, y: 10 }), { ok: true }, 'a click after it');
    assert.equal(sent.length, 3);
    assert.deepEqual(sent.slice(0, 2), [PROBE, PROBE], 'sends an empty keystroke first: macOS may still be asking');
    assert.match(sent[2], /CGEvent/);
    assert.deepEqual(await s.act({ action: 'type', text: 'hi' }), { ok: true });
    assert.deepEqual(sent.slice(3), [TYPE_HI], 'an answer came: no more empty keystrokes');
  }
  // two pages at once: while one empty keystroke waits, the other's click sends its own first, and lands after an answer
  {
    const base = fakeRun([]);
    const sent = [];
    let answer; const answered = new Promise((r) => { answer = r; });
    const began = [];
    const out = [new Promise((r) => began.push(r)), new Promise((r) => began.push(r))];
    const runner = async (bin, args) => {
      if (bin !== 'osascript' || !/System Events|CGEvent/.test(String(args[3]))) return base(bin, args);
      sent.push(String(args[3]));
      if (String(args[3]) === PROBE) { began.shift()?.(); await answered; }
      return OK;
    };
    const s = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
    assert.equal((await s.look()).ok, true);
    const typing = s.act({ action: 'type', text: 'hi' });
    await out[0];
    const click = s.act({ action: 'click', x: 10, y: 10 });
    assert.equal(await Promise.race([out[1].then(() => 'waits'), click.then(() => 'landed')]), 'waits', 'the click sends its own empty keystroke, and waits');
    assert.deepEqual(sent, [PROBE, PROBE]);
    answer();
    assert.deepEqual([await typing, await click], [{ ok: true }, { ok: true }]);
    assert.equal(sent.length, 4);
    assert.ok(sent.slice(2).includes(TYPE_HI) && sent.slice(2).some((x) => /CGEvent/.test(x)), 'both go on after the answer');
  }
  // a card that came while the empty keystroke waited holds the step
  {
    let open = false;
    const base = fakeRun([]);
    const sent = [];
    const runner = async (bin, args) => {
      if (bin !== 'osascript' || !/System Events|CGEvent/.test(String(args[3]))) return base(bin, args);
      sent.push(String(args[3]));
      if (String(args[3]) === PROBE) open = true;
      return OK;
    };
    const s = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, busy: () => open, wait: async () => {} });
    assert.deepEqual(await s.act({ action: 'type', text: 'hi' }), HELD);
    assert.deepEqual(sent, [PROBE], 'nothing typed');
  }
});

await ok('(0.3.39) a stop ends typing at a piece\'s edge: the osascript sending the pieces is ended, even with a click run beside it', async () => {
  const base = fakeRun([]);
  let began; const inRun = new Promise((r) => { began = r; });
  const runner = async (bin, args, o) => {
    const s = String(args[3]);
    if (bin !== 'osascript' || !/System Events|CGEvent/.test(s)) return base(bin, args);
    if (s === PROBE || /CGEvent/.test(s)) return { code: 0, stdout: '', stderr: '' };
    began(o);
    // (with no signal it ends as if typed, and the checks below fail rather than wait for ever)
    return o?.signal ? new Promise((res) => o.signal.addEventListener('abort', () => res({ code: null, stdout: '', stderr: '' }), { once: true })) : { code: 0, stdout: '', stderr: '' };
  };
  const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
  assert.equal((await c.look()).ok, true);
  const step = c.act({ action: 'type', text: 'hi' });
  const o = await Promise.race([inRun, step.then(() => null)]);
  assert.ok(o?.signal && !o.signal.aborted, 'the typing can be ended, and is not yet');
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), { ok: true }, 'a click beside it');
  c.stop();
  assert.equal(o.signal.aborted, true, 'the stop ends it, the click notwithstanding');
  assert.deepEqual(await step, { ok: false, code: 'stopped', error: 'Stopped.' });
});

await ok('(0.3.39) proc ends its command when the signal aborts, and says timedOut only when its time ended it', async () => {
  // (real children: node waiting, then killed; nothing on the screen)
  const ctl = new AbortController();
  const t0 = Date.now();
  const p = runProc(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { timeout: 30000, signal: ctl.signal });
  setTimeout(() => ctl.abort(), 200);
  const r = await p;
  assert.equal(r.code, null);
  assert.equal('timedOut' in r, false, 'a stop is not its time');
  assert.ok(Date.now() - t0 < 10000, 'at once, not at its time');
  const timed = await runProc(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { timeout: 300 });
  assert.deepEqual([timed.code, timed.timedOut], [null, true], 'its time ended it: said so');
  const pre = new AbortController(); pre.abort();
  assert.deepEqual(await runProc(process.execPath, ['-e', 'process.exit(3)'], { signal: pre.signal }), { code: null, stdout: '', stderr: '' }, 'an aborted signal runs nothing');
  assert.deepEqual(await runProc(process.execPath, ['-e', 'process.exit(3)'], { signal: new AbortController().signal }), { code: 3, stdout: '', stderr: '' }, 'a signal never aborted changes nothing, and an end of its own says no timedOut');
  assert.throws(() => runProc(process.execPath, ['-e', '0'], { group: true, signal: new AbortController().signal }), TypeError, 'a signal with group is refused, not ignored');
  // its time ran out after the command ended on its own (a child of its own still held its output open): not its time
  const late = await runProc('/bin/sh', ['-c', 'sleep 1 & exit 0'], { timeout: 400 });
  assert.deepEqual([late.code, 'timedOut' in late], [0, false], 'ended on its own, just before its time ran out: no timedOut');
});

await ok('the computer\'s question says only what is true where it is asked: the cursor and Esc are the app\'s, and it waits for answers', () => {
  const words = describe('computer.control');
  assert.match(words, /in the y3k app its cursor is on the screen too, and Esc stops it/);
  assert.match(words, /does not click or type while a card in one of your conversations, or another question from y3kode, is waiting for your answer/);
  assert.doesNotMatch(words, /Press Esc at any time/);
});

await ok('the page: a question waiting for the person ends the run with y3kode\'s words, as held, and nothing more is done', async () => {
  const steps = [{ action: 'click', x: 1, y: 1, label: 'Send' }, { action: 'done', say: 'sent' }];
  const p = watch(steps, { act: HELD, status: { ok: true, able: true, granted: true } });
  assert.equal((await p.use.run('send it')).ok, false);
  assert.deepEqual(p.phases(), ['looking', 'thinking', 'acting', 'held']);
  assert.deepEqual([p.said, p.views.at(-1).error], [[WAITING], WAITING]);
  assert.equal(p.cmds.filter((c) => c === 'computer.act').length, 1);
  assert.equal(steps.length, 1, 'no further step was thought');
  const odd = watch([], { look: { ok: false, code: 'toString', error: 'Something else.' } });
  await odd.use.run('x');
  assert.deepEqual(odd.phases(), ['asking', 'failed'], 'a code named like a word of the language itself is plain trouble');
  const first = watch([], { look: HELD });
  assert.equal((await first.use.run('x')).ok, false);
  assert.deepEqual([first.phases(), first.said], [['asking', 'held'], [WAITING]], 'a look held before its question ends the run as held too');
  assert.equal(first.cmds.filter((c) => c === 'computer.act').length, 0);
});

await ok("each shown step says its end and the most it can take, and an empty keystroke slow to answer says macOS may be asking (0.3.40)", async () => {
  const OK = { code: 0, stdout: '', stderr: '' };
  const TIMED = { code: null, stdout: '', stderr: '', timedOut: true };
  // the timers are the test's: none fires unless the test fires it
  const timers = [];
  const later = (fn, ms) => { const t = { fn, ms, live: true }; timers.push(t); return () => { t.live = false; }; };
  const hints = () => timers.filter((t) => t.live && t.ms === ASK_HINT_MS);
  const fire = (t) => { assert.ok(t?.live, 'a timer still set'); t.live = false; t.fn(); };
  const turn = () => new Promise((r) => setImmediate(r));
  const make = (answers, { emit, open } = {}) => {
    const events = [];
    const base = fakeRun([]);
    const runner = async (bin, args, o) => {
      if (bin === 'osascript' && /System Events|CGEvent/.test(String(args[3]))) { const a = answers.shift() ?? OK; return typeof a === 'function' ? a(o) : a; }
      return base(bin, args);
    };
    const c = createComputer({ ask: async () => true, emit: emit || ((e) => events.push(e)), tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {}, later, open });
    return { c, events };
  };
  const said = (events) => events.map((e) => (e.type === 'computer.action' ? `action:${e.id}` : e.type === 'computer.acted' ? `acted:${e.id}`
    : e.type === 'computer.asking' ? `asking:${e.on}` : e.type === 'computer.stopped' ? 'stopped' : e.type));
  const HI = { action: 'type', text: 'hi' };

  // the most a step can take: its flight, an empty keystroke (an open sends none), its own time, and the grace
  assert.equal(ASK_HINT_MS, 5000);
  assert.equal(HOLD_GRACE_MS, 2000);
  assert.equal(stepMs(HI), ACT_MS + 2 * TYPE_MS);
  assert.equal(stepMs({ action: 'click' }), ACT_MS);
  assert.equal(holdFor({ action: 'click' }), SHOW_MS + 2 * ACT_MS + HOLD_GRACE_MS);
  assert.equal(holdFor(HI), 32620);
  assert.equal(holdFor({ action: 'open', url: 'https://example.com/' }), 17420);
  assert.equal(holdFor({ action: 'type', text: 'x'.repeat(MAX_TYPE) }), SHOW_MS + 2 * ACT_MS + MAX_TYPE * TYPE_MS + HOLD_GRACE_MS, 'the longest typing');

  // a step that went: shown with its number and the most it can take, then its end; each step its own number
  let { c, events } = make([OK, OK]);
  const set = timers.length;
  assert.deepEqual(await c.act(HI), { ok: true });
  assert.deepEqual(said(events), ['action:1', 'acted:1']);
  assert.equal(events[0].holdMs, holdFor(HI));
  assert.equal(timers.length, set + 1, 'a hint was set while the empty keystroke went');
  assert.equal(hints().length, 0, 'and taken back when it answered, never said');
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), { ok: true });
  assert.deepEqual(said(events), ['action:1', 'acted:1', 'action:2', 'acted:2']);
  assert.equal(events[2].holdMs, holdFor({ action: 'key' }));

  // a step that failed, and one held because macOS may be asking: each one's end is said all the same
  ({ c, events } = make([OK, TIMED]));
  assert.equal((await c.act(HI)).code, 'failed');
  assert.deepEqual(said(events), ['action:1', 'acted:1']);
  ({ c, events } = make([TIMED]));
  assert.equal((await c.act(HI)).asking, true);
  assert.deepEqual(said(events), ['action:1', 'acted:1'], 'the hint was never due here');

  // an open: shown with its own most (no empty keystroke), and its end said
  ({ c, events } = make([], { open: async () => ({ ok: true }) }));
  assert.deepEqual(await c.act({ action: 'open', url: 'https://example.com/' }), { ok: true });
  assert.deepEqual(said(events), ['action:1', 'acted:1']);
  assert.equal(events[0].holdMs, 17420);

  // refused before it was shown: nothing was shown, so there is no end to say
  ({ c, events } = make([]));
  assert.equal((await c.act({ action: 'fly' })).code, 'invalid');
  assert.deepEqual(events, []);

  // stopped while typing: the stop is said, then the step's end
  let typing = false;
  ({ c, events } = make([OK, (o) => { typing = true; return new Promise((r) => o.signal.addEventListener('abort', () => r({ code: null, stdout: '', stderr: '' }))); }]));
  const going = c.act({ action: 'type', text: 'hello there' });
  for (let i = 0; i < 20 && !typing; i++) await turn();
  assert.ok(typing, 'typing began');
  c.stop();
  assert.equal((await going).code, 'stopped');
  assert.deepEqual(said(events), ['action:1', 'stopped', 'acted:1']);

  // a fault in telling the window over the screen never ends or changes a step
  ({ c } = make([OK, OK], { emit: (e) => { if (e.type !== 'computer.action') throw new Error('no window'); } }));
  assert.deepEqual(await c.act(HI), { ok: true });

  // an empty keystroke slow to answer: after ASK_HINT_MS the window over the screen is told macOS may be asking, and
  // told again when it answers
  let answer = null;
  ({ c, events } = make([() => new Promise((r) => { answer = r; }), OK]));
  const slow = c.act(HI);
  for (let i = 0; i < 20 && !answer; i++) await turn();
  assert.equal(hints().length, 1, 'the hint waits its time');
  assert.deepEqual(said(events), ['action:1'], 'nothing said before it is due');
  fire(hints()[0]);
  assert.deepEqual(said(events), ['action:1', 'asking:true']);
  answer(OK);
  assert.deepEqual(await slow, { ok: true });
  assert.deepEqual(said(events), ['action:1', 'asking:true', 'asking:false', 'acted:1']);
  assert.equal(hints().length, 0);

  // told, and then no answer within ACT_MS: nothing more is said until one answers, at a next step
  answer = null;
  ({ c, events } = make([() => new Promise((r) => { answer = r; }), OK, OK]));
  const held = c.act(HI);
  for (let i = 0; i < 20 && !answer; i++) await turn();
  fire(hints()[0]);
  answer(TIMED);
  assert.equal((await held).asking, true);
  assert.deepEqual(said(events), ['action:1', 'asking:true', 'acted:1'], 'no answer: it still may be asking');
  assert.deepEqual(await c.act(HI), { ok: true });
  assert.deepEqual(said(events).slice(3), ['action:2', 'asking:false', 'acted:2'], 'the next answer says it is over');

  // a hint due after a stop is taken back with the empty keystroke the stop ended
  answer = null;
  ({ c, events } = make([(o) => new Promise((r) => { answer = r; o.signal.addEventListener('abort', () => r({ code: null, stdout: '', stderr: '' })); })]));
  const ended = c.act(HI);
  for (let i = 0; i < 20 && !answer; i++) await turn();
  assert.equal(hints().length, 1);
  c.stop();
  assert.equal((await ended).code, 'stopped');
  assert.equal(hints().length, 0, 'taken back');
  assert.deepEqual(said(events), ['action:1', 'stopped', 'acted:1']);

  // a hint, then the empty keystroke crashed: no answer, so nothing more is said; the next answer says it is over
  answer = null;
  ({ c, events } = make([() => new Promise((r) => { answer = r; }), OK, OK]));
  const crashed = c.act(HI);
  for (let i = 0; i < 20 && !answer; i++) await turn();
  fire(hints()[0]);
  answer({ code: null, stdout: '', stderr: '' });
  assert.equal((await crashed).code, 'failed');
  assert.deepEqual(said(events), ['action:1', 'asking:true', 'acted:1'], 'a crash is no answer');
  assert.deepEqual(await c.act(HI), { ok: true });
  assert.deepEqual(said(events).slice(3), ['action:2', 'asking:false', 'acted:2']);

  // a hint, then macOS's refusal (-1743): an answer all the same, so the bar's words go back; the step is refused
  answer = null;
  ({ c, events } = make([() => new Promise((r) => { answer = r; })]));
  const refused = c.act(HI);
  for (let i = 0; i < 20 && !answer; i++) await turn();
  fire(hints()[0]);
  answer({ code: 1, stdout: '', stderr: 'execution error: Not authorized to send Apple events to System Events. (-1743)' });
  const no = await refused;
  assert.equal(no.code, 'no-access');
  assert.equal(no.need, 'automation');
  assert.equal(no.asking, undefined, 'refused, not asking');
  assert.deepEqual(said(events), ['action:1', 'asking:true', 'asking:false', 'acted:1']);
});

// KOMPUTER HEARS A STOP ON THE COMPUTER (y3kode 0.3.41, 15 Dec 2026). Esc on the y3k app's bar (or its menu) stops
// y3kode, and the page did not hear it: its next look asked the person again, and a yes carried the stopped run on.
// Now each run has a ticket, and a stop ends every ticket given before it.
const tick = () => new Promise((go) => setImmediate(go));
const pause = (ms) => new Promise((go) => setTimeout(go, ms));

await ok('(0.3.41) each run has a ticket, and a stop ends every run going on: its next look or act is stopped at once, never asked again', async () => {
  const log = [];
  let asked = 0;
  const c = createComputer({ ask: async () => { asked += 1; return true; }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: async () => {} });
  const a = c.status().run, b = c.status({}).run;
  assert.match(a, /^[0-9a-f]{12}\.1$/, 'given when no run is named');
  assert.equal(b, `${a.split('.')[0]}.2`, 'each run its own, from the same engine');
  assert.equal((await c.look({ run: a })).ok, true);
  assert.equal(asked, 1);
  assert.deepEqual(await c.act({ action: 'click', x: 1, y: 1, run: a }), { ok: true });
  assert.deepEqual(c.status({ run: a }), { ok: true, able: true, granted: true, stopped: false, asking: false, ended: false }, 'asked about a run: nothing is given');
  c.stop();   // Esc on the y3k app's bar: the page does not hear it
  const n = log.length;
  assert.equal(c.status({ run: a }).ended, true);
  assert.equal(c.status({ run: b }).ended, true, 'every run going on');
  assert.equal((await c.look({ run: a })).code, 'stopped', 'its next look is stopped');
  assert.equal(asked, 1, 'not asked again');
  assert.equal((await c.act({ action: 'click', x: 1, y: 1, run: a })).code, 'stopped');
  assert.equal(log.length, n, 'nothing ran');
  // a new run is asked afresh, and its yes does not carry the stopped one on
  const d = c.status().run;
  assert.equal(d, `${a.split('.')[0]}.3`);
  assert.equal(c.status({ run: d }).ended, false);
  assert.equal((await c.look({ run: d })).ok, true);
  assert.equal(asked, 2, 'the new run is asked');
  assert.equal((await c.look({ run: a })).code, 'stopped', 'the stopped run stays stopped after the new yes');
  assert.equal((await c.act({ action: 'click', x: 1, y: 1, run: b })).code, 'stopped');
  assert.equal(asked, 2);
  assert.deepEqual(await c.act({ action: 'click', x: 1, y: 1, run: d }), { ok: true });
  // tickets it never gave: another engine's, one not given yet, odd shapes; asking about one gives nothing
  const boot = a.split('.')[0], other = boot === '0'.repeat(12) ? '1'.repeat(12) : '0'.repeat(12);
  for (const run of [`${other}.3`, `${boot}.4`, `${boot}.03`, `${boot}.0`, `${boot}.-1`, 'x', '', ` ${d}`, `${d} `]) {
    assert.equal(c.status({ run }).ended, true, run);
    assert.equal((await c.act({ action: 'click', x: 1, y: 1, run })).code, 'stopped', run);
    assert.equal((await c.look({ run })).code, 'stopped', run);
  }
  assert.equal(c.status().run, `${boot}.4`, 'nothing was given meanwhile');
  assert.equal(asked, 2);
  // another engine's tickets (y3kode restarted, say) are none here, whatever their numbers
  const c2 = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  for (let i = 0; i < 6; i++) c2.status();
  assert.equal(c2.status({ run: a }).ended, true, 'another engine\'s ticket');
  assert.equal((await c2.act({ action: 'click', x: 1, y: 1, run: d })).code, 'stopped');
  // a page from before carries no ticket, and is answered as before
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 1, y: 1 }), { ok: true });
  c.stop();
  assert.equal((await c.act({ action: 'click', x: 1, y: 1 })).code, 'stopped', 'stopped, as before');
  assert.equal(c.status({ run: `${boot}.4` }).ended, true, 'a ticket given before the stop is ended');
  assert.equal(c.status({ run: c.status().run }).ended, false, 'one given after it is not');
});

await ok('(0.3.41) a step under way when the stop came does not land, even when a new run\'s yes comes first', async () => {
  // shown, in its flight, when Esc is pressed; a new run (another page) is asked and the person says yes; then the
  // flight ends: the stopped run's click does not land
  const log = [];
  let release = null;
  const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: () => new Promise((go) => { release = go; }) });
  const a = c.status().run;
  assert.equal((await c.look({ run: a })).ok, true);
  const going = c.act({ action: 'click', x: 1, y: 1, run: a });
  for (let i = 0; i < 20 && !release; i++) await tick();
  assert.ok(release, 'shown, in its flight');
  c.stop();
  const b = c.status().run;
  assert.equal((await c.look({ run: b })).ok, true, 'a new run, its yes given');
  const n = log.length;
  release();
  assert.equal((await going).code, 'stopped', 'the stopped run\'s step does not land');
  assert.equal(log.length, n, 'nothing ran');

  // an open's last check, just before the page opens, is its run's too
  let gate = null;
  const o = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {},
    open: async (_url, _ctx, last) => { await new Promise((go) => { gate = go; }); return last() || { ok: true }; } });
  const r1 = o.status().run;
  const opening = o.act({ action: 'open', url: 'https://example.com/', run: r1 });
  for (let i = 0; i < 20 && !gate; i++) await tick();
  assert.ok(gate, 'the opener is looking the name up');
  o.stop();
  assert.equal((await o.look({ run: o.status().run })).ok, true, 'a new run, its yes given');
  gate();
  assert.equal((await opening).code, 'stopped', 'the stopped run\'s page does not open');

  // the empty keystroke before typing: answered after the stop and a new yes, the typing does not go
  const sent = [];
  let answer = null;
  const runner = async (bin, args, opt) => {
    if (bin === 'osascript' && /System Events/.test(String(args[3]))) { sent.push(String(args[3]).slice(0, 40)); if (!answer) return new Promise((go) => { answer = go; }); }
    return fakeRun([])(bin, args, opt);
  };
  const k = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
  const t1 = k.status().run;
  const typing = k.act({ action: 'type', text: 'hello', run: t1 });
  for (let i = 0; i < 20 && !answer; i++) await tick();
  assert.ok(answer, 'the empty keystroke went');
  k.stop();   // (the fake keeps waiting: its answer comes after the stop and the new yes, and is the stopped run's)
  assert.equal((await k.look({ run: k.status().run })).ok, true, 'a new run, its yes given');
  answer({ code: 0, stdout: '', stderr: '' });
  assert.equal((await typing).code, 'stopped');
  assert.equal(sent.length, 1, 'only the empty keystroke went: nothing was typed');
});

await ok('(0.3.41) stopped while it looked: the picture is neither given nor kept, with a ticket or without', async () => {
  for (const withTicket of [true, false]) {
    let shoot = null;
    const runner = async (bin, args, o) => { if (bin === 'screencapture') await new Promise((go) => { shoot = go; }); return fakeRun([])(bin, args, o); };
    const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
    const looking = c.look(withTicket ? { run: c.status().run } : {});
    for (let i = 0; i < 20 && !shoot; i++) await tick();
    assert.ok(shoot, 'capturing');
    c.stop();
    shoot();
    const r = await looking;
    assert.equal(r.code, 'stopped', String(withTicket));
    assert.equal(r.image, undefined);
    // its picture was not kept: after a new yes, a click still needs a look of its own
    const next = c.status().run;
    shoot = null;
    const again = c.look({ run: next });
    for (let i = 0; i < 20 && !shoot; i++) await tick();
    assert.equal((await c.act({ action: 'click', x: 1, y: 1, run: next })).code, 'invalid', 'no picture kept: look first');
    shoot();
    assert.equal((await again).ok, true);
  }
  // stopped while it looked, and another run's yes came before its picture: the stopped run is still not given it
  let first = null, shots = 0;
  const runner = async (bin, args, o) => { if (bin === 'screencapture' && ++shots === 1) await new Promise((go) => { first = go; }); return fakeRun([])(bin, args, o); };
  const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
  const looking = c.look({ run: c.status().run });
  for (let i = 0; i < 20 && !first; i++) await tick();
  assert.ok(first, 'capturing');
  c.stop();   // Esc on the bar
  assert.equal((await c.look({ run: c.status().run })).ok, true, 'another run, its yes given');
  first();
  const r = await looking;
  assert.equal(r.code, 'stopped', 'the stopped run is not given the picture');
  assert.equal(r.image, undefined);
});

await ok('(0.3.41) the protocol carries a run\'s ticket on status, look and act; a stop names none', () => {
  for (const cmd of ['computer.status', 'computer.look']) {
    assert.equal(validateCommand({ cmd }).ok, true, `${cmd} with none (a page from before)`);
    assert.equal(validateCommand({ cmd, run: '0123456789ab.1' }).ok, true, cmd);
    assert.equal(validateCommand({ cmd, run: 'x'.repeat(41) }).ok, false, 'at most 40');
    assert.equal(validateCommand({ cmd, run: 5 }).ok, false, 'a string');
  }
  assert.equal(validateCommand({ cmd: 'computer.act', action: 'click', x: 1, y: 1, run: '0123456789ab.1' }).ok, true);
  assert.equal(validateCommand({ cmd: 'computer.stop', run: '0123456789ab.1' }).ok, false, 'a stop ends every run: it names none');
  // y3kode passes the ticket on, and keeps no line for each status the page asks while the presence thinks (the status
  // that starts a run, and its looks, acts and stops, keep theirs)
  const src = readFileSync(new URL('../y3k-code/engine.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes("'computer.status': async (c) => computer.status(c),"));
  assert.ok(src.includes("'computer.look': async (c) => computer.look(c),"));
  assert.ok(src.includes("'computer.act': async (c, ctx) => computer.act(c, ctx),"));
  const at = src.indexOf("audit.write('cmd', { cmd,");
  const skip = src.slice(src.lastIndexOf('if (!/^(', at), at);
  assert.ok(skip.includes("|wake\\.status)/.test(cmd) && !(cmd === 'computer.status' && args.run != null)"), 'a status about a run is not written down');
  assert.ok(!skip.includes('computer\\.status'), 'the status that starts a run is');
  assert.ok(!/computer\\\.(look|act|stop)/.test(skip), 'the deeds are');
});

// the page's half: a fake y3kode that gives the ticket, and says when it was ended
const ticketed = ({ ticket = 'abc.1', ended = () => false, why = 'stopped', look, sent = [] } = {}) => async (o) => {
  sent.push(o);
  if (o.cmd === 'computer.status') return o.run ? { ok: true, able: true, granted: !ended(), stopped: ended(), ended: ended(), ...(ended() ? { why } : {}) } : { ok: true, able: true, granted: true, ...(ticket ? { run: ticket } : {}) };
  if (o.cmd === 'computer.look') return look ? look(o) : { ok: true, image: 'img', w: 1, h: 1 };
  return { ok: true };
};

await ok('(0.3.41) the page carries its run\'s ticket on each look and act, and only when y3kode gives one', async () => {
  const brain = () => { const steps = [{ action: 'click', x: 1, y: 1 }, { action: 'done' }]; return async () => ({ json: async () => ({ ok: true, step: steps.shift() }) }); };
  let sent = [];
  assert.equal((await createComputerUse({ cmd: ticketed({ sent }), fetchFn: brain() }).run('x')).done, true);
  assert.deepEqual(sent.map((o) => [o.cmd, o.run]), [['computer.status', undefined], ['computer.look', 'abc.1'], ['computer.act', 'abc.1'], ['computer.look', 'abc.1']]);
  for (const ticket of [null, 5, 'x'.repeat(41)]) {
    sent = [];
    assert.equal((await createComputerUse({ cmd: ticketed({ ticket, sent }), fetchFn: brain() }).run('x')).done, true);
    assert.ok(sent.every((o) => !('run' in o)), `a y3kode from before is sent no field it would refuse (${ticket})`);
    assert.equal(sent.length, 4);
  }
  // and with none, nothing is asked while the presence thinks
  sent = [];
  const slow = async () => { await pause(40); return { json: async () => ({ ok: true, step: { action: 'done' } }) }; };
  assert.equal((await createComputerUse({ cmd: ticketed({ ticket: null, sent }), fetchFn: slow, pollMs: 2 }).run('x')).done, true);
  assert.deepEqual(sent.map((o) => o.cmd), ['computer.status', 'computer.look']);
});

await ok('(0.3.41) stopped on the computer while the presence thinks (Esc on the y3k app\'s bar): the run ends at once, and no stop is sent', async () => {
  let escaped = false, signal = null, asked;
  const thinking = new Promise((go) => { asked = go; });
  const sent = [], views = [], said = [];
  const use = createComputerUse({ pollMs: 3, cmd: ticketed({ ended: () => escaped, sent }), onSay: (s) => said.push(s), onStep: (v) => views.push(v.phase),
    fetchFn: (url, init) => new Promise((resolve, reject) => {
      signal = init?.signal || null;
      signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
      asked();
    }) });
  const asks = () => sent.filter((o) => o.cmd === 'computer.status' && o.run === 'abc.1').length;
  const run = use.run('x');
  await thinking;
  for (let i = 0; i < 200 && asks() < 2; i++) await pause(2);
  assert.ok(asks() >= 2, 'asked while it thinks');
  assert.equal(signal.aborted, false, 'not ended: it thinks on');
  escaped = true;   // Esc on the bar: y3kode stopped, and the page did not hear it
  const end = await Promise.race([run, pause(1000).then(() => 'still thinking')]);
  assert.notEqual(end, 'still thinking', 'heard at its next ask');
  assert.equal(end.stopped, true);
  assert.equal(signal.aborted, true, 'its thinking cut short');
  assert.ok(!sent.some((o) => o.cmd === 'computer.stop'), 'no stop sent: y3kode stopped already, and another could end a run begun since');
  assert.ok(!sent.some((o) => o.cmd === 'computer.act'), 'nothing acted');
  assert.equal(views.at(-1), 'stopped');
  assert.equal(said.at(-1), 'Stopped.');
  assert.equal(use.running(), false);
  const n = sent.length;
  await pause(20);
  assert.equal(sent.length, n, 'and it stops asking');
});

await ok('(0.3.41) a "do:" after a stop on the computer is told so, and the run ends without sending a stop', async () => {
  let release, escaped = false;
  let held = new Promise((go) => { release = go; });
  const sent = [], said = [];
  const use = createComputerUse({ onSay: (s) => said.push(s), cmd: ticketed({ ended: () => escaped, sent, look: async () => { await held; return { ok: true, image: 'img', w: 1, h: 1 }; } }),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done', say: 'it is done' } }) }) });
  const first = use.run('x');
  await pause(0);
  assert.deepEqual(await use.run('y'), { ok: false });
  assert.equal(said.at(-1), 'I am already using the computer. Say "stop" to stop me first.', 'not ended: told as before');
  escaped = true;   // Esc on the y3k app's bar, while it looked
  assert.deepEqual(await use.run('z'), { ok: false });
  assert.equal(said.at(-1), 'It was stopped on the computer, so it is ending. Ask again in a moment.');
  assert.deepEqual(await use.run('z'), { ok: false });
  assert.equal(said.at(-1), 'I am still stopping. Ask again in a moment.');
  release();   // (its picture came all the same)
  assert.equal((await first).stopped, true);
  assert.ok(!sent.some((o) => o.cmd === 'computer.stop'), 'no stop sent: y3kode stopped already');
  assert.ok(!sent.some((o) => o.cmd === 'computer.act'));
  escaped = false;
  assert.equal((await use.run('w')).done, true, 'a new run starts');
  // and a later run stopped here while it looks sends its stops as before (a yes given after the stop leaves no grant)
  held = new Promise((go) => { release = go; });
  const again = use.run('v');
  await pause(0);
  await use.stop();
  release();
  assert.equal((await again).stopped, true);
  assert.equal(sent.filter((o) => o.cmd === 'computer.stop').length, 2, 'its stop, and the one after its look');
  // a y3kode from before gives no ticket: told as before, nothing asked
  const old = [];
  let go2;
  const held2 = new Promise((go) => { go2 = go; });
  const before = createComputerUse({ onSay: (s) => said.push(s), cmd: ticketed({ ticket: null, sent: old, look: async () => { await held2; return { ok: true, image: 'img', w: 1, h: 1 }; } }),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done' } }) }) });
  const r = before.run('x');
  await pause(0);
  assert.deepEqual(await before.run('y'), { ok: false });
  assert.equal(said.at(-1), 'I am already using the computer. Say "stop" to stop me first.');
  assert.equal(old.filter((o) => o.cmd === 'computer.status').length, 1, 'nothing asked');
  go2();
  assert.equal((await r).done, true);
});

await ok('(0.3.41) a late answer about an earlier run never stops a later one', async () => {
  let n = 0, late = null;
  const thoughts = [];
  const use = createComputerUse({ pollMs: 1,
    cmd: async (o) => {
      if (o.cmd === 'computer.status' && o.run) { if (o.run === 'abc.1') { if (!late) return new Promise((go) => { late = go; }); } return { ok: true, able: true, ended: false }; }
      if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true, run: `abc.${++n}` };
      if (o.cmd === 'computer.look') return { ok: true, image: 'img', w: 1, h: 1 };
      return { ok: true };
    },
    fetchFn: () => new Promise((go) => thoughts.push(() => go({ json: async () => ({ ok: true, step: { action: 'done' } }) }))) });
  const first = use.run('x');
  for (let i = 0; i < 300 && !late; i++) await pause(1);
  assert.ok(late, 'asked about the first run, and the answer is slow');
  thoughts.shift()();
  assert.equal((await first).done, true);
  const second = use.run('y');
  for (let i = 0; i < 300 && !thoughts.length; i++) await pause(1);
  assert.equal(thoughts.length, 1, 'the second run thinks');
  late({ ok: true, able: true, ended: true });   // the first run's answer, late (it was ended since)
  await pause(15);
  assert.equal(use.running(), true, 'the later run goes on');
  thoughts.shift()();
  assert.equal((await second).done, true);
});

// (0.3.41, the second reader's points) y3kode started again is no stop, and is said so; a "do:" while busy is told
// in time, and what holds once y3kode answers; a bad pollMs or askMs is taken as none given
await ok('(0.3.41) a run from before y3kode started again is over, and is said so: no stop ended it', async () => {
  const log = [];
  let asked = 0;
  const mk = () => createComputer({ ask: async () => { asked += 1; return true; }, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun(log), wait: async () => {} });
  const c = mk();
  const a = c.status().run;
  assert.equal((await c.look({ run: a })).ok, true);
  const c2 = mk();   // y3kode started again (a crash, an update, every coding session stopped): it never gave that ticket
  c2.status(); c2.status();
  const n = log.length;
  assert.deepEqual(c2.status({ run: a }), { ok: true, able: true, granted: false, stopped: false, asking: false, ended: true, why: 'restarted' }, 'nothing is given');
  const R = { ok: false, code: 'stopped', why: 'restarted', error: RESTARTED_LINE };
  assert.deepEqual(await c2.look({ run: a }), R, 'the words are the page\'s own');
  assert.deepEqual(await c2.act({ action: 'click', x: 1, y: 1, run: a }), R);
  assert.equal(asked, 1, 'not asked');
  assert.equal(log.length, n, 'nothing ran');
  for (const run of ['x', '', ` ${a}`]) assert.equal(c.status({ run }).why, 'restarted', `another shape is never given here (${run})`);
  // this engine's own: going on, no why; one a stop ended, or one not given yet, is stopped
  const b = c.status().run;
  assert.equal('why' in c.status({ run: b }), false);
  c.stop();
  assert.deepEqual([c.status({ run: a }).why, c.status({ run: b }).why], ['stopped', 'stopped']);
  assert.equal(c.status({ run: `${a.split('.')[0]}.9` }).why, 'stopped', 'not given yet: no restart is claimed');
  assert.deepEqual(await c.look({ run: a }), { ok: false, code: 'stopped', error: 'Stopped.' });
  assert.deepEqual(await c.act({ action: 'click', x: 1, y: 1, run: b }), { ok: false, code: 'stopped', error: 'Stopped.' });
  assert.equal(asked, 1);
});

await ok('(0.3.41) y3kode started again while the presence thinks: the run ends at once saying so (not "Stopped."), and no stop is sent', async () => {
  for (const why of ['restarted', 'stopped']) {
    let ended = false, signal = null, asked;
    const thinking = new Promise((go) => { asked = go; });
    const sent = [], views = [], said = [];
    const use = createComputerUse({ pollMs: 2, cmd: ticketed({ ended: () => ended, why, sent }), onSay: (s) => said.push(s), onStep: (v) => views.push(v),
      fetchFn: (url, init) => new Promise((resolve, reject) => {
        signal = init?.signal || null;
        signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        asked();
      }) });
    const run = use.run('x');
    await thinking;
    ended = true;
    const end = await Promise.race([run, pause(1000).then(() => 'still thinking')]);
    assert.notEqual(end, 'still thinking', why);
    assert.equal(end.stopped, true);
    assert.equal(signal.aborted, true);
    assert.ok(!sent.some((o) => o.cmd === 'computer.stop'), 'no stop sent');
    assert.equal(views.at(-1).phase, 'stopped');
    if (why === 'restarted') {
      assert.equal(said.at(-1), RESTARTED_LINE);
      assert.equal(views.at(-1).why, 'restarted', 'the window is told why');
    } else {
      assert.equal(said.at(-1), 'Stopped.');
      assert.equal('why' in views.at(-1), false);
    }
  }
});

await ok('(0.3.41) a look or an act y3kode answers "restarted" ends the run with its words, and the window knows why', async () => {
  const R = { ok: false, code: 'stopped', why: 'restarted', error: RESTARTED_LINE };
  const said = [], views = [];
  const use = createComputerUse({ onSay: (s) => said.push(s), onStep: (v) => views.push(v), cmd: ticketed({ look: async () => R }), fetchFn: async () => { throw new Error('not asked'); } });
  assert.deepEqual(await use.run('x'), { ok: false });
  assert.equal(said.at(-1), RESTARTED_LINE);
  assert.deepEqual([views.at(-1).phase, views.at(-1).why], ['stopped', 'restarted']);
  const steps = [{ action: 'click', x: 1, y: 1 }];
  const base = ticketed();
  const use2 = createComputerUse({ onSay: (s) => said.push(s), onStep: (v) => views.push(v), cmd: async (o) => (o.cmd === 'computer.act' ? R : base(o)),
    fetchFn: async () => ({ json: async () => ({ ok: true, step: steps.shift() }) }) });
  assert.deepEqual(await use2.run('x'), { ok: false });
  assert.equal(said.at(-1), RESTARTED_LINE);
  assert.deepEqual([views.at(-1).phase, views.at(-1).why], ['stopped', 'restarted']);
  // a stop, or a why it does not know, is said as before
  for (const look of [{ ok: false, code: 'stopped', error: 'Stopped.' }, { ok: false, code: 'stopped', why: 'something', error: 'Stopped.' }]) {
    const v = [];
    await createComputerUse({ onStep: (x) => v.push(x), cmd: ticketed({ look: async () => look }), fetchFn: async () => { throw new Error('not asked'); } }).run('x');
    assert.deepEqual([v.at(-1).phase, 'why' in v.at(-1)], ['stopped', false], JSON.stringify(look));
  }
});

await ok('(0.3.41) a "do:" while busy is told within ASK_MS, even when y3kode does not answer', async () => {
  assert.equal(ASK_MS, 2000);
  let release, asks = 0;
  const held = new Promise((go) => { release = go; });
  const said = [];
  const cmd = async (o) => {
    if (o.cmd === 'computer.status' && o.run) { asks += 1; return new Promise(() => {}); }   // wedged: it never answers
    if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true, run: 'abc.1' };
    if (o.cmd === 'computer.look') { await held; return { ok: true, image: 'img', w: 1, h: 1 }; }
    return { ok: true };
  };
  const use = createComputerUse({ askMs: 15, onSay: (s) => said.push(s), cmd, fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done' } }) }) });
  const first = use.run('x');
  await pause(0);
  const r = await Promise.race([use.run('y'), pause(1000).then(() => 'left waiting')]);
  assert.deepEqual(r, { ok: false }, 'told, not left waiting');
  assert.equal(asks, 1);
  assert.equal(said.at(-1), 'I am already using the computer. Say "stop" to stop me first.');
  release();
  assert.equal((await first).done, true);
});

await ok('(0.3.41) what a "do:" while busy is told is what holds once y3kode answers', async () => {
  let release = null, answer = null, n = 0;
  let held = new Promise((go) => { release = go; });
  const said = [], sent = [];
  const cmd = async (o) => {
    sent.push(o);
    if (o.cmd === 'computer.status' && o.run) return new Promise((go) => { answer = go; });
    if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true, run: `abc.${++n}` };
    if (o.cmd === 'computer.look') { await held; return { ok: true, image: 'img', w: 1, h: 1 }; }
    return { ok: true };
  };
  const use = createComputerUse({ onSay: (s) => said.push(s), cmd, fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done' } }) }) });
  const asked = async () => { for (let i = 0; i < 200 && !answer; i++) await pause(1); assert.ok(answer, 'y3kode is asked'); const go = answer; answer = null; return go; };
  // the person's own stop lands while y3kode is asked: still stopping, not "stopped on the computer"
  let first = use.run('x');
  await pause(0);
  let busy = use.run('y');
  let go = await asked();
  await use.stop();
  go({ ok: true, able: true, ended: true, why: 'stopped' });   // (ended by that very stop)
  assert.deepEqual(await busy, { ok: false });
  assert.equal(said.at(-1), 'I am still stopping. Ask again in a moment.');
  release();
  assert.equal((await first).stopped, true);
  assert.equal(sent.filter((o) => o.cmd === 'computer.stop').length, 2, 'the person\'s stop, and the one after its look, as before');
  // the run ends by itself while y3kode is asked: it has just ended
  held = new Promise((g) => { release = g; });
  first = use.run('x');
  await pause(0);
  busy = use.run('y');
  go = await asked();
  release();
  assert.equal((await first).done, true);
  go({ ok: true, able: true, ended: true, why: 'stopped' });
  assert.deepEqual(await busy, { ok: false });
  assert.equal(said.at(-1), 'That run has just ended. Ask again to go on.');
  // a run begun while y3kode was asked about the one before is not ended by that answer
  held = new Promise((g) => { release = g; });
  first = use.run('x');
  await pause(0);
  busy = use.run('y');
  go = await asked();
  release();
  assert.equal((await first).done, true);
  held = new Promise((g) => { release = g; });
  const later = use.run('z');
  await pause(0);
  go({ ok: true, able: true, ended: true, why: 'stopped' });
  assert.deepEqual(await busy, { ok: false });
  assert.equal(said.at(-1), 'I am already using the computer. Say "stop" to stop me first.', 'the later run goes on');
  release();
  assert.equal((await later).done, true);
  // y3kode started again: said so, and the run ends saying so
  held = new Promise((g) => { release = g; });
  first = use.run('x');
  await pause(0);
  busy = use.run('y');
  go = await asked();
  go({ ok: true, able: true, ended: true, why: 'restarted' });
  assert.deepEqual(await busy, { ok: false });
  assert.equal(said.at(-1), 'y3kode stopped or restarted, so this run is ending. Ask again in a moment.');
  release();
  assert.equal((await first).stopped, true);
  assert.equal(said.at(-1), RESTARTED_LINE);
  assert.equal(sent.filter((o) => o.cmd === 'computer.stop').length, 2, 'no stop sent for it');
});

await ok('(0.3.41) a status that fails, or answers oddly, while the presence thinks is no stop: the run goes on', async () => {
  const odd = [() => { throw new Error('the engine hiccupped'); }, () => ({ ok: false, ended: true }), () => ({ ok: true, ended: 'yes' }), () => null, () => ({ ok: true, ended: false, why: 'restarted' })];
  let n = 0, think = null;
  const cmd = async (o) => {
    if (o.cmd === 'computer.status' && o.run) return odd[n++ % odd.length]();
    if (o.cmd === 'computer.status') return { ok: true, able: true, granted: true, run: 'abc.1' };
    if (o.cmd === 'computer.look') return { ok: true, image: 'img', w: 1, h: 1 };
    return { ok: true };
  };
  const use = createComputerUse({ pollMs: 1, cmd, fetchFn: () => new Promise((go) => { think = go; }) });
  const run = use.run('x');
  for (let i = 0; i < 500 && n < 2 * odd.length; i++) await pause(1);
  assert.ok(n >= 2 * odd.length, 'asked again after each');
  assert.equal(use.running(), true);
  think({ json: async () => ({ ok: true, step: { action: 'done' } }) });
  assert.equal((await run).done, true);
});

await ok('(0.3.41) a bad pollMs or askMs is taken as none given', async () => {
  for (const pollMs of [0, -1, NaN, Infinity, 2 ** 31]) {
    let think = null;
    const sent = [];
    const use = createComputerUse({ pollMs, cmd: ticketed({ sent }), fetchFn: () => new Promise((go) => { think = go; }) });
    const run = use.run('x');
    for (let i = 0; i < 100 && !think; i++) await pause(1);
    await pause(30);
    assert.equal(sent.filter((o) => o.cmd === 'computer.status' && o.run).length, 0, `asked every ${POLL_MS} ms, not at once (${pollMs})`);
    think({ json: async () => ({ ok: true, step: { action: 'done' } }) });
    assert.equal((await run).done, true);
  }
  for (const askMs of [0, -1, NaN, Infinity, 2 ** 31]) {
    let release, ended = false;
    const held = new Promise((go) => { release = go; });
    const said = [];
    const base = ticketed({ ended: () => ended, look: async () => { await held; return { ok: true, image: 'img', w: 1, h: 1 }; } });
    const cmd = async (o) => { if (o.cmd === 'computer.status' && o.run) await pause(10); return base(o); };
    const use = createComputerUse({ askMs, onSay: (s) => said.push(s), cmd, fetchFn: async () => ({ json: async () => ({ ok: true, step: { action: 'done' } }) }) });
    const first = use.run('x');
    await pause(0);
    ended = true;
    assert.deepEqual(await use.run('y'), { ok: false });
    assert.equal(said.at(-1), 'It was stopped on the computer, so it is ending. Ask again in a moment.', `waited for the answer (${askMs})`);
    release();
    assert.equal((await first).stopped, true);
  }
});

await ok('(0.3.41) the page and y3kode together: a stop on the computer while the presence thinks ends the run at once, and y3kode started again says so', async () => {
  const mk = () => createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner: fakeRun([]), wait: async () => {} });
  let eng = mk();
  const sent = [];
  const cmd = async ({ cmd: name, ...o }) => {
    sent.push(name);
    if (name === 'computer.status') return eng.status(o);
    if (name === 'computer.look') return eng.look(o);
    if (name === 'computer.act') return eng.act(o);
    if (name === 'computer.stop') return eng.stop();
    return { ok: false, code: 'unknown' };
  };
  let think = null;
  const said = [], views = [];
  const use = createComputerUse({ pollMs: 2, cmd, onSay: (s) => said.push(s), onStep: (v) => views.push(v),
    fetchFn: (url, init) => new Promise((go, no) => { think = go; init?.signal?.addEventListener('abort', () => no(Object.assign(new Error('aborted'), { name: 'AbortError' }))); }) });
  const thinks = async () => { for (let i = 0; i < 300 && !think; i++) await pause(1); assert.ok(think, 'it thinks'); const go = think; think = null; return go; };
  // Esc on the y3k app's bar: y3kode's own stop, which the page does not hear
  let run = use.run('x');
  await thinks();
  eng.stop();
  let end = await Promise.race([run, pause(1000).then(() => 'still thinking')]);
  assert.equal(end.stopped, true);
  assert.equal(said.at(-1), 'Stopped.');
  assert.equal('why' in views.at(-1), false);
  // y3kode started again while it thought
  run = use.run('y');
  await thinks();
  eng = mk();
  end = await Promise.race([run, pause(1000).then(() => 'still thinking')]);
  assert.equal(end.stopped, true);
  assert.equal(said.at(-1), RESTARTED_LINE);
  assert.equal(views.at(-1).why, 'restarted');
  assert.ok(!sent.includes('computer.stop'), 'no stop sent by the page');
  // and a new run goes on with the y3kode now there
  run = use.run('z');
  (await thinks())({ json: async () => ({ ok: true, step: { action: 'done' } }) });
  assert.equal((await run).done, true);
});

await ok('(0.3.43) computer.status says asking while a step waits on macOS\'s question, so the page\'s window can say it as the bar does', async () => {
  const OK = { code: 0, stdout: '', stderr: '' };
  const TIMED = { code: null, stdout: '', stderr: '', timedOut: true };
  // the timers are the test's: none fires unless the test fires it
  const timers = [];
  const later = (fn, ms) => { const t = { fn, ms, live: true }; timers.push(t); return () => { t.live = false; }; };
  const hints = () => timers.filter((t) => t.live && t.ms === ASK_HINT_MS);
  const fire = (t) => { assert.ok(t?.live, 'a timer still set'); t.live = false; t.fn(); };
  // an empty keystroke that answers when the test says, or ends with a stop
  const gate = () => { const g = { at: null }; g.fn = (o) => new Promise((r) => { g.at = r; o?.signal?.addEventListener('abort', () => r({ code: null, stdout: '', stderr: '' })); }); return g; };
  const went = async (g) => { for (let i = 0; i < 50 && !g.at; i++) await pause(0); assert.ok(g.at, 'it went'); };
  const make = (answers, { open } = {}) => {
    const base = fakeRun([]);
    const runner = async (bin, args, o) => {
      if (bin === 'osascript' && /System Events|CGEvent/.test(String(args[3]))) { const a = answers.shift() ?? OK; return typeof a === 'function' ? a(o) : a; }
      return base(bin, args, o);
    };
    const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {}, later, open });
    return { c, run: c.status().run };
  };
  const HI = { action: 'type', text: 'hi' };

  // a step's empty keystroke: not said before its hint is due, said once it is, and no more once it answers
  let g = gate();
  let { c, run } = make([g.fn, OK]);
  const asking = () => c.status({ run }).asking;
  assert.equal(asking(), false, 'nothing under way');
  let going = c.act({ ...HI, run });
  await went(g);
  assert.equal(asking(), false, 'its empty keystroke out, the hint not yet due');
  fire(hints()[0]);
  assert.equal(asking(), true, 'unanswered past ASK_HINT_MS: macOS may be asking');
  const fresh = c.status();
  assert.equal(fresh.asking, false, 'a run that starts now has no step waiting (said all the same, so the page knows to ask)');
  assert.equal(c.status({ run: fresh.run }).asking, false, 'another run\'s step waiting is not this run\'s');
  g.at(OK);
  assert.deepEqual(await going, { ok: true });
  assert.equal(asking(), false, 'answered');

  // no answer within ACT_MS: no step waits now, though the hint stands; the next step's empty keystroke waits at once
  g = gate();
  const g2 = gate();
  ({ c, run } = make([g.fn, g2.fn, OK]));
  going = c.act({ ...HI, run });
  await went(g);
  fire(hints()[0]);
  g.at(TIMED);
  assert.equal((await going).asking, true);
  assert.equal(asking(), false, 'no step waits on it now');
  going = c.act({ ...HI, run });
  await went(g2);
  assert.equal(asking(), true, 'no answer came since: the next step waits on the same question at once');
  g2.at(OK);
  assert.deepEqual(await going, { ok: true });
  assert.equal(asking(), false);

  // a stop ends the empty keystroke: no step waits, and the step's answer says macOS may still be asking (the stop does
  // not take that question back)
  g = gate();
  ({ c, run } = make([g.fn]));
  going = c.act({ ...HI, run });
  await went(g);
  fire(hints()[0]);
  assert.equal(asking(), true);
  c.stop();
  assert.deepEqual(await going, { ok: false, code: 'stopped', error: 'Stopped.', asking: true });
  assert.equal(asking(), false, 'stopped: nothing waits on it here');
  assert.equal(c.status().asking, false);
  // stopped before the hint was due: its empty keystroke had no answer either, and macOS asks the moment it goes out
  // (a person may stop at the sight of its question), so the step's answer says the same; the status had not said it
  g = gate();
  ({ c, run } = make([g.fn]));
  going = c.act({ ...HI, run });
  await went(g);
  assert.equal(asking(), false, 'the hint not yet due: the status does not say it');
  c.stop();
  assert.deepEqual(await going, { ok: false, code: 'stopped', error: 'Stopped.', asking: true }, 'stopped before the hint: its keystroke had no answer, so macOS may still be asking');
  assert.equal(asking(), false, 'stopped: nothing waits on it here');

  // two runs at once: only the run whose step waits is said to; the other's own empty keystroke, once out, waits on the
  // same question at once, and one answer is the answer for both
  g = gate();
  const g3 = gate();
  ({ c, run } = make([g.fn, g3.fn, OK]));
  const second = c.status().run;
  const asking2 = () => c.status({ run: second }).asking;
  going = c.act({ ...HI, run });
  await went(g);
  fire(hints()[0]);
  assert.deepEqual([asking(), asking2()], [true, false], 'the other run has no step waiting on it');
  const also = c.act({ ...HI, run: second });
  await went(g3);
  assert.deepEqual([asking(), asking2()], [true, true], 'its own empty keystroke is out now, behind the same question');
  g.at(OK);
  assert.deepEqual(await going, { ok: true });
  assert.deepEqual([asking(), asking2()], [false, false], 'an answer came: macOS is not asking');
  g3.at(OK);
  assert.deepEqual(await also, { ok: true });
  // and while one run's keystroke is still out, the other's ending leaves it said
  g = gate();
  const g4 = gate();
  ({ c, run } = make([g.fn, g4.fn, OK]));
  const third = c.status().run;
  going = c.act({ ...HI, run });
  await went(g);
  fire(hints()[0]);
  const more = c.act({ ...HI, run: third });
  await went(g4);
  g4.at(TIMED);
  assert.equal((await more).asking, true);
  assert.deepEqual([asking(), c.status({ run: third }).asking], [true, false], 'the one still out is still said, the one that ended is not');
  g.at(OK);
  assert.deepEqual(await going, { ok: true });

  // a step with no ticket (a page from before) is no run's step: said to none
  g = gate();
  ({ c, run } = make([g.fn, OK]));
  going = c.act({ ...HI });
  await went(g);
  fire(hints()[0]);
  assert.equal(asking(), false, 'not this run\'s step');
  g.at(OK);
  assert.deepEqual(await going, { ok: true });

  // an open sends no empty keystroke, so it waits on no such question, even while the hint stands
  g = gate();
  let opened = null;
  ({ c, run } = make([g.fn], { open: () => new Promise((r) => { opened = r; }) }));
  going = c.act({ ...HI, run });
  await went(g);
  fire(hints()[0]);
  g.at(TIMED);
  assert.equal((await going).asking, true);
  going = c.act({ action: 'open', url: 'https://example.com/', run });
  for (let i = 0; i < 50 && !opened; i++) await pause(0);
  assert.ok(opened, 'the open went');
  assert.equal(asking(), false, 'an open waits on no question of macOS\'s');
  opened({ ok: true });
  assert.deepEqual(await going, { ok: true });
});

// (0.3.43) the page's half: a fake y3kode that says whether macOS may be asking (asking, in its status)
const saysAsking = ({ asking = () => false, act = null, held = null, sent = [] } = {}) => async (o) => {
  sent.push(o);
  if (o.cmd === 'computer.status') {
    if (!o.run) return { ok: true, able: true, granted: true, stopped: false, asking: false, run: 'abc.1' };
    if (held) return held(o);
    return { ok: true, able: true, granted: true, stopped: false, asking: asking(), ended: false };
  }
  if (o.cmd === 'computer.look') return { ok: true, image: 'img', w: 1, h: 1 };
  if (o.cmd === 'computer.act') return act ? act(o) : { ok: true };
  return { ok: true };
};
const typesHi = () => { const steps = [{ action: 'type', text: 'hi' }, { action: 'done' }]; return async () => ({ json: async () => ({ ok: true, step: steps.shift() }) }); };
const until = async (f, what = 'it came') => { for (let i = 0; i < 300 && !f(); i++) await pause(1); assert.ok(f(), what); };

await ok('(0.3.43) while a step is under way the page asks y3kode whether macOS may be asking, and the window says so until an answer comes', async () => {
  let asking = false, acted = null;
  const sent = [], views = [];
  const use = createComputerUse({ pollMs: 2, onStep: (v) => views.push(v), fetchFn: typesHi(),
    cmd: saysAsking({ asking: () => asking, act: () => new Promise((go) => { acted = go; }), sent }) });
  const polls = () => sent.filter((o) => o.cmd === 'computer.status' && o.run).length;
  const acting = () => views.filter((v) => v.phase === 'acting').map((v) => v.osAsks === true);
  const run = use.run('x');
  await until(() => acted, 'a step under way');
  const from = polls();
  await until(() => polls() >= from + 2, 'asked while the step is under way');
  assert.deepEqual(acting(), [false], 'nothing more said while macOS is not asking');
  asking = true;   // the step's empty keystroke has waited past ASK_HINT_MS
  await until(() => acting().length === 2);
  assert.deepEqual(acting(), [false, true], 'the window says macOS may be asking');
  const v = views.at(-1);
  assert.deepEqual([v.act.action, v.act.text, v.i, v.goal], ['type', 'hi', 0, 'x'], 'with the step that waits');
  const asked = polls();
  await until(() => polls() >= asked + 3);
  assert.equal(acting().length, 2, 'said once, not at each answer');
  asking = false;   // the person answered macOS
  await until(() => acting().length === 3);
  assert.deepEqual(acting(), [false, true, false], 'and no more once an answer comes');
  acted({ ok: true });
  assert.equal((await run).done, true);
  assert.deepEqual(acting(), [false, true, false]);
  assert.ok(sent.filter((o) => o.cmd === 'computer.status' && o.run).every((o) => o.run === 'abc.1'), 'asked about this run');
  const n = polls();
  await pause(20);
  assert.equal(polls(), n, 'and not asked once it is over');
});

await ok('(0.3.43) an answer that comes once the step is over says nothing, nor one after the person\'s stop; a y3kode from before is not asked', async () => {
  // the step ends while y3kode is still being asked
  let late = null, acted = null;
  let sent = [], views = [];
  let use = createComputerUse({ pollMs: 2, onStep: (v) => views.push(v), fetchFn: typesHi(),
    cmd: saysAsking({ held: () => new Promise((go) => { late = go; }), act: () => new Promise((go) => { acted = go; }), sent }) });
  let run = use.run('x');
  await until(() => acted && late, 'asked while the step is under way');
  acted({ ok: true });
  await pause(5);
  late({ ok: true, able: true, granted: true, stopped: false, asking: true, ended: false });
  assert.equal((await run).done, true);
  assert.equal(views.some((x) => x.osAsks), false, 'over: nothing said');
  // the person stops it, and y3kode then says macOS may be asking: nothing more is told but the end
  let asking = false;
  acted = null; sent = []; views = [];
  use = createComputerUse({ pollMs: 2, onStep: (v) => views.push(v), fetchFn: typesHi(),
    cmd: saysAsking({ asking: () => asking, act: () => new Promise((go) => { acted = go; }), sent }) });
  run = use.run('x');
  await until(() => acted, 'a step under way');
  use.stop();
  asking = true;
  const from = sent.length;
  await until(() => sent.slice(from).filter((o) => o.cmd === 'computer.status' && o.run).length >= 2, 'asked on until the step ends');
  acted({ ok: false, code: 'stopped', error: 'Stopped.' });
  await run;
  assert.equal(views.some((x) => x.osAsks), false, 'stopped: not said');
  assert.equal(views.at(-1).phase, 'stopped');
  assert.ok(sent.some((o) => o.cmd === 'computer.stop'));
  // a y3kode from before says nothing of it (no asking in its status), so it is not asked while a step is under way
  sent = [];
  const before = ticketed({ sent });
  run = createComputerUse({ pollMs: 2, fetchFn: typesHi(), cmd: (o) => (o.cmd === 'computer.act' ? pause(30).then(() => before(o)) : before(o)) }).run('x');
  assert.equal((await run).done, true);
  assert.ok(sent.some((o) => o.cmd === 'computer.act'));
  assert.equal(sent.filter((o) => o.cmd === 'computer.status' && o.run).length, 0, 'not asked');
});

await ok('(0.3.43) what y3kode answers for the step is sure: one that went through takes the asking back, during a stop too, and one stopped while it waited says macOS may still be asking', async () => {
  const STOPPED = { ok: false, code: 'stopped', error: 'Stopped.' };
  const begin = () => {
    const t = { asking: false, acted: null, views: [] };
    t.use = createComputerUse({ pollMs: 2, onStep: (v) => t.views.push(v), fetchFn: typesHi(),
      cmd: saysAsking({ asking: () => t.asking, act: () => new Promise((go) => { t.acted = go; }) }) });
    t.acting = () => t.views.filter((v) => v.phase === 'acting').map((v) => v.osAsks === true);
    t.phases = () => t.views.map((v) => `${v.phase}${v.osAsks === true ? '?' : ''}`);
    t.run = t.use.run('x');
    return t;
  };
  const told = async (t) => { await until(() => t.acted, 'a step under way'); t.asking = true; await until(() => t.acting().length === 2, 'said on the window'); };

  // it goes through before y3kode is asked again: the window is told it waits no more, before the next look
  let t = begin();
  await told(t);
  t.acted({ ok: true });
  assert.equal((await t.run).done, true);
  assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'looking', 'thinking', 'done']);
  // the same while the person's stop is under way (macOS was answered just before it): told too, so the end leaves no
  // question said
  t = begin();
  await told(t);
  t.use.stop();
  t.acted({ ok: true });
  assert.equal((await t.run).stopped, true);
  assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'stopped']);
  // heard asking, then stopped once it had been answered (its typing cut short): y3kode's answer says no question
  t = begin();
  await told(t);
  t.use.stop();
  t.acted(STOPPED);
  await t.run;
  assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'stopped']);
  // heard asking, and stopped while it still waited: nothing more is told, and the end's own view says it
  t = begin();
  await told(t);
  t.use.stop();
  t.acted({ ...STOPPED, asking: true });
  await t.run;
  assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'stopped?']);
  // stopped while it waited, before the page had heard so: y3kode's answer says it, here or stopped elsewhere
  for (const here of [true, false]) {
    t = begin();
    await until(() => t.acted, 'a step under way');
    if (here) t.use.stop();
    t.acted({ ...STOPPED, asking: true });
    await t.run;
    assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'stopped?'], here ? 'stopped here' : 'stopped elsewhere');
    assert.deepEqual([t.views.at(-2).act.action, t.views.at(-2).act.text], ['type', 'hi'], 'with the step that waited');
  }
  // no answer within y3kode's time: that end has its own words for macOS's question, so its view does not carry it
  // (the window would say it twice), heard before or not
  for (const heard of [true, false]) {
    t = begin();
    if (heard) await told(t); else await until(() => t.acted, 'a step under way');
    t.acted({ ok: false, code: 'no-access', need: 'automation', asking: true, error: 'Nothing was done.' });
    await t.run;
    assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'failed'], heard ? 'heard' : 'not heard');
    assert.equal(t.views.at(-1).error, 'Nothing was done.', 'y3kode\'s own words');
  }
  // a step that did not go through for another reason is said as that, and the run goes on
  t = begin();
  await told(t);
  t.acted({ ok: false, code: 'failed', error: 'It did not work.' });
  assert.equal((await t.run).done, true);
  assert.deepEqual(t.phases(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'missed', 'looking', 'thinking', 'done']);
  // a y3kode from before (no asking in its status) is taken at none of this
  const before = ticketed({});
  const views = [];
  const run = createComputerUse({ pollMs: 2, onStep: (v) => views.push(v), fetchFn: typesHi(),
    cmd: (o) => (o.cmd === 'computer.act' ? { ...STOPPED, asking: true } : before(o)) }).run('x');
  await run;
  assert.equal(views.at(-1).phase, 'stopped');
  assert.equal(views.some((v) => v.osAsks), false, 'not said');
});

await ok('(0.3.43) with no answer of y3kode\'s for the step (it restarted, or could not be reached) what was heard stands: every view carries it until the next step is shown, so the end says it', async () => {
  const GONE = { ok: false, code: 'offline', error: 'y3kode on this computer is not answering.' };
  const begin = (brain = typesHi()) => {
    const t = { asking: false, gone: false, look: null, acted: null, views: [], sent: [] };
    const y3kode = saysAsking({ act: () => new Promise((go) => { t.acted = go; }), sent: t.sent,
      held: () => (t.gone ? { ok: true, able: true, granted: true, stopped: false, asking: false, ended: true, why: 'restarted' }
        : { ok: true, able: true, granted: true, stopped: false, asking: t.asking, ended: false }) });
    t.use = createComputerUse({ pollMs: 2, onStep: (v) => t.views.push(v), fetchFn: brain,
      cmd: (o) => (o.cmd === 'computer.look' && t.look ? t.look : y3kode(o)) });
    t.marks = () => t.views.map((v) => `${v.phase}${v.osAsks === true ? '?' : ''}`);
    t.polls = () => t.sent.filter((o) => o.cmd === 'computer.status' && o.run).length;
    t.run = t.use.run('x');
    return t;
  };
  const told = async (t) => { await until(() => t.acted, 'a step under way'); t.asking = true; await until(() => t.marks().at(-1) === 'acting?', 'said on the window'); };

  // y3kode restarts while the step waits on macOS's question: the page hears that of the run, and the step's own
  // answer never comes. Nothing is taken back, the step is said as one that may not have gone through, and the end
  // carries it with the words for a restart
  let t = begin();
  await told(t);
  t.gone = true;
  const from = t.polls();
  await until(() => t.polls() >= from + 2, 'heard that y3kode restarted');
  t.acted(GONE);
  assert.deepEqual(await t.run, { ok: false, stopped: true });
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'stopped?']);
  assert.deepEqual([t.views.at(-1).why, t.views.at(-1).missed.code, t.views.at(-2).missed.code], ['restarted', 'offline', 'offline']);
  // the same when the step's answer fails first and the next look is what says y3kode restarted
  t = begin();
  await told(t);
  t.look = { ok: false, code: 'stopped', why: 'restarted', error: RESTARTED_LINE };
  t.acted(GONE);
  await t.run;
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'looking?', 'stopped?']);
  assert.equal(t.views.at(-1).why, 'restarted');
  // the person's stop, with the step's answer lost on the way, in each shape the page gives a lost answer
  for (const none of [GONE, { ok: false, code: 'unpaired', error: 'This browser is no longer paired.' }, undefined]) {
    t = begin();
    await told(t);
    t.use.stop();
    t.acted(none);
    assert.equal((await t.run).stopped, true);
    assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'stopped?'], String(none?.code));
  }
  // the run goes on after all (y3kode was out of reach only for a moment): carried through the look and the thought,
  // and the next step shown starts clean, said again only if y3kode says so of it
  const steps = [{ action: 'type', text: 'hi' }, { action: 'type', text: 'yo' }, { action: 'done' }];
  t = begin(async () => ({ json: async () => ({ ok: true, step: steps.shift() }) }));
  await told(t);
  const first = t.acted;
  t.acted = null;
  t.asking = false;
  first(GONE);
  await pause(500);   // the moment the page gives the screen before its next look
  await until(() => t.acted, 'the next step under way');
  const asked = t.polls();
  await until(() => t.polls() >= asked + 2, 'asked of it');
  t.acted({ ok: true });
  assert.equal((await t.run).done, true);
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'looking?', 'thinking?', 'acting', 'looking', 'thinking', 'done']);
});

await ok('(0.3.43) asking y3kode and getting no answer says nothing, so what was heard stands: y3kode out of reach, a fault, a throw, or an answer that does not say', async () => {
  const GONE = { ok: false, code: 'offline', error: 'y3kode on this computer is not answering.' };
  const STOPPED = { ok: false, code: 'stopped', error: 'Stopped.' };
  const SAYS = (asking) => ({ ok: true, able: true, granted: true, stopped: false, asking, ended: false });
  const begin = () => {
    const t = { poll: () => SAYS(false), acted: null, views: [], sent: [] };
    t.use = createComputerUse({ pollMs: 2, onStep: (v) => t.views.push(v), fetchFn: typesHi(),
      cmd: saysAsking({ act: () => new Promise((go) => { t.acted = go; }), sent: t.sent, held: (o) => t.poll(o) }) });
    t.marks = () => t.views.map((v) => `${v.phase}${v.osAsks === true ? '?' : ''}`);
    t.polls = () => t.sent.filter((o) => o.cmd === 'computer.status' && o.run).length;
    t.run = t.use.run('x');
    return t;
  };
  const told = async (t) => { await until(() => t.acted, 'a step under way'); t.poll = () => SAYS(true); await until(() => t.marks().at(-1) === 'acting?', 'said on the window'); };
  const asked = async (t, n = 3) => { const from = t.polls(); await until(() => t.polls() >= from + n, 'asked again'); };
  // each shape of no answer: the page's own words for a y3kode out of reach or a pairing gone, a fault inside y3kode,
  // nothing at all, the asking itself failing, and an answer that says nothing of it or not as a yes or a no
  const NONE = {
    'out of reach': () => GONE,
    'not paired': () => ({ ok: false, code: 'unpaired', error: 'This browser is no longer paired.' }),
    'a fault': () => ({ error: 'engine error' }),
    'nothing': () => undefined,
    'a throw': () => { throw new Error('the asking broke'); },
    'does not say': () => ({ ok: true, able: true, granted: true, stopped: false, ended: false }),
    'says something else': () => ({ ...SAYS(false), asking: 'yes' }),
    'says nothing as a no': () => ({ ...SAYS(true), asking: null }),
  };
  let first = true;
  for (const [what, poll] of Object.entries(NONE)) {
    // heard asking, then no answer: nothing is taken back
    let t = begin();
    await told(t);
    t.poll = poll;
    await asked(t);
    assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?'], `${what}: nothing taken back`);
    t.use.stop();
    if (first) {
      // …and the step's own answer lost with it (y3kode went away while it was being asked): the end still says it
      t.acted(GONE);
      assert.equal((await t.run).stopped, true);
      assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'stopped?'], `${what}: the end says it`);
    } else {
      t.acted({ ...STOPPED, asking: true });
      await t.run;
      assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'stopped?'], `${what}: the end says it`);
    }
    first = false;
    // never heard asking, then no answer: nothing is made of it either
    t = begin();
    await until(() => t.acted, 'a step under way');
    t.poll = poll;
    await asked(t);
    assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting'], `${what}: nothing said`);
    t.use.stop();
    t.acted(STOPPED);
    await t.run;
    assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'stopped'], `${what}: nor at the end`);
    // and an answer of y3kode's own that comes after the silence is heard as before
    t = begin();
    await told(t);
    t.poll = poll;
    await asked(t);
    t.poll = () => SAYS(false);
    await until(() => t.marks().at(-1) === 'acting', `${what}: an answer after it is heard`);
    t.poll = poll;
    await asked(t);
    t.poll = () => SAYS(true);
    await until(() => t.marks().at(-1) === 'acting?', `${what}: and a yes after it`);
    t.use.stop();
    t.acted(STOPPED);
    await t.run;
    assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'acting?', 'acting', 'stopped'], what);
  }
});

await ok('(0.3.43) whatever end comes after a step with no answer carries what was heard: y3kode still out of reach at the next look, the step limit, a thought that fails', async () => {
  const GONE = { ok: false, code: 'offline', error: 'y3kode on this computer is not answering.' };
  const begin = ({ maxSteps = 0, brain = typesHi() } = {}) => {
    const t = { asking: false, look: null, acted: null, views: [] };
    const y3kode = saysAsking({ asking: () => t.asking, act: () => new Promise((go) => { t.acted = go; }) });
    t.use = createComputerUse({ pollMs: 2, ...(maxSteps ? { maxSteps } : {}), onStep: (v) => t.views.push(v), fetchFn: brain,
      cmd: (o) => (o.cmd === 'computer.look' && t.look ? t.look : y3kode(o)) });
    t.marks = () => t.views.map((v) => `${v.phase}${v.osAsks === true ? '?' : ''}`);
    t.run = t.use.run('x');
    return t;
  };
  const told = async (t) => { await until(() => t.acted, 'a step under way'); t.asking = true; await until(() => t.marks().at(-1) === 'acting?', 'said on the window'); };

  // y3kode quits while the step waits on macOS's question (a companion's, say): the step's answer is lost, and the
  // next look finds no y3kode either. The run ends as one that could not go on, and that end carries it
  let t = begin();
  await told(t);
  t.look = GONE;
  t.acted(GONE);
  assert.deepEqual(await t.run, { ok: false });
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'looking?', 'failed?']);
  assert.equal(t.views.at(-1).error, GONE.error, 'with its own words for why');
  // the step limit comes first: the same
  t = begin({ maxSteps: 1 });
  await told(t);
  t.acted(GONE);
  assert.deepEqual(await t.run, { ok: false, limit: true });
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'limit?']);
  // the look comes back, and the thought about it fails: the same
  let thoughts = 0;
  t = begin({ brain: async () => ({ json: async () => ((thoughts += 1) === 1 ? { ok: true, step: { action: 'type', text: 'hi' } } : { ok: false, error: 'No thought came.' }) }) });
  await told(t);
  t.acted(GONE);
  assert.deepEqual(await t.run, { ok: false });
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'missed?', 'looking?', 'thinking?', 'failed?']);
  // never heard, and the same ends: nothing is said of macOS
  t = begin({ maxSteps: 1 });
  await until(() => t.acted, 'a step under way');
  t.acted(GONE);
  await t.run;
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'missed', 'limit']);
  // heard, then y3kode's own answer for the step (it did not go through for another reason): taken back before the end
  t = begin({ maxSteps: 1 });
  await told(t);
  t.acted({ ok: false, code: 'failed', error: 'It did not work.' });
  await t.run;
  assert.deepEqual(t.marks(), ['looking', 'thinking', 'acting', 'acting?', 'acting', 'missed', 'limit']);
});

await ok('(0.3.43) the page and y3kode together: a step waiting on macOS\'s question is said on the window, and its answer takes it back', async () => {
  const OK = { code: 0, stdout: '', stderr: '' };
  const begin = () => {
    const timers = [];
    const later = (fn, ms) => { const x = { fn, ms, live: true }; timers.push(x); return () => { x.live = false; }; };
    const t = { answer: null, typed: null, calls: 0, views: [] };
    t.fire = () => { const x = timers.find((y) => y.live && y.ms === ASK_HINT_MS); assert.ok(x, 'the hint set'); x.live = false; x.fn(); };
    // a call to System Events that answers when the test says, or ends with a stop
    const held = (o, set) => new Promise((r) => { set(r); o?.signal?.addEventListener('abort', () => r({ code: null, stdout: '', stderr: '' })); });
    const base = fakeRun([]);
    const runner = async (bin, args, o) => {
      if (bin === 'osascript' && /System Events/.test(String(args[3]))) {
        t.calls += 1;
        if (t.calls === 1) return held(o, (r) => { t.answer = r; });   // the empty keystroke: macOS asks the person
        if (t.calls === 2) return held(o, (r) => { t.typed = r; });    // the typing itself
        return OK;
      }
      return base(bin, args, o);
    };
    const eng = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {}, later });
    const cmd = async ({ cmd: name, ...o }) => (name === 'computer.status' ? eng.status(o) : name === 'computer.look' ? eng.look(o)
      : name === 'computer.act' ? eng.act(o) : name === 'computer.stop' ? eng.stop() : { ok: false, code: 'unknown' });
    t.use = createComputerUse({ pollMs: 2, cmd, onStep: (v) => t.views.push(v), fetchFn: typesHi() });
    t.acting = () => t.views.filter((v) => v.phase === 'acting').map((v) => v.osAsks === true);
    t.run = t.use.run('x');
    return t;
  };
  let t = begin();
  await until(() => t.answer, 'the step\'s empty keystroke went');
  await pause(10);
  assert.deepEqual(t.acting(), [false], 'not before the hint is due');
  t.fire();
  await until(() => t.acting().length === 2);
  assert.deepEqual(t.acting(), [false, true], 'the window says macOS may be asking, as the bar does');
  t.answer(OK);   // the person answered
  await until(() => t.typed, 'it types');
  await until(() => t.acting().length === 3);
  assert.deepEqual(t.acting(), [false, true, false], 'and no more once it answered');
  t.typed(OK);
  assert.equal((await t.run).done, true);
  assert.equal(t.calls, 2);

  // stopped on the window while it waits: the stop ends the empty keystroke, not macOS's question, so the last step
  // shown still says macOS may be asking, the end's own view carries it (the window's end then says the question may
  // still be up), and nothing is typed
  t = begin();
  await until(() => t.answer, 'the step\'s empty keystroke went');
  t.fire();
  await until(() => t.acting().length === 2);
  await t.use.stop();
  await t.run;
  assert.deepEqual([t.acting(), t.views.at(-1).phase, t.views.at(-1).osAsks === true, t.calls], [[false, true], 'stopped', true, 1]);
  // stopped the moment the hint is due, before the page has heard so: y3kode's answer for the step says it
  t = begin();
  await until(() => t.answer, 'the step\'s empty keystroke went');
  await pause(10);
  t.fire();
  const stopping = t.use.stop();   // (at once: no question of the page's comes between)
  await stopping;
  await t.run;
  assert.deepEqual([t.acting(), t.views.at(-1).phase, t.views.at(-1).osAsks === true, t.calls], [[false, true], 'stopped', true, 1]);
  // stopped before the hint is due: the page had heard nothing, but the step's empty keystroke had no answer and macOS
  // asks the moment it goes out, so y3kode's answer for the step says it and the end's own view carries it
  t = begin();
  await until(() => t.answer, 'the step\'s empty keystroke went');
  await t.use.stop();
  await t.run;
  assert.deepEqual([t.acting(), t.views.at(-1).phase, t.views.at(-1).osAsks === true, t.calls], [[false, true], 'stopped', true, 1]);
  // answered, then stopped while it types: nothing is left asking, whatever the page had last heard
  t = begin();
  await until(() => t.answer, 'the step\'s empty keystroke went');
  t.fire();
  await until(() => t.acting().length === 2);
  t.answer(OK);
  await until(() => t.typed, 'it types');
  await t.use.stop();
  await t.run;
  assert.deepEqual([t.acting(), t.views.at(-1).phase, t.views.at(-1).osAsks === true, t.calls], [[false, true, false], 'stopped', false, 2]);
});

console.log(`\n${passed} checks passed.`);
