// beasts.js — PIG, DOG, OX AND HORSE, by the measures ../babylon/beasts.js goes by. All four lived with the people of Zhou, and their bones are
// what the bone-cutters' pits at Zhouyuan are full of. The horses are the small sturdy kind of the north.
import { KINDS, beast, coated } from '../babylon/beasts.js';
Object.assign(KINDS, {
  pig: { tall: 0.62, long: 0.68, deep: 0.23, wide: 0.19, leg: 0.05, neck: [0.14, 0.15], head: [0.34, 0.14, 0.115, 0.55], tail: [0.2, 0.018, 1.2], coat: [0.085, 0.07, 0.062], under: [0.17, 0.13, 0.115], ear: 0.1, foot: 0.036, hoof: true },
  dog: { tall: 0.5, long: 0.48, deep: 0.125, wide: 0.085, leg: 0.031, neck: [0.2, 0.75], head: [0.22, 0.078, 0.066, 0.4], tail: [0.32, 0.032, -0.5], coat: [0.47, 0.33, 0.18], under: [0.62, 0.52, 0.38], ear: 0.06, foot: 0.034 },
  ox: { tall: 1.24, long: 1.12, deep: 0.35, wide: 0.27, leg: 0.075, neck: [0.44, 0.35], head: [0.46, 0.15, 0.13, 0.65], tail: [0.8, 0.032, 1.45], coat: [0.41, 0.245, 0.12], under: [0.52, 0.38, 0.235], ear: 0.13, foot: 0.066, hoof: true },
  horse: { tall: 1.32, long: 1.02, deep: 0.27, wide: 0.2, leg: 0.056, neck: [0.6, 0.85], head: [0.5, 0.125, 0.1, 0.5], tail: [0.72, 0.06, 1.42], coat: [0.36, 0.205, 0.105], under: [0.44, 0.29, 0.17], back: [0.075, 0.05, 0.035], ear: 0.1, crest: true, foot: 0.055, hoof: true },
});
export { beast, coated, KINDS };
