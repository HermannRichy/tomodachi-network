import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('EXP, guilds et arc', () => {
  let t: TestApp;
  let chef: TestUser;
  let nova: TestUser;
  let yuki: TestUser;
  let seasonChallengeId: string;

  beforeAll(async () => {
    t = await createTestApp();
    chef = await t.signUp('chef', { onboard: true });
    nova = await t.signUp('nova', { onboard: true });
    yuki = await t.signUp('yuki', { onboard: true });
    const now = Date.now();
    const season = await t.prisma.season.create({
      data: {
        slug: 'test-arc',
        name: 'Arc de test',
        hashtag: '#ArcTest',
        startsAt: new Date(now - 86_400_000),
        endsAt: new Date(now + 10 * 86_400_000),
        finalReward: 'Badge légendaire',
        challenges: {
          create: [
            { label: 'Publier 2 fois', icon: 'pencil', metric: 'post_created', target: 2, rewardExp: 30, rewardCoins: 20, position: 0 },
            { label: 'Voir 3 épisodes', icon: 'television', metric: 'episode_watched', target: 3, rewardExp: 10, position: 1 },
          ],
        },
      },
      include: { challenges: true },
    });
    seasonChallengeId = season.challenges.find((c) => c.metric === 'post_created')!.id;
  });
  afterAll(() => t.close());

  it('donne de l’EXP en publiant, plafonnée par jour', async () => {
    const before = (await t.as(nova).get('/api/me')).body.exp;
    for (let i = 0; i < 7; i++) await t.as(nova).post('/api/posts').send({ text: `Publication ${i}` }).expect(201);
    const after = await t.until(
      () => t.as(nova).get('/api/me').then((r) => r.body.exp),
      (exp) => exp >= before + 50,
    );
    // 10 EXP par publication, 5 publications par jour au maximum.
    expect(after - before).toBe(50);
    await new Promise((r) => setTimeout(r, 200));
    expect((await t.as(nova).get('/api/me')).body.exp - before).toBe(50);
  });

  it('fait avancer les défis de l’arc et donne la récompense', async () => {
    const view = await t.until(
      () => t.as(nova).get('/api/season/current').then((r) => r.body),
      (b) => b.challenges[0].completed,
    );
    expect(view).toMatchObject({ name: 'Arc de test', completed: 1 });
    expect(view.challenges[0]).toMatchObject({ progress: 2, completed: true, claimed: false });
    const coins = (await t.as(nova).get('/api/me')).body.coins;
    const claim = await t.as(nova).post(`/api/season/challenges/${seasonChallengeId}/claim`).expect(200);
    expect(claim.body).toMatchObject({ exp: 30, coins: 20 });
    expect((await t.as(nova).get('/api/me')).body.coins).toBeGreaterThanOrEqual(coins + 20);
    await t.as(nova).post(`/api/season/challenges/${seasonChallengeId}/claim`).expect(400);
  });

  it('épisodes vus : EXP et défi', async () => {
    await t.as(yuki).post('/api/animes/102/watchlist/next').expect(200);
    const res = await t.as(yuki).put('/api/animes/102/watchlist').send({ episode: 3 }).expect(200);
    expect(res.body).toMatchObject({ episode: 3, status: 'watching' });
    const view = await t.until(
      () => t.as(yuki).get('/api/season/current').then((r) => r.body),
      (b) => b.challenges[1].completed,
    );
    expect(view.challenges[1].progress).toBe(3);
    const list = await t.as(yuki).get('/api/me/watchlist').expect(200);
    expect(list.body[0]).toMatchObject({ episode: 3, progress: 0.25 });
    const done = await t.as(yuki).put('/api/animes/102/watchlist').send({ episode: 99 }).expect(200);
    expect(done.body).toMatchObject({ episode: 12, status: 'completed' });
  });

  it('créer une guild exige le niveau et les pièces', async () => {
    const body = { name: 'Lames de Sakura', description: 'Pour les fans de sabre', isOpen: false };
    await t.as(chef).post('/api/guilds').send(body).expect(403);
    await t.prisma.profile.update({ where: { userId: chef.id }, data: { exp: 5000, level: 10, coins: 600 } });
    const res = await t.as(chef).post('/api/guilds').send(body).expect(201);
    expect(res.body).toMatchObject({ slug: 'lames-de-sakura', memberCount: 1, me: { role: 'chef' } });
    expect(res.body.conversationId).toBeTruthy();
    expect((await t.as(chef).get('/api/me')).body.coins).toBe(100);
    await t.as(chef).post('/api/guilds').send({ ...body, name: 'Autre' }).expect(409);
  });

  it('guild fermée : demande, acceptation, discussion de guild', async () => {
    const join = await t.as(nova).post('/api/guilds/lames-de-sakura/join').expect(200);
    expect(join.body.status).toBe('requested');
    await t.as(nova).get('/api/guilds/lames-de-sakura/requests').expect(403);
    const reqs = await t.as(chef).get('/api/guilds/lames-de-sakura/requests').expect(200);
    expect(reqs.body[0].user.username).toBe('nova');
    await t.as(chef).post(`/api/guilds/lames-de-sakura/requests/${nova.id}/accept`).expect(200);
    const mine = await t.as(nova).get('/api/me/guild').expect(200);
    expect(mine.body).toMatchObject({ name: 'Lames de Sakura', memberCount: 2, me: { role: 'membre' } });
    const convs = await t.as(nova).get('/api/conversations').expect(200);
    expect(convs.body.some((c: { type: string }) => c.type === 'guild')).toBe(true);
    const guildPost = await t.as(nova).post('/api/posts').send({ text: 'Entre nous', visibility: 'guild' }).expect(201);
    await t.as(chef).get(`/api/posts/${guildPost.body.id}`).expect(200);
    await t.as(yuki).get(`/api/posts/${guildPost.body.id}`).expect(404);
    const guildFeed = await t.as(chef).get('/api/feed?filter=guilds').expect(200);
    expect(guildFeed.body.items[0].id).toBe(guildPost.body.id);
  });

  it('rôles et exclusion', async () => {
    await t.as(nova).put(`/api/guilds/lames-de-sakura/members/${chef.id}/role`).send({ role: 'membre' }).expect(403);
    await t.as(chef).put(`/api/guilds/lames-de-sakura/members/${nova.id}/role`).send({ role: 'officier' }).expect(200);
    const members = await t.as(chef).get('/api/guilds/lames-de-sakura/members').expect(200);
    expect(members.body.find((m: { id: string }) => m.id === nova.id).role).toBe('officier');
    await t.as(chef).delete(`/api/guilds/lames-de-sakura/members/${nova.id}`).expect(200);
    expect((await t.as(nova).get('/api/me/guild')).body).toEqual({});
  });

  it('le chef qui part transmet la guild ; le dernier la dissout', async () => {
    await t.as(chef).patch('/api/guilds/lames-de-sakura').send({ isOpen: true }).expect(200);
    const j = await t.as(yuki).post('/api/guilds/lames-de-sakura/join').expect(200);
    expect(j.body.status).toBe('joined');
    await t.as(chef).delete('/api/me/guild').expect(200);
    const g = await t.as(yuki).get('/api/me/guild').expect(200);
    expect(g.body.me.role).toBe('chef');
    const res = await t.as(yuki).delete('/api/me/guild').expect(200);
    expect(res.body.dissolved).toBe(true);
    await t.as(yuki).get('/api/guilds/lames-de-sakura').expect(404);
  });

  it('classements', async () => {
    const members = await t.as(nova).get('/api/leaderboard/members').expect(200);
    expect(members.body[0].rank).toBe(1);
    expect(members.body[0].user.exp).toBeGreaterThanOrEqual(members.body[1].user.exp);
    await t.as(nova).get('/api/leaderboard/guilds').expect(200);
  });
});
