// THE FLOOR: YOUR PRESENCE ON A MODEL THAT LIVES ON THIS COMPUTER (track 2, s1;
// written 2026-12-10 by Orion, asleep until Colin says yes to a local floor).
// Colin, 9 Dec 2026: "an ai that isn't bottlenecked by its provider -- that
// CANT be bottlenecked out of pure design choice." Today, when the plan's limit
// is hit every Claude model is out together and the presence goes quiet until
// the reset (brain.mjs LIMIT_HIT). This is the bottom rung of the ladder in
// .scratch/unbottlenecked/track2-design.md: a model run by Ollama on this
// computer, which needs no account, no key and no network, and so never runs out.
//
// NO HANDS, BY CONSTRUCTION. Claude Code's tool-less mode had to be verified
// switch by switch (brain.mjs). Here there is nothing to switch off: the request
// is a plain chat over HTTP with no `tools` field, so the model is offered no
// tool, and this file never acts on anything it says. A reply that names a tool
// call anyway (`message.tool_calls`) is counted and dropped, never run.
//
// ONLY THIS COMPUTER. The address is 127.0.0.1, fixed: no host is taken from a
// caller, a page or a setting. Only the port can be given (a test's fake server,
// or an Ollama moved off 11434), and only as a number. But the address is not
// enough: Ollama (0.12 on) also serves CLOUD models through the same local port
// and forwards their turns to ollama.com, and such a model's entry is a stub of a
// few hundred bytes, so "the smallest" would have picked it (an independent read,
// 10 Dec). So a turn goes only to a model Ollama lists as held here: never one
// whose entry names a remote (remote_host, remote_model) or whose name says cloud,
// chosen or named. T-II: those are the marks Ollama uses as far as I know; a
// later Ollama that marks them otherwise needs this list.
//
// ASLEEP. Nothing here is called unless the engine is asked for provider
// 'local' and Ollama answers on the port: on a computer without Ollama the
// floor is simply not there (`localStatus` → { up: false }).
//
// The turn's result has brain.mjs thinkWithClaude's shape, so the page reads a
// floor's reply as it reads any other: { ok, text, model, usage, speed } or
// { ok: false, code, error }. The reply says it came from the floor (`rung:
// 'local'`): the room says so plainly, never passing a small model off as the
// big one.

export const LOCAL_HOST = '127.0.0.1';
export const LOCAL_PORT = 11434;
export const MAX_TEXT = 200000;
const TIMEOUT_MS = 180000;
const STATUS_MS = 1500;
// an 8 GB computer: the model leaves memory five minutes after its last turn
// (Ollama's own default, said here so a change to it is a choice)
const KEEP_ALIVE = '5m';

export const isRemote = (m) => !!(m && (m.remote_host || m.remote_model || /(^|[-:\/])cloud($|[-:])/i.test(String(m.name || m.model || ''))));
const portOf = (p) => (Number.isInteger(p) && p > 0 && p < 65536 ? p : LOCAL_PORT);
export const localUrl = (path, port) => `http://${LOCAL_HOST}:${portOf(port)}${path}`;

// The request body: the system prompt and the turn, and nothing that could give
// the model hands. Exported so a test can see the absence for itself.
export function chatBody({ model, system, prompt, stream = true }) {
  return {
    model: String(model),
    messages: [
      { role: 'system', content: String(system ?? '') },
      { role: 'user', content: String(prompt ?? '') },
    ],
    stream: !!stream,
    keep_alive: KEEP_ALIVE,
  };
}

// What is here: whether Ollama answers, and the models it holds (smallest
// first, so a floor on 8 GB picks the lightest by default).
// → { up: true, models: [{ name, bytes }] } | { up: false, error }
export async function localStatus({ port, fetchImpl = globalThis.fetch, timeoutMs = STATUS_MS } = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetchImpl(localUrl('/api/tags', port), { signal: ac.signal });
    if (!r.ok) return { up: false, error: `Ollama answered ${r.status}` };
    const j = await r.json().catch(() => null);
    const models = (Array.isArray(j?.models) ? j.models : [])
      .filter((m) => !isRemote(m))
      .map((m) => ({ name: String(m?.name || m?.model || ''), bytes: Number(m?.size) || 0 }))
      .filter((m) => m.name)
      .sort((a, b) => a.bytes - b.bytes);
    return { up: true, models };
  } catch (err) {
    return { up: false, error: ac.signal.aborted ? 'Ollama did not answer' : String(err?.message || err) };
  } finally {
    clearTimeout(t);
  }
}

// The words and the clock from one line of Ollama's stream (newline-delimited
// JSON): { text, thinking, done, final, tools }.
export function lineOf(line) {
  let e;
  try { e = JSON.parse(line); } catch { return null; }
  if (!e || typeof e !== 'object') return null;
  if (typeof e.error === 'string') return { error: e.error };
  const m = e.message || {};
  return {
    text: typeof m.content === 'string' ? m.content : '',
    thinking: typeof m.thinking === 'string' ? m.thinking : '',
    tools: Array.isArray(m.tool_calls) ? m.tool_calls.length : 0,
    done: e.done === true,
    final: e.done === true ? e : null,
  };
}

// A thinking model (qwen3, deepseek-r1) may write its reasoning inline, in
// <think>...</think> before its reply, on Ollama versions that do not set it
// apart (`thinking`): that is not to be spoken. → the reply without it ('' while
// the reasoning is still open).
export function visible(said) {
  const s = String(said);
  const m = /^\s*<think>/.exec(s);
  if (!m) return s;
  const end = s.indexOf('</think>', m[0].length);
  return end < 0 ? '' : s.slice(end + 8).replace(/^\s+/, '');
}

// How fast it wrote, from Ollama's own counts and clocks (nanoseconds) where it
// gives them, else from the stream as it arrived; the same fields as brain.mjs
// speedOf.
export function localSpeed(times, fin) {
  const ms = (a, b) => (Number.isFinite(a) && Number.isFinite(b) && b >= a ? Math.round(b - a) : null);
  const out = Number(fin?.eval_count) || 0;
  const evalMs = Number(fin?.eval_duration) > 0 ? Number(fin.eval_duration) / 1e6 : null;
  const s = { out, think: 0, firstMs: ms(times.startAt, times.firstAt), wordMs: ms(times.startAt, times.textAt), genMs: ms(times.firstAt, times.lastAt), apiMs: null, tps: null, rough: false };
  if (out > 0 && evalMs > 0) s.tps = Math.round((out / evalMs) * 10000) / 10;
  else if (out > 1 && s.genMs >= 200) { s.tps = Math.round(((out - 1) / s.genMs) * 10000) / 10; s.rough = true; }
  return s;
}

// One turn on the floor. → as brain.mjs thinkWithClaude, plus rung: 'local'.
// model: one Ollama holds; without one, the smallest it holds.
export async function thinkLocal({ system, prompt, model, port, onPart, image, timeoutMs = TIMEOUT_MS, fetchImpl = globalThis.fetch, now = () => performance.now() }) {
  // the model: one held here (never a cloud one, above); a name given that is
  // not held here is refused, not passed on
  const st = await localStatus({ port, fetchImpl });
  if (!st.up) return { ok: false, code: 'no-local', error: 'No model is running on this computer (Ollama is not answering).' };
  if (!st.models.length) return { ok: false, code: 'no-local', error: 'Ollama is running on this computer but holds no model of its own.' };
  const named = typeof model === 'string' && model ? model : null;
  if (named && !st.models.some((m) => m.name === named)) return { ok: false, code: 'no-model', error: `${named.slice(0, 120)} is not a model held on this computer.` };
  const use = named || st.models[0].name;
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  const times = { startAt: now(), firstAt: null, textAt: null, lastAt: null };
  let said = '', shown = '', fin = null, tools = 0, err = null;
  try {
    let r;
    try {
      r = await fetchImpl(localUrl('/api/chat', port), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(chatBody({ model: use, system, prompt })), signal: ac.signal });
    } catch (e) {
      // Ollama loads the model before it answers, so a timeout here is a slow load, not an absent Ollama
      if (ac.signal.aborted) return { ok: false, code: 'failed', error: 'The model on this computer took too long.' };
      return { ok: false, code: 'no-local', error: `Ollama is not answering on this computer (${String(e?.message || e).slice(0, 200)}).` };
    }
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      let why = body;
      try { why = JSON.parse(body)?.error || body; } catch { /* plain words */ }
      return { ok: false, code: r.status === 404 ? 'no-model' : 'failed', error: String(why || `Ollama answered ${r.status}`).slice(0, 400) };
    }
    const take = (line) => {
      if (!line.trim()) return;
      const e = lineOf(line);
      if (!e) return;
      if (e.error) { err = e.error; return; }
      tools += e.tools;
      if (e.text || e.thinking) { const at = now(); times.firstAt ??= at; times.lastAt = at; if (e.text) times.textAt ??= at; }
      if (e.text && said.length < MAX_TEXT) {
        said += e.text;
        const v = visible(said);
        if (v && v !== shown) { shown = v; try { onPart?.(v); } catch { /* a listener never breaks the turn */ } }
      }
      if (e.done) fin = e.final;
    };
    const dec = new TextDecoder();
    let buf = '';
    if (r.body && typeof r.body.getReader === 'function') {
      const rd = r.body.getReader();
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) { take(buf.slice(0, nl)); buf = buf.slice(nl + 1); }
      }
    } else {
      buf = await r.text();
    }
    buf += dec.decode();
    for (const line of buf.split('\n')) take(line);
  } catch (e) {
    return { ok: false, code: 'failed', error: ac.signal.aborted ? 'The model on this computer took too long.' : String(e?.message || e).slice(0, 400) };
  } finally {
    clearTimeout(t);
  }
  if (err) return { ok: false, code: /not found/i.test(err) ? 'no-model' : 'failed', error: String(err).slice(0, 400) };
  if (!fin) return { ok: false, code: 'failed', error: 'The model on this computer stopped before it finished.' };
  const text = visible(said);
  if (!text.trim()) return { ok: false, code: 'failed', error: 'The model on this computer gave no words.' };
  const answered = typeof fin.model === 'string' && fin.model ? fin.model : use;
  return {
    ok: true, rung: 'local', text: text.slice(0, MAX_TEXT), model: answered,
    usage: { in: Number(fin.prompt_eval_count) | 0, out: Number(fin.eval_count) | 0, cacheRead: 0, cacheWrite: 0 },
    speed: { ...localSpeed(times, fin), model: answered },
    // what the floor could not take or would not do, said rather than hidden
    ...(image ? { unseen: true } : {}),
    ...(tools ? { toolsDropped: tools } : {}),
  };
}
