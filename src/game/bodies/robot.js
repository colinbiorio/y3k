// robot.js — THE ROBOT, the second of the five kinds (../kinds.js). It is put together in ../figures/automaton.js; the
// picture it was first drawn from is ../art/v2/robot.webp.
import { createAutomaton } from '../figures/automaton.js';

export function createRobot(look, { lite = false } = {}) { return createAutomaton(look, { lite }); }
