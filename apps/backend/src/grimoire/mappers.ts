import type { GrimoireCover, MagicId } from '@tomodachi/types';
import type { Grimoire } from '../generated/prisma/client.js';

export function toGrimoireCover(g: Grimoire | null | undefined): GrimoireCover | null {
  if (!g) return null;
  return { leaves: g.leaves as 3 | 4 | 5, magic: g.magic as MagicId, drawnAt: g.drawnAt.toISOString() };
}
