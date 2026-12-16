import { timingSafeEqual } from 'node:crypto';

/** Vrai si l'en-tête « Authorization: Bearer <CRON_SECRET> » est le bon (comparaison à temps constant). */
export function cronAuthorized(header: string | undefined, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith('Bearer ')) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
