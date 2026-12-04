import { createTestApp, PASSWORD, type TestApp } from './support/app.js';

describe('Connexion et compte', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('répond sur /api/health', async () => {
    const res = await t.http.get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'ok', redis: 'ok' });
  });

  it('publie la documentation OpenAPI', async () => {
    const res = await t.http.get('/api/docs.json').expect(200);
    expect(res.body.paths['/api/feed']).toBeDefined();
  });

  it('refuse les routes protégées sans session', async () => {
    await t.http.get('/api/me').expect(401);
  });

  it('exige la vérification de l’email avant la connexion', async () => {
    const email = 'akira@test.tomodachi.app';
    await t.http.post('/api/auth/sign-up/email').send({ email, password: PASSWORD, name: 'Akira', username: 'akira' }).expect(200);
    await t.http.post('/api/auth/sign-in/email').send({ email, password: PASSWORD }).expect(403);
    const mail = t.mail.lastTo(email);
    expect(mail?.subject).toContain('Confirme');
    const url = new URL(mail!.link!);
    await t.http.get(`${url.pathname}${url.search}`);
    const res = await t.http.post('/api/auth/sign-in/username').send({ username: 'akira', password: PASSWORD }).expect(200);
    expect(res.headers['set-auth-token']).toBeTruthy();
  });

  it('refuse un pseudo invalide ou déjà pris', async () => {
    await t.http
      .post('/api/auth/sign-up/email')
      .send({ email: 'x1@test.tomodachi.app', password: PASSWORD, name: 'X', username: 'Pas Valide!' })
      .expect(400);
    await t.http
      .post('/api/auth/sign-up/email')
      .send({ email: 'x2@test.tomodachi.app', password: PASSWORD, name: 'X', username: 'akira' })
      .expect(400);
    const res = await t.http.get('/api/users/username-available?username=akira').expect(200);
    expect(res.body.available).toBe(false);
  });

  it('crée le profil, gère l’onboarding et la mise à jour du compte', async () => {
    const user = await t.signUp('hana');
    const me = await t.as(user).get('/api/me').expect(200);
    expect(me.body).toMatchObject({ username: 'hana', level: 1, coins: 100, onboarded: false, emailVerified: true });

    const done = await t
      .as(user)
      .post('/api/me/onboarding')
      .send({ playerClass: 'barde', animeIds: ['101', '102'] })
      .expect(201);
    expect(done.body.onboarded).toBe(true);
    expect(done.body.playerClass).toBe('barde');
    expect(done.body.favorites.map((a: { id: string }) => a.id).sort()).toEqual(['101', '102']);

    // EXP d'email vérifié + onboarding (50 + 50), donnée en arrière-plan.
    const after = await t.until(
      () => t.as(user).get('/api/me').then((r) => r.body),
      (b) => b.exp >= 100,
    );
    expect(after.exp).toBe(100);
    expect(after.level).toBe(2);

    const upd = await t.as(user).patch('/api/me').send({ bio: 'Fan de mecha', displayName: 'Hana' }).expect(200);
    expect(upd.body).toMatchObject({ bio: 'Fan de mecha', displayName: 'Hana' });
    const bad = await t.as(user).patch('/api/me').send({ playerClass: 'ninja' }).expect(400);
    expect(bad.body.issues[0].field).toBe('playerClass');
  });

  it('suspend un membre : plus de connexion possible', async () => {
    const user = await t.signUp('kenji');
    await t.prisma.user.update({ where: { id: user.id }, data: { banned: true, banReason: 'test' } });
    await t.http.post('/api/auth/sign-in/email').send({ email: user.email, password: PASSWORD }).expect(403);
  });
});
