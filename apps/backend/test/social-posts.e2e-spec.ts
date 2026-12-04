import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('Nakama, publications et fil', () => {
  let t: TestApp;
  let ren: TestUser;
  let mio: TestUser;
  let sora: TestUser;

  beforeAll(async () => {
    t = await createTestApp();
    ren = await t.signUp('ren', { onboard: true });
    mio = await t.signUp('mio', { onboard: true });
    sora = await t.signUp('sora', { onboard: true });
  });
  afterAll(() => t.close());

  it('suit un compte public et notifie', async () => {
    const res = await t.as(mio).post(`/api/users/${ren.id}/follow`).expect(200);
    expect(res.body.following).toBe('accepted');
    const notifs = await t.as(ren).get('/api/notifications').expect(200);
    expect(notifs.body.items[0]).toMatchObject({ type: 'follow', read: false });
    expect(notifs.body.items[0].actor.username).toBe('mio');
    const profile = await t.as(ren).get('/api/users/mio').expect(200);
    expect(profile.body.relation).toMatchObject({ followsYou: true, following: 'none' });
    expect(profile.body.affinity.score).toBeGreaterThan(0);
  });

  it('compte privé : demande, contenu masqué, acceptation', async () => {
    await t.as(sora).patch('/api/me').send({ isPrivate: true }).expect(200);
    await t.as(sora).post('/api/posts').send({ text: 'Post privé de Sora' }).expect(201);
    const res = await t.as(ren).post(`/api/users/${sora.id}/follow`).expect(200);
    expect(res.body.following).toBe('pending');
    const before = await t.as(ren).get('/api/users/sora/posts').expect(200);
    expect(before.body.items).toHaveLength(0);
    const reqs = await t.as(sora).get('/api/me/follow-requests').expect(200);
    expect(reqs.body[0].user.username).toBe('ren');
    await t.as(sora).post(`/api/me/follow-requests/${ren.id}/accept`).expect(200);
    const after = await t.as(ren).get('/api/users/sora/posts').expect(200);
    expect(after.body.items).toHaveLength(1);
    await t.as(sora).patch('/api/me').send({ isPrivate: false }).expect(200);
  });

  it('publie avec hashtags, animes et visibilité nakama', async () => {
    const res = await t
      .as(ren)
      .post('/api/posts')
      .send({ text: 'Le dernier épisode était fou #Sugoi #Mecha', animeIds: ['102'], visibility: 'nakama' })
      .expect(201);
    expect(res.body.hashtags).toEqual(['Sugoi', 'Mecha']);
    expect(res.body.animes[0].title).toBe('Le Chat Astronaute');
    // Mio suit Ren : elle voit. Sora ne suit pas Ren : 404.
    await t.as(mio).get(`/api/posts/${res.body.id}`).expect(200);
    await t.as(sora).get(`/api/posts/${res.body.id}`).expect(404);
    const tag = await t.as(mio).get('/api/hashtags/mecha/posts').expect(200);
    expect(tag.body.hashtag.count).toBe(1);
  });

  it('masque les spoilers selon l’épisode vu', async () => {
    const post = await t
      .as(ren)
      .post('/api/posts')
      .send({ text: 'Révélation à l’épisode 5 !', spoiler: { animeId: '101', episode: 5, text: 'Le mentor était le traître' } })
      .expect(201);
    expect(post.body.spoiler).toMatchObject({ hidden: false, text: 'Le mentor était le traître' });
    const hidden = await t.as(mio).get(`/api/posts/${post.body.id}`).expect(200);
    expect(hidden.body.spoiler).toMatchObject({ hidden: true, text: null, episode: 5, animeTitle: 'Lames du Crépuscule' });
    await t.as(mio).put('/api/animes/101/watchlist').send({ episode: 5 }).expect(200);
    const shown = await t.as(mio).get(`/api/posts/${post.body.id}`).expect(200);
    expect(shown.body.spoiler).toMatchObject({ hidden: false, text: 'Le mentor était le traître' });
  });

  it('réagit (Sugoi / Kawaii / Nani) et retire sa réaction', async () => {
    const post = await t.as(ren).post('/api/posts').send({ text: 'Qui regarde la saison 2 ?' }).expect(201);
    const a = await t.as(mio).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'sugoi' }).expect(200);
    expect(a.body).toMatchObject({ added: true, reactions: { sugoi: 1, kawaii: 0, nani: 0 }, myReactions: ['sugoi'] });
    const b = await t.as(mio).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'kawaii' }).expect(200);
    expect(b.body.myReactions.sort()).toEqual(['kawaii', 'sugoi']);
    const c = await t.as(mio).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'sugoi' }).expect(200);
    expect(c.body).toMatchObject({ added: false, reactions: { sugoi: 0, kawaii: 1 } });
    await t.as(mio).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'wow' }).expect(400);
  });

  it('commente, répond, aime un commentaire et supprime', async () => {
    const post = await t.as(ren).post('/api/posts').send({ text: 'Votre opening préféré ?' }).expect(201);
    const c1 = await t.as(mio).post(`/api/posts/${post.body.id}/comments`).send({ text: 'Celui de la saison 1' }).expect(201);
    const r1 = await t.as(sora).post(`/api/posts/${post.body.id}/comments`).send({ text: 'Pareil !', parentId: c1.body.id }).expect(201);
    // Répondre à une réponse rattache au fil principal.
    const r2 = await t.as(ren).post(`/api/posts/${post.body.id}/comments`).send({ text: 'Classique', parentId: r1.body.id }).expect(201);
    expect(r2.body.parentId).toBe(c1.body.id);
    await t.as(ren).post(`/api/comments/${c1.body.id}/like`).expect(200);
    const list = await t.as(ren).get(`/api/posts/${post.body.id}/comments`).expect(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({ sugoiCount: 1, likedByMe: true, replyCount: 2 });
    const detail = await t.as(ren).get(`/api/posts/${post.body.id}`).expect(200);
    expect(detail.body.commentCount).toBe(3);
    const notifs = await t.as(mio).get('/api/notifications?filter=mentions').expect(200);
    expect(notifs.body.items.some((n: { type: string }) => n.type === 'reply')).toBe(true);
    await t.as(sora).delete(`/api/comments/${c1.body.id}`).expect(403);
    await t.as(mio).delete(`/api/comments/${c1.body.id}`).expect(200);
    await t.as(mio).delete(`/api/posts/${post.body.id}`).expect(403);
    await t.as(ren).delete(`/api/posts/${post.body.id}`).expect(200);
    await t.as(ren).get(`/api/posts/${post.body.id}`).expect(404);
  });

  it('fil « pour toi », « nakama », pagination et tendances', async () => {
    for (let i = 0; i < 4; i++) await t.as(sora).post('/api/posts').send({ text: `Post ${i} #Isekai` }).expect(201);
    const page1 = await t.as(mio).get('/api/feed?limit=3').expect(200);
    expect(page1.body.items).toHaveLength(3);
    expect(page1.body.nextCursor).toBeTruthy();
    const page2 = await t.as(mio).get(`/api/feed?limit=3&cursor=${page1.body.nextCursor}`).expect(200);
    const ids = new Set([...page1.body.items, ...page2.body.items].map((p: { id: string }) => p.id));
    expect(ids.size).toBe(page1.body.items.length + page2.body.items.length);
    const nakama = await t.as(mio).get('/api/feed?filter=nakama').expect(200);
    expect(nakama.body.items.every((p: { author: { username: string } }) => ['ren', 'mio'].includes(p.author.username))).toBe(true);
    const trends = await t.as(mio).get('/api/trends').expect(200);
    expect(trends.body[0]).toMatchObject({ tag: 'isekai', count: 4 });
  });

  it('bloquer coupe tout : abonnements, publications, messages', async () => {
    await t.as(ren).post(`/api/users/${mio.id}/block`).expect(200);
    const profile = await t.as(ren).get('/api/users/mio').expect(200);
    expect(profile.body.relation.blocked).toBe(true);
    await t.as(mio).get('/api/users/ren').expect(404);
    const feed = await t.as(mio).get('/api/feed').expect(200);
    expect(feed.body.items.some((p: { author: { username: string } }) => p.author.username === 'ren')).toBe(false);
    await t.as(mio).post(`/api/users/${ren.id}/follow`).expect(403);
    await t.as(mio).post('/api/conversations/direct').send({ userId: ren.id }).expect(403);
    await t.as(ren).delete(`/api/users/${mio.id}/block`).expect(200);
  });

  it('notifications : compteur et lecture', async () => {
    const count = await t.as(ren).get('/api/notifications/unread-count').expect(200);
    expect(count.body.count).toBeGreaterThan(0);
    const res = await t.as(ren).post('/api/notifications/read').send({}).expect(200);
    expect(res.body.unread).toBe(0);
  });

  it('suggestions et recherche de membres', async () => {
    const s = await t.as(sora).get('/api/users/suggestions').expect(200);
    expect(s.body.every((u: { id: string }) => u.id !== sora.id)).toBe(true);
    const found = await t.as(sora).get('/api/users/search?q=mi').expect(200);
    expect(found.body.map((u: { username: string }) => u.username)).toContain('mio');
  });
});
