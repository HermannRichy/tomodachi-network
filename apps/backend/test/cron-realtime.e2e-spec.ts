import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('Tâches /api/cron et direct en HTTP', () => {
  let t: TestApp;
  let mei: TestUser;
  let sora: TestUser;
  const key = { authorization: `Bearer ${process.env.CRON_SECRET}` };

  beforeAll(async () => {
    t = await createTestApp();
    mei = await t.signUp('cronmei', { onboard: true });
    sora = await t.signUp('cronsora', { onboard: true });
  });
  afterAll(() => t.close());

  it('refuse les tâches sans la bonne clé', async () => {
    await t.http.get('/api/cron/cleanup').expect(401);
    await t.http.get('/api/cron/cleanup').set('authorization', 'Bearer mauvaise-cle').expect(401);
  });

  it('lance les tâches avec la clé', async () => {
    const ranks = await t.http.get('/api/cron/guild-ranks').set(key).expect(200);
    expect(ranks.body).toHaveProperty('guilds');
    await t.http.get('/api/cron/cleanup-media').set(key).expect(200);
    const clean = await t.http.get('/api/cron/cleanup').set(key).expect(200);
    expect(clean.body).toMatchObject({ notifications: expect.any(Number), sessions: expect.any(Number) });
  });

  it('indique le mode du direct', async () => {
    const res = await t.http.get('/api/realtime/info').expect(200);
    expect(['socketio', 'ably', 'none']).toContain(res.body.provider);
  });

  it('suit la présence par HTTP', async () => {
    await t.http.post('/api/realtime/presence/ping').expect(401);
    // Avec socket.io, seule une connexion marque en ligne ; sans socket (Ably, serverless), le signal HTTP suffit.
    const { provider } = (await t.http.get('/api/realtime/info')).body as { provider: string };
    await t.as(mei).post('/api/realtime/presence/ping').expect(200);
    const res = await t.as(sora).post('/api/realtime/presence/query').send({ userIds: [mei.id, sora.id] }).expect(200);
    expect(res.body[mei.id]).toBe(provider !== 'socketio');
    expect(res.body[sora.id]).toBe(false);
    await t.as(mei).post('/api/realtime/presence/offline').expect(200);
  });

  it('valide le signal « en train d’écrire »', async () => {
    await t.as(mei).post('/api/realtime/typing').send({}).expect(400);
    const conv = await t.as(mei).post('/api/conversations/direct').send({ userId: sora.id }).expect(200);
    await t.as(mei).post('/api/realtime/typing').send({ conversationId: conv.body.id }).expect(200);
  });
});
