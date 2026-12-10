// PLAYWRIGHT FOR THE SMOKES, ONE WAY (2026-12-10). Each smoke had its own loader,
// and most knew only a local or global `playwright`; on a Mac with neither they
// all stopped at the import. In order: a local playwright, a global one, then a
// playwright-core in the folder PW_CORE names, with the headless Chromium already
// in this computer's cache (a core newer than the cache asks for a build that is
// not there, so it is handed the path). Set one up with:
//   mkdir /tmp/pw-probe && cd /tmp/pw-probe && npm i playwright-core
//   PW_CORE=/tmp/pw-probe node scripts/<name>-smoke.mjs
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* not local */ }
  try {
    const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return await import(pathToFileURL(join(g, 'playwright', 'index.mjs')).href);
  } catch { /* not global */ }
  if (!process.env.PW_CORE) throw new Error('no playwright: npm i -g playwright, or PW_CORE=<a folder holding playwright-core>');
  const pw = createRequire(join(process.env.PW_CORE, 'x.js'))('playwright-core');
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const hit = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
  const exe = hit && join(cache, hit, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
  if (exe && existsSync(exe)) { const launch = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = (o = {}) => launch({ executablePath: exe, ...o }); }
  return pw;
}
