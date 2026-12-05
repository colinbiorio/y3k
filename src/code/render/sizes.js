// EACH ITEM'S SIZE BEFORE IT IS SEEN (4 Dec 2026). kode lays out only the items near the view (styles.css,
// content-visibility: auto); every other one stands at the size given here until it comes near, and the browser then
// remembers its real size. The size given was 160px for everything, and most items are far smaller: half of a long
// conversation is assistant lines that hold only tool calls and draw nothing, an orb bead is 30px, a read is 34px.
// Climbing through history each one shrank as it arrived, the scroll's anchoring took the difference back, and in a
// stretch of small items the reader moved a fraction of the wheel's distance (Colin: "once you scroll up past like 10
// messages, it gets almost impossible to scroll the kode conversation"). These are the heights measured by kind in a
// long fake conversation through the real page (1440 x 900): user 66, turn summary 36, read, search, bash and todo 34,
// orb bead 30, a task 220-245, an edit's or a write's open diff 227-608 (a head and at most 560px of lines), an
// assistant line with no words 0.
import { isOrbCall } from './items.js';

// assistant: 70px and 0.42px a character of its words, 220 a code block, 160 a table (fitted to 40 measured replies, from
// 88 characters at 91px to 8,826 with six code blocks at 5,091px: within about a fifth of each)
export const GUESS = { user: 66, line: 22, assistant: 70, perChar: 0.42, fence: 220, table: 160, bead: 30, tool: 34, task: 245, open: 180, diffLine: 20, diffMax: 560, small: 36, other: 48 };

const len = (t) => (typeof t === 'string' ? t.length : 0);
const lines = (chars, perLine) => Math.max(1, Math.ceil(chars / perLine));

export function guessHeight(it) {
  switch (it?.kind) {
    case 'user': return Math.min(900, GUESS.user + GUESS.line * (lines(len(it.text), 64) - 1));
    case 'assistant': {
      const text = (it.blocks || []).filter((b) => b.kind === 'text').map((b) => b.text || '').join('\n\n').trim();
      if (!text) return 0;   // tool calls only: their cards are their own items, and this one draws nothing
      const fences = Math.floor((text.match(/```/g) || []).length / 2);
      const tables = (text.match(/^\s*\|?\s*:?-{3,}/gm) || []).length;   // a table's rule line
      return Math.min(6000, Math.round(GUESS.assistant + GUESS.perChar * text.length + GUESS.fence * fences + GUESS.table * tables));
    }
    case 'tool': {
      if (isOrbCall(it)) return GUESS.bead;
      if (it.tkind === 'task') return GUESS.task;
      // an edit or a write stands open with its diff (render/diff.js: a head, then at most 560px of lines)
      if ((it.tkind === 'edit' || it.tkind === 'write') && it.status !== 'waiting') {
        const d = (it.diff || it.preview?.diff || [])[0];
        const n = d ? (d.added || 0) + (d.removed || 0) + 6 : 12;
        return GUESS.tool + Math.min(GUESS.diffMax, GUESS.diffLine * n);
      }
      if (it.status === 'error' || (it.tkind === 'bash' && it.status !== 'ok' && it.status !== 'waiting')) return GUESS.open;   // open on its output
      return GUESS.tool;
    }
    case 'turn-sum': case 'turn-end': case 'compact': case 'notice': case 'note': return GUESS.small;
    default: return GUESS.other;
  }
}
