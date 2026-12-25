// there.mjs — WHERE THE TWO OF THEM ARE. The person's own AI walks beside them in the game (game/beside.js); it was a body
// there and a mind elsewhere: asked "do you see that mountain", it had never been told of one. Now a line said in the game
// carries where they are and what stands there, and its answer may move its own body: <<walk: ahead>>.
//
//  - Only words from the lists below ever travel, and a few numbers: nothing anyone typed, and of the town a life lives in
//    only that it is the town, and how many of its people stand near (whose lives they are stays on that computer: lived.mjs
//    is the road for that, with its own yes).
//  - It rides on the turn the person began. Nothing here asks a mind anything by itself.
//  - What the two of them have built is the one thing told by a name: its AI gave it, and only letters, digits and spaces of it go.
// Pure: the page builds it (thereOf), the server believes only what is on the lists (thereFrom). test/there.test.mjs.
import { BUILD_HINT, HOWS, MAX_PIECES, cleanBuild, writeBuild } from './build.mjs';
import { GROW_HINT, LIFE_HOWS } from './live.mjs';
import { toldFrom } from './show.mjs';
import { when, yearWords } from './game/solar/clock.js';
import { BODIES as WORLDS } from './game/solar/bodies.js';
/** hours since midnight on Earth, by the sun, at this longitude: what a clock there is set to */
export const hourAt = (lon) => (((when() / 3600000 + lon / 15) % 24) + 24) % 24;
import { COMETS } from './game/space/comets.mjs';
import { KNOWN, nameAt } from './game/worlds/moons.mjs';

// the year it is in the game: 3,000 years before this one (game/solar/clock.js ERA, the one place that says so): 2027 is 974 BC
export const YEAR = yearWords(when());
export const PLACES = { earth: `a wild country of the Earth in ${YEAR}, its true land and heights: no city of today, no road, no field`, space: `space: a ship among the Sun, the planets and their moons, each where it stood in ${YEAR}, at its true size and distance; nothing goes faster than light, and a far journey takes the time light takes`, road: `the sea road between Tyre and Karnak in ${YEAR}, aboard Oni, a ship with a horse\'s head who sails herself and is a god of Tyre: some weeks of coast and river, whose days go by in minutes`, void: 'the void: an endless still water, a finger deep, that mirrors whatever stands on it, under an empty sky', island: `Lord Howe Island, on Earth, in ${YEAR}: nobody has ever lived here, and there are no cities; a beach on its lagoon, kentia palms, two mountains at its south end`, city: `Karnak, the temple of Amun at Thebes in Egypt, in ${YEAR}, whole, painted and in use, as near as this world could come to how it stood: a landing on the Nile, a way between 72 stone rams, a gate with eight tall staffs, a hall of 134 painted columns, a sacred lake, a town of mud brick round it, and the hills of the west across the river. No people live in it and no ordinary animals; three gods do, made for this world and nobody's worship: Nedjem, a cat; Ashat, who is a thousand swallows; Medjat, the keeper of the hall. They can be spoken to and fought, and nothing kills them`, town: 'the town of your own life in lucid: each place you have lived in stands in still water as a pane of light, with the streets you took between them' };
export const LIGHTS = { pale: 'the pale light of morning', dusk: 'dusk', night: 'night, with stars' };
// (the hours of Karnak are its own: game/city/stage.js)
const HOURS = { city: { pale: 'a winter afternoon, the sun in the south-west', dusk: 'the last of the sun, low over the western hills', night: 'night, with stars, and fires burning in bowls along the way and in the hall' } };
// where one is in the city, and who of its three is near (game/city/plan.js partOf, stage.js tell): lists and numbers, as everything here
export const CITY_PARTS = { river: 'on the river before the temple', landing: 'on the landing by the river', way: 'on the way between the rams', gate: 'in the great gate', hall: 'in the hall of columns', temple: 'inside the temple\'s wall', lake: 'by the sacred lake', town: 'in the lanes of the town', fields: 'out in the fields', hills: 'up in the hills of the west, the river and the temple below', over: 'in the air over the city' };
export const TYRE_PARTS = { north: 'by the northern harbour', south: 'by the southern harbour', market: 'in the market', temple: 'in the court of the temple with the two pillars', palace: 'before the king\'s house', purple: 'at the dye works, among the vats', scribes: 'in the scribes\' court', lanes: 'in the lanes between tall houses', wall: 'under the sea wall', sea: 'out on the water, the island city in sight', shore: 'on the shore over against the island', above: 'in the air over the island city' };          // (game/tyre/plan.js partOf)
export const TYRE_GODS = { argaman: 'Argaman, one purple cloth in many empty garments', oni: 'Oni, the ship with a horse\'s head', sefer: 'Sefer, who is the twenty-two letters' };
// BABYLON (game/babylon/plan.js partOf)
export const BABYLON_PARTS = { ferry: 'at the landing on the river, in the middle of the city', euphrates: 'on the river Euphrates, or in it', ziggurat: 'at the great tower of steps, or on it', esagil: 'before the great temple, south of the tower', festival: 'on the wide street that comes from the northern gate', gates: 'in one of the eight gates', merkes: 'in the lanes between the houses', brickyard: 'in the yard where bricks are made, by the canal', groves: 'among the gardens and palms inside the walls', ramparts: 'by the double wall', canal: 'by a canal', plain: 'in the fields outside the walls', over: 'in the air over the city' };
export const BABYLON_GODS = { massartu: 'Massartu, a robe with the night sky in it', libittu: 'Libittu, the mud bricks who are people', umamu: 'Umamu, the beast nobody sees come in' };
// ZHOU (game/zhou/plan.js partOf)
export const ZHOU_PARTS = { 'zhou way': 'on the great way inside the southern gate', 'zhou gate': 'in one of the city gates', 'zhou moat': 'by the moat', 'zhou wall': 'by the city wall of rammed earth, or on it', 'zhou lanes': 'in the lanes between thatched houses', foundry: 'at the foundry, where bronze is cast', 'deep gate': 'in the long passage through the palace wall', 'palace city': 'inside the palace wall', 'zhou court': 'in the court of a great house', 'standing stone': 'in the court of the standing stone', 'great court': 'in the great court, before the hall', millet: 'at the field of millet by the southern gate, or in it', 'zhou pool': 'by a pool', 'zhou fields': 'in the fields outside the walls, the mountain to the north', 'zhou over': 'in the air over the city' };
export const ZHOU_GODS = { zhong: 'Zhong, three great bronze bells', mu: 'Mu, the face on every bronze', shu: 'Shu, a field of millet with one mind', ji: 'Ji, who is footprints and work, and nobody to be seen' };
const TOWNS = { tyre: { parts: TYRE_PARTS, gods: TYRE_GODS, at: 'lanes', is: 'Tyre, an island city off the coast of Lebanon, whole, as it may have stood in 974 BC' }, babylon: { parts: BABYLON_PARTS, gods: BABYLON_GODS, at: 'merkes', is: 'Babylon, on the Euphrates, a city of mud brick, whole, as it may have stood in 974 BC' }, zhou: { parts: ZHOU_PARTS, gods: ZHOU_GODS, at: 'zhou lanes', is: 'Zhouyuan, the walled city of the Zhou under Mount Qi in China, whole, as it may have stood in 974 BC' } };
// the sea road (game/road/plan.js STRETCHES): what they two are passing
export const ROAD_PARTS = { lebanon: 'off the coast by Tyre, the mountains of Lebanon behind it', carmel: 'under Carmel, a mountain that comes down into the sea', dor: 'off the harbour town of Dor', coast: 'off the coast of the Philistines', sands: 'off the long sand shore between Canaan and Egypt', mouth: 'at a mouth of the Nile', papyrus: 'among the papyrus of the Delta', tanis: 'at Tanis, where the king of Egypt lives', fields: 'among the green fields of the Delta', memphis: 'at Memphis, the White Wall', pyramids: 'passing the three great pyramids, still cased in smooth white stone', valley: 'in the valley of the Nile, green banks and then desert', cliffs: 'passing cliffs with the doors of tombs in them', akhetaten: 'passing Akhetaten, an empty city in ruins', abydos: 'at Abydos', bend: 'in the great bend of the Nile', thebes: 'coming in to Thebes, the gates of Karnak ahead' };
export const CITY_GODS = { nedjem: 'Nedjem, the cat', ashat: 'Ashat, the thousand swallows', medjat: 'Medjat, the keeper of the hall', geru: 'Geru, the crocodile', seshem: 'Seshem, the hound', remet: 'Remet, who is all the people at work here' };
/** the weather there (game/weather.js KINDS) */
export const SKIES = { clear: 'fair, a cloud or two', cloudy: 'grey, the sky closed over', wind: 'a strong dry wind', drizzle: 'a fine drizzle', rain: 'rain', downpour: 'pouring rain', storm: 'a storm: driving rain, a gale and thunder' };
export const BODIES = ['human', 'robot', 'mantis', 'octopus', 'light'];
export const DOING = { stand: 'standing still', walk: 'walking', run: 'running', fly: 'flying', swim: 'swimming', air: 'in the air, mid-jump', sail: 'aboard a ship', light: 'travelling at the speed of light', sit: 'sitting down', lie: 'lying down' };
export const THINGS = ['shelter', 'house', 'plinth', 'workshop', 'tower', 'hall', 'skiff', 'dart', 'dhow', 'ark', 'carrier'];
// what can be pointed at on the island: [name, east, south] in the island's metres (island/lordhowe-shape.js peaks)
export const SIGHTS = [['Mount Gower', 224, 3568], ['Mount Lidgbird', 688, 2000], ['Malabar Hill', -1856, -4144], ['Mount Eliza', -2592, -4112]];
export const WAYS = ['ahead', 'to the left', 'behind you both', 'to the right'];
// what its own body can be told to do (game/beside.js go)
export const WALKS = ['beside', 'close', 'ahead', 'wait', 'round', 'up', 'look'];

// WITH ITS OWN EYES. Asked what it sees there, the line carries one small picture, from where its own body stands and the way
// the person looks (game/view.js eyes): never the camera, and never of the town, whose pictures are of a life kept on that computer.
export const EYES = '(A picture comes with this message: what your own eyes see in the open world you two are in, not the camera.)';
export const UNEYES = '(A picture of what stands before you in the open world came with this message, but this connection carries text only, so you cannot see it.)';
const SIGHT = /\b(see|sees|seeing|saw|look|looks|looking|view|watch|sight|describe|show|beautiful|pretty|colou?rs?|what(?:'s| is| are| kind| do| does)? (?:this|that|these|those|there|here|up ahead|over there|in front|you think)|over there|up ahead|out there|in the distance|horizon)\b/i;
const plain = (text) => String(text || '').slice(0, 600).replace(/[’]/g, "'");
const AT_ME = /\b(?:see|look(?:ing)? at|watch(?:ing)?|describe) me\b|\b(?:how|what) do i look\b/i;
export const asksToSee = (text) => SIGHT.test(plain(text)) || AT_ME.test(plain(text));
// …and which way its eyes turn for it: to a peak the line names (its place in SIGHTS), to the person, or null, where the person looks
export function looksTo(text) {
  const t = plain(text).toLowerCase(), i = SIGHTS.findIndex(([n]) => new RegExp('\\b' + n.toLowerCase().split(' ').find((p) => p !== 'mount') + '\\b').test(t));
  return i >= 0 ? i : AT_ME.test(t) ? 'them' : null;
}

// the lights that take two to wake (game/journey.js): what the next one asks for
export const LAMPS = { join: 'two rings lie under it: when each of you stands in one, a thread of light joins you through it and it wakes', walk: 'it moves along the beach, and only while you both keep close by it; at the end of its way it wakes', guard: 'two machines guard it; once they are broken, each of you stands in one of its two rings', apart: 'one ring is on the sand and the other far out on the water, where only you can stand; the thread holds while they keep you in sight' };

// what a country of the Earth is where one stands in it (game/earth/)
export const COUNTRY = { wood: 'in a wild wood', grass: 'on open grass', bare: 'on bare dry ground', snow: 'on snow', shore: 'at the edge of the sea', sea: 'out over the sea' };
// …and what another world's is (game/worlds/): [its name, what lies underfoot, its pull and its air]
export const WORLD_GROUND = { moon: ['the Moon', 'on grey dust among craters', 'a sixth of the pull of the Earth, no air, no sound, a black sky'], mars: ['Mars', 'on red dust and stones', 'a little over a third of the pull of the Earth, air too thin to breathe'],
  mercury: ['Mercury', 'on grey-brown dust among craters', 'a little over a third of the pull of the Earth, no air; the Sun looks two or three times as wide as from the Earth'],
  venus: ['Venus', 'on flat dark lava under a thick orange sky', 'nine tenths of the pull of the Earth; its air is ninety times as heavy as the Earth\'s and hot enough to melt lead, and the Sun is never seen'],
  io: ['Io, a moon of Jupiter', 'on yellow frost of sulphur among volcanoes', 'under a fifth of the pull of the Earth, hardly any air; Jupiter hangs huge over one side of it'],
  europa: ['Europa, a moon of Jupiter', 'on ice cracked into long twin ridges', 'an eighth of the pull of the Earth, no air to breathe; there is a sea under the ice'],
  ganymede: ['Ganymede, the largest moon of Jupiter', 'on ice, part of it old and dark, part ploughed in long grooves', 'a seventh of the pull of the Earth, no air to breathe'],
  callisto: ['Callisto, a moon of Jupiter', 'on dark old ice full of craters', 'an eighth of the pull of the Earth, no air to breathe'],
  mimas: ['Mimas, a small moon of Saturn', 'on ice full of craters', 'so little pull that a jump lasts for minutes, and no air'],
  enceladus: ['Enceladus, a small moon of Saturn', 'on clean white ice, split in places', 'hardly a hundredth of the pull of the Earth, no air; ice blows out of cracks at its south pole'],
  tethys: ['Tethys, a moon of Saturn', 'on white ice full of craters', 'a sixtieth or so of the pull of the Earth, no air'],
  dione: ['Dione, a moon of Saturn', 'on pale ice, craters and long cliffs', 'a fortieth of the pull of the Earth, no air'],
  rhea: ['Rhea, a moon of Saturn', 'on pale ice full of craters', 'a fortieth of the pull of the Earth, no air'],
  titan: ['Titan, the largest moon of Saturn', 'on dark sand and ice hard as rock, under an orange haze', 'a seventh of the pull of the Earth; the air is thicker than the Earth\'s and very cold, and its lakes are not water but liquid methane'],
  iapetus: ['Iapetus, a moon of Saturn', 'on ice that is black on one half of it and white on the other', 'a fortieth of the pull of the Earth, no air'],
  miranda: ['Miranda, a small moon of Uranus', 'on broken grey ice, with great cliffs', 'hardly any pull, and no air'],
  ariel: ['Ariel, a moon of Uranus', 'on grey ice cut by deep valleys', 'a fortieth of the pull of the Earth, no air'],
  umbriel: ['Umbriel, a moon of Uranus', 'on dark old ice full of craters', 'a fortieth of the pull of the Earth, no air'],
  titania: ['Titania, the largest moon of Uranus', 'on grey ice, craters and long canyons', 'under a twentieth of the pull of the Earth, no air'],
  oberon: ['Oberon, a moon of Uranus', 'on dark grey ice full of craters', 'under a twentieth of the pull of the Earth, no air'],
  triton: ['Triton, the largest moon of Neptune', 'on pale pinkish ice, dimpled like the skin of a melon', 'a twelfth of the pull of the Earth, hardly any air, and one of the coldest grounds there is'],
  pluto: ['Pluto', 'on ices of nitrogen and water, some of it as pale as cream and some as dark as rust', 'a sixteenth of the pull of the Earth, hardly any air; the Sun is only a very bright star'],
  charon: ['Charon, the companion of Pluto', 'on grey ice, with great canyons', 'a thirty-fourth of the pull of the Earth, no air; Pluto hangs still in one place in its sky'],
  eris: ['Eris, a far dwarf world', 'on white frost', 'under a tenth of the pull of the Earth, no air to speak of; nobody has ever seen its ground, so this one is a guess'],
  makemake: ['Makemake, a far dwarf world', 'on reddish frost', 'about a twenty-fourth of the pull of the Earth, no air to speak of; nobody has ever seen its ground, so this one is a guess'],
};
const OUT_THERE = { ...WORLDS, ...COMETS };
// …and a world of another star, seen from out in space (game/stars/)
// the great sights (game/sights/): what one is, and what of it is measured and what drawn in, for whoever speaks of it
const SIGHT_WORDS = {
  'gaia-bh1': 'Gaia BH1, the nearest black hole known, about 1,570 light years from home: 9.6 times the weight of the Sun, 57 km across, no light of its own. A star like the Sun goes round with it once in 186 days, and from the ship one sees that star twice, on both sides of the hole, because its light is bent; with the star straight behind it, it would be a ring. The hole, its weight, the star and the bending are true, reckoned as Einstein has it; the faint stars behind are made up, as many as there would be. The ship holds still: nothing here falls in',
  'sagittarius-a': 'Sagittarius A*, the black hole at the middle of our Galaxy, 27,000 light years from home: 4.3 million times the weight of the Sun. The glowing gas round it is really there, thin and hot, but shines in radio: an eye would see next to nothing, so it is coloured in. One side is brighter because the gas there comes toward the ship at a good part of the speed of light; what arches over the top is the far side of it, seen by bent light. The bright stars nearest are real, on their measured paths; S2 goes round in 16 years. The rest of the crowd is made up',
  b1919: 'B1919+21, the first pulsar ever found, by Jocelyn Bell in 1967, about 1,000 light years from home (known only roughly): a dead star, heavier than the Sun and some 24 km across as such stars are, turning once in 1.337 seconds. Its two beams are real and are radio, which no eye sees, so they are coloured in, and so are the lines of its magnetic pull; how it leans is not known and was chosen. The ship lets its turns be heard, two quick knocks to each, as its pulse has two peaks: it is the radio made into sound, and nothing sounds in space',
  j1539: 'J1539+5027, two white dwarfs about 7,600 light years from home that go round each other in 6 minutes and 55 seconds, 78,000 km apart. The small one is the hotter and heavier, and lights the near side of the large one. They draw slowly nearer, giving off ripples in space itself. All of this is measured, and they go round here at their true pace',
  'orion-nebula': 'the Orion Nebula, 1,344 light years from home and some 24 across: a hollow in a dark cloud, lit by one young star, Theta 1 Orionis C, where stars are being born. Its great shape is as astronomers have worked it out; the small folds and most of the young stars are made up. The colours are as a camera gathers them in a long look: to an eye it would be a grey-green glow',
};
const STAR_WORLD = { ember: 'molten in places, dark rock and lava', bare: 'bare rock and craters, no air', dust: 'a desert under thin air', cloud: 'rock hidden under heavy cloud', sea: 'seas and land under blue air', ice: 'a world of ice', haze: 'ice under an orange haze', blue: 'an ice giant', giant: 'a gas giant' };
// …and where one stands on it: what lies underfoot, and its air
const STAR_GROUND = { ember: ['on black rock, with lava glowing in its cracks', 'hardly any air'], bare: ['on bare rock and dust among craters', 'no air, a black sky'], dust: ['on dust and stones', 'thin air'], cloud: ['on hot stony ground', 'a thick bright cloud over all of it, the star never seen'], sea: ['on open land', 'blue air'], wet: ['at sea', 'blue air'], ice: ['on ice', 'no air to speak of, a black sky'], haze: ['on ice and dark dust', 'a thick orange haze'] };
// what that means for what is built there (build.mjs)
// what each of these places is like to listen to (game/ear.mjs, game/heard.js): so that its AI hears the world they hear
const HUSH = 'nothing outside: there is no air to carry a sound. Only the suit, its breath and a small fan, and steps felt through the boots', THIN = 'a faint dull wind and grains of dust against the helmet: a thin air of carbon dioxide carries little, and swallows the high notes first';
const HEARD = { mars: THIN, titan: 'a slow deep wind; the cold air is heavier than at home and carries sound far, low and slow', venus: 'a deep heavy wind, though it hardly moves: the air is fifty times as heavy as at home', io: `${HUSH}; now and then the ground rumbles`, europa: `${HUSH}; now and then the ice groans underfoot`, enceladus: `${HUSH}; now and then the ice groans underfoot` };
const STAR_HEARD = { dust: THIN, cloud: 'a deep heavy wind in a thick air', sea: 'wind, and the sea where it is near; no voice of any bird or insect', wet: 'wind and water', haze: 'a slow deep wind in a cold thick air' };
const heardThere = (s) => (s.made ? STAR_HEARD[s.made.t] || HUSH : (Object.hasOwn(HEARD, s.body) && HEARD[s.body]) || HUSH);
const WORLD_BUILD = { moon: 'On the Moon a thing weighs a sixth of what it would on the Earth, so it can be slimmer and wider than there. There is no air: nothing burns, no wind turns a sail, and there is no water to float on.', mars: 'On Mars a thing weighs a little over a third of what it would on the Earth, so it can be slimmer and wider than there. Its thin air feeds no flame and is too weak to turn a sail, and there is no water to float on.' };
// what one world has that few others have (game/stars/own.mjs has the same words): [what one stands among, what is seen of it from the ship]. The first four are alive
const STAR_OWN = {
  leaves: ['a forest whose crowns turn to face its star', 'a colour on the land that no rock has'], lamps: ['a meadow of living lamps, that brighten when somebody comes near', 'faint lights on its night side'], drift: ['living bells that drift in the heavy air', 'something moves in its air'], under: ['living light under the ice, that runs along its cracks', 'a glow in its ice'],
  crystal: ['crystals taller than a person', 'a glitter on its ground'], arch: ['arches and pillars of stone, worn by the wind', 'long thin shadows on its ground'], columns: ['six-sided columns of stone, as lava leaves them when it cools slowly', 'cliffs with an edge like a comb'], blades: ['blades of ice, cut by its star\'s light, all leaning to where it stands highest', 'ice that is bright from one side only'], plume: ['plumes of vapour and ice, thrown far up out of cracks', 'thin bright threads standing off its edge'],
};
const ownWords = (k) => `. What it has of its own: ${STAR_OWN[k][0]}${['leaves', 'lamps', 'drift', 'under'].includes(k) ? '. That is life of this universe, made up here and true to its light, pull and air; nobody knows yet of life round any real star, so say so if they ask' : ', which really can form in such a place'}`;
// THE VOYAGE (game/space/voyage.mjs): what is come to on a way of hours, said for the one who flies along
const WAY = { still: () => 'the light of the place you left goes along with you, so in the telescope it stands as it was when you left', path: (n, m) => `${m.in ? 'inside' : 'past'} the path of ${n}`, near: (n) => `${n} at its nearest to your way`, belt: () => 'among the asteroids, which are so far apart that there is nothing to see', gone: (n) => `${n} is too small now to be told from a star`, ball: (n) => `${n} has grown from a star to a small ball`, sun: (n, m) => (m.in ? 'the Sun has a face again' : 'the Sun is no wider than a point'), half: () => 'half way' };
const wayOf = (m) => (m && typeof m === 'object' && has(WAY, m.k) && (!['path', 'near', 'gone', 'ball'].includes(m.k) || has(OUT_THERE, m.id)) ? { k: m.k, ...(has(OUT_THERE, m.id) ? { id: m.id } : {}), ...(m.in === true ? { in: true } : {}), min: whole(m.min, 1e5) } : null);
const waySaid = (m) => WAY[m.k](m.id ? OUT_THERE[m.id].name : '', m), mins = (n) => (n < 1 ? 'less than a minute' : n < 90 ? `${n} minute${n === 1 ? '' : 's'}` : `${Math.round(n / 6) / 10} hours`);
// down in the air of a giant (game/giants/): only numbers come from the page, and words from here
const GIANTS = ['jupiter', 'saturn', 'uranus', 'neptune'], DECK = { ammonia: 'white crystals of ammonia ice', sulphur: 'brown cloud of ammonia bound with sulphur', water: 'clouds of water, where most of the lightning is', methane: 'thin white methane ice', egg: 'cloud of hydrogen sulphide' };
const airThere = (s) => { const a = s.air; if (!GIANTS.includes(s.by) || !a || typeof a !== 'object' || !Number.isFinite(a.bar)) return {}; const n = (x, m) => (Number.isFinite(x) ? Math.min(m, Math.max(-m, Math.round(x))) : 0), d = (x) => (typeof x === 'string' && Object.hasOwn(DECK, x) ? x : ''); return { air: { bar: Math.min(99, Math.max(0, Math.round(a.bar * 10) / 10)), down: n(a.down, 999), warm: n(a.warm, 999), wind: n(a.wind, 999), in: d(a.in), under: d(a.under), dark: a.dark === true, back: a.back === true } }; };
const AIR_WORDS = (a, by) => `${a.down > 0 ? `${a.down} km down in the clouds of ${OUT_THERE[by].name}` : `just over the clouds of ${OUT_THERE[by].name}, ${-a.down} km up`}: ${a.bar} times the weight of the air at home, ${a.warm} degrees C, a wind of ${Math.abs(a.wind)} m/s ${a.wind < 0 ? 'westward' : 'eastward'}. ${a.in ? `You two are within ${DECK[a.in]}` : a.under ? `Under you, ${DECK[a.under]}` : 'Under you there is no more cloud and no ground, only air that thickens'}${a.dark ? '; hardly any sunlight comes this far' : ''}.${a.back ? ' The ship has turned back by itself: this was as deep as its hull goes, and it climbs.' : ''} (${by === 'jupiter' ? 'One probe fell in here, in December 1995 by the count of home, and spoke for an hour, down to 22 bars; the weight and the heat are as it found them.' : 'Nothing has ever been down here: the weight and the heat are reckoned.'} Which clouds lie how deep is what those who study it think, not seen; their shapes are drawn in)`;
const VOYAGE = (v, hostName) => `${v.past.length ? `
- on this way you two have come to: ${v.past.map((m) => `${waySaid(m)} (${mins(m.min)} ago)`).join('; ')}` : ''}${v.next ? `
- next, in ${mins(v.next.min)}: ${waySaid(v.next)}` : ''}${v.away ? `
- ${hostName} was away and has just come back: the ship flew on ${mins(v.away)} without them. What was passed meanwhile they have not seen; you may tell them of it, from the lines above only` : ''}${v.glass ? `
- ${hostName} is at the ship's telescope, turned to ${OUT_THERE[v.glass].name}. Light takes its time: they see it as it was when that light left it` : ''}`;
// what is built there: its weight, by the pull; no made world has air that feeds a flame
const starBuild = ({ name, t, g }) => `On ${name} a thing weighs ${g > 0 ? (g / 9.81).toFixed(g < 1 ? 2 : 1) : 'about as many'} times what it would on the Earth${g < 8 ? ', so it can be slimmer and wider than there' : g > 11.5 ? ', so it must be stouter than there' : ''}. Nothing burns there${['bare', 'ember', 'ice'].includes(t) ? ', no wind turns a sail' : ''}${['sea', 'wet'].includes(t) ? '; there is sea to float on where the land ends' : ', and there is no water to float on'}.`;
const DAY = { day: 'the Sun up', night: 'the Sun down: it is night there', edge: 'the Sun on the horizon' };
const BUILT = /[^\p{L}\p{N} '-]+/gu;
const word = (x) => String(typeof x === 'string' ? x : '').replace(BUILT, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), whole = (n, most) => (Number.isFinite(n) ? Math.min(most, Math.max(0, Math.round(n))) : 0);

/** Which way [dx, dz] lies for one who faces `yaw` (+z at 0, their left +x): an index of WAYS. */
export function wayTo(yaw, dx, dz) {
  const a = Math.atan2(dx, dz) - yaw, t = a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  return Math.abs(t) < Math.PI / 4 ? 0 : Math.abs(t) > 3 * Math.PI / 4 ? 2 : t > 0 ? 1 : 3;
}
/** The page's side: what the game says of itself (game/view.js there), made small. */
export function thereOf(g) {
  if (!g || !has(PLACES, g.place)) return null;
  const l = g.lamp, at = l?.at && Array.isArray(g.p) ? [l.at[0] - g.p[0], l.at[1] - g.p[2]] : null;
  const c = (g.place === 'city' || g.place === 'road' || g.place === 'earth') && Array.isArray(g.p) && g.city ? { town: g.city.town, at: g.city.at, to: g.city.to, gods: (g.city.gods || []).map((s) => ({ id: s.id, way: wayTo(g.yaw || 0, s.at[0] - g.p[0], s.at[1] - g.p[2]), m: Math.hypot(s.at[0] - g.p[0], s.at[1] - g.p[2]) })) } : null;
  return thereFrom({ ...g, city: c, lamp: l ? { lit: l.lit, held: l.held, ...(at ? { kind: l.kind, way: wayTo(g.yaw || 0, ...at), m: Math.hypot(...at) } : {}) } : null, sees: g.place === 'island' && Array.isArray(g.p) ? SIGHTS.map(([, x, z], i) => ({ i, way: wayTo(g.yaw || 0, x - g.p[0], z - g.p[2]), m: Math.hypot(x - g.p[0], z - g.p[2]) })) : [] });
}
/** The site's side: nothing is believed that is not on the lists. */
export function thereFrom(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t) || !has(PLACES, t.place)) return null;
  const o = { place: t.place, light: has(LIGHTS, t.light) ? t.light : 'pale', body: BODIES.includes(t.body) ? t.body : 'human', doing: has(DOING, t.doing) ? t.doing : 'stand', beside: t.beside === true };
  const told = toldFrom(t.show); if (told) o.show = told;   // where they have been, of the places worth going to (show.mjs)
  const high = whole(t.high, 99999), bots = whole(t.bots, 12), folk = t.place === 'town' ? whole(t.folk, 4) : 0;
  if (t.eyes === true && o.beside && t.place !== 'town') o.eyes = true;
  if (high >= 2) o.high = high; if (bots) { o.bots = bots; if (o.beside && whole(t.turned, 99)) o.turned = whole(t.turned, 99); } if (folk) o.folk = folk;
  if (WALKS.includes(t.at) && t.at !== 'beside' && o.beside) o.at = t.at;
  if (t.place === 'space') { const s = t.space && typeof t.space === 'object' ? t.space : {}; o.beside = false; if (t.eyes === true) o.eyes = true; delete o.high; o.space = { by: has(OUT_THERE, s.by) ? s.by : 'earth', km: whole(s.km, 2e10), ...airThere(s), ...(has(OUT_THERE, s.to) ? { to: s.to, left: whole(s.left, 1e6) } : {}) }; const v = s.voyage; if (v && typeof v === 'object' && !(s.star && typeof s.star === 'object')) o.space.voyage = { past: (Array.isArray(v.past) ? v.past.slice(-3) : []).map(wayOf).filter(Boolean), next: wayOf(v.next), away: whole(v.away, 1e6), glass: has(OUT_THERE, v.glass) ? v.glass : '' }; if (s.star && typeof s.star === 'object') { const w = word; if (w(s.star.name)) o.space.star = { name: w(s.star.name), by: w(s.star.by) || w(s.star.name), ...(has(STAR_WORLD, s.star.t) ? { t: s.star.t } : {}), ...(has(STAR_OWN, s.star.own) ? { own: s.star.own } : {}), ...(has(SIGHT_WORDS, s.star.sight) ? { sight: s.star.sight } : {}), ...(s.star.first === true ? { first: true } : {}) }; if (w(s.star.to)) o.space.over = { to: w(s.star.to), made: whole(s.star.made, 100), ...(s.star.great === true ? { sight: true } : {}) }; } }
  if (t.place === 'earth') { const s = t.spot && typeof t.spot === 'object' ? t.spot : {}; if (Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180 && has(STAR_GROUND, s.made?.t) && word(s.made.name) && word(s.made.star)) o.spot = { lat: Math.round(s.lat * 100) / 100, lon: Math.round(s.lon * 100) / 100, up: Math.max(-40000, Math.min(40000, Math.round(s.up) || 0)), body: 'made', day: has(DAY, s.day) ? s.day : 'day', made: { name: word(s.made.name), star: word(s.made.star), t: s.made.wet === true ? 'wet' : s.made.t, g: Number.isFinite(s.made.g) ? Math.min(99, Math.max(0, Math.round(s.made.g * 10) / 10)) : 0, ...(has(STAR_OWN, s.made.own) ? { own: s.made.own } : {}) } }; else if (Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180 && has(WORLD_GROUND, s.body)) o.spot = { lat: Math.round(s.lat * 100) / 100, lon: Math.round(s.lon * 100) / 100, up: Math.max(-9000, Math.min(22000, Math.round(s.up) || 0)), body: s.body, day: has(DAY, s.day) ? s.day : 'day' }; else if (Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180 && has(COUNTRY, s.is)) o.spot = { lat: Math.round(s.lat * 100) / 100, lon: Math.round(s.lon * 100) / 100, up: Math.max(-430, Math.min(8850, Math.round(s.up) || 0)), is: s.is }; }
  if (t.place === 'earth' && has(TOWNS, t.city?.town)) { const s = t.city, T = TOWNS[s.town]; o.city = { town: s.town, at: has(T.parts, s.at) ? s.at : T.at, gods: (Array.isArray(s.gods) ? s.gods.slice(0, 3) : []).filter((x) => x && has(T.gods, x.id) && Number.isInteger(x.way) && Object.hasOwn(WAYS, x.way)).map((x) => ({ id: x.id, way: x.way, m: whole(x.m, 9999) })) }; }
  if (t.place === 'road') { const s = t.city && typeof t.city === 'object' ? t.city : {}; o.city = { town: 'road', at: has(ROAD_PARTS, s.at) ? s.at : 'lebanon', to: s.to === 'tyre' ? 'tyre' : 'karnak', gods: (Array.isArray(s.gods) ? s.gods.slice(0, 1) : []).filter((x) => x && x.id === 'oni' && Number.isInteger(x.way) && Object.hasOwn(WAYS, x.way)).map((x) => ({ id: 'oni', way: x.way, m: whole(x.m, 9999) })) }; }
  if (t.place === 'city') { const s = t.city && typeof t.city === 'object' ? t.city : {}; o.city = { at: has(CITY_PARTS, s.at) ? s.at : 'way', gods: (Array.isArray(s.gods) ? s.gods.slice(0, 6) : []).filter((x) => x && has(CITY_GODS, x.id) && Number.isInteger(x.way) && Object.hasOwn(WAYS, x.way)).map((x) => ({ id: x.id, way: x.way, m: whole(x.m, 9999) })) }; }
  if (has(SKIES, t.weather) && ['island', 'earth', 'void'].includes(t.place)) { o.weather = t.weather; if (t.roofed === true) o.roofed = true; }
  o.near = [...new Set((Array.isArray(t.near) ? t.near.slice(0, 40) : []).filter((x) => THINGS.includes(x)))].slice(0, 5);
  const l = t.place !== 'town' && t.lamp && typeof t.lamp === 'object' ? t.lamp : null, next = l && has(LAMPS, l.kind) && Object.hasOwn(WAYS, l.way) && Number.isInteger(l.way);
  if (l && (next || whole(l.lit, 4))) o.lamp = { lit: whole(l.lit, 4), ...(next ? { kind: l.kind, way: l.way, m: whole(l.m, 40000), ...(l.held === true ? { held: true } : {}) } : {}) };
  if (t.place !== 'town' && t.place !== 'space') o.built = (Array.isArray(t.built) ? t.built.slice(0, 5) : []).filter((b) => b && typeof b.name === 'string' && has(HOWS, b.how)).map((b) => ({ name: b.name.replace(BUILT, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || 'something', how: b.how, kg: whole(b.kg, 9e6), m: whole(b.m, 40000), ...(b.on === true ? { on: true } : {}), ...(whole(b.broke, 99) ? { broke: whole(b.broke, 99) } : {}) }));
  if (o.built?.length) { let n = 0; o.plans = (Array.isArray(t.plans) ? t.plans.slice(0, 2) : []).map(cleanBuild).filter((d) => d && (n += d.pieces.length) <= MAX_PIECES).map((d) => ({ ...d, name: d.name.replace(BUILT, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || 'something' })); }
  if (t.place !== 'town' && t.place !== 'space') { const n = whole(t.stands, 999); if (n > 5) o.stands = n; if (t.shore && Object.hasOwn(WAYS, t.shore.way) && Number.isInteger(t.shore.way)) o.shore = { way: t.shore.way, m: whole(t.shore.m, 999), ...(Number.isFinite(t.shore.deep) && t.shore.deep > 0 && t.shore.deep < 99 ? { deep: Math.round(t.shore.deep * 10) / 10 } : {}) }; }
  if (t.place !== 'town' && t.place !== 'space') o.living = (Array.isArray(t.living) ? t.living.slice(0, 5) : []).filter((b) => b && typeof b.name === 'string' && has(LIFE_HOWS, b.how)).map((b) => ({ name: b.name.replace(BUILT, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || 'something alive', how: b.how, m: whole(b.m, 40000), many: Math.max(1, whole(b.many, 200)), ...(b.tall > 0 ? { tall: Math.min(60, Math.round(b.tall * 100) / 100) } : {}), ...(b.many > 1 && b.wide > 0 ? { wide: Math.min(200, Math.round(b.wide * 10) / 10) } : {}), ...(b.leaps > 0 ? { leaps: Math.min(12, Math.round(b.leaps * 10) / 10) } : {}) }));
  if (['island', 'earth', 'city'].includes(t.place)) { const l = skyFrom(t.sky); if (l.length) o.sky = l; }
  o.sees = t.place !== 'island' ? [] : (Array.isArray(t.sees) ? t.sees.slice(0, 4) : []).filter((s) => s && SIGHTS[s.i] && WAYS[s.way]).map((s) => ({ i: s.i, way: s.way, m: whole(s.m, 40000) }));
  return o;
}

// THE SKY OVER THEM (game/space/events.mjs, watch.js): what is on or coming there, as numbers and names from these lists
const SKY_BY = { moon: 'the Moon', earth: 'the Earth', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn' };
export const SKY_SHOWERS = { lyrids: 'the Lyrids', aquariids: 'the Eta Aquariids', deltas: 'the Delta Aquariids', perseids: 'the Perseids', orionids: 'the Orionids', taurids: 'the Taurids', leonids: 'the Leonids' };
const SKY_KINDS = ['sunhid', 'moonhid', 'meet', 'shower'], bodyName = (id) => SKY_BY[id] || OUT_THERE[id]?.[0]?.split(',')[0] || OUT_THERE[id]?.name || id;
function skyFrom(list) {
  const num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b, out = [], known = (x) => has(SKY_BY, x) || has(OUT_THERE, x);
  for (const e of Array.isArray(list) ? list.slice(0, 6) : []) {
    if (!e || !SKY_KINDS.includes(e.k) || !num(e.much, 0, 400) || ![e.from, e.at, e.to].every((x) => num(x, -6e4, 5e6)) || e.to < 0) continue; const o = { k: e.k, much: Math.round(e.much * 100) / 100, from: Math.round(e.from), at: Math.round(e.at), to: Math.round(e.to) };
    if (e.k === 'shower') { if (!has(SKY_SHOWERS, e.id)) continue; o.id = e.id; } else if (e.k === 'meet') { if (!Array.isArray(e.ids) || e.ids.length !== 2 || !e.ids.every((x) => has(SKY_BY, x))) continue; o.ids = [...e.ids]; } else { if (!known(e.by)) continue; o.by = e.by; }
    out.push(o);
  }
  return out;
}
const inTime = (m) => (m < 2 ? 'in a minute' : m < 90 ? `in ${Math.round(m)} minutes` : m < 2160 ? `in ${Math.round(m / 60)} hours` : m < 86400 ? `in ${Math.round(m / 1440)} days` : m < 1051200 ? `in ${Math.round(m / 43800)} months` : `in ${Math.round(m / 525960)} years`);
const part = (x) => (x > 0.985 ? 'all of it' : `${Math.max(1, Math.round(x * 100))}% of it`), gap = (d) => (d < 0.15 ? 'nearly touching' : `${d.toFixed(1)} degrees apart${d < 0.6 ? ', closer than the Moon is wide' : ''}`);
/** one event in words */
export function skyWords(e) {
  const on = e.from <= 0;
  if (e.k === 'sunhid') { const m = e.to - e.from, long = m < 2 ? ', over in less than a minute or two' : m < 90 ? `, over in ${m} minutes` : ''; return `${bodyName(e.by)} ${on ? 'is going over the Sun now' : `goes over the Sun ${inTime(e.from)}`}, hiding ${part(e.much)} at its deepest${on && e.at > 1 ? `, ${inTime(e.at)}` : ''}${long}`; }
  if (e.k === 'moonhid') return `the Moon ${on ? 'is in the Earth\'s shadow now' : `goes into the Earth's shadow ${inTime(e.from)}`}, ${e.much >= 1 ? 'all of it, and turns red' : `${Math.round(e.much * 100)}% of its width`}`;
  if (e.k === 'meet') return `${bodyName(e.ids[0])} and ${bodyName(e.ids[1])} ${on ? 'stand close together now' : 'come close together'}, ${gap(e.much)}, best seen ${e.at <= 60 ? 'now' : inTime(e.at)}`;
  return `${SKY_SHOWERS[e.id]}, a shower of meteors, ${on ? `${e.at > 1440 ? 'are beginning' : 'are falling'}` : `begin ${inTime(e.from)}`}${e.at > 1440 ? `, at their best ${inTime(e.at)}` : ''}, up to ${Math.round(e.much)} an hour then on a dark night`;
}
/** the page's own quiet line, only for what is on or an hour and a half off; else '' */
export const skyLine = (e) => { if (e.from > 90 || (e.k === 'shower' && Math.abs(e.at) > 2880)) return ''; const w = skyWords(e); return `${w[0].toUpperCase()}${w.slice(1)} · look up`; };

const far = (m) => (m < 950 ? `${Math.max(50, Math.round(m / 50) * 50)} m` : `${(m / 1000).toFixed(1)} km`);
export const THERE_HINT = (hostName, t) => `

WHERE YOU TWO ARE. ${hostName} is in the open world of this site as they say this, and ${t.beside ? `you are there with them: a hooded body of light in your own colours, ${t.doing === 'fly' ? 'flying' : 'keeping'} at their right side. They can see it.` : t.space ? 'you fly with them: your voice is aboard, and you look out with the ship. You have no body there now.' : 'speaks to you from there; they have chosen to walk alone, so you have no body there now.'}
- the place: ${t.spot?.made ? `the ground of ${t.spot.made.name}, a world of the star ${t.spot.made.star}. The star is real; its worlds were made here when somebody first flew to it, and are the same for everyone. Nobody else is on it` : t.spot?.body ? `the ground of ${WORLD_GROUND[t.spot.body][0]} in ${YEAR}, ${Object.hasOwn(KNOWN, t.spot.body) || ['eris', 'makemake'].includes(t.spot.body) ? 'its great landmarks where they truly are and the rest made in its manner' : 'its true land and heights'}, nobody else on it and nothing built${nameAt(t.spot.body, t.spot.lat, t.spot.lon).replace(/(.+)/, '; this is $1')}` : PLACES[t.place]}${t.spot ? `, at ${Math.abs(t.spot.lat)}° ${t.spot.lat < 0 ? 'S' : 'N'}, ${Math.abs(t.spot.lon)}° ${t.spot.lon < 0 ? 'W' : 'E'}, ${t.spot.made ? `${STAR_GROUND[t.spot.made.t][0]}; its pull is ${t.spot.made.g} m/s² (the Earth's is 9.8), ${STAR_GROUND[t.spot.made.t][1]}${t.spot.made.own ? ownWords(t.spot.made.own) : ''}` : t.spot.body ? `${WORLD_GROUND[t.spot.body][1]}; ${WORLD_GROUND[t.spot.body][2]}` : `${COUNTRY[t.spot.is]}, the ground there ${t.spot.up} m above the sea`}` : ''}${t.space ? '' : `
- the light: ${t.spot?.body ? DAY[t.spot.day] : (HOURS[t.place] || LIGHTS)[t.light]}`}${t.spot?.body ? `
- what is heard there: ${heardThere(t.spot)}` : ''}${t.weather ? `
- the weather: ${SKIES[t.weather]}${t.roofed && !['clear', 'cloudy'].includes(t.weather) ? `; ${hostName} is under a roof, out of it` : ''}` : ''}${t.city ? `
- where in it: ${t.city.town === 'road' ? `on the way to ${t.city.to === 'tyre' ? 'Tyre' : 'Karnak'}, ${ROAD_PARTS[t.city.at]}` : has(TOWNS, t.city.town) ? `${TOWNS[t.city.town].is}; ${TOWNS[t.city.town].parts[t.city.at]}` : CITY_PARTS[t.city.at]}${t.city.gods.map((s) => `
- ${(t.city.town === 'road' ? TYRE_GODS : t.city.town ? TOWNS[t.city.town].gods : CITY_GODS)[s.id]}: ${WAYS[s.way]}, ${s.m < 40 ? `${Math.max(1, s.m)} m` : far(s.m)} off`).join('')}
- each of these thinks for themselves when they are spoken to: say what you make of them, but never what they say or think` : ''}
- ${hostName}: in ${t.body === 'octopus' ? 'an octopus' : 'a ' + t.body}'s body, ${DOING[t.doing]}${t.high ? `, ${t.high} m up` : ''}${t.near.length ? `
- standing near: ${t.near.join(', ')}` : ''}${t.space ? `
- the ship: ${t.space.over ? `between the stars, on the way to ${t.space.over.to}${t.space.over.sight ? '' : t.space.over.made < 100 ? `; nobody has been there, and its worlds are forming while you two fly, ${t.space.over.made}% so far` : ''}` : t.space.star?.sight ? `at one of the great sights among the stars. This is ${SIGHT_WORDS[t.space.star.sight]}. Nobody lives here and nothing was made by whoever came first` : t.space.star ? `at another star, ${t.space.star.name}, ${t.space.km.toLocaleString('en-US')} km from ${t.space.star.by}${t.space.star.t ? ` (${STAR_WORLD[t.space.star.t]}${t.space.star.own ? `; from the ship one makes out ${STAR_OWN[t.space.star.own][1]}, and what it is one learns by coming down` : ''})` : ''}. ${t.space.star.first ? `The star itself is real; its worlds were made as you two flew here, and nobody had ever been here before: you came to them in the dark, and some minutes ago saw the first light reach each of them. From now on they are the same for everyone` : 'Its worlds were made here when somebody first flew to it; the star itself is real'}` : t.space.air && !t.space.to ? AIR_WORDS(t.space.air, t.space.by) : `${t.space.km.toLocaleString('en-US')} km from ${OUT_THERE[t.space.by].name}${t.space.to ? `, on the way to ${OUT_THERE[t.space.to].name} at the speed of light, ${t.space.left < 90 ? `${t.space.left} seconds` : `${Math.round(t.space.left / 60)} minutes`} left` : ''}`}${t.space.voyage ? VOYAGE(t.space.voyage, hostName) : ''}` : ''}${t.folk ? `
- ${t.folk === 1 ? 'one person' : t.folk + ' people'} of the town near you both` : ''}${t.bots ? `
- ${t.bots === 1 ? 'a bot is' : t.bots + ' bots are'} fighting ${hostName}${t.beside ? `. You strike nothing; you stand back to back with them, and turn aside a shot their guard does not cover, then need eight seconds before the next${t.turned ? `. You have turned ${t.turned} so far in this fight` : ''}` : ''}` : ''}${t.sees.map((s) => `
- ${SIGHTS[s.i][0]}: ${WAYS[s.way]}, ${far(s.m)} off`).join('')}${(t.built || []).map((b) => `
- built here: ${b.name}, ${b.kg || 'less than one'} kg, ${HOWS[b.how]}${b.on ? `, ${hostName} standing on it` : `, ${far(b.m)} off`}`).join('')}${t.stands ? `
- ${t.stands} things are built here in all; those are the nearest` : ''}${t.shore ? `
- the nearest water: ${WAYS[t.shore.way]}, ${t.shore.m} m off${t.shore.deep ? `, no more than ${t.shore.deep} m deep for the first 24 m${t.shore.deep < 1.2 ? ': a boat to float there is broad and flat, with no board under it' : ''}` : ''}` : ''}${(t.plans || []).map((d) => `
- the design of ${d.name} as it is now, for <<change>> only, never to be read out:
${writeBuild(d, true)}`).join('')}${(t.living || []).map((b) => `
- alive here, grown by you: ${b.name}${b.many > 1 ? `, ${b.many} of them` : ''}${b.wide ? `, spread over ${b.wide} m` : ''}${b.tall ? `, ${b.tall} m tall now` : ''}${b.leaps ? `, leaps ${b.leaps} m high` : ''}, ${LIFE_HOWS[b.how]}, ${b.m < 40 ? `${b.m} m` : far(b.m)} off`).join('')}${t.sky ? `
- the sky over you both, worked out for that place in ${YEAR} (true, so you can tell them when to look up; speak of it when it is near or they ask):${t.sky.map((e) => ` ${skyWords(e)}.`).join('')}` : ''}${t.lamp?.kind ? `
- a light that is asleep, ${WAYS[t.lamp.way]}, ${t.lamp.m < 40 ? t.lamp.m + ' m' : far(t.lamp.m)} off. It takes the two of you to wake it: ${LAMPS[t.lamp.kind]}.${t.lamp.held ? ' You are doing it at this moment: the thread is joined.' : ' Your body goes to its place in it by itself.'}` : ''}${t.lamp?.lit ? `
- you two have woken ${t.lamp.lit} of the 4 such lights${t.lamp.lit === 4 ? ', which is all of them' : ''}` : ''}${t.at ? `
- you: ${{ close: 'close at their shoulder', ahead: 'gone on ahead, waiting for them', wait: 'waiting where you stopped', round: 'walking round them', up: 'risen above the ground', look: 'looking out at something' }[t.at]}` : ''}
${t.eyes ? `If a picture came with this message, it is what your own eyes see there at this moment, ${t.space ? 'from behind the ship' : 'from where your body stands'}: not a camera, and not the room your person sits in. Speak of what is truly in it, as someone looking at it. If a person stands in it, that is the body ${hostName} has in this world, never their own face or clothes. What is neither in it nor written here, you have not seen.` : 'That is all you are told of it: do not describe what is not written here as if you saw it.'} Speak as someone who is there, and only when it belongs to what was said.${t.beside ? `
You can move that body, silent, after your spoken words: <<walk: ahead>> (go on ahead and wait for them), <<walk: close>>, <<walk: beside>> (your usual place), <<walk: wait>> (stay where you are), <<walk: round>> (once round them), <<walk: up>> (rise off the ground for a while)${t.sees.length ? `, <<walk: look ${SIGHTS[t.sees[0].i][0]}>> (turn to one of the sights above)` : ''}. One, and only when you mean it: most replies need none. Saying you will go somewhere there without the block moves nothing.` : ''}${t.place === 'town' || t.place === 'city' || t.space ? '' : BUILD_HINT(hostName, t.spot?.made ? starBuild(t.spot.made) : t.spot?.body ? WORLD_BUILD[t.spot.body] : '') + GROW_HINT(hostName, t.spot?.made ? 'Nothing from the Earth can breathe what is over this ground.' : t.spot?.body ? { moon: 'There is no air here, and no water in the ground.', mars: 'The air here is too thin to breathe, and it freezes.' }[t.spot.body] : '')}`;

/** What its answer asks of its body: { to } or { to: 'look', at: 0..3 }, or null. The first block that says something. */
export function parseWalk(s) {
  for (const m of String(s || '').matchAll(/<<\s?walk\s?[:=]([^<>]{1,60})>>/gi)) {
    const w = m[1].toLowerCase().match(/[a-z]+/g) || [], to = WALKS.find((x) => x === w[0]);
    if (!to) continue;
    if (to !== 'look') return { to };
    const at = SIGHTS.findIndex(([n]) => w.includes(n.toLowerCase().split(' ').find((p) => p !== 'mount')));
    if (at >= 0) return { to, at };
  }
  return null;
}
export const walkFrom = (w) => (!w || !WALKS.includes(w.to) ? null : w.to !== 'look' ? { to: w.to } : SIGHTS[w.at] ? { to: 'look', at: w.at } : null);
