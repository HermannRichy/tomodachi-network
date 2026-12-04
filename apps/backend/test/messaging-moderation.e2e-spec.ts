import { io, type Socket } from 'socket.io-client';
import { createTestApp, PASSWORD, type TestApp, type TestUser } from './support/app.js';

describe('Messagerie, direct et modération', () => {
  let t: TestApp;
  let aiko: TestUser;
  let taro: TestUser;
  let admin: TestUser;
  let base: string;
  const sockets: Socket[] = [];

  const connect = (user: TestUser) =>
    new Promise<Socket>((resolve, reject) => {
      const s = io(base, { path: '/api/socket.io', auth: { token: user.token }, transports: ['websocket'], forceNew: true });
      sockets.push(s);
      s.on('connect', () => setTimeout(() => resolve(s), 100));
      s.on('connect_error', reject);
    });
  const next = <T>(s: Socket, event: string) => new Promise<T>((resolve) => s.once(event, resolve));

  beforeAll(async () => {
    t = await createTestApp({ listen: true });
    base = await t.app.getUrl();
    base = base.replace('[::1]', 'localhost');
    aiko = await t.signUp('aiko', { onboard: true });
    taro = await t.signUp('taro', { onboard: true });
    admin = await t.signUp('kami', { onboard: true });
    await t.prisma.user.update({ where: { id: admin.id }, data: { role: 'admin' } });
  });
  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await t.close();
  });

  it('refuse une connexion temps réel sans session', async () => {
    const s = io(base, { path: '/api/socket.io', transports: ['websocket'], forceNew: true });
    sockets.push(s);
    await new Promise<void>((resolve) => s.on('disconnect', () => resolve()));
  });

  it('conversation privée : message en direct, non lus, lecture, présence', async () => {
    const taroSocket = await connect(taro);
    const conv = await t.as(aiko).post('/api/conversations/direct').send({ userId: taro.id }).expect(200);
    expect(conv.body.user).toMatchObject({ username: 'taro', online: true });
    const again = await t.as(taro).post('/api/conversations/direct').send({ userId: aiko.id }).expect(200);
    expect(again.body.id).toBe(conv.body.id);

    const incoming = next<{ text: string; sender: { username: string } }>(taroSocket, 'message:new');
    await t.as(aiko).post(`/api/conversations/${conv.body.id}/messages`).send({ text: 'Konnichiwa !' }).expect(201);
    const msg = await incoming;
    expect(msg).toMatchObject({ text: 'Konnichiwa !', sender: { username: 'aiko' } });

    const list = await t.as(taro).get('/api/conversations').expect(200);
    expect(list.body[0]).toMatchObject({ unread: 1, lastMessage: { text: 'Konnichiwa !' } });
    expect((await t.as(taro).get('/api/conversations/unread-count')).body.count).toBe(1);

    const aikoSocket = await connect(aiko);
    const read = next<{ userId: string }>(aikoSocket, 'message:read');
    await t.as(taro).post(`/api/conversations/${conv.body.id}/read`).expect(200);
    expect((await read).userId).toBe(taro.id);
    expect((await t.as(taro).get('/api/conversations/unread-count')).body.count).toBe(0);

    const typing = next<{ userId: string }>(taroSocket, 'typing');
    aikoSocket.emit('typing', { conversationId: conv.body.id });
    expect((await typing).userId).toBe(aiko.id);

    const online = await aikoSocket.emitWithAck('presence:query', { userIds: [taro.id, admin.id] });
    expect(online).toEqual({ [taro.id]: true, [admin.id]: false });

    const page = await t.as(taro).get(`/api/conversations/${conv.body.id}/messages`).expect(200);
    expect(page.body.items).toHaveLength(1);
    await t.as(admin).get(`/api/conversations/${conv.body.id}/messages`).expect(404);
  });

  it('notification en direct', async () => {
    const s = await connect(aiko);
    const notif = next<{ type: string }>(s, 'notification:new');
    await t.as(taro).post(`/api/users/${aiko.id}/follow`).expect(200);
    expect((await notif).type).toBe('follow');
  });

  it('signalements : masquage automatique au 3e signalement', async () => {
    const post = await t.as(taro).post('/api/posts').send({ text: 'Contenu douteux' }).expect(201);
    await t.as(taro).post('/api/reports').send({ targetType: 'post', targetId: post.body.id, reason: 'spam' }).expect(400);
    const r1 = await t.as(aiko).post('/api/reports').send({ targetType: 'post', targetId: post.body.id, reason: 'spam' }).expect(201);
    expect(r1.body.autoHidden).toBe(false);
    await t.as(aiko).post('/api/reports').send({ targetType: 'post', targetId: post.body.id, reason: 'spam' }).expect(409);
    await t.as(admin).post('/api/reports').send({ targetType: 'post', targetId: post.body.id, reason: 'faux' }).expect(201);
    const extra = await t.signUp('temoin');
    const r3 = await t.as(extra).post('/api/reports').send({ targetType: 'post', targetId: post.body.id, reason: 'choquant' }).expect(201);
    expect(r3.body.autoHidden).toBe(true);
    await t.as(aiko).get(`/api/posts/${post.body.id}`).expect(404);
    const own = await t.as(taro).get(`/api/posts/${post.body.id}`).expect(200);
    expect(own.body.hidden).toBe(true);
  });

  it('espace Kami-sama réservé à l’équipe', async () => {
    await t.as(aiko).get('/api/admin/reports').expect(403);
    const stats = await t.as(admin).get('/api/admin/stats').expect(200);
    expect(stats.body.openReports).toBe(3);
    const reports = await t.as(admin).get('/api/admin/reports').expect(200);
    expect(reports.body.items[0]).toMatchObject({ targetType: 'post', openReports: 3 });
    const res = await t.as(admin).post(`/api/admin/reports/${reports.body.items[0].id}/resolve`).send({ action: 'remove', reason: 'Spam répété' }).expect(200);
    expect(res.body.closed).toBe(3);
    expect((await t.as(admin).get('/api/admin/stats')).body.openReports).toBe(0);
    const notifs = await t.as(aiko).get('/api/notifications').expect(200);
    expect(notifs.body.items.some((n: { type: string }) => n.type === 'report_resolved')).toBe(true);
  });

  it('3 avertissements : suspension automatique de 7 jours', async () => {
    // Le premier avertissement vient de la suppression ci-dessus.
    await t.as(admin).post(`/api/admin/users/${taro.id}/warn`).send({ reason: 'Langage' }).expect(200);
    const res = await t.as(admin).post(`/api/admin/users/${taro.id}/warn`).send({ reason: 'Encore' }).expect(200);
    expect(res.body.warnings).toBe(3);
    const detail = await t.as(admin).get(`/api/admin/users/${taro.id}`).expect(200);
    expect(detail.body).toMatchObject({ banned: true, warningCount: 3 });
    await t.as(taro).get('/api/me').expect(401);
    await t.http.post('/api/auth/sign-in/email').send({ email: taro.email, password: PASSWORD }).expect(403);
    await t.as(admin).delete(`/api/admin/users/${taro.id}/suspend`).expect(200);
    await t.http.post('/api/auth/sign-in/email').send({ email: taro.email, password: PASSWORD }).expect(200);
    const logs = await t.as(admin).get('/api/admin/logs').expect(200);
    expect(logs.body.items.map((l: { action: string }) => l.action)).toContain('user.suspend');
  });

  it('seul un admin change les rôles', async () => {
    await t.as(admin).put(`/api/admin/users/${aiko.id}/role`).send({ role: 'moderator' }).expect(200);
    const mod = { ...aiko, token: (await t.http.post('/api/auth/sign-in/email').send({ email: aiko.email, password: PASSWORD })).headers['set-auth-token'] as string };
    await t.as(mod).get('/api/admin/stats').expect(200);
    await t.as(mod).put(`/api/admin/users/${taro.id}/role`).send({ role: 'admin' }).expect(403);
  });
});
