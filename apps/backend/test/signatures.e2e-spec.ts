import { io, type Socket } from 'socket.io-client';
import { createTestApp, type TestApp, type TestUser } from './support/app.js';

describe('Signatures V1.1 : versus, Bof, stickers, omikuji, badges, moments, radar, watch parties', () => {
  let t: TestApp;
  let ami: TestUser;
  let kai: TestUser;
  let base: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    t = await createTestApp({ listen: true });
    base = (await t.app.getUrl()).replace('[::1]', 'localhost');
    ami = await t.signUp('ami', { onboard: true });
    kai = await t.signUp('kai', { onboard: true });
    await t.as(kai).post(`/api/users/${ami.id}/follow`).expect(200);
  });
  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await t.close();
  });

  it('réaction Bof et planche de manga', async () => {
    const post = await t.as(ami).post('/api/posts').send({ text: 'Trois cases', layout: 'manga' }).expect(201);
    expect(post.body.layout).toBe('manga');
    const r = await t.as(kai).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'bof' }).expect(200);
    expect(r.body.reactions).toMatchObject({ bof: 1, sugoi: 0 });
    await t.as(kai).post(`/api/posts/${post.body.id}/reactions`).send({ kind: 'sugoi' }).expect(200);
    const view = await t.as(ami).get(`/api/posts/${post.body.id}`).expect(200);
    expect(view.body.reactedBy).toEqual(['kai']);
  });

  it('versus : vote, changement de camp, compteurs', async () => {
    const post = await t
      .as(ami)
      .post('/api/posts')
      .send({ text: 'Qui gagne ?', versus: { left: { label: 'Kaito', sub: 'Lames du crépuscule' }, right: { label: 'Rin' }, hours: 24 } })
      .expect(201);
    expect(post.body.versus).toMatchObject({ left: { label: 'Kaito', votes: 0 }, right: { label: 'Rin' }, total: 0, myVote: null, closed: false });
    const v1 = await t.as(kai).post(`/api/posts/${post.body.id}/vote`).send({ side: 'left' }).expect(200);
    expect(v1.body).toMatchObject({ total: 1, myVote: 'left', left: { votes: 1 } });
    const v2 = await t.as(kai).post(`/api/posts/${post.body.id}/vote`).send({ side: 'right' }).expect(200);
    expect(v2.body).toMatchObject({ total: 1, myVote: 'right', left: { votes: 0 }, right: { votes: 1 } });
    const plain = await t.as(ami).post('/api/posts').send({ text: 'Pas un versus' }).expect(201);
    await t.as(kai).post(`/api/posts/${plain.body.id}/vote`).send({ side: 'left' }).expect(400);
  });

  it('détection de spoiler pendant la rédaction', async () => {
    const a = await t.as(ami).post('/api/posts/spoiler-check').send({ text: 'À l’épisode 12 le mentor…' }).expect(200);
    expect(a.body.episode).toBe(12);
    const b = await t.as(ami).post('/api/posts/spoiler-check').send({ text: 'Le S2E5 est fou' }).expect(200);
    expect(b.body.episode).toBe(5);
    const c = await t.as(ami).post('/api/posts/spoiler-check').send({ text: 'Rien à signaler' }).expect(200);
    expect(c.body.episode).toBeNull();
  });

  it('sticker Kami-sama dans la messagerie', async () => {
    const conv = await t.as(ami).post('/api/conversations/direct').send({ userId: kai.id }).expect(200);
    const m = await t.as(ami).post(`/api/conversations/${conv.body.id}/messages`).send({ sticker: 'clin' }).expect(201);
    expect(m.body).toMatchObject({ kind: 'sticker', sticker: 'clin', text: null });
    await t.as(ami).post(`/api/conversations/${conv.body.id}/messages`).send({}).expect(400);
  });

  it('omikuji : un tirage par jour, EXP récupérée une fois', async () => {
    const a = await t.as(ami).get('/api/omikuji/today').expect(200);
    expect(a.body).toMatchObject({ claimed: false });
    expect(['大吉', '吉', '中吉', '小吉', '末吉']).toContain(a.body.kanji);
    const again = await t.as(ami).get('/api/omikuji/today').expect(200);
    expect(again.body.fortune).toBe(a.body.fortune);
    const before = (await t.as(ami).get('/api/me')).body.exp;
    const c = await t.as(ami).post('/api/omikuji/today/claim').expect(200);
    expect(c.body).toMatchObject({ claimed: true, streak: 1 });
    expect((await t.as(ami).get('/api/me')).body.exp).toBe(before + a.body.exp);
    await t.as(ami).post('/api/omikuji/today/claim').expect(400);
  });

  it('badges sculptés : premier pas, guild, liste et profil', async () => {
    const badges = await t.until(
      () => t.as(ami).get('/api/me/badges').then((r) => r.body as { slug: string; earnedAt: string | null }[]),
      (b) => b.some((x) => x.slug === 'premier-pas' && x.earnedAt),
    );
    expect(badges.find((b) => b.slug === 'premier-pas')?.earnedAt).toBeTruthy();
    expect(badges.find((b) => b.slug === 'legende')?.earnedAt).toBeNull();
    const profile = await t.as(kai).get('/api/users/ami').expect(200);
    expect(profile.body.badges.map((b: { slug: string }) => b.slug)).toContain('premier-pas');
    expect(profile.body.card).toMatchObject({ rarity: 'recrue' });
    expect(profile.body.card.number).toMatch(/^\d{4}$/);
    const me = await t.as(ami).get('/api/me').expect(200);
    expect(me.body.card.rarity).toBe('recrue');
  });

  it('réactions horodatées : carte de chaleur d’un épisode', async () => {
    for (const at of [60, 70, 1120, 1125, 1130]) {
      await t.as(kai).post('/api/animes/101/episodes/8/moments').send({ atSeconds: at }).expect(201);
    }
    const heat = await t.as(ami).get('/api/animes/101/episodes/8/heat').expect(200);
    expect(heat.body).toMatchObject({ total: 5, duration: 1440 });
    expect(heat.body.buckets).toHaveLength(24);
    expect(heat.body.buckets[18]).toBe(3);
    expect(heat.body.peakAt).toBe(1110);
  });

  it('radar nakama classé par affinité', async () => {
    const r = await t.as(ami).get('/api/users/radar').expect(200);
    const k = r.body.find((e: { user: { username: string } }) => e.user.username === 'kai');
    expect(k).toMatchObject({ common: 1 });
    expect(k.affinity).toBeGreaterThan(0);
    expect(r.body.every((e: { user: { username: string } }) => e.user.username !== 'ami')).toBe(true);
  });

  it('watch party : minuteur commun, synchronisation et danmaku en direct', async () => {
    const p = await t.as(ami).post('/api/watch-parties').send({ animeId: '101', episode: 9, startsAt: new Date(Date.now() + 3600_000).toISOString(), title: 'Épisode 9 ensemble' }).expect(201);
    expect(p.body).toMatchObject({ status: 'scheduled', isHost: true, members: 1, joined: true });
    const j = await t.as(kai).post(`/api/watch-parties/${p.body.id}/join`).expect(200);
    expect(j.body).toMatchObject({ members: 2, joined: true, isHost: false });
    await t.as(kai).post(`/api/watch-parties/${p.body.id}/state`).send({ action: 'start' }).expect(403);

    const s = io(base, { path: '/api/socket.io', auth: { token: kai.token }, transports: ['websocket'], forceNew: true });
    sockets.push(s);
    await new Promise<void>((resolve) => s.on('connect', () => setTimeout(resolve, 150)));
    expect(await s.emitWithAck('party:join', { partyId: p.body.id })).toEqual({ ok: true });

    const sync = new Promise<{ status: string; position: number }>((resolve) => s.once('party:sync', resolve));
    const started = await t.as(ami).post(`/api/watch-parties/${p.body.id}/state`).send({ action: 'start', position: 120 }).expect(200);
    expect(started.body.status).toBe('live');
    expect(await sync).toMatchObject({ status: 'live', position: 120 });

    const dm = new Promise<{ text: string }>((resolve) => s.once('danmaku:new', resolve));
    await t.as(ami).post(`/api/watch-parties/${p.body.id}/danmaku`).send({ text: 'SUGOI !!!', atSeconds: 130 }).expect(201);
    expect((await dm).text).toBe('SUGOI !!!');
    const list = await t.as(kai).get(`/api/watch-parties/${p.body.id}/danmaku?from=100&to=200`).expect(200);
    expect(list.body).toHaveLength(1);

    const paused = await t.as(ami).post(`/api/watch-parties/${p.body.id}/state`).send({ action: 'pause' }).expect(200);
    expect(paused.body.status).toBe('paused');
    expect(paused.body.position).toBeGreaterThanOrEqual(120);
    const parties = await t.as(kai).get('/api/watch-parties').expect(200);
    expect(parties.body.some((x: { id: string }) => x.id === p.body.id)).toBe(true);
  });
});
