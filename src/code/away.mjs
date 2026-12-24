// WHEN KODE'S PAGE TELLS THEM (24 Dec 2026): the notifications a coder's work earns while its person is elsewhere.
//
// Colin, 24 Dec 2026: "the most harmful glitch is that i keep leaving my computer running and i come back to see
// that the work has stopped for whatever reason." The reason is said in the conversation, on the computer. This says
// THAT it happened where they can see it from anywhere: the site's notifications (notices.mjs), which their phone
// reads too.
//
// THE LINES IT KEEPS
//  - ONLY WHILE THEY ARE AWAY: the page hidden, or shown and not touched for two minutes (the app's window, with
//    nobody at it). What happened in front of them is not told, then or later.
//  - A KIND AND A FEW FACTS (src/notice-words.mjs): the folder's name and a time. Never a word of the conversation:
//    there is no field for one, here or on the site.
//  - ONCE: one waiting is told once, after it has waited a minute; a limit, a dropped connection or a pause is told
//    as it begins, not at each look; a turn's end only when nothing carries on by itself.
//  - NEVER the presence's hands (their asks are answered in the room), and never what is played back (a reconnect, a
//    conversation read from its file).
//
// heard(e, s, { late }): one engine event, with what the page knows then: s = { where (the folder's name), waiting
// (a coder of theirs waits on an answer), keep (the switch's state), hands (the event is the hands') }.

export const ASK_MS = 60_000;     // a question that has waited this long with nobody there is told
export const IDLE_MS = 120_000;   // a page shown and not touched for this long is one nobody is at

export function createAway({ post, now = Date.now, hidden = () => globalThis.document?.visibilityState === 'hidden',
  later = (fn, ms) => setTimeout(fn, ms), never = (x) => clearTimeout(x) } = {}) {
  let touchedAt = now();
  let askTimer = null, asked = false, askWhere = '';   // one waiting: told once
  let keepWas = '';                                     // keep going, as last heard: '', 'limit', 'net', 'paused:errors'…
  let limitTold = false;                                // this turn was refused by the plan's limit, and that was said
  const away = () => !!hidden() || now() - touchedAt >= IDLE_MS;
  const say = (kind, facts) => { try { post(kind, facts); } catch { /* a notice is never worth an error */ } };
  const at = (where) => (where ? { where } : {});
  const stopAsk = () => { if (askTimer) { never(askTimer); askTimer = null; } };
  const armAsk = () => {
    askTimer = later(() => {
      askTimer = null;
      if (asked) return;
      if (away()) { asked = true; say('kode.ask', at(askWhere)); } else armAsk();   // they are here: look again in a minute
    }, ASK_MS);
  };

  return {
    // they moved, typed or pressed something on the page
    touched() { touchedAt = now(); },
    heard(e, s, { late = false } = {}) {
      if (!e || !s || late || s.hands) return;
      // a coder of theirs waits on an answer (a card, a question, a plan): told once it has waited a minute
      if (s.waiting) { if (!askTimer && !asked) { askWhere = s.where || ''; armAsk(); } }
      else { stopAsk(); asked = false; }

      if (e.type === 'keep.changed') {
        const k = s.keep, r = k?.waiting?.reason;
        const key = !k?.on ? '' : k.paused ? 'paused:' + k.paused : r === 'limit' || r === 'net' ? r : '';
        if (key === keepWas) return;
        keepWas = key;
        if (!away()) return;
        const until = Number.isFinite(k?.waiting?.until) ? { until: k.waiting.until } : {};
        if (key === 'limit') say('kode.limit', { ...at(s.where), ...until, auto: true });
        else if (key === 'net') say('kode.net', { ...at(s.where), ...until });
        else if (key === 'paused:errors' || key === 'paused:ended') say('kode.paused', { ...at(s.where), why: k.paused });
        return;
      }
      // the plan's limit with nothing to carry on by itself (keep going says its own, above)
      if (e.type === 'usage.limits' && e.status === 'rejected' && !s.keep?.on) {
        if (!limitTold && away()) say('kode.limit', at(s.where));
        limitTold = true;
        return;
      }
      if (e.type === 'turn.started') { limitTold = false; return; }
      if (e.type === 'turn.ended') {
        const refused = limitTold; limitTold = false;
        // keep going carries on by itself; a turn that ended on a question is told as one; a refusal was said
        if (s.keep?.on || s.waiting || refused || !away()) return;
        say('kode.done', { ...at(s.where), ...(e.status === 'error' ? { ok: false } : {}) });
        return;
      }
      // the computer slept though there was work (y3kode 0.3.52 says so when it wakes)
      if (e.type === 'notice' && e.code === 'slept' && away()) {
        const times = Number.isFinite(e.from) && Number.isFinite(e.to) && e.to > e.from ? { from: e.from, to: e.to } : {};
        say('kode.slept', times);
      }
    },
    stop() { stopAsk(); },
  };
}
