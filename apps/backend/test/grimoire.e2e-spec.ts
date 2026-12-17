import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('Grimoire', () => {
  let t: TestApp;
  let hana: TestUser;
  let taro: TestUser;

  beforeAll(async () => {
    t = await createTestApp();
    hana = await t.signUp('grimhana', { onboard: true });
    taro = await t.signUp('grimtaro', { onboard: true });
  });
  afterAll(() => t.close());

  it('tire le trèfle et la magie une seule fois', async () => {
    const before = await t.as(hana).get('/api/me/grimoire').expect(200);
    expect(before.body.grimoire).toBeNull();
    const first = await t.as(hana).post('/api/me/grimoire/draw').expect(200);
    expect([3, 4, 5]).toContain(first.body.leaves);
    expect(typeof first.body.magic).toBe('string');
    const again = await t.as(hana).post('/api/me/grimoire/draw').expect(200);
    expect(again.body).toEqual(first.body);
    const me = await t.as(hana).get('/api/me').expect(200);
    expect(me.body.grimoire).toEqual(first.body);
    const profile = await t.as(taro).get('/api/users/grimhana').expect(200);
    expect(profile.body.grimoire).toMatchObject({ leaves: first.body.leaves, magic: first.body.magic });
  });

  it('range un anime au dernier épisode dans « Vus » et tient le compte de l’année', async () => {
    await t.as(hana).put('/api/animes/102/watchlist').send({ episode: 11 }).expect(200);
    const last = await t.as(hana).post('/api/animes/102/watchlist/next').expect(200);
    expect(last.body).toMatchObject({ status: 'completed', episode: 12 });
    expect(last.body.finishedAt).toEqual(expect.any(String));
    const view = await t.as(hana).get('/api/me/grimoire').expect(200);
    expect(view.body.year).toMatchObject({ episodes: 12, completed: 1, activeWeeks: 1 });
    expect(view.body.counts.completed).toBe(1);
  });

  it('pose des sceaux et une note', async () => {
    await t.as(hana).put('/api/animes/102/watchlist').send({ seals: ['pepite', 'fou_rire', 'pepite'], note: 'Un chat dans l’espace.' }).expect(200);
    await t.as(hana).put('/api/animes/102/watchlist').send({ seals: ['inconnu'] }).expect(400);
    const list = await t.as(hana).get('/api/me/watchlist').expect(200);
    expect(list.body[0]).toMatchObject({ seals: ['pepite', 'fou_rire'], note: 'Un chat dans l’espace.', franchiseId: '102' });
    const view = await t.as(hana).get('/api/me/grimoire').expect(200);
    expect(view.body.year.seals).toMatchObject({ pepite: 1, fou_rire: 1, poignant: 0 });
  });

  it('marque « vu » d’un coup et remet « en cours » un anime à voir qu’on commence', async () => {
    await t.as(taro).put('/api/animes/101/watchlist').send({ status: 'completed' }).expect(200);
    const done = await t.as(taro).get('/api/me/watchlist').expect(200);
    expect(done.body[0]).toMatchObject({ status: 'completed', episode: 24 });
    await t.as(taro).put('/api/animes/102/watchlist').send({ status: 'planned' }).expect(200);
    const resumed = await t.as(taro).post('/api/animes/102/watchlist/next').expect(200);
    expect(resumed.body).toMatchObject({ status: 'watching', episode: 1 });
  });

  it('importe une liste collée, sans EXP ni doublon', async () => {
    const match = await t.as(taro).post('/api/me/grimoire/import/match').send({ text: '1. Forge des étoiles\n- lames du crépuscule\nUn titre qui n’existe pas' }).expect(200);
    expect(match.body).toHaveLength(3);
    expect(match.body[0]).toMatchObject({ confidence: 'sure', match: { id: '103' }, owned: false });
    expect(match.body[1]).toMatchObject({ match: { id: '101' }, owned: true });
    expect(match.body[2]).toMatchObject({ confidence: 'none', match: null });
    const exp = (await t.as(taro).get('/api/me').expect(200)).body.exp as number;
    const res = await t.as(taro).post('/api/me/grimoire/import').send({ items: [{ animeId: '103', status: 'completed' }, { animeId: '101', status: 'planned' }] }).expect(200);
    expect(res.body).toEqual({ added: 1, skipped: 1 });
    const list = await t.as(taro).get('/api/me/watchlist').expect(200);
    expect(list.body.find((w: { anime: { id: string } }) => w.anime.id === '101').status).toBe('completed');
    expect((await t.as(taro).get('/api/me').expect(200)).body.exp).toBe(exp);
    await t.as(taro).post('/api/me/grimoire/import').send({ items: [] }).expect(400);
  });

  it('demande une session', async () => {
    await t.http.get('/api/me/grimoire').expect(401);
    await t.http.post('/api/me/grimoire/draw').expect(401);
  });
});
