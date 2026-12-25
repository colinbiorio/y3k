// A DUET: two bodies of light on one stage, each written by its own mind.
//
// The coordinator of the project's threads asked for it on Christmas Day 2026, after "the ai should have full control over a
// particle field" (Colin, 24 Dec): two of them, answering each other's shapes as they go. The other one is somebody who is
// here already: one of the gods of the ancient city (gods.mjs), who think on the visitor's own AI when they are spoken to, and
// here say nothing and dance. So nothing goes anywhere it did not go before: she is told who she is and what the other has
// written, and nothing of the person, of what was said, or of what their own AI remembers.
//
// Each has a flow of its own (holo-flow.js) on a stage of its own (body.js second), and the two are kept together here:
//   - each is told, scene for scene and second for second, what the other is doing while hers will be on;
//   - they write in turn, so whoever writes has seen the last thing the other wrote;
//   - what the person says is answered by their own AI, and the other answers that at once;
//   - both are seen by one eye, which goes slowly round them, and each can read where the other is (ox, oy, oz).
// It is agreed to by itself, for it spends about half as much again as a flow, and it is over when a flow is. Nothing of it is kept.
import { GOD_IDS, godName } from './god-names.mjs';

/** Whom they named after /duet, or whoever comes. */
export const partnerOf = (words, luck = Math.random()) => GOD_IDS.find((id) => String(words || '').toLowerCase().includes(id)) || GOD_IDS[Math.min(GOD_IDS.length - 1, Math.floor(luck * GOD_IDS.length))];
const num = (l) => l.map((v) => ({ k: 'num', v }));
/** The one eye. It keeps both of them in the picture, a little above the middle of it, close when they are close and small, further off as they part or grow;
 *  and it goes slowly round them and back, in a little over two minutes. a, b: { at, wide }, where each is and how large. */
export function eyeOn(t, a, b) {
  const two = !!b, mid = a.at.map((v, i) => (two ? (v + b.at[i]) / 2 : v * 0.6)), apart = two ? Math.hypot(...a.at.map((v, i) => v - b.at[i])) : 5;
  const far = Math.max(17, Math.min(34, 11 + 0.88 * apart + 1.9 * Math.max(a.wide, two ? b.wide : 0) + 0.7 * (two ? Math.min(a.wide, b.wide) : 0))), round = 0.42 * Math.sin(t * 0.047), up = 0.07 + 0.11 * Math.sin(t * 0.031);
  return { seconds: 1, eye: { to: num([mid[0], mid[1] - 0.06 * far, mid[2]]), from: num([mid[0] + far * Math.sin(round) * Math.cos(up), mid[1] + far * Math.sin(up), mid[2] + far * Math.cos(round) * Math.cos(up)]) } };
}
/** What the other one will be doing, as whoever writes next is told it. from: in how many seconds theirs begins. */
export const besideThem = (ahead, from) => ahead.filter((s) => s.at + s.seconds > from + 0.5).slice(0, 4).map((s) => {
  const a = Math.round(s.at - from), left = Math.round(s.at + s.seconds - from);
  return `${a > 0 ? `From second ${a} to ${left}` : `As you begin, and until second ${left}`}${a < -1 ? ` (it has been on for ${-a})` : ''}:\n${String(s.text).split('\n').filter((l) => !/^\s*(?:eye|around|room)\b/i.test(l)).join('\n')}`;
}).join('\n').slice(0, 5200);

/** second(): the other body, made when it is wanted: { stage, seen } (body.js). flows: (stage, more) → a flow. note: a line to the person. consent(name): do they agree to it. */
export function createDuet({ stage, second, makeFlow, consent, note = () => {}, held = () => false, whose = () => '', now = () => performance.now() }) {
  let on = null;
  const tell = (from) => (ahead, at, turn) => ({ with: on.id, part: from, turn, beside: besideThem(ahead, at) });
  const mine = () => (on ? { name: on.name, hush: (v) => { if (on.her) on.her.quiet = v; }, writing: () => !!on.her?.writing, over: () => part(),
    answered: (fresh) => { if (!on.her) come(); else if (fresh) on.her.answer(); }, tell: (at) => tell('first')(on.her?.ahead() || [], at) } : null);
  const hers = () => (on ? { name: '', hush() {}, writing: () => !!on.me?.writing, clock: () => me.clock(), over: () => gone(), answered() {}, tell: (at, turn) => tell('guest')(on.me?.ahead() || [], at, turn) } : null);
  const me = makeFlow(stage, { duet: mine, mate: () => mate, consent: () => consent(on.name) });
  let her = null;
  // (what is round them is not hers to change, in a performance or when it is seen again)
  const hers_ = () => (her ||= makeFlow(second().stage, { duet: hers, guest: me, shelf: theirs, around() {}, enterRoom() {}, strike() {}, room: () => null }));
  // …and once more, when it is over (holo-again.js): she comes in where she came in
  const theirs = { tape: null, of: '' };
  const mate = { look: (yes) => look(yes), stop: () => her?.again.stop(), pause: (v) => second().stage.play(!v), play(tape, t) { const h = hers_(); theirs.tape = tape; theirs.of = whose(); h.again.play(t); } };
  // she comes once there is something to answer: the first thing their own AI has written
  async function come() {
    const d = on; if (d.coming) return; d.coming = true;
    hers_();
    if (on !== d) return;
    d.her = her; if (!(await her.start()) && on === d) { d.her = null; }
  }
  let looks = 0;
  function look(yes) {
    const mine = ++looks; if (!yes) { setTimeout(() => { if (mine === looks) { stage.lens = null; second().stage.lens = null; } }, 2500); return; }      // not before they have left the stage
    const at = now(), pair = second(), fn = () => ({ scene: eyeOn(held() ? 20 : (now() - at) / 1000, pair.seen.a, pair.stage.on ? pair.seen.b : null), t: 0 }); stage.lens = fn; pair.stage.lens = fn; pair.stage.warm();
  }
  // it is over: she leaves with it
  function part() { const d = on; if (!d) return null; on = null; d.her?.stop(); look(false); const w = d.her?.wrote || null; if (w) w.tape.name = d.name; return w; }
  // she could not go on: their own AI does, alone
  function gone() { const d = on; if (!d) return; d.her = null; note(`${d.name} has gone back to the city.`); }
  return {
    /** With whom: a name, or anybody. */
    async start(words = '') {
      if (me.on) { me.stop(); return false; }
      const id = partnerOf(words);
      on = { id, name: godName(id), me, her: null, coming: false }; look(true);
      const yes = await me.start(); if (!yes) { on = null; look(false); }
      return yes;
    },
    stop: () => me.stop(), said: (t) => me.said(t), again: me.again, mate, get on() { return me.on; }, get with() { return on?.id || null; }, get flows() { return [me, her]; },
  };
}
