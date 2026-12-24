// NAMED BY TALKING (24 Dec 2026). Colin: "users get to name their own AI". They could since 5 December, in one field
// under Settings > Brain, and nobody was told. Now it is said the way a name is given: "I'll call you Nova", and the
// presence takes it with a silent <<name: Nova>> (tags.mjs parseName, server.mjs NAME_HINT). `/name Nova` does it too,
// with no brain at all.
//
// WHO GIVES IT. The person. A name that is in their own words this turn, or that they asked it to choose, is kept at
// once, and one tap undoes it. A name
// the presence came to by itself (it liked the idea; a page it read said so) only waits on a chip for their tap.
// What a name may be is one rule for every way in, src/presence-name.mjs, held again by the server.
import { checkPresenceName, cleanPresenceName, DEFAULT_PRESENCE_NAME } from './presence-name.mjs';

const plain = (s) => cleanPresenceName(s).toLowerCase().replace(/[’]/g, "'");
// is this name in what they wrote, as words of its own: "Nova" in "I'll call you nova!", not "Al" in "also"
export function saidName(name, said) {
  const n = plain(name), s = String(said ?? '').normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ');
  if (!n) return false;
  const letter = /[\p{L}\p{N}]/u;
  for (let i = s.indexOf(n); i >= 0; i = s.indexOf(n, i + 1)) {
    const before = [...s.slice(0, i)].pop() || '', after = [...s.slice(i + n.length)][0] || '';
    if (!letter.test(before) && !letter.test(after)) return true;
  }
  return false;
}
// did they ask it to choose for itself: "pick your own name", "what would you like to be called?"
export const askedToChoose = (said) => /\bname yourself\b|\b(?:choose|pick|decide|give yourself|come up with|think of)\b[^.!?\n]{0,40}\bname\b|\bwhat\b[^.!?\n]{0,24}\byou\b[^.!?\n]{0,16}\b(?:want|like|love|prefer|choose)\b[^.!?\n]{0,24}\b(?:called|named|name)\b/i.test(String(said ?? ''));
// "/name Nova" -> 'Nova'; "/name" -> ''; anything else -> null
export const nameTyped = (text) => { const m = /^\/name(?:\s+([^\n]*))?$/i.exec(String(text ?? '').trim()); return m ? (m[1] || '').trim() : null; };

// a whole line that gives a name and says nothing else: "your name is Nova", "I'll call you Nova". Read by the page only
// when there is no mind to hear it (main.js sendChat): with one, it is said to it like anything else.
export const nameSpoken = (text) => {
  const m = /^(?:hi[,!]? |hello[,!]? )?(?:(?:i['’]?ll|i will|i want to|i['’]?m going to|let me) (?:call|name) you|i (?:call|name) you|your (?:new )?name is|you(?:['’]re| are) (?:called|named))\s+["“]?([^\n"”?,;:]{1,40}?)["”]?[.!]*$/i.exec(String(text ?? '').trim());
  const n = m?.[1].trim(); return n && n.split(/\s+/).length <= 3 && !/^(?:later|back|soon|again|tomorrow|tonight|today|now|then|when|if|what|whatever|on|at|in|a|an|my|not|something|anything|it|that|this)\b/i.test(n) ? n : null;
};

const TOLD = 'y3k.named.told';
// presence(): the account's own, as the site last said it; save(name): keeps it, -> { name } or { error };
// wear(name): the body spells it, for a breath;
// say(line, ms, go): a toast, with somewhere to go; chip(label, go): what waits for their tap
export function createNaming({ presence, save, say, chip, wear = () => {}, settings = () => {}, store = globalThis.localStorage }) {
  let busy = false;
  async function give(name, { undo = true } = {}) {
    const p = presence();
    if (!p || busy) return false;
    const c = checkPresenceName(name);
    if (c.error) { say(c.error, 5000); return false; }
    if (c.name === p.name && p.nameSet !== false) { say(`It is ${c.name} already.`, 3200); return true; }
    const before = p.nameSet === false ? '' : p.name;   // '' is the default again, chosen by nobody
    busy = true;
    const r = await save(name).catch(() => ({ error: 'No connection. The name was not kept.' }));
    busy = false;
    if (r?.error) { say(r.error, 5000); return false; }
    const now = r?.name || c.name;
    if (undo) wear(now);
    if (undo) say(`${now} it is. Tap to undo.`, 9000, () => give(before, { undo: false }));
    else say(`Back to ${now}.`, 3200);
    return true;
  }
  return {
    give,
    // the presence wrote <<name: …>>; `said`: what its person wrote or spoke this turn
    take(name, said) {
      const p = presence(), c = checkPresenceName(name);
      if (!p || c.error || c.reset || c.name === p.name && p.nameSet !== false) return;
      if (saidName(c.name, said) || askedToChoose(said)) give(c.name);
      else chip(`Call your AI ${c.name}? Tap for yes.`, () => give(c.name));
    },
    // the line typed in the chat bar; true when it was one of these
    typed(text) {
      const n = nameTyped(text);
      if (n === null || !presence()) return false;
      if (n) give(n); else settings();
      return true;
    },
    // the same, said the way a name is given, to a presence that cannot hear yet
    spoken(text) {
      const n = nameSpoken(text);
      if (!n || !presence()) return false;
      give(n); return true;
    },
    // once in this browser, after it has answered: that it can be named at all
    tell() {
      const p = presence();
      if (!p || p.nameSet !== false) return;
      try { if (store.getItem(TOLD)) return; store.setItem(TOLD, '1'); } catch { return; }   // nowhere to remember it was said: not said at every turn
      say(`It is ${p.name || DEFAULT_PRESENCE_NAME} until you name it. Tell it a name, or tap here.`, 9000, settings);
    },
  };
}
