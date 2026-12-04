// Petits utilitaires de texte : hashtags, slugs.

const HASHTAG = /#([\p{L}\p{N}_]{2,40})/gu;

/** Forme normalisée d'un hashtag : minuscules, sans accents. */
export function normalizeTag(tag: string): string {
  return tag
    .replace(/^#/, '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Extrait les hashtags du texte, plus ceux donnés à part, sans doublon. */
export function extractHashtags(text: string, extra: string[] = []): { tag: string; display: string }[] {
  const found = [...text.matchAll(HASHTAG)].map((m) => m[1]!).concat(extra.map((t) => t.replace(/^#/, '')));
  const seen = new Map<string, string>();
  for (const display of found) {
    const tag = normalizeTag(display);
    if (tag.length >= 2 && !seen.has(tag)) seen.set(tag, display);
  }
  return [...seen.entries()].slice(0, 10).map(([tag, display]) => ({ tag, display }));
}

export function slugify(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'guild'
  );
}
