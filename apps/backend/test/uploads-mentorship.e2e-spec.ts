import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('Images, animes et parrainage', () => {
  let t: TestApp;
  let senpai: TestUser;
  let kohai: TestUser;

  beforeAll(async () => {
    t = await createTestApp();
    senpai = await t.signUp('senpai', { onboard: true });
    kohai = await t.signUp('kohai', { onboard: true });
  });
  afterAll(() => t.close());

  it('envoi d’avatar : adresse signée, confirmation, profil', async () => {
    await t.as(senpai).post('/api/uploads/presign').send({ kind: 'avatar', contentType: 'image/gif', size: 100 }).expect(400);
    await t.as(senpai).post('/api/uploads/presign').send({ kind: 'avatar', contentType: 'image/png', size: 6 * 1024 * 1024 }).expect(400);
    const p = await t.as(senpai).post('/api/uploads/presign').send({ kind: 'avatar', contentType: 'image/png', size: 2048 }).expect(201);
    expect(p.body.uploadUrl).toContain('https://r2.test/upload/avatar/');
    await t.as(senpai).post(`/api/uploads/${p.body.mediaId}/confirm`).expect(400);
    const key = new URL(p.body.uploadUrl).pathname.replace('/upload/', '');
    t.storage.uploaded.set(key, { size: 2048, contentType: 'image/png' });
    const ok = await t.as(senpai).post(`/api/uploads/${p.body.mediaId}/confirm`).expect(200);
    expect(ok.body.url).toBe(`https://cdn.test/${key}`);
    await t.as(kohai).patch('/api/me').send({ avatarMediaId: p.body.mediaId }).expect(400);
    const me = await t.as(senpai).patch('/api/me').send({ avatarMediaId: p.body.mediaId }).expect(200);
    expect(me.body.avatarUrl).toBe(`https://cdn.test/${key}`);
  });

  it('publication avec image', async () => {
    const p = await t.as(senpai).post('/api/uploads/presign').send({ kind: 'post', contentType: 'image/webp', size: 1000 }).expect(201);
    const key = new URL(p.body.uploadUrl).pathname.replace('/upload/', '');
    t.storage.uploaded.set(key, { size: 1000, contentType: 'image/webp' });
    await t.as(senpai).post(`/api/uploads/${p.body.mediaId}/confirm`).expect(200);
    const post = await t.as(senpai).post('/api/posts').send({ text: 'Mon cosplay', mediaIds: [p.body.mediaId] }).expect(201);
    expect(post.body.media[0].url).toBe(`https://cdn.test/${key}`);
    await t.as(senpai).post('/api/posts').send({ text: 'Réutilisation', mediaIds: [p.body.mediaId] }).expect(400);
  });

  it('catalogue d’animes et favoris', async () => {
    const search = await t.as(kohai).get('/api/animes/search?q=chat').expect(200);
    expect(search.body[0].title).toBe('Le Chat Astronaute');
    const detail = await t.as(kohai).get('/api/animes/103').expect(200);
    expect(detail.body).toMatchObject({ title: 'Forge des Étoiles', me: { favorite: false } });
    await t.as(kohai).put('/api/animes/103/favorite').expect(200);
    expect((await t.as(kohai).get('/api/animes/103')).body.me.favorite).toBe(true);
    await t.as(kohai).get('/api/animes/999999').expect(404);
    await t.as(kohai).post('/api/posts').send({ text: 'Anime inconnu', animeIds: ['999999'] }).expect(400);
  });

  it('parrainage senpai / kohai', async () => {
    await t.as(senpai).post('/api/mentorship/requests').send({ kohaiId: kohai.id }).expect(403);
    await t.prisma.profile.update({ where: { userId: senpai.id }, data: { exp: 5000, level: 10 } });
    const candidates = await t.as(senpai).get('/api/mentorship/candidates').expect(200);
    expect(candidates.body.map((c: { id: string }) => c.id)).toContain(kohai.id);
    await t.as(senpai).post('/api/mentorship/requests').send({ kohaiId: kohai.id }).expect(200);
    const view = await t.as(kohai).get('/api/mentorship').expect(200);
    expect(view.body.requestsIn[0].username).toBe('senpai');
    const accepted = await t.as(kohai).post(`/api/mentorship/offers/${senpai.id}/accept`).expect(200);
    expect(accepted.body.senpai.username).toBe('senpai');
    const mine = await t.as(senpai).get('/api/mentorship').expect(200);
    expect(mine.body).toMatchObject({ canBeSenpai: true, slotsLeft: 2 });
    const me = await t.as(kohai).get('/api/me').expect(200);
    expect(me.body.senpai.username).toBe('senpai');
    const rel = await t.as(kohai).get('/api/users/senpai').expect(200);
    expect(rel.body.relation).toMatchObject({ following: 'accepted', followsYou: true });
    // Le senpai gagne 100 EXP pour son kohai.
    const exp = await t.until(
      () => t.as(senpai).get('/api/me').then((r) => r.body.exp),
      (v) => v >= 5100,
    );
    expect(exp).toBeGreaterThanOrEqual(5100);
  });
});
