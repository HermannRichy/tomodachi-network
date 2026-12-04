import type { Page } from '@tomodachi/types';

// Pagination par curseur : le curseur est l'id du dernier élément de la page.
// On demande un élément de plus pour savoir s'il reste une page après.

export function cursorArgs(cursor: string | undefined, limit: number) {
  return {
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  };
}

export function toPage<T extends { id: string }, R>(rows: T[], limit: number, map: (row: T) => R): Page<R> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return { items: items.map(map), nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null };
}
