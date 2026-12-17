// Reconnaître un titre collé (fautes, saisons écrites de dix façons) parmi les résultats d'AniList.
import { IMPORT_MAX_LINES } from '@tomodachi/types';

/** Une ligne de liste → un titre : puces, numéros et cases à cocher retirés. Doublons ignorés. */
export function splitLines(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw
      .replace(/^\s*(?:\[[ xX]?\]|[-*•·–—>]|\d{1,3}\s*[.)\-:]|#\d+)\s*/u, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (line.length < 2) continue;
    const key = normalize(line);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(line.slice(0, 120));
    if (out.length >= IMPORT_MAX_LINES) break;
  }
  return out;
}

const ORDINALS: Record<string, string> = { first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', premiere: '1', deuxieme: '2', troisieme: '3', quatrieme: '4', cinquieme: '5' };

/** Minuscules, sans accents ni ponctuation ; « Saison 2 », « S2 », « 2nd Season » deviennent « season 2 ». */
export function normalize(s: string): string {
  let t = s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  t = t
    .replace(/\b(\d+)(?:st|nd|rd|th|e|eme|ere)\s+(?:season|saison)\b/g, 'season $1')
    .replace(/\b(first|second|third|fourth|fifth|sixth|premiere|deuxieme|troisieme|quatrieme|cinquieme)\s+(?:season|saison)\b/g, (_, w: string) => `season ${ORDINALS[w]}`)
    .replace(/\b(?:saison|season|s)\s*(\d+)\b/g, 'season $1')
    .replace(/\s+/g, ' ');
  return t;
}

export function seasonOf(normalized: string): number | null {
  const m = /\bseason (\d+)\b/.exec(normalized);
  return m ? Number(m[1]) : null;
}

function trigrams(s: string): Map<string, number> {
  const t = `  ${s} `;
  const m = new Map<string, number>();
  for (let i = 0; i < t.length - 2; i++) {
    const g = t.slice(i, i + 3);
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** Ressemblance entre deux titres normalisés (0 à 1) : trigrammes, plus un bonus si l'un contient l'autre. */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const ta = trigrams(a);
  const tb = trigrams(b);
  let common = 0;
  let total = 0;
  for (const [g, n] of ta) {
    common += Math.min(n, tb.get(g) ?? 0);
    total += n;
  }
  for (const n of tb.values()) total += n;
  const dice = (2 * common) / total;
  const contained = a.length >= 4 && b.length >= 4 && (b.startsWith(a) || a.startsWith(b)) ? 0.12 : 0;
  return Math.min(1, dice + contained);
}

export interface Candidate {
  id: string;
  titles: string[];
}

/** Score d'un résultat pour la ligne : meilleur titre, puis bonus ou malus selon la saison demandée. */
export function score(line: string, c: Candidate): number {
  const q = normalize(line);
  const qs = seasonOf(q);
  const qBase = q.replace(/\bseason \d+\b/, '').trim();
  let best = 0;
  let bestSeason: number | null = null;
  for (const title of c.titles) {
    const t = normalize(title);
    const ts = seasonOf(t);
    const s = Math.max(similarity(q, t), qs ? 0 : similarity(qBase, t.replace(/\bseason \d+\b/, '').trim()) - (ts && ts > 1 ? 0.12 : 0));
    if (s > best) {
      best = s;
      bestSeason = ts;
    }
  }
  if (qs != null) best += bestSeason === qs ? 0.1 : bestSeason != null ? -0.15 : qs === 1 ? 0 : -0.08;
  return Math.max(0, Math.min(1, best));
}

/** Classe les résultats et dit si l'on peut ajouter le premier sans demander. */
export function rank<T extends Candidate>(line: string, candidates: T[]): { ranked: T[]; confidence: 'sure' | 'unsure' | 'none' } {
  if (!candidates.length) return { ranked: [], confidence: 'none' };
  const scored = candidates.map((c, i) => ({ c, s: score(line, c) - i * 0.005 })).sort((a, b) => b.s - a.s);
  const [first, second] = scored;
  const sure = first!.s >= 0.8 && (!second || first!.s - second.s >= 0.08);
  return { ranked: scored.map((x) => x.c), confidence: sure ? 'sure' : 'unsure' };
}
