// human.js — THE HUMAN: the first of the five kinds (../kinds.js); its five choices are hair, build, clothing, skin and dye.
// Since 25 December 2026 (Colin: "can we make the characters much higher quality too?") it is a whole person on finer bones:
// one skin from the crown to the soles, hair in locks, clothes cut and sewn. All of that is in ../figures/ (person.js puts it
// together). This is the door the rest of the game comes in by, and it asks what it always asked.
// `as`: a person of the town (../folk.js bodyOfWords), in everyday clothes of their own colours; not one of the five a person chooses from
import { personOf } from '../figures/person.js';

export function createHuman(look, { lite = false, as = null, sealed = false } = {}) { return personOf(look, { lite, as, sealed }); }
