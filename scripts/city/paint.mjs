#!/usr/bin/env node
// paint.mjs — carries the city's walls from scripts/city/paint/ to the GPU: draws every sheet in a page (Chrome for Testing,
// through Playwright), writes its two pictures, and packs them into two texture arrays with basisu (brew install basis_universal).
//   node scripts/city/paint.mjs <folder for the pictures> [sheet …]    draws; with every sheet there, `--pack` packs them
// Needs a Mac's "Noto Sans Egyptian Hieroglyphs" (it is in the system) or the same font installed.
import { createServer } from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { join, extname, normalize } from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const ROOT = new URL('../../', import.meta.url).pathname, [out, ...rest] = process.argv.slice(2), pack = rest.includes('--pack'), only = rest.filter((a) => !a.startsWith('--'));
if (!out) { console.error('where to? node scripts/city/paint.mjs <folder> [sheet …] [--pack]'); process.exit(1); }
await mkdir(out, { recursive: true });
const NAMES = ['great', 'north', 'south', 'heads', 'gateSide', 'farSide', 'wall', 'strips', 'stone'], want = only.length ? only : pack ? [] : NAMES;
// PW: a file beside whose node_modules Playwright lives; CHROME: a Chrome to use instead of Playwright's own
const chrome = async () => { const need = createRequire(process.env.PW || join(ROOT, 'package.json')); let pw; try { pw = need('playwright'); } catch { pw = need('playwright-core'); } return pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); };
if (want.length) {
  const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
  const srv = createServer(async (q, r) => { const f = normalize(decodeURIComponent(q.url.split('?')[0])); if (f === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><title>paint</title>'); } try { r.setHeader('content-type', TYPE[extname(f)] || 'application/octet-stream'); r.end(await readFile(join(ROOT, f))); } catch { r.statusCode = 404; r.end(); } });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chrome(), t0 = Date.now();
  try {
    // two pages at once: each sheet is a second or three of one core and some 150 MB
    const queue = [...want]; await Promise.all([0, 1].map(async () => { const p = await b.newPage(); p.on('pageerror', (e) => console.error(String(e))); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
      for (let n; (n = queue.shift());) { const [c, h] = await p.evaluate(async (n) => { const { make } = await import('/scripts/city/paint/sheets.js'), r = await make(n); return [r.colour.toDataURL('image/png'), r.relief.toDataURL('image/png')]; }, n); await writeFile(join(out, n + '-c.png'), Buffer.from(c.split(',')[1], 'base64')); await writeFile(join(out, n + '-h.png'), Buffer.from(h.split(',')[1], 'base64')); console.log(n, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); } await p.close(); }));
  } finally { await b.close(); srv.close(); }
}
if (pack) {
  for (const n of NAMES) for (const k of 'ch') if (!existsSync(join(out, `${n}-${k}.png`))) { console.error('not drawn yet: ' + n); process.exit(1); }
  const to = join(ROOT, 'src/game/city/art'); await mkdir(to, { recursive: true });
  const run = (args) => new Promise((ok, no) => { const c = spawn('basisu', args, { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', (e) => (e ? no(new Error('basisu ' + e)) : ok())); });
  // each twice: as it was drawn, and at half the size for a phone (maps.js, lite)
  for (const [tail, small] of [['', []], ['-lite', ['-resample', '1024', '1024']]]) {
    await run(['-tex_array', '-etc1s', '-q', '200', '-comp_level', '1', '-srgb', '-mipmap', '-y_flip', ...small, '-ktx2', '-quiet', '-output_file', join(to, `colour${tail}.ktx2`), ...NAMES.map((n) => join(out, n + '-c.png'))]);
    await run(['-tex_array', '-etc1s', '-q', '160', '-comp_level', '1', '-linear', '-mip_linear', '-mipmap', '-y_flip', ...small, '-ktx2', '-quiet', '-output_file', join(to, `relief${tail}.ktx2`), ...NAMES.map((n) => join(out, n + '-h.png'))]);
  }
  // and the paint of all nine in small, three by three in one picture: what the walls wear until the others have come (maps.js
  // firstSheets). Bottom row first, as the others are
  const b = await chrome();
  try {
    const p = await b.newPage(), all = await Promise.all(NAMES.map((n) => readFile(join(out, n + '-c.png'))));
    const url = await p.evaluate(async ([pics, S]) => { const c = document.createElement('canvas'); c.width = c.height = 3 * S; const x = c.getContext('2d'); for (const [i, d] of pics.entries()) { const m = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob(), { resizeWidth: S, resizeHeight: S, resizeQuality: 'high' }); x.setTransform(1, 0, 0, -1, (i % 3) * S, (Math.floor(i / 3) + 1) * S); x.drawImage(m, 0, 0); } return c.toDataURL('image/webp', 0.5); }, [all.map((d) => d.toString('base64')), 256]);
    await writeFile(join(to, 'first.webp'), Buffer.from(url.split(',')[1], 'base64'));
  } finally { await b.close(); }
}
