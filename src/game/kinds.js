// kinds.js — THE FIVE KINDS OF BODY, and what a person may choose of each.
// Names and colours only: no page, no three (the bodies in ./bodies/ draw
// them, the body sheet lists them, the suite counts them).
//
// Colin, 13 Nov 2026: "There should be 5 different types of customizable
// characters -- 5 is our magic number for now. One character type should be
// humanoid, one should be robotic, one should be mantis/insectoid, one should
// be octopus/alienoid, and the 5th can be your choosing, but all should have
// 5 different types of customization, with 5 subset levels". The fifth is the
// orb's own kin: a body of light.
//
// Five kinds, five choices each, five options a choice. The first option of
// every choice is the body as it was first drawn (the pictures in ./art/v2/,
// made with Higgsfield from our brief).
//
// A person's own figure may be more their own than that (25 Dec 2026, after the
// five ships got their yard): the human has a face, eyes, a colour of hair, the
// linen under the cloth and the light in the thread to choose as well, and more
// hair, skins and dyes. What was there comes first and means what it meant, so a
// look kept from before is the same person. Where the first option is `own`, it
// goes with what else was chosen (dark eyes with a dark skin, gold with rust).

// what a colour is called, and the colour (a pair: the body's, then its second)
export const SKIN = { sand: '#cf9f7a', ochre: '#b07a4e', sienna: '#8a5536', umber: '#563727', pearl: '#ecd2bd', honey: '#c08a5c', clay: '#9c6244', ebony: '#3f281d' };
export const DYE = { rust: '#a8492b', indigo: '#34437a', moss: '#5f6d3a', bone: '#d8cfba', charcoal: '#3b3d44', saffron: '#cf9430', wine: '#6e2436', sea: '#24707a', rose: '#bf7f78', plum: '#58406e' };
export const EYES = { amber: '#a8641c', hazel: '#7d6a35', olive: '#5c6a3a', green: '#3f7a58', sea: '#3c8a94', sky: '#5f8fb8', grey: '#7f8a92', violet: '#75659c' };
export const TINT = { black: '#0d0c0e', umber: '#2a1a12', chestnut: '#5a3120', copper: '#97481f', honey: '#a9783c', flax: '#d3b57c', ash: '#8b8781', snow: '#e6e2da', indigo: '#2b3568' };
export const LINEN = { bone: '#e4d9c2', sand: '#cbb288', ash: '#b7b4ad', sky: '#b4c8d2', blush: '#dcbfb0', ink: '#34363f' };
export const THREAD = { gold: '#ffcf7a', ember: '#ff9a5c', rose: '#ff9fb4', violet: '#c3a6ff', sky: '#9fd4ff', sea: '#7ff0e0', leaf: '#b4f59a', moon: '#f2f4ff' };
export const FINISH = { bronze: ['#a8845c', '#ece6da'], verdigris: ['#5c8f7f', '#cfe2d2'], iron: ['#585b60', '#1e2026'], alloy: ['#bcc1c7', '#2d4b8c'], brass: ['#c7a048', '#b5593b'] };
export const GLOW = { amber: '#ffb866', cyan: '#7fe9ff', green: '#8dffa8', violet: '#b9a0ff', rose: '#ff9aba' };
export const SHELL = { jade: ['#a3c99b', '#e9c7a6'], orchid: ['#e8cbe0', '#b8629a'], leaf: ['#5f9a3e', '#c9d77a'], ghost: ['#e9ecdf', '#aebfb6'], night: ['#283142', '#4f80aa'] };
export const HIDE = { teal: ['#1e7d85', '#8af0f5'], coral: ['#d8644d', '#ffdcae'], violet: ['#6a4ea2', '#e2bcff'], sand: ['#c8a777', '#fff2cc'], ink: ['#1d2331', '#86a4ff'] };
export const AURA = { stardust: ['#fff3da', '#ffd07a'], aurora: ['#a4eaff', '#b98cff'], ember: ['#ffc58c', '#ff6c3c'], frost: ['#e0f1ff', '#9fd0ff'], verdant: ['#dbffd2', '#70dc7c'] };

// what `own` is: eyes and hair by the skin, the thread by the dye
export const OWN = {
  eyes: { sand: '#4a3020', ochre: '#3a2416', sienna: '#2e1b10', umber: '#24150d', pearl: '#54705f', honey: '#46301c', clay: '#2f1c11', ebony: '#1f120b' },
  tint: { sand: '#2c1d15', ochre: '#1e1511', sienna: '#16110e', umber: '#0f0c0b', pearl: '#54392a', honey: '#1f1511', clay: '#17110e', ebony: '#0c0a0a' },
  thread: { rust: '#ffcf7a', indigo: '#ffd896', moss: '#ffe08a', bone: '#ffc46a', charcoal: '#ffd28a', saffron: '#ffd98a', wine: '#ffc9a0', sea: '#ffe2a8', rose: '#ffd2a8', plum: '#ffd8b0' },
};
const OWN_BY = { eyes: 'skin', tint: 'skin', thread: 'dye' };

const choice = (id, options, swatch = null) => ({ id, options, swatch });
const names = (o) => Object.keys(o), own = (o) => ['own', ...Object.keys(o)];

export const KINDS = [
  { id: 'human', line: 'wool, plate and a woven belt', choices: [
    choice('hair', ['crop', 'tail', 'braid', 'curls', 'shaved', 'long', 'bun']),
    choice('build', ['even', 'slight', 'lean', 'broad', 'heavy']),
    choice('clothing', ['coat', 'cloak', 'wrap', 'suit', 'jacket']),
    choice('skin', names(SKIN), SKIN),
    choice('dye', names(DYE), DYE),
    choice('face', ['calm', 'open', 'strong', 'soft', 'fine', 'long', 'elder']),
    choice('eyes', own(EYES), EYES),
    choice('tint', own(TINT), TINT),
    choice('linen', names(LINEN), LINEN),
    choice('thread', own(THREAD), THREAD),
  ],
  // the sheet shows them a few at a time; `near` ones are looked at from close by
  groups: [{ id: 'face', near: true, rows: ['face', 'skin', 'eyes'] }, { id: 'hair', near: true, rows: ['hair', 'tint'] }, { id: 'body', rows: ['build', 'skin'] }, { id: 'clothes', rows: ['clothing', 'dye', 'linen'] }, { id: 'light', rows: ['thread'] }],
  // whole people to begin from
  starts: {
    navigator: { hair: 'crop', build: 'even', clothing: 'coat', skin: 'sand', dye: 'rust', face: 'calm', eyes: 'own', tint: 'own', linen: 'bone', thread: 'own' },
    weaver: { hair: 'long', build: 'slight', clothing: 'wrap', skin: 'clay', dye: 'saffron', face: 'soft', eyes: 'hazel', tint: 'black', linen: 'blush', thread: 'rose' },
    astronomer: { hair: 'curls', build: 'lean', clothing: 'cloak', skin: 'umber', dye: 'indigo', face: 'fine', eyes: 'amber', tint: 'own', linen: 'bone', thread: 'moon' },
    gardener: { hair: 'bun', build: 'heavy', clothing: 'jacket', skin: 'honey', dye: 'moss', face: 'open', eyes: 'green', tint: 'chestnut', linen: 'sand', thread: 'leaf' },
    pilot: { hair: 'shaved', build: 'broad', clothing: 'suit', skin: 'ebony', dye: 'sea', face: 'strong', eyes: 'own', tint: 'own', linen: 'ink', thread: 'sea' },
    keeper: { hair: 'braid', build: 'even', clothing: 'cloak', skin: 'pearl', dye: 'wine', face: 'elder', eyes: 'grey', tint: 'snow', linen: 'ash', thread: 'violet' },
  } },
  { id: 'robot', line: 'bronze and white ceramic, engraved', choices: [
    choice('head', ['ring', 'visor', 'lens', 'crest', 'dome']),
    choice('frame', ['even', 'slender', 'compact', 'heavy', 'tall']),
    choice('finish', names(FINISH), FINISH),
    choice('cloth', ['wrap', 'sash', 'tabard', 'mantle', 'bare']),
    choice('light', names(GLOW), GLOW),
  ] },
  { id: 'mantis', line: 'tall, jade, patient', choices: [
    choice('antennae', ['arcs', 'whips', 'plumes', 'curls', 'horns']),
    choice('shell', names(SHELL), SHELL),
    choice('wings', ['folded', 'short', 'fan', 'leaf', 'none']),
    choice('build', ['slender', 'stick', 'shield', 'small', 'great']),
    choice('wear', ['sash', 'bands', 'wrap', 'beads', 'bare']),
    choice('thread', names(THREAD), THREAD),
  ] },
  { id: 'octopus', line: 'eight arms and a collar of glass', choices: [
    choice('mantle', ['dome', 'round', 'point', 'fins', 'crown']),
    choice('skin', names(HIDE), HIDE),
    choice('marks', ['spots', 'rings', 'bands', 'stars', 'plain']),
    choice('arms', ['standing', 'curled', 'long', 'stout', 'webbed']),
    choice('collar', ['glass', 'woven', 'shells', 'torque', 'bare']),
    choice('thread', names(THREAD), THREAD),
  ] },
  { id: 'light', line: 'the orb’s own kin', choices: [
    choice('core', ['sphere', 'ring', 'heart', 'knot', 'helix']),
    choice('veil', ['shroud', 'ribbons', 'wings', 'pillar', 'halo']),
    choice('colour', names(AURA), AURA),
    choice('mood', ['calm', 'thinking', 'listening', 'excited', 'tender']),
    choice('wake', ['still', 'motes', 'thread', 'rings', 'echo']),
  ] },
];
export const KIND_IDS = KINDS.map((k) => k.id);
export const FIRST_KIND = 'human';
export const COUNT = KINDS.reduce((n, k) => n + k.choices.reduce((m, c) => m * c.options.length, 1), 0);

export const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[0];
export const cleanKind = (id) => (KIND_IDS.includes(id) ? id : FIRST_KIND);

// a kind as it was first drawn
export function freshLook(kind) {
  return Object.fromEntries(kindOf(kind).choices.map((c) => [c.id, c.options[0]]));
}
// whatever was kept, made into a look of this kind: what is not one of the five is the first
export function cleanLook(kind, any) {
  const look = freshLook(kind);
  if (any && typeof any === 'object') for (const c of kindOf(kind).choices) if (typeof any[c.id] === 'string' && c.options.includes(any[c.id])) look[c.id] = any[c.id];
  return look;
}
// one look for each of the five kinds
export function cleanLooks(any) {
  return Object.fromEntries(KIND_IDS.map((k) => [k, cleanLook(k, any && typeof any === 'object' ? any[k] : null)]));
}
export function randomLook(kind, rnd = Math.random) {
  return Object.fromEntries(kindOf(kind).choices.map((c) => [c.id, c.options[Math.min(c.options.length - 1, Math.floor(rnd() * c.options.length))]]));
}
// the colours a swatch shows for an option (one or two), or none where the option is a shape
// (`own` is the colour it comes to in this look)
export function swatchOf(kind, choiceId, option, look = null) {
  const c = kindOf(kind).choices.find((x) => x.id === choiceId), by = option === 'own' && c?.swatch && OWN_BY[choiceId], s = by ? OWN[choiceId][look?.[by]] || Object.values(OWN[choiceId])[0] : c?.swatch?.[option];
  return !s ? null : Array.isArray(s) ? s : [s];
}
