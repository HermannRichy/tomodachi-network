import { extractHashtags, normalizeTag, slugify } from './text.js';

describe('texte', () => {
  it('normalise les hashtags (accents, majuscules)', () => {
    expect(normalizeTag('#Shōnen')).toBe('shonen');
  });

  it('extrait les hashtags sans doublon', () => {
    expect(extractHashtags('Trop bien #Isekai #isekai #Mecha', ['Sugoi'])).toEqual([
      { tag: 'isekai', display: 'Isekai' },
      { tag: 'mecha', display: 'Mecha' },
      { tag: 'sugoi', display: 'Sugoi' },
    ]);
  });

  it('ignore les hashtags trop courts', () => {
    expect(extractHashtags('#a #ok')).toEqual([{ tag: 'ok', display: 'ok' }]);
  });

  it('crée des slugs propres', () => {
    expect(slugify('Lames de Sakura !')).toBe('lames-de-sakura');
    expect(slugify('Ōkami Été')).toBe('okami-ete');
  });
});
