// Niveaux : il faut 50·n·(n−1) EXP cumulés pour atteindre le niveau n.
// Niveau 2 = 100 EXP, niveau 5 = 1 000, niveau 10 = 4 500, niveau 20 = 19 000.

export const threshold = (level: number) => 50 * level * (level - 1);

export function levelFor(exp: number): number {
  let level = 1;
  while (threshold(level + 1) <= exp) level++;
  return level;
}

export function levelProgress(exp: number) {
  const level = levelFor(exp);
  const start = threshold(level);
  const next = threshold(level + 1);
  return { level, exp, current: exp - start, needed: next - start, nextLevelAt: next };
}

/** Puissance affichée sur la fiche : un chiffre « à la Dragon Ball » dérivé de l'EXP et du niveau. */
export const powerLevel = (exp: number, level: number) => exp * 3 + level * 100;

export const CLASS_LABEL: Record<string, string> = {
  stratege: 'Stratège',
  mage: 'Mage',
  guerrier: 'Guerrier',
  barde: 'Barde',
};
