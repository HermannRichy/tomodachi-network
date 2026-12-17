import { z } from 'zod';
import type { AnimeView } from './views.js';

/**
 * Grimoire : tiré une fois pour toutes à l'inscription.
 * Trèfle : 3 feuilles (85 %), 4 (13 %), 5 (2 %). Magie : six éléments (88 %) ou six concepts plus rares (12 %).
 * Les couleurs et noms des magies sont dans @tomodachi/design-tokens (tokens.json → grimoire.magic).
 */
export const MagicId = z.enum(['feu', 'eau', 'vent', 'terre', 'foudre', 'glace', 'lumiere', 'ombre', 'temps', 'reve', 'cosmos', 'cristal']);
export type MagicId = z.infer<typeof MagicId>;
export const elementMagics = ['feu', 'eau', 'vent', 'terre', 'foudre', 'glace'] as const satisfies readonly MagicId[];
export const conceptMagics = ['lumiere', 'ombre', 'temps', 'reve', 'cosmos', 'cristal'] as const satisfies readonly MagicId[];

/** Sceaux qu'on pose sur un anime de son grimoire. */
export const WatchSeal = z.enum(['pepite', 'poignant', 'fou_rire', 'chill']);
export type WatchSeal = z.infer<typeof WatchSeal>;

export interface GrimoireCover {
  leaves: 3 | 4 | 5;
  magic: MagicId;
  drawnAt: string;
}

/** « Mon année » : base des esprits élémentaires remis en fin d'année aux membres les plus assidus. */
export interface GrimoireYear {
  year: number;
  episodes: number;
  completed: number;
  activeWeeks: number;
  seals: Record<WatchSeal, number>;
}

export interface GrimoireView {
  grimoire: GrimoireCover | null;
  counts: { watching: number; completed: number; planned: number; dropped: number };
  year: GrimoireYear;
}

/** Une ligne d'import : le titre collé et ce que le catalogue a trouvé. */
export interface ImportMatch {
  line: string;
  /** sure : on peut l'ajouter sans vérifier ; unsure : à confirmer ; none : rien trouvé. */
  confidence: 'sure' | 'unsure' | 'none';
  match: AnimeView | null;
  alternatives: AnimeView[];
  /** Déjà dans le grimoire. */
  owned: boolean;
}

export const GrimoireImportMatchInput = z.object({
  /** Un titre par ligne (numéros, tirets et puces ignorés). */
  text: z.string().trim().min(1).max(8000),
});
export type GrimoireImportMatchInput = z.infer<typeof GrimoireImportMatchInput>;

export const GrimoireImportInput = z.object({
  items: z
    .array(
      z.object({
        animeId: z.string().min(1).max(40),
        status: z.enum(['watching', 'completed', 'planned', 'dropped']),
        episode: z.number().int().min(0).max(5000).optional(),
      }),
    )
    .min(1)
    .max(100),
});
export type GrimoireImportInput = z.infer<typeof GrimoireImportInput>;

/** Nombre de lignes traitées par un import. */
export const IMPORT_MAX_LINES = 60;
