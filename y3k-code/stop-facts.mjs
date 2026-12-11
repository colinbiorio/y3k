// WHAT THE STOP KNOWS OF THE DISK (11 Dec 2026; CODE.md line 10). The judge (stop.mjs) is pure: it asks these
// questions of a folder and reads "don't know" (null) the careful way. Here they are answered from git and the disk,
// each in a few milliseconds, never throwing, never waiting past TIMEOUT_MS.
//   tracked(p)   git holds this file exactly as it is (tracked, and no change against HEAD)
//   exists(p)    something is there (a link counts, followed or not)
//   ignored(p)   git ignores it (a build's output); false when it does not
//   treeDirty()  the tracked files have changes git does not hold yet
//   deploys(ref) pushing to this branch (null: the one checked out) would deploy: it is the default branch and the
//                folder carries a deployer's settings that build from a push (render.yaml, vercel.json, netlify.toml,
//                fly.toml, a workflow run on push). A guess on the side of asking: a wrong "deploys" only changes
//                the card's words (both are asked).

import { execFileSync } from 'node:child_process';
import { lstatSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, isAbsolute, sep } from 'node:path';

const TIMEOUT_MS = 3000;

export function createGitFacts(folder, { git = 'git' } = {}) {
  const run = (args) => {
    try { return { code: 0, out: execFileSync(git, ['-C', folder, ...args], { encoding: 'utf8', timeout: TIMEOUT_MS, stdio: ['ignore', 'pipe', 'ignore'] }) }; }
    catch (e) { return { code: typeof e.status === 'number' ? e.status : -1, out: String(e.stdout || '') }; }
  };
  let repo = null;
  const inRepo = () => (repo ??= run(['rev-parse', '--is-inside-work-tree']).out.trim() === 'true');
  // a path as git takes it: relative to the folder, and only inside it
  const rel = (p) => { const r = relative(folder, isAbsolute(p) ? p : join(folder, p)); return !r || r.startsWith('..') || isAbsolute(r) ? null : r.split(sep).join('/'); };

  return {
    tracked(p) {
      if (!inRepo()) return null;
      const r = rel(p);
      if (r == null) return null;
      const listed = run(['ls-files', '--error-unmatch', '--', r]);
      if (listed.code === 1) return false;   // not tracked
      if (listed.code !== 0) return null;
      const same = run(['diff', '--quiet', 'HEAD', '--', r]);
      return same.code === 0 ? true : same.code === 1 ? false : null;
    },
    exists(p) { try { lstatSync(isAbsolute(p) ? p : join(folder, p)); return true; } catch (e) { return e.code === 'ENOENT' || e.code === 'ENOTDIR' ? false : null; } },
    ignored(p) {
      if (!inRepo()) return null;
      const r = rel(p);
      if (r == null) return null;
      const c = run(['check-ignore', '-q', '--', r]).code;
      return c === 0 ? true : c === 1 ? false : null;
    },
    treeDirty() {
      if (!inRepo()) return null;
      const s = run(['status', '--porcelain', '--untracked-files=no']);
      return s.code === 0 ? s.out.trim().length > 0 : null;
    },
    deploys(ref) {
      if (!inRepo()) return null;
      const branch = (ref && ref !== 'HEAD' ? ref : null) || run(['symbolic-ref', '--short', '-q', 'HEAD']).out.trim() || null;
      if (!branch) return null;
      const head = run(['symbolic-ref', '--short', '-q', 'refs/remotes/origin/HEAD']).out.trim().replace(/^origin\//, '');
      const defaults = new Set([head, 'main', 'master'].filter(Boolean));
      if (!defaults.has(branch)) return false;
      const has = (f) => existsSync(join(folder, f));
      if (has('vercel.json') || has('netlify.toml') || has('fly.toml')) return true;
      if (has('render.yaml')) { try { return !/autoDeploy:\s*false/.test(readFileSync(join(folder, 'render.yaml'), 'utf8')); } catch { return true; } }
      try {
        const wf = join(folder, '.github', 'workflows');
        for (const n of readdirSync(wf)) {
          const t = readFileSync(join(wf, n), 'utf8');
          if (/\bon:[\s\S]{0,200}\bpush\b/.test(t) && /\bdeploy|publish|release\b/i.test(t)) return true;
        }
      } catch {}
      return false;
    },
  };
}
