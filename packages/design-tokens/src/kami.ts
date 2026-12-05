// Kami-sama V3 : slime 3D mat (rendu en calques WebP, mêmes cadrage et taille pour toutes les couches).
// Web : apps/web/public/kami/ · Mobile : apps/mobile/assets/images/kami/ · Source : assets/kami/.
// Animation : ombre fixe, corps qui rebondit, clignement (couche « cligne » affichée un instant), auréole qui flotte.

/** Les humeurs de Kami-sama. Les symboles (?, !, veine, étoiles, Z) sont sculptés dans son corps. */
export const kamiMoods = ['base', 'joie', 'clin', 'question', 'surpris', 'agace', 'dodo'] as const;
export type KamiMood = (typeof kamiMoods)[number];

export const kamiMoodLabel: Record<KamiMood, string> = {
  base: 'Kami-sama',
  joie: 'Kami-sama est content',
  clin: 'Kami-sama fait un clin d’œil',
  question: 'Kami-sama se pose une question',
  surpris: 'Kami-sama est surpris',
  agace: 'Kami-sama est agacé',
  dodo: 'Kami-sama dort',
};

/** Noms des fichiers de chaque couche pour une humeur. */
export function kamiLayers(mood: KamiMood) {
  return {
    shadow: 'shadow.webp',
    body: `body-${mood}.webp`,
    /** Seule la pose de base cligne des yeux. */
    blink: mood === 'base' || mood === 'joie' ? 'body-cligne.webp' : null,
    halo: mood === 'dodo' ? 'halo-dodo.webp' : 'halo.webp',
  } as const;
}

/** Durées des animations du design system (ms). */
export const motion = {
  press: 80,
  fast: 160,
  base: 240,
  slow: 400,
  reward: 900,
  kamiBounce: 2400,
  kamiFloat: 3000,
  kamiBlink: 4200,
} as const;
