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

/** Rareté de la carte de joueur holographique, selon le niveau. */
export function cardRarity(level: number): 'recrue' | 'commune' | 'rare' | 'epique' | 'legendaire' {
  if (level < 5) return 'recrue';
  if (level < 10) return 'commune';
  if (level < 20) return 'rare';
  if (level < 30) return 'epique';
  return 'legendaire';
}

/** Numéro de carte stable à 4 chiffres, dérivé de l'identifiant. */
export function cardNumber(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 10000;
  return String(h).padStart(4, '0');
}
