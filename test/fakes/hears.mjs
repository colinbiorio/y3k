// OpenRouter, faked: a public list with one model that takes sound, one that says it does and refuses it, and one that
// does not; every call to think is written to HEARS_LOG as one JSON line (test/sound-wire.test.mjs).
import { appendFileSync } from 'node:fs';
const real = globalThis.fetch;
const model = (id, ...ins) => ({ id, architecture: { input_modalities: ['text', ...ins], output_modalities: ['text'] } });
globalThis.fetch = async (url, o = {}) => {
  const u = String(url);
  if (!u.startsWith('https://openrouter.ai/')) return real(url, o);
  if (u.endsWith('/models')) return Response.json({ data: [model('lab/ears', 'audio'), model('lab/shy', 'audio'), model('lab/deaf', 'image')] });
  const b = JSON.parse(o.body); appendFileSync(process.env.HEARS_LOG, JSON.stringify(b) + '\n');
  if (b.model === 'lab/shy' && JSON.stringify(b.messages).includes('input_audio')) return Response.json({ error: { message: 'no endpoint takes audio' } }, { status: 404 });
  // one that has answered and takes its time to close, as Claude Code does
  if (b.model === 'lab/slow' && b.stream) return new Response(new ReadableStream({ async start(c) { const put = (t) => c.enqueue(new TextEncoder().encode(t)); for (const w of ['CUT: Terminal', ' two, not', ' five.']) put(`data: ${JSON.stringify({ choices: [{ delta: { content: w } }] })}\n\n`); await new Promise((r) => setTimeout(r, 4000)); put('data: [DONE]\n\n'); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
  const said = b.model === 'lab/cuts' ? 'CUT: Terminal two, not five.' : '[calm] Mm, I hear you.';
  if (!b.stream) return Response.json({ choices: [{ message: { content: said } }], usage: { prompt_tokens: 9, completion_tokens: 5 } });
  return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: said } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream' } });
};
