import * as Sentry from '@sentry/nestjs';

// Suivi des erreurs (Sentry). Chargé avant tout le reste. Sans SENTRY_DSN, rien n'est envoyé.
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV ?? 'development',
    release: process.env.GIT_SHA,
    tracesSampleRate: 0.1,
  });
}
