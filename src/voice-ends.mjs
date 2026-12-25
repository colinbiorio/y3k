// voice-ends.mjs — A VOICE SERVICE THAT IS CLOSING (24 Dec 2026). OpenAI shuts gpt-4o-mini-tts, tts-1 and tts-1-hd, all the
// voices it has here, on 6 January 2027 (its deprecations page, read that day). What it offers instead answers in a voice of
// its own and, in OpenAI's words, may not match the text word for word, so it is not used here: a presence says what is on the
// screen. Whoever has an OpenAI voice is told before the day, and told on it, and chooses the next voice themselves; until
// they do, the browser's voice speaks. The service is still asked after the day (its date could move) until it says no.
export const VOICE_ENDS = { openai: { at: Date.UTC(2027, 0, 6), day: 'January 6', year: 2027 } };
const DAY = 86400000;
export const endsOf = (p) => (Object.hasOwn(VOICE_ENDS, p || '') ? VOICE_ENDS[p] : null);
export const hasEnded = (p, now = Date.now()) => { const e = endsOf(p); return !!e && now >= e.at; };
/** which telling is due: 'soon', once, then 'last' in the final three days, once; null when there is nothing to say */
export function tellingOf(p, seen, now = Date.now()) {
  const e = endsOf(p); return e ? dueAt(e.at, seen, now) : null;
}
export function dueAt(at, seen, now = Date.now()) {
  if (now >= at) return null;
  const due = now >= at - 3 * DAY ? 'last' : 'soon';
  return seen === 'last' || seen === due ? null : due;
}
const CHOOSE = 'Choose its next voice in Settings → Voice. Kokoro is free and runs on this device.';
export const endingNotice = (p, name) => `${name} is closing its voices on ${endsOf(p).day}, and your presence speaks with one of them. ${CHOOSE}`;
export const endedNotice = (p, name) => `${name} closed its voices on ${endsOf(p).day}, so your chosen voice is gone. Your presence is using the browser's voice until you choose another in Settings → Voice. Kokoro is free and runs on this device.`;
/** the line under the service in Settings → Voice */
export const endsLine = (p, name, now = Date.now()) => { const e = endsOf(p); return !e ? '' : now < e.at
  ? `${name} is closing its voices on ${e.day}, ${e.year}. They speak as usual until then. After that your presence uses the browser's voice until you choose another.`
  : `${name} closed its voices on ${e.day}, ${e.year}. Choose another voice: Kokoro, below, is free and runs on this device.`; };
