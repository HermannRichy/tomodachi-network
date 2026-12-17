// Grimoire : trèfle à 3, 4 ou 5 feuilles et magie tirés à l'inscription.
// La couleur de la magie habille le trèfle du menu et les écrans du grimoire, nulle part ailleurs.
// Rendus 3D (couverture, trèfle en relief, sceaux) : assets/grimoire/, générés par scripts/grimoire.py.
import { grimoireTokens, type ColorScheme } from './tokens';

export type MagicId = (typeof grimoireTokens.magics)[number]['id'];
export type MagicDef = (typeof grimoireTokens.magics)[number];
export type CloverLeaves = 3 | 4 | 5;

export const magics: readonly MagicDef[] = grimoireTokens.magics;
export const gold = grimoireTokens.gold;

export function magicOf(id: string | null | undefined): MagicDef | null {
  return magics.find((m) => m.id === id) ?? null;
}

/** « Magie de feu », « Magie du temps », « Magie des rêves »… */
export function magicTitle(id: string | null | undefined): string {
  const m = magicOf(id);
  if (!m) return 'Magie inconnue';
  const special: Record<string, string> = {
    eau: 'Magie de l’eau', ombre: 'Magie de l’ombre', temps: 'Magie du temps', reve: 'Magie des rêves',
    cosmos: 'Magie du cosmos', cristal: 'Magie du cristal', vent: 'Magie du vent', feu: 'Magie du feu',
    foudre: 'Magie de la foudre', glace: 'Magie de la glace', lumiere: 'Magie de la lumière', terre: 'Magie de la terre',
  };
  return special[m.id] ?? `Magie ${m.name}`;
}

export const leavesLabel: Record<CloverLeaves, string> = { 3: 'Trèfle à trois feuilles', 4: 'Trèfle à quatre feuilles', 5: 'Trèfle à cinq feuilles' };
export const leavesRarity: Record<CloverLeaves, string> = { 3: 'Commun', 4: 'Rare', 5: 'Légendaire' };

/** Couleurs d'une magie pour un thème (valeurs hex). */
export function magicColors(id: string | null | undefined, scheme: ColorScheme) {
  const m = magicOf(id);
  return m ? m[scheme] : null;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

/** Mobile (NativeWind) : variables à passer à vars() sur le conteneur de l'écran. */
export function magicVars(id: string | null | undefined, scheme: ColorScheme): Record<string, string> {
  const c = magicColors(id, scheme);
  if (!c) return {};
  return { '--tomo-magic': rgb(c.base), '--tomo-magic-strong': rgb(c.strong), '--tomo-magic-soft': rgb(c.soft), '--tomo-on-magic': rgb(c.on) };
}

/* ------------------------------------------------------------------ Trèfle (icône) */

const r1d = (n: number) => Math.round(n * 10) / 10;

/**
 * Tracés du trèfle, dans la grille des icônes Phosphor (256 × 256, trait de 16).
 * Les feuilles sont réparties autour du centre, la tige descend : 3 feuilles en Y retourné,
 * 4 en croix de saint André, 5 en étoile.
 */
export function cloverPaths(leaves: CloverLeaves): { leaves: string[]; stem: string } {
  const C = { x: 128, y: 108 };
  const L = { 3: 84, 4: 86, 5: 86 }[leaves];
  // Demi-angle d'une feuille : assez étroit pour laisser un jour entre deux feuilles.
  const a = (((180 / leaves) * { 3: 0.74, 4: 0.7, 5: 0.66 }[leaves]) * Math.PI) / 180;
  const sa = Math.sin(a);
  const ca = Math.cos(a);
  const r0 = 12;
  const r1 = L * 0.56;
  // Une feuille en cœur, pointe vers le centre, tournée vers le haut (y négatif).
  const P: [number, number] = [-r1 * sa, -r1 * ca];
  const notch: [number, number] = [0, -L * 0.8];
  const local: [number, number][][] = [
    [[0, -r0]],
    [[-r0 * sa * 0.6, -r0 - 6], [P[0] * 0.75, P[1] * 0.7], P],
    [[P[0] - L * 0.42 * sa - 4, P[1] - L * 0.42 * ca], [-L * 0.36 * sa - 6, -L * 1.06], notch],
    [[L * 0.36 * sa + 6, -L * 1.06], [-P[0] + L * 0.42 * sa + 4, P[1] - L * 0.42 * ca], [-P[0], P[1]]],
    [[-P[0] * 0.75, P[1] * 0.7], [r0 * sa * 0.6, -r0 - 6], [0, -r0]],
  ];
  const offset = 180 - 180 / leaves;
  const out: string[] = [];
  for (let k = 0; k < leaves; k++) {
    const t = ((offset + (k * 360) / leaves) * Math.PI) / 180;
    const p = ([x, y]: [number, number]) => `${r1d(C.x + x * Math.cos(t) - y * Math.sin(t))} ${r1d(C.y + x * Math.sin(t) + y * Math.cos(t))}`;
    const [[m], ...curves] = local as [[[number, number]], ...[number, number][][]];
    out.push(`M${p(m)}${curves.map((c) => `C${c.map(p).join(' ')}`).join('')}Z`);
  }
  return { leaves: out, stem: `M${C.x} ${C.y + 12}C${C.x} ${C.y + 56} ${C.x + 3} ${C.y + 86} ${C.x + 22} ${C.y + 112}` };
}

/** Sceaux qu'on pose sur un anime de son grimoire. */
export const seals = [
  { id: 'pepite', name: 'Pépite', kanji: '宝', description: 'Un incontournable.' },
  { id: 'poignant', name: 'Poignant', kanji: '涙', description: 'Il m’a touché.' },
  { id: 'fou_rire', name: 'Fou rire', kanji: '笑', description: 'J’ai ri aux larmes.' },
  { id: 'chill', name: 'Chill', kanji: '和', description: 'À regarder pour se détendre.' },
] as const;
export type SealId = (typeof seals)[number]['id'];
