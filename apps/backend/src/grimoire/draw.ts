import { randomInt } from 'node:crypto';
import { conceptMagics, elementMagics, type MagicId } from '@tomodachi/types';

/** Chances sur 10 000 : 5 feuilles 2 %, 4 feuilles 13 %, 3 feuilles 85 %. Magie conceptuelle 12 %. */
export const ODDS = { five: 200, four: 1300, concept: 1200 } as const;

/** Tirage du grimoire. `roll` est injectable pour les tests (entier de 0 à max - 1). */
export function drawGrimoire(roll: (max: number) => number = randomInt): { leaves: 3 | 4 | 5; magic: MagicId } {
  const l = roll(10_000);
  const leaves = l < ODDS.five ? 5 : l < ODDS.five + ODDS.four ? 4 : 3;
  const pool = roll(10_000) < ODDS.concept ? conceptMagics : elementMagics;
  return { leaves, magic: pool[roll(pool.length)]! };
}
