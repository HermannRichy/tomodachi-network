import { conceptMagics, elementMagics } from '@tomodachi/types';
import { drawGrimoire } from './draw.js';
import { normalize, rank, splitLines } from './match.js';

describe('Tirage du grimoire', () => {
  const fixed = (...values: number[]) => {
    let i = 0;
    return () => values[i++]!;
  };

  it('respecte les seuils du trèfle et de la magie', () => {
    expect(drawGrimoire(fixed(199, 5000, 0))).toEqual({ leaves: 5, magic: elementMagics[0] });
    expect(drawGrimoire(fixed(200, 5000, 1))).toEqual({ leaves: 4, magic: elementMagics[1] });
    expect(drawGrimoire(fixed(1499, 0, 2))).toEqual({ leaves: 4, magic: conceptMagics[2] });
    expect(drawGrimoire(fixed(1500, 1199, 5))).toEqual({ leaves: 3, magic: conceptMagics[5] });
    expect(drawGrimoire(fixed(9999, 1200, 3))).toEqual({ leaves: 3, magic: elementMagics[3] });
  });

  it('donne des proportions proches de 85 / 13 / 2 %', () => {
    const n = 20_000;
    const count = { 3: 0, 4: 0, 5: 0 };
    for (let i = 0; i < n; i++) count[drawGrimoire().leaves]++;
    expect(count[3] / n).toBeGreaterThan(0.83);
    expect(count[4] / n).toBeGreaterThan(0.11);
    expect(count[5] / n).toBeLessThan(0.03);
  });
});

describe('Import d’une liste', () => {
  it('découpe les lignes, retire puces et numéros, ignore les doublons', () => {
    expect(splitLines('1. Psyren\n- Gurren Lagann\n• Takopi’s Original Sin\n\n12) psyren\n[x] Overgeared\n  ')).toEqual(['Psyren', 'Gurren Lagann', 'Takopi’s Original Sin', 'Overgeared']);
  });

  it('écrit les saisons de la même façon', () => {
    expect(normalize('Overlord Saison 2')).toBe('overlord season 2');
    expect(normalize('Overlord S2')).toBe('overlord season 2');
    expect(normalize('Overlord 2nd Season')).toBe('overlord season 2');
    expect(normalize('Mushoku Tensei : Jobless Reincarnation')).toBe('mushoku tensei jobless reincarnation');
    expect(normalize('Frieren – Saison deux')).toBe('frieren saison deux');
  });

  const c = (id: string, ...titles: string[]) => ({ id, titles });

  it('reconnaît un titre exact et le marque sûr', () => {
    const r = rank('Psyren', [c('1', 'PSYREN'), c('2', 'Psycho-Pass')]);
    expect(r.ranked[0]!.id).toBe('1');
    expect(r.confidence).toBe('sure');
  });

  it('tolère une faute de frappe et préfère la bonne saison', () => {
    expect(rank('Gurren Lagan', [c('9', 'Tengen Toppa Gurren Lagann', 'Gurren Lagann')]).ranked[0]!.id).toBe('9');
    const seasons = [c('s1', 'Overlord'), c('s2', 'Overlord II', 'Overlord Season 2'), c('s3', 'Overlord III', 'Overlord Season 3')];
    expect(rank('Overlord saison 2', seasons).ranked[0]!.id).toBe('s2');
    expect(rank('Overlord', seasons).ranked[0]!.id).toBe('s1');
  });

  it('demande confirmation quand deux résultats se valent', () => {
    expect(rank('Dragon', [c('a', 'Dragon Ball'), c('b', 'Dragon Maid')]).confidence).toBe('unsure');
    expect(rank('Inconnu', []).confidence).toBe('none');
  });
});
