// THE CHECKLIST — what is planned, in the order it should be done, kept with
// the person's presence and edited by both of them. How one change is made is
// in src/checklist-ops.mjs, which kode's drawer runs too; here is where the
// lists are kept: in DATA_DIR beside the coding history (memory.mjs).

import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blank, change, listText } from './src/checklist-ops.mjs';
import { looksSecret } from './code-handoff.mjs';

const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
const FILE = join(DATA_DIR, '.checklist.json');

let store = {};
try {
  const parsed = JSON.parse(readFileSync(FILE, 'utf8'));
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) store = parsed;
} catch { /* no list yet */ }

// Kept before it is said to be: a change the disk refused is not a change.
function persist(next) {
  try {
    const tmp = FILE + '.tmp';
    writeFileSync(tmp, JSON.stringify(next));
    renameSync(tmp, FILE);
    store = next;
    return true;
  } catch (e) { console.error('[checklist] could not persist:', e.message); return false; }
}

const own = (id) => (Object.hasOwn(store, id) ? store[id] : blank());
export const listFor = (presenceId) => structuredClone(own(presenceId));

// → { ok, item, list } or { ok: false, why }: change()'s whys, 'disk', and
// 'secret' for a key or a password: the list goes into every conversation the
// presence codes in, as a journal line does (code-handoff.mjs).
export function changeList(presenceId, op, who, now) {
  if (!presenceId) return { ok: false, why: 'none' };
  if ((op?.do === 'add' || op?.do === 'edit') && looksSecret(String(op.text ?? ''))) return { ok: false, why: 'secret' };
  const r = change(own(presenceId), op, who, now);
  if (r.ok && !persist({ ...store, [presenceId]: r.list })) return { ok: false, why: 'disk' };
  return r;
}

// the open ones as the presence reads them in its memory ('' when there are none)
export const listAsText = (presenceId, max = 2900) => listText(own(presenceId), max);

// with the account: what these presences had is gone
export function forget(presenceIds) {
  const next = { ...store };
  for (const id of presenceIds || []) delete next[id];
  return persist(next);
}
