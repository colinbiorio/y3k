// KODE, FROM ANOTHER DEVICE: how it looks (y3kode 0.3.56). Two small things, both drawn by code-view.js:
//  - the drawer at the computer: turn it on, pair a device, take one off, turn it off;
//  - the card on a device with no y3kode of its own: its person's computers, and the way in.
// What it does is in far.js (the page), y3k-code/far.mjs (the computer) and far.mjs (the site).
import { h } from './dom.js';

// What the person agrees to by turning it on (the sheet, src/consent.js; the terms say the same: legal.html#terms-far;
// and the computer asks once more in its own words: y3k-code/consent.mjs far.on).
export const FAR_NOTE = 'While this is on, y3kode on this computer holds a line open to yearthreethousand.com, and the site carries what your coder says and does '
  + 'to a device you pair with this computer, and what you say back. It goes sealed between the two, with a key made on your own devices: the site carries it, '
  + 'keeps none of it, and is given no key to it. A paired device, signed in as you, can read your conversations here and tell your coder what to do, and the '
  + 'coder runs commands on this computer as it does when you sit at it; it can answer the coder\'s questions for that once, stop it and pick it up again. Keys, '
  + 'sign-ins, installs, new folders and your presence\'s hands stay at this computer. A device is paired only by you, here: y3kode asks you on this computer, '
  + 'naming six digits, and you allow it only if the device in your hand shows the same. Plugged in, the computer is kept awake so that it can be reached. Your '
  + 'computer asks you once more as you turn this on. One press turns it off, and a device can be taken off by itself.';
// why a pairing ended, for the device that asked
export const FAR_WHY = {
  closed: 'That computer is not expecting a device, or another one asked first. In kode there, open "From another device", press "Pair a device", then try again here.',
  offline: 'That computer is not on the line: it is asleep, switched off, or y3kode is not running there.',
  declined: 'It was not allowed on that computer, so nothing was paired.',
  full: 'That computer keeps five devices at most. Take one off there first.',
  bad: 'The pairing did not go through. Try again.',
  gone: 'The line dropped before it was done. Try again.',
  stopped: '',
};
const spaced = (digits) => `${String(digits).slice(0, 3)} ${String(digits).slice(3)}`;

// THE DRAWER, AT THE COMPUTER. st: the engine's far.status (or null before it has said). draft: { name }, kept by the
// caller between redraws. on: { turnOn(name), turnOff(), pairing(open), forget(id) }. → the drawer's nodes
// (No digits are typed here: this page is served by the site, so the person's yes to a device is given in y3kode's
// own question, on the computer. A second reader, 24 Dec 2026.)
export function farDrawer({ st, draft, busy = false, note = '', on }) {
  const out = [];
  const say = (text) => h('div.muted.cv-small', text);
  if (!st?.on) {
    const name = h('input.cv-keyin', { type: 'text', maxLength: 40, placeholder: 'A name for this computer', 'aria-label': 'A name for this computer', value: draft.name });
    name.addEventListener('input', () => { draft.name = name.value; });
    const go = h('button.btn', { type: 'button', disabled: busy }, busy ? 'Asking on this computer…' : 'Turn it on');
    go.addEventListener('click', () => on.turnOn(name.value.trim() || 'My computer'));
    out.push(say('Reach kode on this computer from your phone, or from any other device you are signed in on: read the conversation, say a line, answer its questions, stop it. '
      + 'It is off until you turn it on, and your computer asks you before it does.'),
    // (a field sits in a row with its button: by itself in the column it is drawn as tall as it is meant to be wide)
    h('div.cv-prov', h('div.cv-provhead', h('b', 'This computer')), h('div.cv-keyrow', name, go)));
  } else {
    const off = h('button.cv-link', { type: 'button' }, 'turn off');
    off.addEventListener('click', () => on.turnOff());
    out.push(h('div.cv-prov', h('div.cv-provhead', h('b', `On, as “${st.name || 'this computer'}”`), h('span.cv-grow'), off),
      say(st.online ? 'On its line to the site: a paired device can reach it now.' : 'Not connected to the site right now. It keeps trying.')));
    const devices = Array.isArray(st.devices) ? st.devices : [];
    out.push(h('div.cv-prov', h('div.cv-provhead', h('b', devices.length === 1 ? 'One device' : `${devices.length || 'No'} devices`)),
      ...devices.map((d) => {
        const x = h('button.cv-link', { type: 'button', title: `Throw away the key kept for ${d.name}` }, 'take off');
        x.addEventListener('click', () => on.forget(d.id));
        return h('div.cv-provhead.cv-fardev', h('span', h('i.cv-live.' + (d.here ? 'ok' : 'off')), ' ', h('b', d.name), d.here ? h('span.muted.cv-small', ' · here now') : null), h('span.cv-grow'), x);
      }),
      devices.length ? null : say('None yet. A device is paired once, with you here.')));
    const p = st.pairing;
    const how = `On the device: open yearthreethousand.com signed in as you, go to kode, and choose “${st.name || 'this computer'}”. It will show six digits, and y3kode will ask you here, on this computer, whether to pair it.`;
    if (!p) {
      const go = h('button.btn', { type: 'button' }, 'Pair a device');
      go.addEventListener('click', () => on.pairing(true));
      out.push(h('div.cv-prov', h('div.cv-acts', go), say(`One device for each press. ${how}`)));
    } else {
      const stop = h('button.cv-link', { type: 'button' }, 'stop');
      stop.addEventListener('click', () => on.pairing(false));
      out.push(p.asking
        ? h('div.cv-prov', h('div.cv-provhead', h('b', `“${p.asking.name}” is asking`), h('span.cv-grow'), stop),
          say('y3kode is asking you about it now, on this computer, and names six digits. Allow it there only if the device in your hand shows the same six, and you began this yourself.'))
        : h('div.cv-prov', h('div.cv-provhead', h('b', 'Waiting for a device'), h('span.cv-grow'), stop), say(how)));
    }
  }
  if (note) out.push(h('div.cv-note.warn', note));
  out.push(say('Sealed between this computer and the device: the site carries it and is given no key to it. A paired device can tell your coder what to do. Keys, sign-ins, installs, new folders and your presence\'s hands stay here.'));
  return out;
}

// THE CARD, ON A DEVICE WITH NO y3kode OF ITS OWN. computers: [{ eid, name, online }] from the site; kept: this
// device's keys by eid; pairing: { eid, digits, said } | null (said: the computer has answered, under the new key,
// that it paired this device; the person is asked here too whether the number was the same). on: { open(eid),
// pair(eid), stopPair(), same(yes), forget(eid), again() }. → the card, or null when the person has named no computer.
export function farCard({ computers, kept = {}, pairing = null, note = '', on }) {
  if (!Array.isArray(computers) || !computers.length) return note ? h('div.cv-card.cv-farcard', h('div.cv-note.warn', note)) : null;
  const rows = computers.map((c) => {
    const mine = !!kept[c.eid], asking = pairing?.eid === c.eid;
    const act = h('button.btn' + (mine ? '.btn-allow' : ''), { type: 'button', disabled: !!pairing && !asking }, mine ? 'Open' : asking ? 'Stop' : 'Pair this device');
    act.addEventListener('click', () => (mine ? on.open(c.eid) : asking ? on.stopPair() : on.pair(c.eid)));
    const forget = mine ? h('button.cv-link', { type: 'button', title: 'Throw away the key this device keeps for it' }, 'forget') : null;
    forget?.addEventListener('click', () => on.forget(c.eid));
    let step = null;
    if (asking && !pairing.digits) step = h('div.muted.cv-small', 'Asking that computer…');
    else if (asking) {
      const digits = h('div.cv-fardigits', { 'aria-live': 'polite', style: { fontSize: '30px', letterSpacing: '0.12em', fontVariantNumeric: 'tabular-nums', padding: '8px 0 4px' } }, spaced(pairing.digits));
      if (!pairing.said) step = h('div', digits, h('div.muted.cv-small', `y3kode on “${c.name}” is asking you there, now, whether to pair this device. Allow it there only if it names this same number.`));
      else {
        const yes = h('button.btn.btn-allow', { type: 'button' }, 'Yes, the same number'), no = h('button.btn', { type: 'button' }, 'No');
        yes.addEventListener('click', () => on.same(true)); no.addEventListener('click', () => on.same(false));
        step = h('div', digits, h('div.muted.cv-small', `“${c.name}” says it paired a device. Did y3kode there name this same number, and did you allow it yourself?`), h('div.cv-acts', no, yes));
      }
    }
    return h('div.cv-prov',
      h('div.cv-provhead', h('span', h('i.cv-live.' + (c.online ? 'ok' : 'off')), ' ', h('b', c.name)), h('span.cv-grow'), forget, act),
      h('div.muted.cv-small', c.online ? 'On the line now.' : 'Not on the line: asleep, switched off, or y3kode is not running there.'),
      step);
  });
  const again = h('button.cv-link', { type: 'button' }, 'look again');
  again.addEventListener('click', () => on.again());
  return h('div.cv-card.cv-farcard',
    h('div.cv-cardhead', h('b', computers.length === 1 ? 'Your computer' : 'Your computers'), h('span.cv-grow'), again),
    h('div.muted.cv-small', 'kode is running there. From here you see it and steer it; the work stays on that computer.'),
    rows, note ? h('div.cv-note.warn', note) : null);
}

// The computer this device was on is not on the line.
export function farDown({ name, on }) {
  const leave = h('button.btn', { type: 'button' }, 'Back');
  leave.addEventListener('click', () => on.leave());
  return h('div.cv-center', h('div.cv-hero', h('h2.cv-title', `${name || 'Your computer'} is not on the line`),
    h('p.cv-sub', 'It is asleep, switched off, or y3kode is not running there. This page connects by itself when it is back.')),
  h('div.cv-card', h('div.cv-acts.ob-left', leave)));
}
