import type { ImageSource } from 'expo-image';

// Photos de démo (libres de droits) : Metro a besoin de require() statiques.
const demo: Record<string, number> = {
  aiko: require('../../assets/images/demo/aiko.jpg'),
  kenji: require('../../assets/images/demo/kenji.jpg'),
  kofi: require('../../assets/images/demo/kofi.jpg'),
  mika: require('../../assets/images/demo/mika.jpg'),
  moi: require('../../assets/images/demo/moi.jpg'),
  ren: require('../../assets/images/demo/ren.jpg'),
  sora: require('../../assets/images/demo/sora.jpg'),
  yuna: require('../../assets/images/demo/yuna.jpg'),
  chateau: require('../../assets/images/demo/chateau.jpg'),
  crepuscule: require('../../assets/images/demo/crepuscule.jpg'),
  fuji: require('../../assets/images/demo/fuji.jpg'),
  neon: require('../../assets/images/demo/neon.jpg'),
  rue: require('../../assets/images/demo/rue.jpg'),
  torii: require('../../assets/images/demo/torii.jpg'),
  tour: require('../../assets/images/demo/tour.jpg'),
  village: require('../../assets/images/demo/village.jpg'),
};

export const badges: Record<string, number> = {
  etoile: require('../../assets/images/badges/etoile.webp'),
  coeur: require('../../assets/images/badges/coeur.webp'),
  bouclier: require('../../assets/images/badges/bouclier.webp'),
  flamme: require('../../assets/images/badges/flamme.webp'),
  couronne: require('../../assets/images/badges/couronne.webp'),
  torii: require('../../assets/images/badges/torii.webp'),
};

/** Grimoire : couverture, trèfles (silhouette à teinter + relief), sceaux. */
export const grimoireArt = {
  couverture: require('../../assets/images/grimoire/couverture.webp'),
  forme: {
    3: require('../../assets/images/grimoire/trefle-3-forme.webp'),
    4: require('../../assets/images/grimoire/trefle-4-forme.webp'),
    5: require('../../assets/images/grimoire/trefle-5-forme.webp'),
  },
  relief: {
    3: require('../../assets/images/grimoire/trefle-3-relief.webp'),
    4: require('../../assets/images/grimoire/trefle-4-relief.webp'),
    5: require('../../assets/images/grimoire/trefle-5-relief.webp'),
  },
  sceau: {
    pepite: require('../../assets/images/grimoire/sceau-pepite.webp'),
    poignant: require('../../assets/images/grimoire/sceau-poignant.webp'),
    fou_rire: require('../../assets/images/grimoire/sceau-fou_rire.webp'),
    chill: require('../../assets/images/grimoire/sceau-chill.webp'),
  },
} as const;

/** « asset:fuji » → photo embarquée ; une adresse http reste telle quelle. */
export function src(url: string | null | undefined): ImageSource | number | undefined {
  if (!url) return undefined;
  if (url.startsWith('asset:')) return demo[url.slice(6)];
  return { uri: url };
}
