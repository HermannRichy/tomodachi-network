import { cronAuthorized } from './cron-auth.js';

describe('Clé des tâches planifiées', () => {
  const secret = 'une-cle-de-test-assez-longue';

  it('accepte la bonne clé', () => {
    expect(cronAuthorized(`Bearer ${secret}`, secret)).toBe(true);
  });

  it('refuse une clé absente, fausse ou mal formée', () => {
    expect(cronAuthorized(undefined, secret)).toBe(false);
    expect(cronAuthorized('Bearer mauvaise', secret)).toBe(false);
    expect(cronAuthorized(secret, secret)).toBe(false);
  });

  it('refuse tout si aucune clé n’est configurée', () => {
    expect(cronAuthorized('Bearer ', undefined)).toBe(false);
  });
});
