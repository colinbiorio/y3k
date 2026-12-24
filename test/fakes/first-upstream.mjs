// Anthropic, made up: streams one short reply, and writes down what it was asked (test/first-replies.test.mjs).
import { appendFileSync, existsSync } from 'node:fs';
const real = globalThis.fetch, LOG = process.env.FIRST_LOG;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.anthropic.com/')) return real(url, init);
  appendFileSync(LOG, JSON.stringify({ key: init.headers['x-api-key'], body: JSON.parse(init.body) }) + '\n');
  if (existsSync(LOG + '.down')) return new Response('{"error":{"type":"overloaded_error"}}', { status: 529 });
  const ev = (o) => `event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`;
  return new Response(ev({ type: 'message_start', message: { usage: { input_tokens: 4000, output_tokens: 1 } } })
    + ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: '[calm] Hello, you.' } })
    + ev({ type: 'message_delta', usage: { output_tokens: 20 } }) + ev({ type: 'message_stop' }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
};
