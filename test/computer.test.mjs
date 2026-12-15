// YOUR ORB, USING YOUR COMPUTER (2026-10-19). The engine's verbs
// (y3k-code/computer.mjs) and the page's loop (src/computer.js), with every
// outside thing faked: no screen is captured and no key is pressed here.
import assert from 'node:assert';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createComputer, checkAction, parseKey, script, ACTIONS, MAX_TYPE, IDLE_MS, WAITING, ACT_MS, ASKING, ASK_TYPE, LONG_TYPE } from '../y3k-code/computer.mjs';
import { run as runProc } from '../y3k-code/proc.mjs';
import { createComputerUse, goalOf, honestLine } from '../src/computer.js';
import { COMMANDS, EVENTS, validateCommand } from '../y3k-code/protocol.mjs';
import { KINDS, describe } from '../y3k-code/consent.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const SHOT = { w: 1280, h: 720, screenW: 1920, screenH: 1080 };

await ok('one language: the commands, events and the question are known to the engine', () => {
  for (const c of ['computer.status', 'computer.look', 'computer.act', 'computer.stop']) assert.ok(COMMANDS[c], c);
  for (const e of ['computer.action', 'computer.stopped']) assert.ok(EVENTS.includes(e), e);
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
  assert.equal(t, `Application('System Events').keystroke(${JSON.stringify('"); doShellScript("rm')});`);
  for (const a of ACTIONS) assert.ok(typeof script({ action: a, x: 1, y: 1, dy: 1, text: 'a', parsed: { code: 36, using: [] } }) === 'string');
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
  assert.equal(askLine, 'That did not finish within 15 seconds. macOS may be asking whether the app y3kode runs in (Terminal, if you started it there) can control System Events: if it is, answer it yourself, then ask again.');
  assert.equal(askLine.split('. ')[0], ASKING.split('. ')[0], 'the same time as the engine says');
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

await ok('(0.3.39) a keystroke still waiting on the first question of macOS ends the run saying so; once System Events has answered, a slow step is only slow', async () => {
  // proc's run ends a step at its time with no code: so does this runner, for the steps it is told to
  const make = (answers) => {
    const base = fakeRun([]);
    const opts = [];
    const runner = async (bin, args, o) => {
      if (bin === 'osascript' && /System Events|CGEvent/.test(String(args[3]))) { opts.push(o); return answers.shift() ?? { code: 0, stdout: '', stderr: '' }; }
      return base(bin, args);
    };
    return { c: createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} }), opts };
  };
  const ENDED = { code: null, stdout: '', stderr: '' };
  const SAID = { ok: false, code: 'no-access', need: 'automation', asking: true, error: ASKING };
  const SLOW = { ok: false, code: 'failed', error: 'That did not finish within 15 seconds.' };
  assert.equal(ACT_MS, 15000);
  assert.equal(ASKING, 'That did not finish within 15 seconds. macOS may be asking whether the y3k app can control System Events: if it is, answer it yourself, then ask again.');
  let { c, opts } = make([ENDED]);
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID, 'the first typing');
  assert.equal(opts[0].timeout, ACT_MS);
  ({ c } = make([ENDED]));
  assert.deepEqual(await c.act({ action: 'key', key: 'cmd+t' }), SAID, 'a key too');
  // a longer text may only be slow to type: said as either, the run goes on, and it is no yes
  assert.equal(ASK_TYPE, 200);
  assert.equal(LONG_TYPE, 'That did not finish within 15 seconds: a long text can take that long, or macOS may be asking whether an app can control System Events (that answer is yours).');
  ({ c } = make([ENDED, ENDED]));
  assert.deepEqual(await c.act({ action: 'type', text: 'x'.repeat(ASK_TYPE + 1) }), { ok: false, code: 'failed', error: LONG_TYPE }, 'a long first text');
  assert.deepEqual(await c.act({ action: 'type', text: 'x'.repeat(ASK_TYPE) }), SAID, 'a text at the bound, after it');
  // a keystroke that went through: macOS has said yes here, so one still running at its time is only slow
  ({ c } = make([{ code: 0, stdout: '', stderr: '' }, ENDED]));
  assert.deepEqual(await c.act({ action: 'key', key: 'return' }), { ok: true });
  assert.deepEqual(await c.act({ action: 'type', text: 'and more' }), SLOW, 'after a yes');
  // only a keystroke that went through counts as that yes
  ({ c } = make([{ code: 1, stdout: '', stderr: 'execution error: Can\'t get object. (-1728)' }, ENDED]));
  assert.equal((await c.act({ action: 'type', text: 'hi' })).code, 'failed');
  assert.deepEqual(await c.act({ action: 'type', text: 'hi' }), SAID, 'a failed step is no yes');
  // a click is not System Events: never said as its question, and left to finish
  ({ c, opts } = make([ENDED]));
  assert.equal((await c.look()).ok, true);
  assert.deepEqual(await c.act({ action: 'click', x: 10, y: 10 }), SLOW, 'a click');
  assert.equal(opts[0].signal, undefined, 'a click is not ended by a stop');
});

await ok('(0.3.39) a stop ends a keystroke still running, so a yes given to macOS after the stop types nothing', async () => {
  const base = fakeRun([]);
  let began; const inRun = new Promise((r) => { began = r; });
  const runner = async (bin, args, o) => {
    if (bin !== 'osascript' || !/System Events/.test(String(args[3]))) return base(bin, args);
    began(o);
    // (with no signal it ends as if macOS had said yes, and the checks below fail rather than wait for ever)
    return o?.signal ? new Promise((res) => o.signal.addEventListener('abort', () => res({ code: null, stdout: '', stderr: '' }), { once: true })) : { code: 0, stdout: '', stderr: '' };
  };
  const c = createComputer({ ask: async () => true, emit: () => {}, tmpDir: mkdtempSync(join(tmpdir(), 'cmp-')), os: 'darwin', runner, wait: async () => {} });
  const step = c.act({ action: 'type', text: 'hi' });
  const o = await Promise.race([inRun, step.then(() => null)]);
  assert.ok(o?.signal && !o.signal.aborted, 'the keystroke can be ended, and is not yet');
  c.stop();
  assert.equal(o.signal.aborted, true, 'the stop ends it');
  assert.deepEqual(await step, { ok: false, code: 'stopped', error: 'Stopped.' });
});

await ok('(0.3.39) proc ends its command when the signal aborts, as at its time', async () => {
  // (a real child: node waiting, then killed; nothing on the screen)
  const ctl = new AbortController();
  const t0 = Date.now();
  const p = runProc(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { timeout: 30000, signal: ctl.signal });
  setTimeout(() => ctl.abort(), 200);
  const r = await p;
  assert.equal(r.code, null);
  assert.ok(Date.now() - t0 < 10000, 'at once, not at its time');
  const pre = new AbortController(); pre.abort();
  assert.deepEqual(await runProc(process.execPath, ['-e', 'process.exit(3)'], { signal: pre.signal }), { code: null, stdout: '', stderr: '' }, 'an aborted signal runs nothing');
  assert.equal((await runProc(process.execPath, ['-e', 'process.exit(3)'], { signal: new AbortController().signal })).code, 3, 'a signal never aborted changes nothing');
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

console.log(`\n${passed} checks passed.`);
