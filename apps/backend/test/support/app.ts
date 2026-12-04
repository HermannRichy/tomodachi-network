import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AnimeProvider } from '../../src/animes/anime.provider.js';
import { AppModule } from '../../src/app.module.js';
import { MailService } from '../../src/mail/mail.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { configureApp } from '../../src/setup.js';
import { StorageService } from '../../src/storage/storage.service.js';
import { FakeAnimeProvider, FakeStorage } from './fakes.js';

export const PASSWORD = 'MotDePasse2026!';

export interface TestUser {
  id: string;
  email: string;
  username: string;
  token: string;
}

export class TestApp {
  constructor(
    readonly app: INestApplication,
    readonly storage: FakeStorage,
  ) {}

  get http() {
    return request(this.app.getHttpServer());
  }
  get prisma() {
    return this.app.get(PrismaService);
  }
  get mail() {
    return this.app.get(MailService);
  }

  /** Requête authentifiée avec le jeton Bearer d'un membre. */
  as(user: TestUser) {
    const http = request(this.app.getHttpServer());
    const auth = (r: request.Test) => r.set('authorization', `Bearer ${user.token}`);
    return {
      get: (url: string) => auth(http.get(url)),
      post: (url: string) => auth(http.post(url)),
      put: (url: string) => auth(http.put(url)),
      patch: (url: string) => auth(http.patch(url)),
      delete: (url: string) => auth(http.delete(url)),
    };
  }

  /** Inscription complète : compte, vérification de l'email (lien reçu), connexion. */
  async signUp(username: string, opts: { onboard?: boolean } = {}): Promise<TestUser> {
    const email = `${username}@test.tomodachi.app`;
    await this.http
      .post('/api/auth/sign-up/email')
      .send({ email, password: PASSWORD, name: username, username })
      .expect(200);
    const link = this.mail.lastTo(email)?.link;
    if (!link) throw new Error(`Aucun email de vérification pour ${email}`);
    const url = new URL(link);
    await this.http.get(`${url.pathname}${url.search}`);
    const res = await this.http.post('/api/auth/sign-in/email').send({ email, password: PASSWORD }).expect(200);
    const token = res.headers['set-auth-token'] as string;
    const user: TestUser = { id: res.body.user.id, email, username, token };
    if (opts.onboard) {
      await this.as(user).post('/api/me/onboarding').send({ playerClass: 'mage', animeIds: ['101'] }).expect(201);
    }
    return user;
  }

  /** Attend qu'une condition devienne vraie (les écouteurs d'événements tournent en arrière-plan). */
  async until<T>(fn: () => Promise<T>, ok: (v: T) => boolean, timeout = 3000): Promise<T> {
    const start = Date.now();
    for (;;) {
      const v = await fn();
      if (ok(v)) return v;
      if (Date.now() - start > timeout) return v;
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  async close() {
    await this.app.close();
  }
}

export async function createTestApp(opts: { listen?: boolean } = {}): Promise<TestApp> {
  const storage = new FakeStorage();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AnimeProvider)
    .useClass(FakeAnimeProvider)
    .overrideProvider(StorageService)
    .useValue(storage)
    .compile();
  const app = moduleRef.createNestApplication({ bodyParser: false, logger: process.env.DBG ? undefined : false });
  configureApp(app, { realtime: opts.listen ?? false });
  if (opts.listen) await app.listen(0);
  else await app.init();
  return new TestApp(app, storage);
}
