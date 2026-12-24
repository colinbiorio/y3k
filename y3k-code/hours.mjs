// HOURS WITH THE TAB CLOSED, this computer's half (0.3.47; the site's: hours.mjs
// in the root). The person turned it on in Settings and said yes on this
// computer. Now and then, while y3kode runs, it asks the site whether there is a
// moment for their presence; when there is, it does what their page would have
// done: offers to think, thinks the one turn with no tools on their own Claude
// sign-in (engine.mjs think), and sends the words back.
//
// THE ONE PLACE y3kode SPEAKS TO THE SITE BY ITSELF (CODE.md, line 2). What goes:
// the key the person's page gave it, and the words the presence thought. Never
// anything of kode's: no conversation, no folder, no path, no key of theirs.
//
// Its own limits stand beside the site's, so a site that asked for more would not
// get it: one moment at a time, MIN_GAP between them, PER_DAY in a day.
export const TICK_MS = 15 * 60 * 1000;
export const PER_DAY = 6;
export const MIN_GAP = 110 * 60 * 1000;
const TOKEN = /^y3kh_[A-Za-z0-9_-]{43}$/;
const WAIT_MS = 4 * 60 * 1000;
const MAX_STREAM = 2 * 1024 * 1024;
const MOMENT = '(An autonomous moment — your own time. No one has asked anything. Be as you are: think aloud, or just shift and stay quiet.)';

// the events of a text/event-stream body, one at a time
export async function* events(body, max = MAX_STREAM) {
  const dec = new TextDecoder();
  let buf = '';
  for await (const chunk of body) {
    buf += dec.decode(chunk, { stream: true });
    if (buf.length > max) throw new Error('too much');
    for (let i; (i = buf.indexOf('\n\n')) >= 0;) {
      const lines = buf.slice(0, i).split('\n'); buf = buf.slice(i + 2);
      const type = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
      const data = lines.filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n');
      if (type) yield { type, data };
    }
  }
}

export function createHours({ store, think, ask, audit = { write() {} }, sites = [], fetchFn = globalThis.fetch, now = Date.now, tickMs = TICK_MS, waitMs = WAIT_MS }) {
  const conf = () => { const c = store.config().hours; return c && typeof c === 'object' ? c : {}; };
  const key = () => store.secrets().hours || null;
  let running = null, timer = null;
  const on = () => conf().on === true && !!key();

  async function set({ token, site }) {
    if (!TOKEN.test(String(token || '')) || !sites.includes(site)) return { ok: false, error: 'Those are not hours this y3kode can keep.' };
    if (!(await ask('hours.on', { site, perDay: PER_DAY }))) return { ok: false, code: 'declined', error: 'Not allowed on the computer.' };
    store.setSecret('hours', token);
    store.setConfig({ hours: { ...conf(), on: true, site } });
    audit.write('hours.on', { site });
    arm();
    return { ok: true };
  }
  function off() {
    if (key()) store.setSecret('hours', null);
    if (conf().on) { store.setConfig({ hours: { ...conf(), on: false } }); audit.write('hours.off', {}); }
    running?.abort();
    clearInterval(timer); timer = null;
    return { ok: true };
  }

  async function moment(signal) {
    const { site } = conf(), token = key();
    if (!sites.includes(site)) return { ok: false, code: 'site' };
    const call = (path, body) => fetchFn(site + path, { method: body ? 'POST' : 'GET', redirect: 'error', signal,
      headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : { accept: 'text/event-stream' }) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const r = await call('/api/hours/next', {});
    if (r.status === 401) { off(); return { ok: false, code: 'refused' }; }   // turned off on the site
    const go = r.ok ? await r.json() : null;
    if (go?.go !== true) return { ok: false, code: go?.why || 'site' };
    // counted here too, before a word is thought
    const d = new Date(now()).toISOString().slice(0, 10), c = conf();
    store.setConfig({ hours: { ...c, day: d, n: c.day === d ? (c.n || 0) + 1 : 1, last: now() } });
    const stream = await call(`/api/own-brain?provider=claude&as=${encodeURIComponent(String(go.as))}`);
    if (!stream.ok || !stream.body) return { ok: false, code: 'stream' };
    let beat = null, r2 = null;
    for await (const ev of events(stream.body)) {
      if (ev.type === 'ready' && !beat) {
        beat = call('/api/brain', { presence: String(go.handle), tend: go.tend === 'reflect' ? 'reflect' : 'auto', alone: true, messages: [{ role: 'user', content: MOMENT }] }).then((x) => x.json());
        beat.catch(() => {});
      } else if (ev.type === 'job') {
        const job = JSON.parse(ev.data);
        if (!/^[0-9a-f]{32}$/.test(String(job?.id))) break;
        r2 = await think({ provider: 'claude', system: String(job.system || ''), prompt: String(job.prompt || ''), effort: typeof job.effort === 'string' ? job.effort : undefined });
        await call(`/api/own-brain/${job.id}`, r2.ok ? { ok: true, text: String(r2.text || ''), usage: r2.usage || null, ...(r2.model ? { model: r2.model } : {}) } : { ok: false, code: r2.code || 'failed' });
        break;   // one moment, one turn
      } else if (ev.type === 'replaced') break;
    }
    const said = beat ? await beat : null;
    return { ok: said?.available === true, code: said?.available === true ? null : r2?.code || said?.reason || 'failed' };
  }

  // Is it time to ask? Nothing here ever puts a question to the person: a
  // presence not yet allowed to think on this computer waits for their page.
  async function tick() {
    if (!on() || running) return null;
    const c = conf(), d = new Date(now()).toISOString().slice(0, 10);
    if (!store.config().ownBrain?.claude || (c.last && now() - c.last < MIN_GAP && now() >= c.last) || (c.day === d && c.n >= PER_DAY)) return null;
    const ac = running = new AbortController();
    const t = setTimeout(() => ac.abort(), waitMs);
    let r;
    try { r = await moment(ac.signal); } catch (e) { r = { ok: false, code: e?.name === 'AbortError' ? 'stopped' : 'offline' }; }
    clearTimeout(t); ac.abort();   // the stream closes with the moment
    running = null;
    if (!['page', 'gap', 'day', 'offline'].includes(r.code)) audit.write('hours.moment', { ok: r.ok, code: r.code || null });
    return r;
  }
  function arm() { clearInterval(timer); timer = on() ? setInterval(() => { tick(); }, tickMs) : null; timer?.unref?.(); }
  arm();
  return { set, off, tick, status: () => ({ on: on() }), dispose() { clearInterval(timer); running?.abort(); } };
}
