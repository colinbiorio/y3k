// A WORD LEFT FOR ITS PERSON (24 Dec 2026). A presence has hours nobody watches (src/tend.js, its room left open;
// hours.mjs, no page open at all), and coming home after them was silent: whatever it had thought stayed in its journal.
// In such a moment it may leave one line with <<tell: ...>> (tags.mjs parseTell), and it is there when they are back.
//
// One line waits, the newest: this is not a letterbox, and nothing piles up for being away. Only its person is ever
// given it. It asks for no turn of thinking: the words were written then. A line nobody came for in a month is let go.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LINE_MAX = 280;
export const LASTS = 30 * 24 * 60 * 60 * 1000;
const clean = (s) => String(s ?? '').replace(/<<|>>|```|"""/g, ' ').replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim();

export function createLeft({ file = join(process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)), '.left.json'), now = Date.now } = {}) {
  let all = {};
  try { const v = JSON.parse(readFileSync(file, 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) all = v; } catch { /* none yet */ }
  const save = () => { try { writeFileSync(file + '.tmp', JSON.stringify(all), { mode: 0o600 }); renameSync(file + '.tmp', file); } catch (e) { console.error('[left] could not be kept:', e.message); } };
  const has = (pid) => Object.hasOwn(all, pid);
  return {
    // `foreign`: the moment that wrote it had read someone else's words (the page marks it so: src/brain.js noteSpoken)
    leave(pid, text, { foreign = false } = {}) {
      const line = [...clean(text)].slice(0, LINE_MAX).join('');
      if (!pid || !line) return null;
      all[pid] = { t: now(), text: line, ...(foreign ? { foreign: true } : {}) };
      save(); return all[pid];
    },
    waiting(pid) {
      if (has(pid) && now() - all[pid].t > LASTS) { delete all[pid]; save(); }
      return has(pid) ? { ...all[pid] } : null;
    },
    // it was shown: only the one they were given, so a newer one left meanwhile still waits
    heard(pid, t) { if (!has(pid) || all[pid].t !== t) return false; delete all[pid]; save(); return true; },
    forget(pids) { let any = false; for (const p of [].concat(pids || [])) if (has(p)) { delete all[p]; any = true; } if (any) save(); },
  };
}
export const left = createLeft();
export function forgetLeft(pids) { left.forget(pids); }
