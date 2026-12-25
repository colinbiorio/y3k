// THE FLOW'S REFLEX: what the world does the moment they speak, before a mind has had time to think.
//
// A mind takes some seconds to answer (25 December 2026: eight, before its first word, with the best of
// them). "make it snow" need not wait for that. So when what they say plainly names a weather or an hour,
// it comes at once, in the same words the presence would write (holo.mjs `around`). The presence is told what has
// begun, and what it writes a moment later is laid over it or takes it away: this only goes first.
const NIGHT = ['sky #03060f #081226 #16233e #03050a', 'stars .9', 'moon 18 26 #fff6e0 2', 'sun none'];
const HOURS = [
  [/\b(?:night|midnight|moonlight|moonlit)\b/, NIGHT],
  [/\b(?:dawn|sunrise|morning)\b/, ['sky #1c2f5c #8a6a90 #ffb27a #2a2a40', 'sun 0 4 #ffd9a0 3', 'stars none', 'moon none']],
  [/\b(?:sunset|dusk|evening)\b/, ['sky #1a1f4a #8a3f6a #ff8a4a #241a30', 'sun 0 3 #ffb070 4', 'stars .15', 'moon none']],
  [/\b(?:daylight|daytime|sunny|sunshine|blue sky)\b/, ['sky #2f78c8 #7ab4e6 #d8ecf6 #8aa8b8', 'sun 30 40 #fff6dc 2', 'stars none', 'moon none']],
  [/\b(?:space|galaxy|galaxies|universe|cosmos)\b/, ['sky #010208 #03040e #070a1a #010208', 'stars 1', 'sun none', 'moon none', 'sea none', 'clouds none']],
];
const REST = [
  ['moon', /\bmoon\b/, ['moon 0 26 #fff6e0 3']],
  ['stars', /\b(?:stars|starry)\b/, ['stars 1']],
  ['aurora', /\b(?:aurora|northern lights)\b/, ['aurora .9 #3affb0 #8a5aff', 'stars .8']],
  ['sea', /\b(?:sea|ocean|waves)\b/, ['sea #0b2238 -2.5 .7']],
  ['snow', /\b(?:snow|snowing|snowy|snowfall|blizzard)\b/, ['snow .8 #eef3ff', 'clouds .4 #2a3448 1']],
  ['rain', /\b(?:rain|raining|rainy|storm|thunder|thunderstorm)\b/, ['rain .9', 'clouds .8 #1e2534 2.5']],
  ['mist', /\b(?:mist|fog|foggy|misty)\b/, ['mist .6']],
  ['petals', /\b(?:petals|blossoms?|cherry trees?)\b/, ['petals .6 #ffc4d8']],
  ['leaves', /\b(?:autumn|falling leaves)\b/, ['leaves .6 #d8792a']],
  ['fireflies', /\b(?:fireflies|firefly)\b/, ['fireflies .8 #ffe08a']],
  ['embers', /\b(?:fire|flames?|volcano|embers)\b/, ['embers .7 #ff8a3a']],
  ['bubbles', /\b(?:underwater|under the (?:sea|water|ocean))\b/, ['sky #0a4a66 #07304a #042034 #020c18', 'bubbles .6', 'sea none']],
];
const AWAY = /\b(?:no|not|without|stop|enough|end|less|remove|don'?t|hate)\b[^,.!?]{0,14}$/;
/** What they said → the lines of `around` it brings at once, ' | ' between them, or '' when it names nothing of the kind. Only a
 *  short thing said, for a long one is a story and not a wish. */
export function reflexOf(said) {
  const t = String(said || '').toLowerCase().replace(/[’]/g, "'"); if (t.length > 90) return '';
  const lines = new Map(), put = (l) => lines.set(l.split(' ')[0], l), hour = HOURS.find(([re]) => { const m = re.exec(t); return m && !AWAY.test(t.slice(0, m.index)); });
  hour?.[1].forEach(put);
  for (const [name, re, what] of REST) { const m = re.exec(t); if (!m) continue; if (AWAY.test(t.slice(0, m.index))) put(`${name} none`); else what.forEach(put); }
  return [...lines.values()].join(' | ');
}
