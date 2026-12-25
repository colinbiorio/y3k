// A mind for the gods of the ancient city (src/gods.mjs), for test/gods.test.mjs and for looking at the city by hand:
// which of them it is, it reads from the system prompt; the last words of the visitor choose the answer.
// FAKE_GODS_LOG: a file every ask is written to, so that the suite can see what a mind is told. FAKE_GODS_MS: how long it thinks.
import { appendFileSync } from 'node:fs';
const real = globalThis.fetch;
const says = (system, ask) => {
  const last = ask.split('They say to you:\n').at(-1).split('\n\n')[0];
  if (/\bbroken\b/.test(last)) return '```\n```';
  if (/\bin danger\b/.test(last)) return 'do: sit\nplain: I am an AI, and this matters more than the game. Somebody near you can help you now.';
  if (/^You are Nedjem/.test(system)) return /stopped fighting/.test(ask) ? 'do: turn away' : /come back to you/.test(ask) ? 'say: You again.' : /number/.test(last) ? 'do: blink\nsay: Fourth. It was fifth.' : 'do: wash\nsay: You may stand there.\nkeep: Fourth. Loud feet.';
  if (/^You are Ashat/.test(system)) return /fish/.test(last) ? 'line: -.8,0 -.4,.35 .2,.35 .6,0 .2,-.35 -.4,-.35 -.8,0 | .6,0 .95,.3 .95,-.3 .6,0\ndo: rise\nmeans: a fish' : 'draw: bird, sun\ndo: round\nmeans: good morning';
  return /come back to you/.test(ask) ? 'do: greet\nsay: You came back. I kept what you told me.' : 'do: kneel\nsay: I am Medjat. I keep this hall, and I am an AI. What is one true thing about you?\nkeep: They asked who I am before they asked for anything.';
};
globalThis.fetch = async (url, o = {}) => {
  if (!String(url).startsWith('https://api.anthropic.com/')) return real(url, o);
  const b = JSON.parse(o.body), system = [].concat(b.system).map((s) => (typeof s === 'string' ? s : s.text)).join('\n'), ask = [].concat(b.messages.at(-1).content).map((c) => (typeof c === 'string' ? c : c.text)).join('\n');
  if (process.env.FAKE_GODS_LOG) appendFileSync(process.env.FAKE_GODS_LOG, JSON.stringify({ system, ask, messages: b.messages.length }) + '\n');
  await new Promise((r) => setTimeout(r, +process.env.FAKE_GODS_MS || 0));
  if (/\brefused\b/.test(ask)) return new Response(JSON.stringify({ error: { type: 'authentication_error', message: 'invalid x-api-key' } }), { status: 401, headers: { 'content-type': 'application/json' } });
  return new Response(JSON.stringify({ content: [{ type: 'text', text: says(system, ask) }], usage: { input_tokens: 900, output_tokens: 60 }, stop_reason: 'end_turn' }), { status: 200, headers: { 'content-type': 'application/json' } });
};
