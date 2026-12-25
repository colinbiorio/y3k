// minds-end.mjs — A MIND THAT IS CLOSING (24 Dec 2026). OpenAI shuts GPT-4o, GPT-4o mini, GPT-4.1 and GPT-4.1 mini in its API
// on 14 January 2027 and names GPT-6 Luna in their place (its deprecations page, read that day). GPT-4o mini was what an
// OpenAI key thought with here unless its person chose otherwise, so from that day their presence would have gone silent.
// Whoever thinks with one of them on an OpenAI key is told before the day. On it their presence moves to Luna, which costs less
// than any of the four, and they are told that too; Settings → Brain is where to choose another. A key from OpenRouter is left
// alone: OpenRouter keeps its own list and its own dates.
import { dueAt } from './voice-ends.mjs';
export const LUNA = { id: 'gpt-6-luna', label: 'GPT-6 Luna' };
export const MINDS_END = { at: Date.UTC(2027, 0, 14), day: 'January 14', models: {
  'gpt-4o': 'GPT-4o', 'gpt-4o-2024-08-06': 'GPT-4o', 'gpt-4o-2024-11-20': 'GPT-4o', 'gpt-4o-mini': 'GPT-4o mini', 'gpt-4o-mini-2024-07-18': 'GPT-4o mini',
  'gpt-4.1': 'GPT-4.1', 'gpt-4.1-2025-04-14': 'GPT-4.1', 'gpt-4.1-mini': 'GPT-4.1 mini', 'gpt-4.1-mini-2025-04-14': 'GPT-4.1 mini' } };
const closing = (c) => (c?.key && c.provider === 'openai' && Object.hasOwn(MINDS_END.models, c.model || '') ? MINDS_END.models[c.model] : null);
/** what to do for this browser's key: { say, seen } to tell, { say, config } to move it, or null. `name`: the presence's */
export function mindEnding(c, seen, name = 'Your presence', now = Date.now()) {
  const was = closing(c); if (!was) return null;
  if (now >= MINDS_END.at) return { config: { ...c, model: LUNA.id }, say: `OpenAI closed ${was} on ${MINDS_END.day}. ${name} now thinks with ${LUNA.label}, which OpenAI names in its place and which costs less. You can choose another in Settings → Brain.` };
  const due = dueAt(MINDS_END.at, seen, now);
  return due ? { seen: due, say: `OpenAI is closing ${was}, which ${name} thinks with, on ${MINDS_END.day}. On that day it moves to ${LUNA.label}, which costs less, unless you choose another in Settings → Brain.` } : null;
}
/** Luna reasons at medium unless told, which is slow to talk to and is paid for: low here, none where no thinking is wanted */
export const effortFor = (model, opts) => (/^(?:openai\/)?gpt-6-luna$/.test(model) ? { reasoning_effort: opts?.effort && !opts.noThink ? opts.effort : opts?.noThink ? 'none' : 'low' } : {});
