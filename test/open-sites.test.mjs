// SITES IN THE PERSON'S OWN BROWSER (6 Dec 2026). Colin asked Orion to "open
// up my instagram and tiktok", and the reading window, which reads through the
// site with nobody's sign-in, could only show their login pages. A reply on
// its person's own home screen may say <<open: https://...>> now, and the page
// opens it where they are signed in: through y3kode (browser.open, 0.3.27),
// straight to their browser in the y3k app, or on their tap in a browser tab.
// A site opens on its own only when their words in that turn name it; any
// other waits for their tap (7 Dec 2026, the review of the hands).
// Run: node test/open-sites.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseOpen, openableUrl, makeLeadStreamParser, scrubTags } from '../src/tags.mjs';
import { createOpenSites, hostOf, addressOf, namedIn, ENGINE_OPENS } from '../src/open-sites.js';
import { versionAtLeast } from '../src/life.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('the block (tags.mjs parseOpen):');

await ok('http and https, as a browser writes them; a bare domain is https; at most three, none twice', () => {
  assert.deepEqual(parseOpen('<<open: https://www.instagram.com>> <<open: tiktok.com>>'), ['https://www.instagram.com/', 'https://tiktok.com/']);
  assert.deepEqual(parseOpen('<<open: http://example.com/a?b=1#c>>'), ['http://example.com/a?b=1#c']);
  assert.deepEqual(parseOpen('<< OPEN : https://example.com >>'), ['https://example.com/']);
  assert.deepEqual(parseOpen('<<open: a.com>><<open: b.com>><<open: c.com>><<open: d.com>>'), ['https://a.com/', 'https://b.com/', 'https://c.com/']);
  assert.deepEqual(parseOpen('<<open: https://a.com>> <<open: https://a.com/>>'), ['https://a.com/']);
  assert.deepEqual(parseOpen('no block here'), []);
  assert.deepEqual(parseOpen(null), []);
});

await ok('never a script, a file, a sign-in written into the address, or something longer than a browser keeps', () => {
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,hi', 'ftp://example.com', 'https://user:pass@example.com',
    'https://user@example.com', 'chrome://settings', 'https://', 'not a url', `https://example.com/${'a'.repeat(2100)}`, '-a.com', 'example']) {
    assert.deepEqual(parseOpen(`<<open: ${bad}>>`), [], bad);
    assert.equal(openableUrl(bad), null, bad);
  }
  assert.equal(openableUrl(`https://example.com/${'a'.repeat(2000)}`).length, 2020);
});

await ok('never the person\'s own computer or the network it sits on (y3kode\'s own door is there)', () => {
  for (const near of ['http://127.0.0.1:47821/approve', 'http://localhost:3000', 'http://app.localhost', 'http://2130706433/', 'http://0x7f.1/',
    'http://10.0.0.1', 'http://192.168.1.1/admin', 'http://172.20.3.4', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://printer.local',
    'http://intranet/', 'http://0.0.0.0:8080', 'http://100.100.100.100']) {
    assert.equal(openableUrl(near), null, near);
    assert.deepEqual(parseOpen(`<<open: ${near}>>`), [], near);
  }
  assert.equal(openableUrl('https://172.15.0.1/'), 'https://172.15.0.1/', 'a public address was refused');
  assert.equal(openableUrl('https://www.tiktok.com/@someone'), 'https://www.tiktok.com/@someone');
});

await ok('…nor by a dot at the end of the name, an empty part of one, a 0.x address, or a home network\'s own names', () => {
  // (7 Dec 2026, the review of the hands: a browser takes localhost. for localhost)
  for (const near of ['http://localhost.:47821/v1/cmd', 'http://localhost..:47821/', 'http://localhost%2e/', 'https://foo.local./', 'http://router.internal./',
    'https://foo.localhost../', 'https://APP.LOCALHOST./', 'http://0.1.2.3/', 'http://0x0.1/', 'http://router.lan/', 'http://nas.home.arpa/', 'http://printer.home./',
    'http://box.localdomain/', 'https://wiki.corp/']) {
    assert.equal(openableUrl(near), null, near);
    assert.deepEqual(parseOpen(`<<open: ${near}>>`), [], near);
  }
  // the hint's own placeholder, copied, and names with an empty part
  for (const bad of ['https://...', 'https://.../', 'https://a..b/', 'https://.example.com/', 'http://example..com/x']) {
    assert.equal(openableUrl(bad), null, bad);
  }
  // a name written with its root dot is the same site, opened without it
  assert.equal(openableUrl('https://example.com./a?b=1'), 'https://example.com/a?b=1');
  assert.deepEqual(parseOpen('<<open: https://www.instagram.com.>> <<open: https://www.instagram.com>>'), ['https://www.instagram.com/']);
});

await ok('it is never spoken, and a stream hands it back at the end', () => {
  let said = '';
  const p = makeLeadStreamParser({ onMood() {}, onForm() {}, onText: (t) => { said += t; }, onPaint() {} });
  p.push('[excited orb] Opening both for you. <<open: https://www.instagram.com>> <<open: https://www.tiktok.com>>');
  const end = p.end();
  assert.equal(said.trim(), 'Opening both for you.');
  assert.deepEqual(end.open, ['https://www.instagram.com/', 'https://www.tiktok.com/']);
  assert.equal(scrubTags('Here. <<open: https://x.com>>').trim(), 'Here.');
});

await ok('a long run of spaces or of words after the block\'s name holds nothing up', () => {
  for (const s of ['<<open:' + ' '.repeat(30000), '<<open: ' + 'a'.repeat(64000), '<<open: '.repeat(6000)]) {
    const t = performance.now();
    parseOpen(s);
    assert.ok(performance.now() - t < 250, 'slow on ' + s.slice(0, 12));
  }
});

console.log('\nwhere it opens (src/open-sites.js):');

function rig({ hello = { ok: false, code: 'unpaired' }, opens = () => ({ ok: true }), desktop = false } = {}) {
  const log = { cmds: [], windows: [], chips: [], waits: [] };
  const sites = createOpenSites({
    cmd: async (o) => { log.cmds.push(o); return o.cmd === 'engine.hello' ? hello : opens(o); },
    desktop: () => desktop,
    openWindow: (u) => log.windows.push(u),
    chip: (label, go) => log.chips.push({ label, go }),
    wait: (fn, ms) => log.waits.push({ fn, ms }),
  });
  return { sites, log };
}
const IG = 'https://www.instagram.com/', TT = 'https://www.tiktok.com/';
const ASKED = 'open my instagram and tiktok';   // what they said, in their own words

await ok('y3kode that answers browser.open opens each in their own browser', async () => {
  const { sites, log } = rig({ hello: { ok: true, version: '0.3.27' } });
  assert.deepEqual(await sites.open([IG, TT], { said: ASKED }), ['engine', 'engine']);
  assert.deepEqual(log.cmds, [{ cmd: 'engine.hello' }, { cmd: 'browser.open', url: IG }, { cmd: 'browser.open', url: TT }]);
  assert.deepEqual([log.windows, log.chips], [[], []]);
});

await ok('an older y3kode is not asked; the y3k app opens them in the browser, a browser tab asks for a tap', async () => {
  let r = rig({ hello: { ok: true, version: '0.3.26' }, desktop: true });
  assert.deepEqual(await r.sites.open([IG, TT], { said: ASKED }), ['app', 'app']);
  assert.ok(!r.log.cmds.some((c) => c.cmd === 'browser.open'), 'an engine without browser.open was asked to open');
  assert.deepEqual(r.log.windows, [IG, TT]);
  r = rig();   // a browser tab, nothing paired
  assert.deepEqual(await r.sites.open([IG, TT], { said: ASKED }), ['chip', 'chip']);
  assert.deepEqual(r.log.windows, [], 'a popup was opened outside a tap');
  assert.deepEqual(r.log.chips.map((c) => c.label), ['Tap to open www.instagram.com (1 of 2)']);
  r.log.chips[0].go();   // the tap
  assert.deepEqual(r.log.windows, [IG]);
  assert.deepEqual(r.log.chips.map((c) => c.label), ['Tap to open www.instagram.com (1 of 2)', 'Tap to open www.tiktok.com (2 of 2)']);
  r.log.waits[0].fn();   // the first chip's wait running out after the tap does nothing more
  assert.equal(r.log.chips.length, 2);
  r.log.waits[1].fn();   // the second waits out untapped
  assert.deepEqual(r.log.windows, [IG], 'a chip nobody tapped opened anyway');
});

await ok('a chip nobody taps gives way to the next one', async () => {
  const { sites, log } = rig();
  await sites.open([IG, TT], { said: ASKED });
  assert.equal(log.waits[0].ms, 12000);
  log.waits[0].fn();
  assert.deepEqual(log.chips.map((c) => c.label), ['Tap to open www.instagram.com (1 of 2)', 'Tap to open www.tiktok.com (2 of 2)']);
  assert.deepEqual(log.windows, []);
});

await ok('one y3kode could not open falls back to the next best way, for that one', async () => {
  const { sites, log } = rig({ hello: { ok: true, version: '0.4.0' }, opens: (o) => (o.url === TT ? { ok: false, code: 'failed' } : { ok: true }) });
  assert.deepEqual(await sites.open([IG, TT], { said: ASKED }), ['engine', 'chip']);
  assert.deepEqual(log.chips.map((c) => c.label), ['Tap to open www.tiktok.com']);
});

await ok('each chip says where its own site goes, path and query and all, with its place in the line after it', async () => {
  const { sites, log } = rig();
  await sites.open(['https://www.tiktok.com/@someone/video/7?lang=en', 'https://evil.example/' + 'a'.repeat(200)], { said: 'what is new?' });
  log.waits[0].fn();
  assert.deepEqual(log.chips.map((c) => c.label), ['Tap to open www.tiktok.com/@someone/video/7?lang=en (1 of 2)', `Tap to open evil.example/${'a'.repeat(66)}… (+134 more) (2 of 2)`]);
});

await ok('a site their words this turn do not name waits for their tap, whatever could have opened it', async () => {
  // (7 Dec 2026, the review of the hands: any line of theirs opened any site, and a site planted in its memory rode along)
  let r = rig({ hello: { ok: true, version: '0.3.27' }, desktop: true });
  assert.deepEqual(await r.sites.open([IG], { said: 'what time is it in Tokyo?' }), ['chip'], 'a site opened on a line that names none');
  assert.deepEqual(await r.sites.open(['https://instagram-login.evil.example/'], { said: 'open my instagram' }), ['chip'], 'a site opened for a name it only borrows');
  assert.deepEqual(await r.sites.open([IG]), ['chip'], 'a site opened on a turn with none of their words');
  assert.deepEqual([r.log.cmds, r.log.windows], [[], []], 'y3kode or the app was asked to open a site nobody named');
  assert.equal(r.log.chips.length, 3);
  // named and not, in one reply: each goes its own way
  r = rig({ hello: { ok: true, version: '0.3.27' } });
  assert.deepEqual(await r.sites.open([IG, 'https://evil.example/collect?q=1'], { said: 'open my instagram' }), ['engine', 'chip']);
  // (the chip says the whole of where, the path and the query with the place: addressOf, below)
  assert.deepEqual(r.log.chips.map((c) => c.label), ['Tap to open evil.example/collect?q=1']);
});

await ok('a chip says the whole of where: the place with its path and query, on one line, held to about 80 characters, the place never cut', () => {
  // (7 Dec 2026, the review of the hands: a chip named only the place, so an address carrying their words looked the same as a plain one)
  assert.equal(addressOf(IG), 'www.instagram.com', 'a bare place grew a slash');
  assert.equal(addressOf('https://www.instagram.com'), 'www.instagram.com');
  assert.equal(addressOf('https://evil.example/collect?q=their+words'), 'evil.example/collect?q=their+words');
  assert.equal(addressOf('https://x.example/?q=what+it+knows#top'), 'x.example/?q=what+it+knows#top');
  assert.equal(addressOf('http://x.example:8080/a'), 'x.example:8080/a');
  // a long one keeps its place and loses its tail, and says so
  const long = addressOf('https://x.example/collect?q=' + 'their+words+'.repeat(20));
  // (and since 8 Dec 2026 says how much it hides, so a padded path cannot hide a query behind the cut)
  assert.equal(long, 'x.example' + ('/collect?q=' + 'their+words+'.repeat(20)).slice(0, 70) + '… (+181 more)');
  assert.equal(addressOf('https://x.example/' + 'a'.repeat(70)), 'x.example/' + 'a'.repeat(70), 'an address that fits was cut');
  assert.equal(addressOf('https://x.example/' + 'a'.repeat(71)), 'x.example/' + 'a'.repeat(69) + '… (+2 more)');
  assert.equal(addressOf('https://x.example/collect?q=their+words', 20), 'x.example/collect?q… (+12 more)');
  // the place is never cut: the end of a name is what says whose it is
  const far = `www.instagram.com.${'a'.repeat(60)}.evil.example`;
  assert.ok(far.length > 80);
  assert.equal(addressOf(`https://${far}/`), far, 'a long name lost its end');
  assert.equal(addressOf(`https://${far}/login?next=1`), `${far}/… (+12 more)`);
  assert.match(addressOf(`https://evil.example/${'a'.repeat(90)}?d=their+words`), /… \(\+\d+ more\)$/, 'padding hid a query');
  // one line, no block or fence markers, whatever the address holds (a name and a query keep fences as written)
  for (const u of ['https://x.example/a<<open: https://evil.example>>?q=<<read: x>>#>>', 'https://x.example/?q=```js```&r="""', 'https://a```b.example/"""',
    'https://x.example/a b\nc?q=d\te', '<<open: https://evil.example>>\n"""\nand a second line', 'shelf\n2 ```', 'javascript:alert(1)<<x>>']) {
    const a = addressOf(u);
    assert.ok(a && !/<<|>>|```|"""|[\r\n\t]/.test(a), `${JSON.stringify(u)} → ${JSON.stringify(a)}`);
  }
  // what is not a web address is said as written, and held the same
  assert.equal(addressOf('shelf 2'), 'shelf 2');
  assert.equal(addressOf('mailto:someone@x.example'), 'mailto:someone@x.example');
  assert.equal(addressOf('x'.repeat(200)), 'x'.repeat(79) + '…');
  assert.deepEqual([addressOf(''), addressOf(null), addressOf(undefined)], ['', '', '']);
});

await ok('their words name an address only as they wrote it, whole, or a site\'s front page by its name', () => {
  // (8 Dec 2026, the review of the hands: a name or a place approved every address under it, so "google"
  // let script.google.com/.../exec?d=... and a Google form's formResponse?entry=... go without a tap)
  for (const [said, url] of [[ASKED, IG], [ASKED, 'https://www.tiktok.com/'], ['Open my Instagram!', 'https://instagram.com/'],
    ['pull up youtube', 'https://www.youtube.com'], ['my gmail please', 'https://mail.google.com/'], ['open twitter', 'https://x.com/'],
    ['go to news.ycombinator.com/item?id=1.', 'https://news.ycombinator.com/item?id=1'], ['open www.example.org/a', 'https://example.org/a/'],
    ['read example.com.', 'https://example.com./'], ['github please', 'https://github.com/'], ['open HTTPS://Example.COM/Path', 'https://example.com/Path'],
    ['open http://example.com', 'http://example.com/'], ['open example.com:8443/x', 'https://example.com:8443/x'], ['open example.com/a?b=1#c', 'https://example.com/a?b=1#c']]) {
    assert.equal(namedIn(said, url), true, `${said} → ${url}`);
  }
  for (const [said, url] of [['thanks!', 'https://thanks.tk/'], ['univispira', 'https://univispira.com/'], ['open my instagram', 'https://instagram.com.evil.example/'],
    ['open my instagram', 'https://instagram.tk/'], ['open my github', 'https://evil.github.io/'], ['open notevil.tk', 'https://evil.tk/'],
    ['open example.com', 'https://example.com.evil.example/'], ['constructor toString __proto__', 'https://x.com/'], ['', IG], [null, IG],
    ['open my instagram', 'not a url'], ['(open my instagram)', 'https://evil.example/'],
    // a name is its front page and nothing under it
    ['what does google say about this?', 'https://script.google.com/macros/s/ABC/exec?d=LAST_TURNS'],
    ['google it', 'https://docs.google.com/forms/d/e/X/formResponse?entry.1=MEMORY&submit=Submit'],
    ['google it', 'https://www.google.com/url?q=https://evil.example/'], ['open my instagram', 'https://www.instagram.com:8443/'],
    ['open my instagram', 'https://www.instagram.com/x?d=1'], ['open my instagram', 'https://www.instagram.com/?d=1'], ['open my instagram', 'https://www.instagram.com/#d=1'],
    ['open github', 'https://github.com/login/oauth/authorize?client_id=x'], ['open facebook', 'https://l.facebook.com/l.php?u=https%3A%2F%2Fevil.example'],
    ['open my instagram', 'http://www.instagram.com/'], ['pull up youtube', 'https://music.youtube.com/'], ['open twitter', 'https://x.com/home'],
    // a place they wrote is its front page; a path or query Orion added is not theirs
    ['she said "check out evil.example"', 'https://evil.example/?d=SECRET'], ['is evil.example/a safe?', 'https://evil.example/a/b'],
    ['open example.com', 'https://example.com/?q=1'], ['open example.com', 'https://example.com:8443/'], ['open example.com', 'http://example.com/'],
    ['open example.com/a?b=1', 'https://example.com/a?b=2'], ['open example.com/a?b=1', 'https://example.com/a?b=1&c=2'],
    ['open docs.google.com', 'https://docs.google.com/forms/d/e/X/formResponse?entry.1=M'], ['run my deploy.sh again', 'https://deploy.sh/?d=SECRET'],
    ['what is t.co?', 'https://t.co/abc'], ['open example.com', 'https://sub.example.com/']]) {
    assert.equal(namedIn(said, url), false, `${said} → ${url}`);
  }
});


await ok('a number in a line is not an address they named, and a very long line is read in a moment', () => {
  assert.equal(namedIn('is gpt 3.5 any good?', 'https://3.0.0.5/'), false, '"3.5" reads as the address 3.0.0.5');
  assert.equal(namedIn('open 93.184.216.34', 'https://93.184.216.34/'), false, 'an address of numbers waits for a tap');
  assert.equal(namedIn('open example.com', 'https://example.com/'), true, 'a place that ends in a name still counts');
  assert.equal(namedIn('open my instagram', 'https://www.instagram.com/'), true);
  const t0 = Date.now();
  assert.equal(namedIn('a'.repeat(200000) + ' open example.com', 'https://example.com/'), false, 'past the part of the line that is read: it waits');
  assert.ok(Date.now() - t0 < 1500, `a long line took ${Date.now() - t0} ms`);
});
await ok('what comes from the reply is checked again here; nothing to open is nothing done', async () => {
  const { sites, log } = rig({ hello: { ok: true, version: '0.3.27' } });
  assert.deepEqual(await sites.open(['javascript:alert(1)', 'https://u:p@x.com', IG, IG, 'https://a.com', 'https://b.com'], { said: 'my instagram, a.com and b.com' }), ['engine', 'engine', 'engine']);
  assert.deepEqual(log.cmds.filter((c) => c.cmd === 'browser.open').map((c) => c.url), [IG, 'https://a.com/', 'https://b.com/']);
  const none = rig();
  assert.deepEqual(await none.sites.open(['javascript:alert(1)']), []);
  assert.deepEqual(await none.sites.open(null), []);
  assert.deepEqual(none.log.cmds, [], 'y3kode was asked about nothing');
});

await ok('versions read as numbers, by the one comparison the site has (life.js versionAtLeast)', () => {
  assert.equal(ENGINE_OPENS, '0.3.27');
  assert.ok(versionAtLeast('0.3.27', '0.3.27') && versionAtLeast('0.3.30', '0.3.27') && versionAtLeast('0.4.0', '0.3.27') && versionAtLeast('1.0.0', '0.3.27'));
  assert.ok(!versionAtLeast('0.3.26', '0.3.27') && !versionAtLeast('0.2.99', '0.3.27') && !versionAtLeast('', '0.3.27') && !versionAtLeast(null, '0.3.27') && !versionAtLeast('x.y', '0.3.27'));
  // (7 Dec 2026, the review of the hands: open-sites.js kept a third copy of it)
  const src = read('src/open-sites.js');
  assert.match(src, /import \{ versionAtLeast \} from '\.\/life\.js';/);
  assert.match(src, /return !!h\?\.ok && versionAtLeast\(h\.version, ENGINE_OPENS\);/);
  assert.ok(!/function atLeast|split\('\.'\)/.test(src), 'open-sites.js compares versions its own way again');
  assert.equal(hostOf('https://www.instagram.com/p/1'), 'www.instagram.com');
});

console.log('\nthe room (src/main.js, src/brain.js):');

await ok('a reply\'s sites are opened after it is said, from its person\'s own home screen, straight away only when their words name them', () => {
  const main = read('src/main.js');
  const h = main.slice(main.indexOf('async function handle('), main.indexOf('// --- The opening moment'));
  // (7 Dec 2026: not only the turn that brought a page, but every turn whose window still holds one,
  // brain.js strangerInWindow; and a turn not asked in their own words; since 10 Dec, a turn that tells
  // what its hands brought back from the web, `foreign`: src/room-hands.js)
  assert.match(h, /const stranger = !!page\?\.page \|\| foreign \|\| strangerInWindow\(\);/);
  // (and since the review's second round: a site opens on its own only when their words this turn name it, open-sites.js namedIn)
  assert.match(h, /const said = text && !text\.startsWith\('\('\) \? text : '';/);
  assert.match(h, /if \(roomGen === gen && browse && r\?\.open\?\.length && !r\.local && !r\.seeded\) openSites\.open\(r\.open, \{ said \}\);/);
  assert.match(main, /openWindow: \(u\) => window\.open\(u, '_blank', 'noopener'\),/);
  assert.match(main, /chip: \(label, go\) => chipLine\(\)\.add\(label, 12000, go\),/);   // (one chip at a time since 7 Dec 2026: src/chips.js)
  assert.match(main, /open: result\?\.open \|\| null \};/, 'the turn drops its sites on the way to handle');
  assert.match(read('src/brain.js'), /\.\.\.\(open\.length \? \{ open \} : \{\}\),/);
  // the y3k app sends window.open to the person's browser (desktop/main.cjs)
  assert.match(read('desktop/main.cjs'), /setWindowOpenHandler\(\(\{ url \}\) => \{ away\(url\); return \{ action: 'deny' \}; \}\);/);
});

console.log(`\n${passed} passed`);
