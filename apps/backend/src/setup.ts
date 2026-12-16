import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Express } from 'express';
import { env, realtimeProvider } from './config/env.js';
import { RedisIoAdapter } from './realtime/redis-io.adapter.js';

/** Réglages communs à l'API réelle et aux tests. */
export function configureApp(app: INestApplication, opts: { realtime?: boolean } = {}) {
  const express = app.getHttpAdapter().getInstance() as Express;
  express.set('trust proxy', env.TRUST_PROXY);
  express.disable('x-powered-by');

  app.setGlobalPrefix('api');
  app.use(
    helmet({
      // La documentation Swagger a besoin de scripts en ligne.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.enableCors({
    origin: env.WEB_ORIGINS.length ? env.WEB_ORIGINS : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['content-type', 'authorization', 'x-captcha-response', 'expo-origin'],
    exposedHeaders: ['set-auth-token'],
    maxAge: 86400,
  });
  app.enableShutdownHooks();

  if (env.SWAGGER_ENABLED ?? env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Tomodachi API')
      .setDescription(
        'API du réseau social Tomodachi. Connexion : routes Better Auth sous /api/auth (documentation sur /api/auth/reference). ' +
          'Le web utilise le cookie de session ; le mobile envoie « Authorization: Bearer <jeton> ».',
      )
      .setVersion(env.GIT_SHA)
      .addBearerAuth()
      .addCookieAuth('better-auth.session_token')
      .build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config), {
      jsonDocumentUrl: 'api/docs.json',
    });
  }

  if (opts.realtime !== false && realtimeProvider() === 'socketio') {
    const adapter = new RedisIoAdapter(app, env.REDIS_URL);
    adapter.connect();
    app.useWebSocketAdapter(adapter);
  }
}
