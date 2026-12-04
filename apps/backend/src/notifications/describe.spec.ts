import { describe as text } from './describe.js';

describe('texte des notifications', () => {
  it('réaction', () => {
    expect(text('reaction', 'Mio', { kind: 'kawaii' }).body).toBe('Mio a réagi Kawaii à ta publication.');
  });
  it('niveau', () => {
    expect(text('level_up', null, { level: 5, coins: 50 }).body).toContain('niveau 5');
  });
});
