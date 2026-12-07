// WHICH PAGES THE ENGINE OPENS, AND HOW (y3kode 0.3.27). Run:  node test/look.test.mjs
//
// Colin, 6 Dec 2026: "the ai should be able to browse the web right from the home screen ... open and look at pages
// of the y3k site itself as screenshots". y3k-code/look.mjs checkLookUrl is the one gate for every address the engine
// opens for a presence: a page in the person's own browser (browser.mjs, computer use's `open`) and a page looked at
// as a picture. Only public http(s) pages; never this computer, its network, or y3kode's own ports.
// The opener is faked here: no real browser is ever opened.
import assert from 'node:assert';
import { EventEmitter } from 'node:events';
import { checkLookUrl, isPrivateAddr, ENGINE_PORTS, URL_MAX } from '../y3k-code/look.mjs';
import { PORTS } from '../y3k-code/http.mjs';
import { openerFor, openCommand, createBrowserOpen, OPEN_MAX, OPEN_WINDOW_MS } from '../y3k-code/browser.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('which addresses:');

await ok('public http(s) pages pass, as their own canonical address', () => {
  for (const u of ['https://example.com', 'https://yearthreethousand.com/', 'http://www.instagram.com/colin/', 'https://www.tiktok.com/@y3klay?lang=en', 'https://[2606:4700:4700::1111]/']) {
    const c = checkLookUrl(u);
    assert.ok(!c.error, `${u}: ${c.error}`);
  }
  const c = checkLookUrl('  https://Example.COM/a b?x=1#y  ');
  assert.equal(c.href, 'https://example.com/a%20b?x=1#y');
  assert.equal(c.host, 'example.com');
  assert.equal(c.port, 443);
  assert.equal(checkLookUrl('https://example.com:8443/').host, 'example.com:8443');
});

await ok('only http and https: no file, data, script, blob, socket or browser-internal page', () => {
  for (const u of ['file:///etc/passwd', 'data:text/html,<b>x</b>', 'javascript:alert(1)', 'about:blank', 'chrome://settings', 'view-source:https://example.com',
    'ws://example.com/', 'wss://example.com/', 'ftp://example.com/', 'blob:https://example.com/1', 'mailto:a@example.com', 'example.com', '//example.com/x']) {
    assert.ok(checkLookUrl(u).error, u);
  }
  assert.match(checkLookUrl('ftp://example.com/').error, /Only http and https/);
});

await ok('no name or password in an address, nothing empty, nothing longer than 2048', () => {
  assert.match(checkLookUrl('https://user:pass@example.com/').error, /name or password/);
  assert.match(checkLookUrl('https://user@example.com/').error, /name or password/);
  assert.match(checkLookUrl('').error, /Say which page/);
  assert.match(checkLookUrl(null).error, /Say which page/);
  assert.match(checkLookUrl({ toString: () => 'https://example.com' }).error, /Say which page/, 'a string, nothing else');
  assert.ok(!checkLookUrl('https://example.com/' + 'a'.repeat(URL_MAX - 20)).error);
  assert.match(checkLookUrl('https://example.com/' + 'a'.repeat(URL_MAX)).error, /at most 2048/);
  // an address that grows past the limit only once it is written out properly (each space becomes %20)
  assert.match(checkLookUrl('https://example.com/' + ' x'.repeat(900)).error, /at most 2048/);
});

await ok('never this computer: localhost and its names, and a name with no dot', () => {
  for (const u of ['http://localhost/', 'http://localhost:5173/', 'http://LOCALHOST./', 'http://a.localhost/', 'http://printer.local/', 'http://x.internal/',
    'http://router.home.arpa/', 'http://nas.lan/', 'http://intranet/', 'http://my-machine:8080/']) {
    assert.match(checkLookUrl(u).error || '', /Only public pages/, u);
  }
});

await ok('never a private, loopback, link-local or metadata address, however it is written', () => {
  for (const u of ['http://127.0.0.1/', 'http://127.1/', 'http://0x7f.1/', 'http://2130706433/', 'http://0177.0.0.1/', 'http://0.0.0.0/', 'http://10.0.0.1/',
    'http://172.16.0.1/', 'http://172.31.255.255/', 'http://192.168.1.1/', 'http://169.254.169.254/latest/meta-data/', 'http://100.64.0.1/', 'http://224.0.0.1/',
    'http://[::1]/', 'http://[::]/', 'http://[::ffff:127.0.0.1]/', 'http://[::ffff:7f00:1]/', 'http://[64:ff9b::7f00:1]/', 'http://[64:ff9b:1::a00:1]/',
    'http://[fc00::1]/', 'http://[fd12:3456::1]/', 'http://[fe80::1]/', 'http://[fec0::1]/', 'http://[ff02::1]/', 'http://[::127.0.0.1]/']) {
    assert.match(checkLookUrl(u).error || '', /Only public pages/, u);
  }
  assert.equal(checkLookUrl('http://172.32.0.1/').error, undefined, '172.32 is public');
  assert.equal(checkLookUrl('http://8.8.8.8/').error, undefined);
  assert.equal(isPrivateAddr('192.168.0.1', 4), true);
  assert.equal(isPrivateAddr('::ffff:10.0.0.1', 6), true, 'the dotted form DNS can answer with');
  assert.equal(isPrivateAddr('2606:4700:4700::1111', 6), false);
  assert.equal(isPrivateAddr('300.1.1.1', 4), true, 'a malformed address is never taken for public');
});

await ok('never y3kode\'s own ports, under any name; nor a port the caller names', () => {
  assert.deepEqual(ENGINE_PORTS, PORTS, 'the ports the companion\'s door may listen on');
  for (const p of PORTS) assert.match(checkLookUrl(`https://example.com:${p}/approve`).error || '', /y3kode's own/, String(p));
  assert.match(checkLookUrl('https://example.com:51234/', { refusePorts: [51234] }).error || '', /y3kode's own/);
  assert.equal(checkLookUrl('https://example.com:51234/').error, undefined);
});

console.log('\nthe person\'s own browser:');

// a stand-in for child_process.spawn: records what it was asked to run, and exits as told
const fakeSpawn = (log, { code = 0, after = 5, throws = null } = {}) => (cmd, args, opts) => {
  if (throws) throw new Error(throws);
  log.push({ cmd, args, opts });
  const c = new EventEmitter();
  c.unref = () => { c.unrefd = true; };
  if (code !== 'never') setTimeout(() => c.emit('exit', code), after);
  return c;
};

await ok('each system\'s own opener, started without a shell, in a group of its own, and never waited on', async () => {
  assert.deepEqual(openCommand('darwin'), ['/usr/bin/open', ['-u']]);
  assert.deepEqual(openCommand('linux'), ['xdg-open', []]);
  assert.deepEqual(openCommand('win32'), ['rundll32', ['url.dll,FileProtocolHandler']], 'never cmd /c start, which reads & | ^ in an address');
  const log = [];
  assert.deepEqual(await openerFor('darwin', { spawnFn: fakeSpawn(log) })('https://www.instagram.com/?a=1&b=2'), { ok: true });
  assert.deepEqual(log[0].args, ['-u', 'https://www.instagram.com/?a=1&b=2'], 'the address is one argument, as it is');
  assert.equal(log[0].opts.shell, false);
  assert.equal(log[0].opts.detached, true);
  assert.equal(log[0].opts.stdio, 'ignore');
  await openerFor('win32', { spawnFn: fakeSpawn(log) })('https://example.com/');
  assert.deepEqual([log[1].cmd, ...log[1].args], ['rundll32', 'url.dll,FileProtocolHandler', 'https://example.com/']);
  assert.equal(log[1].opts.detached, false);
});

await ok('an opener that fails says so; one that keeps running is taken as opened', async () => {
  const no = await openerFor('linux', { spawnFn: fakeSpawn([], { code: 3 }) })('https://example.com/');
  assert.equal(no.ok, false);
  assert.match(no.error, /xdg-open ended with 3/);
  assert.match((await openerFor('linux', { spawnFn: fakeSpawn([], { throws: 'spawn xdg-open ENOENT' }) })('https://example.com/')).error, /ENOENT/);
  assert.deepEqual(await openerFor('linux', { spawnFn: fakeSpawn([], { code: 'never' }), exitWaitMs: 30 })('https://example.com/'), { ok: true });
});

await ok('checked first, three in ten seconds at most, the host alone in the audit, and said in passing', async () => {
  const opened = [], audits = [], events = [];
  let t = 1000;
  const b = createBrowserOpen({ open: async (u) => { opened.push(u); return { ok: true }; }, refusePorts: () => [50000], now: () => t, audit: { write: (k, d) => audits.push({ k, ...d }) }, emit: (e) => events.push(e) });
  assert.equal((await b.open('http://127.0.0.1:47821/approve')).code, 'refused');
  assert.equal((await b.open('https://example.com:50000/')).code, 'refused', 'the door\'s own port');
  assert.equal(opened.length, 0, 'nothing refused reaches the opener');
  for (let i = 0; i < OPEN_MAX; i++) assert.deepEqual(await b.open(`https://www.instagram.com/p/${i}?token=secret`), { ok: true, host: 'www.instagram.com' });
  const many = await b.open('https://www.tiktok.com/');
  assert.equal(many.code, 'too-many');
  assert.match(many.error, /At most 3 pages in 10 seconds/);
  t += OPEN_WINDOW_MS;
  assert.equal((await b.open('https://www.tiktok.com/')).ok, true, 'the window passes');
  assert.deepEqual(audits.map((a) => a.host), ['www.instagram.com', 'www.instagram.com', 'www.instagram.com', 'www.tiktok.com']);
  assert.ok(!JSON.stringify(audits).includes('secret') && !JSON.stringify(audits).includes('/p/'), 'never the path or the query');
  assert.deepEqual(events.at(-1), { type: 'browser.opened', host: 'www.tiktok.com' });
  const failing = createBrowserOpen({ open: async () => ({ ok: false, error: 'no browser' }) });
  assert.deepEqual(await failing.open('https://example.com/'), { ok: false, code: 'failed', error: 'no browser' });
});

console.log(`\n${passed} checks passed.`);
