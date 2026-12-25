// A PICTURE DROPPED IN KODE GOES TO THE CODER (2026-10-25). Colin: "i can't
// drag photos into y3kode because they go to chat instead -- make sure that
// when you're draggin a photo into y3kode, the photo gets added to the coding
// conversation unless it's explicitly dropped in the chat bar".
//
// Where a drop goes (src/kode-drop.js dropTarget, on fake events); what a
// coder is handed as it is (fitsAsIs, against the adapters and the engine);
// what kode does with a drop (the view itself, under test/fakes/mini-dom.mjs:
// lit while a picture is over the room, a thumbnail in the composer that can
// be taken off, carried by session.send to y3kode and to nothing else, held
// for the first message when there is no conversation, taken by one that has
// ended when a line would continue it, and refused, saying why, only where no
// line can go; as many as the person likes, the first four in the message and
// the rest saved in the folder: 29 Nov 2026); and the lines in main.js,
// code-view.js and styles.css that put it there.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dropTarget, dropState, hasFiles, fitsAsIs, KODE_KINDS, KODE_B64_MAX, INLINE_IMAGES, INLINE_MAX, INLINE_BUDGET, MANY_ENGINE, KODE_SIDE, splitPictures } from '../src/kode-drop.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('\nwhere a drop goes (dropTarget):');

// A stand-in page: dropTarget reads only a node's id and its parent.
const el = (id, parentNode) => ({ nodeType: 1, id, parentNode });
const doc = { nodeType: 9, parentNode: null };
const html = el('', doc);
const body = el('', html);
const chat = el('chat', body);                 // the chat bar (#chat)
const chatBox = el('', chat);
const chatInput = el('chat-input', chatBox);
const chatWords = { nodeType: 3, parentNode: chatInput };   // a text node under the pointer
const chatPlus = el('chat-upload', chatBox);
const room = el('', body);                     // .code-root
const pane = el('', room);
const composer = el('', pane);
const transcript = el('', pane);
const stage = el('stage', body);               // the orb's column
const history = el('chat-history', body);      // the chat's history, not the bar
const ev = (target) => ({ target, dataTransfer: { types: ['Files'] } });

await ok('outside kode every drop is the chat\'s, wherever it lands (nothing changes there)', () => {
  for (const state of [{ inCode: false }, {}, null, undefined]) {
    for (const t of [chatInput, chatWords, composer, transcript, stage, body, null, undefined]) {
      assert.equal(dropTarget(ev(t), state), 'chat', JSON.stringify(state));
    }
    assert.equal(dropTarget({}, state), 'chat');
    assert.equal(dropTarget(null, state), 'chat');
  }
});
await ok('in kode, a drop on the chat bar is the chat\'s: #chat and anything in it, a text node too', () => {
  for (const t of [chat, chatBox, chatInput, chatWords, chatPlus]) assert.equal(dropTarget(ev(t), { inCode: true }), 'chat');
  for (const t of [chat, chatBox, chatInput, chatWords, chatPlus]) assert.equal(dropTarget(ev(t), { inCode: true, kodeChat: false }), 'chat');
});
// 29 Nov 2026: a picture let go on the bar's frame round the composer went to the presence's hidden chat box
await ok('but while the coder\'s composer IS the chat bar (body.kode-chat), all of the bar is the coder\'s, its frame too', () => {
  const composerInBar = { nodeType: 1, id: '', classList: { contains: (c) => c === 'cv-composer' }, parentNode: chatBox };
  const words = { nodeType: 3, parentNode: { nodeType: 1, id: '', parentNode: composerInBar } };
  for (const t of [chat, chatBox, chatInput, chatWords, chatPlus, composerInBar, words]) assert.equal(dropTarget(ev(t), { inCode: true, kodeChat: true }), 'kode');
  // without it, only the composer itself is the coder's
  assert.equal(dropTarget(ev(words), { inCode: true }), 'kode');
  assert.equal(dropTarget(ev(chatBox), { inCode: true }), 'chat');
  // and outside kode the bar is the chat's whatever the classes say
  assert.equal(dropTarget(ev(chatBox), { inCode: false, kodeChat: true }), 'chat');
  // dropState reads both from the page's body
  const body = (cls) => ({ body: { classList: { contains: (c) => cls.includes(c) } } });
  assert.deepEqual(dropState(body(['in-code', 'kode-chat'])), { inCode: true, kodeChat: true });
  assert.deepEqual(dropState(body(['in-code'])), { inCode: true, kodeChat: false });
  assert.deepEqual(dropState(body([])), { inCode: false, kodeChat: false });
  assert.deepEqual(dropState(null), { inCode: false, kodeChat: false });
});
await ok('in kode, anywhere else is the coder\'s: the pane, the composer, the transcript, the orb\'s column, the page itself', () => {
  for (const t of [room, pane, composer, transcript, stage, body, html, doc, history]) assert.equal(dropTarget(ev(t), { inCode: true }), 'kode');
  // an id that only starts like the bar's is not the bar
  assert.equal(dropTarget(ev(el('chatter', body)), { inCode: true }), 'kode');
  assert.equal(dropTarget(ev(el('chat-history', body)), { inCode: true }), 'kode');
  // no target to read: not the chat bar, so the coder's
  assert.equal(dropTarget({}, { inCode: true }), 'kode');
  assert.equal(dropTarget(null, { inCode: true }), 'kode');
});
await ok('only a drag carrying files is anyone\'s (hasFiles)', () => {
  assert.equal(hasFiles({ dataTransfer: { types: ['Files'] } }), true);
  assert.equal(hasFiles({ dataTransfer: { types: ['text/uri-list', 'Files'] } }), true);
  assert.equal(hasFiles({ dataTransfer: { types: { 0: 'Files', length: 1 } } }), true, 'a DOMStringList, as older browsers hand it');
  assert.equal(hasFiles({ dataTransfer: { types: ['text/plain', 'text/html'] } }), false, 'words dragged from the page');
  assert.equal(hasFiles({ dataTransfer: {} }), false);
  assert.equal(hasFiles({}), false);
  assert.equal(hasFiles(null), false);
});

console.log('\nwhat a coder is handed as it is (fitsAsIs):');

await ok('PNG, JPEG, GIF and WebP — the four every adapter takes, and the engine\'s own check', () => {
  for (const a of ['claude', 'codex', 'opencode', 'acp']) {
    assert.ok(read(`y3k-code/adapters/${a}.mjs`).includes(String.raw`/^image\/(png|jpeg|gif|webp)$/`), `${a} takes other kinds now`);
  }
  assert.equal(KODE_KINDS.source, String.raw`^image\/(png|jpeg|gif|webp)$`);
  for (const t of ['image/png', 'image/jpeg', 'image/gif', 'image/webp']) assert.ok(fitsAsIs({ type: t, size: 1000 }), t);
  for (const t of ['image/heic', 'image/heif', 'image/avif', 'image/svg+xml', 'image/bmp', 'image/tiff', 'text/plain', '']) assert.ok(!fitsAsIs({ type: t, size: 1000 }), t);
  assert.ok(!fitsAsIs(null) && !fitsAsIs(undefined) && !fitsAsIs({ size: 10 }));
});
await ok('under Anthropic\'s 5MB of base64, which is under what the engine takes', () => {
  assert.equal(KODE_B64_MAX, 5 * 1024 * 1024);
  // 3,932,160 bytes are exactly 5MB of base64; one more is past it
  assert.ok(fitsAsIs({ type: 'image/png', size: 3932160 }));
  assert.ok(!fitsAsIs({ type: 'image/png', size: 3932161 }));
  assert.ok(!fitsAsIs({ type: 'image/jpeg', size: 5 * 1024 * 1024 }), 'the old 5MB-of-file gate let this through to a refusal');
  const engine = read('y3k-code/engine.mjs');
  const max = Number(/const MAX_IMAGE_B64 = ([\d_]+);/.exec(engine)[1].replace(/_/g, ''));
  assert.ok(KODE_B64_MAX <= max, `${KODE_B64_MAX} > the engine's ${max}`);
  // the engine (0.3.25) takes a hundred pictures in one message: the page puts no more than that in it (the rest are
  // saved), and four in one for an engine before it
  const hundred = Number(/const MAX_IMAGES = (\d+);/.exec(engine)[1]);
  assert.equal(INLINE_MAX, hundred, 'the message carries more pictures than y3kode takes in one');
  assert.equal(INLINE_IMAGES, 4, 'an older y3kode takes four');
  // (the hundred came with 0.3.25; every engine since takes them too)
  const v = (x) => String(x).split('.').map(Number);
  const atLeast = (a, b) => { const [x, y] = [v(a), v(b)]; for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return true; };
  assert.equal(MANY_ENGINE, '0.3.25', 'the hundred is said for another version than the engine that began taking them');
  assert.ok(atLeast(JSON.parse(read('y3k-code/package.json')).version, MANY_ENGINE), 'the engine here is older than the one that takes a hundred');
  // and the budget of base64 they share fits the engine's door with room for the words
  const door = Number(/const CMD_MAX = (\d+) \* 1024 \* 1024;/.exec(read('y3k-code/http.mjs'))[1]) * 1024 * 1024;
  assert.ok(INLINE_BUDGET < door * 0.8, 'the pictures crowd the engine\'s 32MB door');
  assert.ok(INLINE_IMAGES * KODE_B64_MAX < door * 0.7, 'four pictures crowd the engine\'s 32MB door');
  // the long edge they are drawn at is the most the models read (Claude 4.7 and later), under the many-picture size
  assert.equal(KODE_SIDE, 2576);
  assert.ok(KODE_SIDE <= 3000, 'past the size the API takes when a request holds more than twenty pictures');
});
await ok('no count: as many of a message as the engine takes and its door holds go in it, the rest in order after (splitPictures)', () => {
  const p = (n, size = 10) => Array.from({ length: n }, (_, i) => ({ name: `p${i + 1}`, data: 'x'.repeat(size) }));
  for (const n of [0, 1, 4, 5, 9, 40]) {
    const { inline, saved } = splitPictures(p(n));
    assert.equal(inline.length, Math.min(n, 4), 'an older engine\'s four');
    assert.equal(saved.length, Math.max(0, n - 4));
    assert.deepEqual([...inline, ...saved].map((x) => x.name), p(n).map((x) => x.name), 'the order is lost');
  }
  for (const n of [5, 100, 101, 140]) {
    const { inline, saved } = splitPictures(p(n), { max: INLINE_MAX });
    assert.deepEqual([inline.length, saved.length], [Math.min(n, 100), Math.max(0, n - 100)], String(n));
  }
  // the budget: once a picture does not fit what is left of it, it and every one after are files, in order
  const sized = [3, 3, 5, 1].map((n, i) => ({ name: `s${i + 1}`, data: 'x'.repeat(n) }));
  const cut = splitPictures(sized, { max: INLINE_MAX, budget: 8 });
  assert.deepEqual([cut.inline.map((x) => x.name), cut.saved.map((x) => x.name)], [['s1', 's2'], ['s3', 's4']], 'a later small one jumped the queue');
  assert.deepEqual(splitPictures(null), { inline: [], saved: [] });
});

// --- the view itself ---------------------------------------------------------------
console.log('\nwhat kode does with a drop (the view, under a stand-in DOM):');
const { installDom } = await import('./fakes/mini-dom.mjs');
installDom();
{
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  const tick = () => { for (const f of frames.splice(0)) f(0); };
  const settle = async (n = 8) => { for (let k = 0; k < n; k++) { tick(); await new Promise((r) => setTimeout(r, 0)); } };
  // the window's listeners, by type, so a drag can be fired at them
  const won = {};
  const sent = [];
  globalThis.window = {
    addEventListener: (t, fn) => { (won[t] ||= []).push(fn); },
    removeEventListener: (t, fn) => { won[t] = (won[t] || []).filter((f) => f !== fn); },
    dispatchEvent() {},
    // the desktop app's bridge: every command the view sends lands here
    y3kCode: { cmd: async (o) => { sent.push(o); return { ok: true }; }, onEvent: () => () => {}, since: async () => [] },
  };
  globalThis.FileReader = class {
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => { this.result = `data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`; this.onload?.(); });
    }
  };
  // the keys' selectors are lists ('input, select, …'); the stand-in matches one at a time
  const proto = Object.getPrototypeOf(document.createElement('div'));
  const matchOne = proto.matches;
  proto.matches = function (sel) { return sel.split(',').some((one) => matchOne.call(this, one)); };

  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const png = (name = 'shot.png') => new File([PNG], name, { type: 'image/png' });
  const roomEl = () => document.body.children.filter((c) => c.classList.contains('code-root') && !c.classList.contains('leaving')).pop();
  const $ = (sel) => roomEl().querySelector(sel);
  const $$ = (sel) => roomEl().querySelectorAll(sel);
  // a drag as the browser hands it to the window's listeners
  const drag = (type, target, files = []) => {
    const e = { type, target, relatedTarget: null, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; },
      dataTransfer: { types: ['Files'], files, dropEffect: 'move' } };   // neither of the view's answers
    for (const fn of (won[type] || []).slice()) fn(e);
    return e;
  };
  // the chat bar, as the page has it
  const chatBar = document.createElement('div');
  chatBar.setAttribute('id', 'chat');
  const chatField = document.createElement('textarea');
  chatBar.appendChild(chatField);
  document.body.appendChild(chatBar);
  document.body.classList.add('in-code');

  // Each view is opened first and its session started after: the engine's
  // hello ends any session the page held before it that it does not list.
  const toasts = [];
  const viewWith = async (tag) => (await import(`../src/code/code-view.js?${tag}`)).createCodeView({ toast: (t) => toasts.push(t), link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });

  await ok('a picture over the room lights the composer and is taken as a copy; over the chat bar kode leaves it alone', async () => {
    const cv = await viewWith('take');
    cv.open();
    await settle();
    cv._feed({ sid: 'd1', type: 'session.started', provider: 'claude', cwd: '/tmp/d1', mode: 'ask' });
    await settle();
    const over = drag('dragover', $('div.cv-list'));
    assert.ok(over.defaultPrevented, 'not prevented: the browser would open the file over the page');
    assert.equal(over.dataTransfer.dropEffect, 'copy');
    assert.ok(roomEl().classList.contains('cv-dropping'), 'the composer is not lit');
    assert.ok($('div.cv-dock div.cv-composer'), 'no composer to light');
    // moving onto the chat bar: the chat's (main.js lights it), not kode's
    const onChat = drag('dragover', chatField);
    assert.ok(!onChat.defaultPrevented, 'kode took a drag over the chat bar');
    assert.ok(!roomEl().classList.contains('cv-dropping'), 'the composer stays lit over the chat bar');
    drag('dragover', $('div.cv-dock div.cv-composer'));
    assert.ok(roomEl().classList.contains('cv-dropping'));
    // out of the window: the light goes
    drag('dragleave', null);
    assert.ok(!roomEl().classList.contains('cv-dropping'), 'still lit after the drag left the window');
    // a drop on the chat bar is not kode's either
    drag('drop', chatField, [png()]);
    await settle();
    assert.equal($$('span.cv-att').length, 0, 'a drop on the chat bar went to the coder');
    cv.close();
  });

  await ok('dropped: a thumbnail in the composer, the box focused, and the next message carries it to y3kode, and only there', async () => {
    toasts.length = 0; sent.length = 0;
    const cv = await viewWith('send');
    cv.open();
    await settle();
    cv._feed({ sid: 'd2', type: 'session.started', provider: 'claude', cwd: '/tmp/d2', mode: 'ask' });
    await settle();
    drag('dragover', $('div.cv-list'));
    const drop = drag('drop', $('div.cv-list'), [png()]);
    assert.ok(drop.defaultPrevented);
    assert.ok(!roomEl().classList.contains('cv-dropping'), 'the light stays on after the drop');
    await settle();
    const thumbs = $$('div.cv-attach span.cv-att img');
    assert.equal(thumbs.length, 1, 'no thumbnail in the composer');
    assert.equal(thumbs[0].getAttribute('src'), 'data:image/png;base64,' + PNG.toString('base64'));
    assert.equal(document.activeElement, $('textarea.cv-input'), 'the box is not ready for the words');
    assert.deepEqual(toasts, []);
    const ta = $('textarea.cv-input');
    ta.value = 'what is wrong with this screen?';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle();
    const out = sent.filter((o) => o.cmd === 'session.send');
    assert.equal(out.length, 1, 'nothing was sent');
    assert.equal(out[0].text, 'what is wrong with this screen?');
    assert.deepEqual(out[0].attachments, [{ type: 'image', mediaType: 'image/png', data: PNG.toString('base64') }]);
    assert.equal($$('span.cv-att').length, 0, 'the thumbnail stays after it was sent');
    cv.close();
  });

  await ok('a thumbnail comes off before it is sent; any other file joins as a file (2026-11-02); and there is no count: all of a drop of nine joins (29 Nov)', async () => {
    toasts.length = 0; sent.length = 0;
    const cv = await viewWith('many');
    cv.open();
    await settle();
    cv._feed({ sid: 'd3', type: 'session.started', provider: 'claude', cwd: '/tmp/d3', mode: 'ask' });
    await settle();
    drag('drop', $('div.cv-dock div.cv-composer'), 'abcdefghi'.split('').map((c) => png(c + '.png')));
    await settle(12);
    assert.equal($$('span.cv-att').length, 9, 'not all nine went on (it was four at most)');
    assert.deepEqual(toasts, [], 'a picture was turned away');
    $('span.cv-att button').click();
    tick();
    assert.equal($$('span.cv-att').length, 8, 'the thumbnail did not come off');
    drag('drop', $('div.cv-dock div.cv-composer'), Array.from({ length: 10 }, (_, i) => new File(['notes ' + i], `notes-${i}.txt`, { type: 'text/plain' })));
    await settle(12);
    assert.deepEqual(toasts, [], 'a file is turned away (it was eight at most)');
    assert.equal($$('span.cv-att').length, 18, 'the files join the pictures');
    assert.equal($$('span.cv-att.file').length, 10);
    assert.equal($('span.cv-att.file span.cv-attname').textContent, 'notes-0.txt');
    // a picture of no bytes (one dragged from a Firefox page into Chrome can come so) is said, not sent on empty
    drag('drop', $('div.cv-dock div.cv-composer'), [new File([], 'empty.png', { type: 'image/png' })]);
    await settle();
    assert.deepEqual(toasts, ['empty.png is empty']);
    assert.equal($$('span.cv-att').length, 18, 'an empty picture went on');
    cv.close();
  });

  // IN THE ORDER THEY WERE PICKED (25 Dec 2026). Each is read on its own, and a large picture takes longer than a small
  // one picked after it: they joined the message as each finished. Now that a message's pictures are drawn in the
  // person's own words (y3kode 0.3.65) their order is seen, so each joins before any picked after it.
  await ok('several at once join in the order they were picked, however long each takes to read, and are sent so', async () => {
    toasts.length = 0; sent.length = 0;
    const Reader = globalThis.FileReader;
    let release = null;   // (the first is slow to read, as a large picture is: held until this is called)
    globalThis.FileReader = class extends Reader {
      readAsDataURL(blob) { if (/^slow/.test(blob.name || '')) release = () => super.readAsDataURL(blob); else super.readAsDataURL(blob); }
    };
    try {
      const cv = await viewWith('order');
      cv.open();
      await settle();
      cv._feed({ sid: 'd3b', type: 'session.started', provider: 'claude', cwd: '/tmp/d3b', mode: 'ask' });
      await settle();
      const pic = (name, tail) => new File([PNG, Buffer.from(tail)], name, { type: 'image/png' });
      const b64 = (tail) => Buffer.concat([PNG, Buffer.from(tail)]).toString('base64');
      const srcs = () => [...$$('div.cv-attach span.cv-att img')].map((i) => i.getAttribute('src'));
      drag('drop', $('div.cv-dock div.cv-composer'), [pic('slow.png', 'one'), pic('quick.png', 'two'), new File(['notes'], 'notes.txt', { type: 'text/plain' }), pic('last.png', 'three')]);
      await settle();
      assert.deepEqual(srcs(), ['two', 'three'].map((t) => 'data:image/png;base64,' + b64(t)), 'the quick ones are on while the slow one is read');
      assert.equal(typeof release, 'function', 'the slow one was never read');
      release();
      await settle();
      assert.deepEqual(srcs(), ['one', 'two', 'three'].map((t) => 'data:image/png;base64,' + b64(t)), 'not in the order they were picked');
      // (and the file keeps its place among them: after the second picture, before the last)
      assert.deepEqual([...$$('div.cv-attach span.cv-att')].map((c) => (c.classList.contains('file') ? 'file' : 'picture')), ['picture', 'picture', 'file', 'picture']);
      // one picked later still goes after them all
      drag('drop', $('div.cv-dock div.cv-composer'), [pic('more.png', 'four')]);
      await settle();
      assert.deepEqual(srcs(), ['one', 'two', 'three', 'four'].map((t) => 'data:image/png;base64,' + b64(t)));
      $$('span.cv-att.file')[0].querySelector('button').click();   // (the file comes off: this check is of the pictures)
      tick();
      const ta = $('textarea.cv-input');
      ta.value = 'four of them';
      ta.dispatch('input');
      ta.dispatch('keydown', { key: 'Enter' });
      await settle();
      const out = sent.filter((o) => o.cmd === 'session.send');
      assert.equal(out.length, 1, 'nothing was sent');
      assert.deepEqual(out[0].attachments.map((a) => a.data), ['one', 'two', 'three', 'four'].map(b64));
      assert.deepEqual(toasts, []);
      cv.close();
    } finally { globalThis.FileReader = Reader; }
  });

  // AS MANY AS THE PERSON LIKES (29 Nov 2026): y3kode takes four pictures in one message, so the first four go in it
  // and the rest are saved in the conversation's folder (files.put, 0.3.14) and named in the message, in order.
  await ok('six pictures go with one message: four in it as pictures, two saved in the folder and named in it; an engine without files.put says what it needs and loses nothing', async () => {
    toasts.length = 0; sent.length = 0;
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      sent.push(o);
      if (o.cmd === 'files.put') return { ok: true, path: `.y3k/attachments/2026-11-29T00-00-00-000Z-ab12-${o.name}`, bytes: 70 };
      return { ok: true };
    };
    const cv = await viewWith('six');
    cv.open();
    await settle();
    cv._hello({ version: '0.3.23' });
    cv._feed({ sid: 's6', type: 'session.started', provider: 'claude', cwd: '/tmp/s6', mode: 'ask' });
    await settle();
    drag('drop', $('div.cv-dock div.cv-composer'), ['one', 'two', 'three', 'four', 'five', 'six'].map((n) => png(n + '.png')));
    await settle(12);
    assert.equal($$('span.cv-att').length, 6);
    const ta = $('textarea.cv-input');
    ta.value = 'what do these show?';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    const put = sent.filter((o) => o.cmd === 'files.put');
    assert.deepEqual(put.map((o) => [o.cwd, o.name, o.data]), [['/tmp/s6', 'five.png', PNG.toString('base64')], ['/tmp/s6', 'six.png', PNG.toString('base64')]], 'the fifth and sixth are not saved in the folder, in order');
    const msg = sent.filter((o) => o.cmd === 'session.send');
    assert.equal(msg.length, 1);
    assert.equal(msg[0].attachments.length, 4, 'not four in the message');
    assert.deepEqual(msg[0].attachments[0], { type: 'image', mediaType: 'image/png', data: PNG.toString('base64') });
    assert.equal(msg[0].text, 'what do these show?\n\n'
      + 'Attached picture: `.y3k/attachments/2026-11-29T00-00-00-000Z-ab12-five.png` (five.png, 70 B); read the file to see it.\n'
      + 'Attached picture: `.y3k/attachments/2026-11-29T00-00-00-000Z-ab12-six.png` (six.png, 70 B); read the file to see it.');
    assert.equal($$('span.cv-att').length, 0, 'still in the composer after they were sent');
    assert.deepEqual(toasts, []);
    // four or fewer: all in the message, nothing saved
    sent.length = 0;
    drag('drop', $('div.cv-dock div.cv-composer'), [png('a.png'), png('b.png'), png('c.png'), png('d.png')]);
    await settle(12);
    ta.value = 'and these';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    assert.equal(sent.filter((o) => o.cmd === 'files.put').length, 0, 'four were saved as files');
    assert.equal(sent.filter((o) => o.cmd === 'session.send')[0].attachments.length, 4);
    // an engine older than files.put: more than four is said, not sent, and nothing is lost
    cv._hello({ version: '0.3.13' });
    sent.length = 0;
    drag('drop', $('div.cv-dock div.cv-composer'), ['1', '2', '3', '4', '5'].map((n) => png(n + '.png')));
    await settle(12);
    ta.value = 'five';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    assert.equal(sent.filter((o) => o.cmd === 'session.send').length, 0, 'sent without its fifth picture');
    assert.deepEqual(toasts, ['More than 4 pictures in one message need y3kode 0.3.14 — update y3kode, or send 4 at a time.']);
    assert.equal($$('span.cv-att').length, 5, 'the pictures are lost');
    assert.equal(ta.value, 'five', 'the words are lost');
    cv.close();
    window.y3kCode.cmd = base;
  });

  // ANY FILE (2026-11-02): saved by y3kode in the conversation's folder (files.put, 0.3.14) and
  // named in the message; on an older engine a text file goes as text, anything else waits for
  // the update and is said to.
  await ok('a file goes with the message: saved by y3kode in the folder and named; an older engine gets text files as text and says what it needs for the rest', async () => {
    toasts.length = 0; sent.length = 0;
    const base = window.y3kCode.cmd;
    window.y3kCode.cmd = async (o) => {
      sent.push(o);
      if (o.cmd === 'files.put') return { ok: true, path: `.y3k/attachments/2026-11-02T00-00-00-000Z-abcd-${o.name}`, bytes: 5 };
      return { ok: true };
    };
    const cv = await viewWith('files');
    cv.open();
    await settle();
    cv._hello({ version: '0.3.14' });
    cv._feed({ sid: 'f1', type: 'session.started', provider: 'claude', cwd: '/tmp/f1', mode: 'ask' });
    await settle();
    drag('drop', $('div.cv-dock div.cv-composer'), [new File(['%PDF-1.7 binary'], 'report.pdf', { type: 'application/pdf' })]);
    await settle();
    assert.equal($$('span.cv-att.file').length, 1);
    const ta = $('textarea.cv-input');
    ta.value = 'summarise this';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    const put = sent.filter((o) => o.cmd === 'files.put');
    assert.deepEqual(put.map((o) => [o.cwd, o.name, atob(o.data)]), [['/tmp/f1', 'report.pdf', '%PDF-1.7 binary']], 'saved in the conversation\'s folder');
    const msg = sent.filter((o) => o.cmd === 'session.send');
    assert.equal(msg.length, 1);
    assert.match(msg[0].text, /^summarise this\n\nAttached file: `\.y3k\/attachments\/2026-11-02T00-00-00-000Z-abcd-report\.pdf` \(report\.pdf, 15 B\)\.$/);
    assert.equal(msg[0].attachments, undefined, 'a file is not sent as a picture');
    assert.equal($$('span.cv-att').length, 0, 'still in the composer after it was sent');
    // an older engine: a text file as text; a binary one waits, and says what it needs
    cv._hello({ version: '0.3.13' });
    sent.length = 0;
    drag('drop', $('div.cv-dock div.cv-composer'), [new File(['a,b\n1,2'], 'data.csv', { type: 'text/csv' })]);
    await settle();
    ta.value = 'look';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    assert.equal(sent.filter((o) => o.cmd === 'files.put').length, 0, 'an older engine was asked to save');
    assert.equal(sent.filter((o) => o.cmd === 'session.send')[0].text, 'look\n\nAttached file `data.csv`:\n```\na,b\n1,2\n```');
    sent.length = 0; toasts.length = 0;
    drag('drop', $('div.cv-dock div.cv-composer'), [new File([new Uint8Array([0, 1, 2, 3])], 'blob.bin', { type: 'application/octet-stream' })]);
    await settle();
    ta.value = 'and this';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(30);
    assert.equal(sent.filter((o) => o.cmd === 'session.send').length, 0, 'sent without its file');
    assert.deepEqual(toasts, ['blob.bin needs y3kode 0.3.14 to go to the coder — update y3kode.']);
    assert.equal($$('span.cv-att.file').length, 1, 'the file is kept, not lost');
    assert.equal(ta.value, 'and this', 'the words are kept too');
    cv.close();
    window.y3kCode.cmd = base;
  });

  await ok('with no conversation yet it waits for the first message, as a prompt in the box does', async () => {
    toasts.length = 0; sent.length = 0;
    const cv = await viewWith('wait');
    cv.open();
    await settle();
    const over = drag('dragover', roomEl());
    assert.equal(over.dataTransfer.dropEffect, 'copy');
    assert.ok(roomEl().classList.contains('cv-dropping'), 'the home is not lit');
    drag('drop', roomEl(), [png()]);
    await settle();
    assert.deepEqual(toasts, ['the picture will go with your first message to the coder']);
    // the folders say so, with the thumbnail, which comes off from there too
    const waiting = $('div.cv-home div.cv-waitpics');
    assert.ok(waiting, 'the home does not say a picture is waiting');
    assert.match(waiting.textContent, /^A picture is waiting to go with your first message to the coder\.$/);
    assert.equal(waiting.querySelectorAll('span.cv-att').length, 1);
    cv._feed({ sid: 'd4', type: 'session.started', provider: 'claude', cwd: '/tmp/d4', mode: 'ask' });
    await settle();
    assert.equal($$('div.cv-dock span.cv-att').length, 1, 'the first conversation\'s composer does not have it');
    cv.close();
  });

  // WHEREVER AND WHENEVER A TYPED LINE WOULD GO (Colin, 29 Nov 2026: "diagnose and fix why my images aren't able to
  // be dragged into the screen"). The cause, in Chromium (scripts/kode-drop-smoke.mjs): with the conversation on
  // screen ended, every dragover was answered "none", so the browser never delivered the drop at all.
  await ok('a conversation that has ended takes a picture as a typed line would: lit, a copy, the thumbnail; the line continues it and the picture goes with it', async () => {
    toasts.length = 0; sent.length = 0;
    const cv = await viewWith('ended');
    cv.open();
    await settle();
    cv._feed({ sid: 'd5', type: 'session.started', provider: 'claude', cwd: '/tmp/d5', mode: 'ask', providerSessionId: '11111111-2222-4333-8444-555555555555' });
    await settle();
    cv._feed({ sid: 'd5', type: 'session.ended', reason: 'exit', exitCode: 0 });
    await settle();
    assert.match($('textarea.cv-input').placeholder, /goes on from here/, 'not a conversation a line continues');
    const over = drag('dragover', $('div.cv-list'));
    assert.ok(over.defaultPrevented);
    assert.equal(over.dataTransfer.dropEffect, 'copy', 'the pointer says no to a conversation a line would continue');
    assert.ok(roomEl().classList.contains('cv-dropping'), 'the composer is not lit');
    drag('drop', $('div.cv-list'), [png()]);
    await settle();
    assert.deepEqual(toasts, []);
    assert.equal($$('div.cv-attach span.cv-att img').length, 1, 'no thumbnail in the composer');
    assert.equal(document.activeElement, $('textarea.cv-input'), 'the box is not ready for the words');
    const ta = $('textarea.cv-input');
    ta.value = 'and this one?';
    ta.dispatch('input');
    ta.dispatch('keydown', { key: 'Enter' });
    await settle(20);
    const cmds = sent.map((o) => o.cmd).filter((c) => /^session\.(resume|send)$/.test(c));
    assert.deepEqual(cmds, ['session.resume', 'session.send'], 'the line does not continue the conversation first');
    const msg = sent.find((o) => o.cmd === 'session.send');
    assert.equal(msg.text, 'and this one?');
    assert.deepEqual(msg.attachments, [{ type: 'image', mediaType: 'image/png', data: PNG.toString('base64') }], 'the picture did not go with it');
    cv.close();
  });

  await ok('only where no line can go either (ended, with nothing to continue) is a picture refused: nothing lit, the pointer says no, and why is said once a drag', async () => {
    toasts.length = 0;
    const cv = await viewWith('shut');
    cv.open();
    await settle();
    cv._feed({ sid: 'd6', type: 'session.started', provider: 'claude', cwd: '/tmp/d6', mode: 'ask' });
    await settle();
    cv._feed({ sid: 'd6', type: 'session.ended', reason: 'crashed', exitCode: 1 });
    await settle();
    assert.ok($('textarea.cv-input').disabled, 'a line can go to it');
    const over = drag('dragover', $('div.cv-list'));
    assert.equal(over.dataTransfer.dropEffect, 'none');
    assert.ok(!roomEl().classList.contains('cv-dropping'), 'lit where it would not be taken');
    drag('dragover', $('div.cv-list'));
    drag('dragleave', null);   // (Safari's drag events carry no relatedTarget: crossing into the next element looks like this)
    drag('dragover', $('div.cv-dock'));
    assert.deepEqual(toasts, ['this session has ended and cannot go on, so a picture cannot go to it'], 'said more than once a drag, or not at all');
    // a browser delivers no drop to a dragover answered "none"; one delivered all the same is refused, unsaid again
    drag('drop', $('div.cv-list'), [png()]);
    await settle();
    assert.equal(toasts.length, 1);
    assert.equal($$('span.cv-att').length, 0);
    // a drag after four seconds with none says it again
    const realNow = Date.now;
    Date.now = () => realNow() + 5000;
    try {
      drag('dragover', $('div.cv-list'));
      assert.equal(toasts.length, 2);
      drag('dragover', $('div.cv-list'));
      assert.equal(toasts.length, 2);
    } finally { Date.now = realNow; }
    cv.close();
  });

  // A PICTURE'S ADDRESS, AS WORDS (Orion's call, 29 Nov 2026: "give it to the coder as words for now"): Firefox,
  // and Safari for another site's picture, hand over only where it lives; the page cannot fetch it.
  await ok('a picture\'s address dragged from another page goes into the composer as words; a drag begun on the page stays the browser\'s', async () => {
    toasts.length = 0;
    const cv = await viewWith('address');
    cv.open();
    await settle();
    cv._feed({ sid: 'u1', type: 'session.started', provider: 'claude', cwd: '/tmp/u1', mode: 'ask' });
    await settle();
    // a drag carrying no files, only what a browser says of a link or a picture
    const link = (type, target, data) => {
      const e = { type, target, relatedTarget: null, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; },
        dataTransfer: { types: Object.keys(data), files: [], dropEffect: 'move', getData: (t) => data[t] || '' } };
      for (const fn of (won[type] || []).slice()) fn(e);
      return e;
    };
    const pic = { 'text/uri-list': 'https://example.com/page', 'text/html': '<a href="https://example.com/page"><img alt="" src="https://cdn.example.com/cat.png?w=640"></a>' };
    const over = link('dragover', $('div.cv-list'), pic);
    assert.ok(over.defaultPrevented, 'not prevented: the browser would follow the link away from the page');
    assert.equal(over.dataTransfer.dropEffect, 'copy');
    assert.ok(roomEl().classList.contains('cv-dropping'), 'the composer is not lit');
    const ta = $('textarea.cv-input');
    ta.value = 'look at';
    ta.dispatch('input');
    link('drop', $('div.cv-list'), pic);
    await settle();
    assert.equal(ta.value, 'look at a picture from https://cdn.example.com/cat.png?w=640', 'the picture it carried, not the page it linked to');
    assert.equal(document.activeElement, ta);
    // an address alone that is a picture's; then a link that is no picture: its address alone
    ta.value = ''; ta.dispatch('input');
    link('drop', $('div.cv-list'), { 'text/uri-list': '# from a page\r\nhttps://example.com/a/b.webp' });
    await settle();
    assert.equal(ta.value, 'a picture from https://example.com/a/b.webp');
    link('drop', $('div.cv-list'), { 'text/uri-list': 'https://example.com/docs' });
    await settle();
    assert.equal(ta.value, 'a picture from https://example.com/a/b.webp https://example.com/docs');
    // nothing that is not a web address is taken
    for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'file:///etc/passwd', 'https://exa mple.com/x.png']) {
      link('drop', $('div.cv-list'), { 'text/uri-list': bad });
      await settle();
    }
    assert.equal(ta.value, 'a picture from https://example.com/a/b.webp https://example.com/docs', 'an address that is not one went in');
    // a drag that began on this page (words or a link moved within it): the browser's own, as before
    for (const fn of won.dragstart || []) fn({ type: 'dragstart' });
    const inner = link('dragover', $('div.cv-list'), pic);
    assert.ok(!inner.defaultPrevented, 'kode took a drag that began on the page');
    for (const fn of won.dragend || []) fn({ type: 'dragend' });
    assert.ok(link('dragover', $('div.cv-list'), pic).defaultPrevented, 'once that drag ended, one from outside is not taken');
    assert.deepEqual(toasts, []);
    cv.close();
    // with no conversation yet it waits in the box for the first message, and says so
    toasts.length = 0;
    const cv2 = await viewWith('address-wait');
    cv2.open();
    await settle();
    link('drop', roomEl(), pic);
    await settle();
    assert.deepEqual(toasts, ['the picture\'s address will go with your first message to the coder']);
    cv2.close();
  });

  await ok('closed, kode hears no drag at all: its listeners go with the room', async () => {
    const cv = await viewWith('closed');
    cv.open();
    const n = (won.drop || []).length;
    assert.ok(n >= 1);
    cv.close();
    assert.equal((won.drop || []).length, n - 1, 'the drop listener outlives the room');
    assert.equal((won.dragover || []).length, (won.drop || []).length);
    assert.equal((won.dragleave || []).length, (won.drop || []).length);
    assert.equal((won.dragstart || []).length, 0, 'the dragstart listener outlives the room');
    assert.equal((won.dragend || []).length, 0, 'the dragend listener outlives the room');
  });
  delete globalThis.window; delete globalThis.FileReader;
}

// --- the lines that put it there -------------------------------------------------------
console.log('\nthe lines:');
const main = read('src/main.js');
const view = read('src/code/code-view.js');
const css = read('styles.css');

await ok('main.js asks the same function, and in kode steps aside before it lights the chat or reads the picture', () => {
  assert.match(main, /import \{ hasFiles, dropTarget, dropState \} from '\.\/kode-drop\.js';/);
  assert.match(main, /const dropTo = \(e\) => dropTarget\(e, dropState\(document\)\);/);
  const over = main.slice(main.indexOf("window.addEventListener('dragover'"), main.indexOf("window.addEventListener('dragleave'"));
  assert.match(over, /if \(!hasFiles\(e\)\) return;\n {2}e\.preventDefault\(\);\n {2}if \(dropTo\(e\) === 'kode'\) \{ unlightChat\(\); return; \}\n {2}chatEl\.classList\.add\('open', 'drag'\);/,
    'every pass prevented, and the chat bar lit only for its own');
  const drop = main.slice(main.indexOf("window.addEventListener('drop'"), main.indexOf('let hintGone'));
  assert.ok(drop.indexOf('e.preventDefault()') < drop.indexOf("dropTo(e) === 'kode'"), 'a kode drop is not prevented: the browser opens the file');
  assert.ok(drop.indexOf("if (dropTo(e) === 'kode') { unlightChat(); return; }") > 0, 'a kode drop is not stepped aside from');
  assert.ok(drop.indexOf("dropTo(e) === 'kode'") < drop.indexOf('readImageFile('), 'the picture is read into the chat before kode is asked');
  assert.equal(main.split("window.addEventListener('drop'").length, 2, 'a second drop listener in main.js');
});
await ok('code-view.js: kode\'s listeners live with the room, take what dropTarget says is kode\'s, into the composer', () => {
  const open = view.slice(view.indexOf('  function open() {'), view.indexOf('  function close() {'));
  const close = view.slice(view.indexOf('  function close() {'), view.indexOf('  // Leaving fades the room out'));
  for (const [t, fn] of [['dragover', 'onDragOver'], ['dragleave', 'onDragLeave'], ['drop', 'onDrop'], ['dragstart', 'onDragStart'], ['dragend', 'onDragEnd']]) {
    assert.ok(open.includes(`window.addEventListener('${t}', ${fn});`), `open() does not listen for ${t}`);
    assert.ok(close.includes(`window.removeEventListener('${t}', ${fn});`), `close() leaves ${t} listened for`);
  }
  assert.match(view, /const dropHere = \(e\) => \(hasFiles\(e\) \|\| hasAddress\(e\)\) && dropTarget\(e, dropState\(document\)\) === 'kode';/, 'kode asks something other than main.js');
  assert.match(view, /const hasAddress = \(e\) => !innerDrag && !hasFiles\(e\) && Array\.from\(e\?\.dataTransfer\?\.types \|\| \[\]\)\.includes\('text\/uri-list'\);/, 'a drag begun on the page, or one with files, is taken as an address');
  const addr = view.slice(view.indexOf('  function addressOf(dt) {'), view.indexOf('  function takeAddress(dt) {'));
  assert.ok(!/\bfetch\(|cmd\(|link\./.test(addr + view.slice(view.indexOf('  function takeAddress(dt) {'), view.indexOf('  function takeDropped('))), 'an address is fetched or sent somewhere, not put in the box');
  // a picture is taken wherever a line would go: the drop's test and the composer's are one
  const way = view.slice(view.indexOf('  function dropWay() {'), view.indexOf('  const dragLight ='));
  assert.match(way, /return s\.state !== 'ended' \|\| lineGoesOn\(s\) \? 'take' : 'shut';/, 'an ended conversation a line continues refuses a picture again');
  assert.match(view, /const goesOn = lineGoesOn\(s\);/, 'the composer asks something other than the drop');
  assert.match(view, /function lineGoesOn\(s\) \{ return !!s && s\.state === 'ended' && !!s\.providerSessionId && !viewingSid; \}/);
  assert.match(view, /if \(s\.state === 'ended' && s\.providerSessionId && !viewingSid && text !== '\/clear' && text !== '\/new'\) \{/, 'send continues another kind of conversation than the drop takes');
  const take = view.slice(view.indexOf('  function takeDropped(files'), view.indexOf('  async function send(s, ta) {'));
  assert.match(take, /for \(const f of files\) addAny\(f\);/, 'a drop does not go where a pasted file goes');
  assert.match(view, /function addAny\(file\) \{\n\s+const seq = \+\+picked;\n\s+if \(\/\^image\\\/\/\.test\(file\.type \|\| ''\)\) return addImage\(file, seq\);/, 'a picture is not a picture any more');
  // (each takes its number as it is picked and joins before any picked after it, 25 Dec 2026: the order is seen now)
  assert.match(view, /const at = attachments\.findIndex\(\(b\) => b\.seq > seq\);\n\s+attachments\.splice\(at < 0 \? attachments\.length : at, 0, \{ \.\.\.a, seq \}\);/, 'several picked at once join as each finishes reading again');
  assert.ok(!/attachments\.push\(/.test(view), 'something joins the message past the order it was picked in');
  assert.ok(!/\bfetch\(|\/api\/|link\.talk|link\.sendBack/.test(take), 'a dropped picture goes somewhere besides the composer');
  assert.match(view, /const r = await cmd\(\{ cmd: 'session\.send', sid: s\.sid, text: said \|\| '\(image\)', handoff, attachments: pics\.length \? pics\.map\(\(a\) => \(\{ type: 'image', mediaType: a\.mediaType, data: a\.data \}\)\) : undefined \}\);/);
  assert.match(view, /const \{ inline: pics, saved \} = splitPictures\(images\(\), \{ max: versionAtLeast\(hello\?\.version, MANY_ENGINE\) \? INLINE_MAX : INLINE_IMAGES \}\);/, 'the message carries every picture itself again, past what y3kode takes');
});
await ok('a picture that does not fit is redrawn to fit, not turned away; and none is counted: no cap on pictures or files (29 Nov)', () => {
  const add = view.slice(view.indexOf('  async function addImage(file, seq) {'), view.indexOf('  // ANY FILE JOINS THE NEXT MESSAGE TOO'));
  // (slice 4: and one past the long edge the models read is drawn at it)
  assert.match(add, /if \(!fitsAsIs\(file\) \|\| \(px && Math\.max\(px\.w, px\.h\) > KODE_SIDE\)\) \{/);
  assert.match(add, /pic = await shrinkPicture\(file, \{ side: KODE_SIDE, maxBytes: Math\.floor\(\(KODE_B64_MAX \* 3\) \/ 4\) \}\);/);
  assert.match(add, /mediaType: pic\.type/);
  assert.ok(!/file\.size > 5 \* 1024 \* 1024/.test(add), 'the old 5MB-of-file refusal is back');
  const file = view.slice(view.indexOf('  function addFile(file, seq) {'), view.indexOf('  const sizeText ='));
  assert.ok(!/images\(\)\.length >=|files\(\)\.length >=|at most'\)/.test(add + file), 'a count is back');
  assert.ok(!/toast\('(four images|eight files) at most'\)/.test(view), 'a count\'s toast is back');
  assert.match(file, /if \(\(file\.size \|\| 0\) > FILE_MAX\)/, 'the per-file size went with the count');
});
await ok('styles.css lights the composer (and the home) in the chat bar\'s own drag light; the chat bar keeps its own', () => {
  assert.match(css, /\.code-root\.cv-dropping \.cv-dock \.cv-composer \{/);
  // the planning card's composer (cv-plancomposer, on the home) talks to the presence: never lit for a picture
  assert.ok(!/\.cv-dropping \.cv-composer\b/.test(css), 'every composer is lit, the presence\'s planning one too');
  assert.match(css, /\.code-root\.cv-dropping \.cv-home \{/);
  assert.match(css, /#chat\.drag \.chat-box \{ border-color: rgba\(205, 213, 223, 0\.75\);/);
});
await ok('in npm test, and the README says it, in Colin\'s words', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.scripts.test.includes('node test/kode-drop.test.mjs'));
  const readme = (read('README.md') + read('CHANGELOG.md')).replace(/\s+/g, ' ');   // a quote may wrap anywhere
  assert.ok(readme.includes("i can't drag photos into y3kode because they go to chat instead"), 'the README does not quote the ask');
  assert.ok(readme.includes('src/kode-drop.js'), 'the README does not say where it lives');
});

console.log(`\n${passed} checks passed`);
process.exit(0);   // the views' engine links keep timers of their own
