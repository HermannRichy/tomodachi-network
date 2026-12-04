import { levelFor, levelProgress, threshold } from './levels.js';

describe('niveaux', () => {
  it('seuils : 50·n·(n−1)', () => {
    expect(threshold(1)).toBe(0);
    expect(threshold(2)).toBe(100);
    expect(threshold(10)).toBe(4500);
  });

  it('niveau atteint selon l’EXP', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(99)).toBe(1);
    expect(levelFor(100)).toBe(2);
    expect(levelFor(4500)).toBe(10);
  });

  it('progression dans le niveau', () => {
    expect(levelProgress(150)).toEqual({ level: 2, exp: 150, current: 50, needed: 200, nextLevelAt: 300 });
  });
});
