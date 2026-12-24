#!/usr/bin/env node
// NEVER A CUT FRAME, MEASURED. Every mote's place is read back from the GPU on every frame while forms are asked for
// faster than they can arrive, and the check fails if any mote's step CHANGES by more than a bound from one frame to
// the next. A big step is only a fast mote; a cut is a big change of step (it is one to two radii). Needs a real GPU:
//
//   node scripts/continuity-check.mjs [--shots <dir>] [--engine webkit]
//
// A throwaway server and browser, both of which die with this script. Playwright-core is found through PW_CORE (a
// folder with it installed) or this machine's scratch copy.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const EVERY_MS = 700;
const BOUND = 0.06;                 // radii, per frame, per frame
const FROM_PENDULUM = 0.2;          // twenty-four thousand pendulums are themselves moving fast when they are let go
const ASK = ['heart', 'ring', 'knot', 'butterfly 7 3', '', 'cube', 'helix 5 4', 'scatter', 'heart', 'super 7 1 5 twist 4', 'super 7 1 5 twist 9', 'sphere scatter 9', '', 'moon', 'nautilus', 'pendulum 3', 'heart', '', '<<make: ball 0 1 0 3 1.5 1.2 brown | cone 2 1 0 4 4 0 1 .6 gold | cone 2 0 0 2 -4 0 .5 .3 mirror swing 4 5>>', 'heart', '<<make: word "hello" 0 0 0 3 pink>>', '<<make: ring 0 0 0 5 .5 blue>>', ''];

const tmp = mkdtempSync(join(tmpdir(), 'y3k-continuity-')); mkdirSync(join(tmp, 'data'));
const port = await new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const env = { ...process.env, DATA_DIR: join(tmp, 'data'), PORT: String(port), ANTHROPIC_API_KEY: '', RENDER: '' }; delete env.FOUNDER_PASSWORD;
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env, stdio: 'ignore' });
let browser = null;
process.on('exit', () => { try { server.kill('SIGKILL'); } catch {} rmSync(tmp, { recursive: true, force: true }); });
const dog = setTimeout(async () => { console.error('took too long'); await browser?.close().catch(() => {}); process.exit(3); }, 120000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) break; } catch {} await sleep(250); }
  const pw = createRequire(join(process.env.PW_CORE || join(homedir(), 'y3k-code/.scratch/pw-core'), 'x.js'))('playwright-core');
  // --engine webkit is what Safari and every iPhone browser run; Chromium when nothing is said
  const engine = process.argv.includes('--engine') ? process.argv[process.argv.indexOf('--engine') + 1] : 'chromium';
  const cache = join(homedir(), 'Library/Caches/ms-playwright'), hit = readdirSync(cache).filter((d) => new RegExp('^' + engine + '-\\d').test(d)).sort().at(-1);
  if (!hit) throw new Error('no ' + engine + ' here');
  const at = { chromium: 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', webkit: 'pw_run.sh' }[engine];
  browser = await pw[engine].launch({ executablePath: join(cache, hit, at),
    args: engine === 'chromium' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : [] });
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 } })).newPage();
  page.on('pageerror', (e) => { bad++; console.log('✗ the page broke: ' + e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('✗ ' + m.text().slice(0, 600)); } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await page.locator('#login-skip').click({ timeout: 20000 });
  await page.waitForFunction(() => window.Y3K?.body?.motes?.(), null, { timeout: 20000 });
  await sleep(1500);
  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    for (const [a, b] of [['heart', 'ring'], ['butterfly 7 3', 'knot'], ['helix 5 4', '']]) {
      const ask = (w) => page.evaluate(async (w) => { const { parseShape } = await import('/src/tags.mjs'); window.Y3K.body.setShape(w ? parseShape(`<<shape: ${w}>>`) : null); }, w);
      await ask(a); await sleep(2500); await ask(b);
      for (let i = 0; i < 8; i++) { await page.screenshot({ path: join(SHOTS, `${a.split(' ')[0]}-${b || 'home'}-${i}.png`), clip: { x: 350, y: 80, width: 500, height: 560 } }); await sleep(60); }
    }
  }
  const rows = await page.evaluate(async ({ ASK, EVERY_MS }) => {
    const { parseShape } = await import('/src/tags.mjs'), B = window.Y3K.body, out = [];
    let prev = null, last = null, row = null, next = 0; const t0 = performance.now();
    while (performance.now() - t0 < ASK.length * EVERY_MS + 1500) {
      await new Promise((r) => requestAnimationFrame(r));
      if (next < ASK.length && performance.now() - t0 > next * EVERY_MS) {
        B.setShape(ASK[next] ? parseShape(ASK[next][0] === '<' ? ASK[next] : `<<shape: ${ASK[next]}>>`) : null);
        out.push(row = { to: ASK[next] || 'home', from: next ? ASK[next - 1] || 'home' : 'home', step: 0, kick: 0, lost: 0 }); next++;
      }
      const m = B.motes(), n = 24000, d = new Float32Array(n * 3);
      if (prev && row) for (let i = 0; i < n; i++) {
        const x = m[i * 4] - prev[i * 4], y = m[i * 4 + 1] - prev[i * 4 + 1], z = m[i * 4 + 2] - prev[i * 4 + 2], s = Math.hypot(x, y, z);
        d[i * 3] = x; d[i * 3 + 1] = y; d[i * 3 + 2] = z;
        if (!(s >= 0)) row.lost++; row.step = Math.max(row.step, s);
        if (last) row.kick = Math.max(row.kick, Math.hypot(x - last[i * 3], y - last[i * 3 + 1], z - last[i * 3 + 2]));
      }
      last = prev ? d : null; prev = m;
    }
    return out;
  }, { ASK, EVERY_MS });
  for (const r of rows) {
    const bound = /^pendulum/.test(r.from) || /^pendulum/.test(r.to) ? FROM_PENDULUM : BOUND, fine = r.kick < bound && !r.lost;
    if (!fine) bad++;
    console.log(`${fine ? '✓' : '✗'} ${r.from} to ${r.to}: the largest step ${r.step.toFixed(3)}, the largest change of step ${r.kick.toFixed(3)}${r.lost ? `, ${r.lost} motes lost` : ''}`);
  }
} catch (e) { bad++; console.log('✗ ' + (e.message || e)); } finally { clearTimeout(dog); await browser?.close().catch(() => {}); }
console.log(bad ? `\n${bad} wrong.` : '\nno frame is cut.');
process.exit(bad ? 1 : 0);
