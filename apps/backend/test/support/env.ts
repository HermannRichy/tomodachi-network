// Variables d'environnement des tests, posées avant le chargement de l'API.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://tomodachi:tomodachi@localhost:5432/tomodachi_test';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/1';
process.env.BETTER_AUTH_SECRET = 'secret-de-test-secret-de-test-secret-de-test';
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
process.env.WEB_ORIGINS = 'http://localhost:3001';
process.env.AUTH_REQUIRE_EMAIL_VERIFICATION = 'true';
process.env.AUTH_RATE_LIMIT = 'false';
process.env.JOBS_ENABLED = 'false';
process.env.CRON_SECRET = 'cle-cron-de-test-assez-longue';
process.env.LOG_LEVEL = 'silent';
process.env.GUILD_MIN_LEVEL = '10';
process.env.GUILD_COST = '500';
process.env.REPORT_AUTOHIDE = '3';
delete process.env.RESEND_API_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
delete process.env.SENTRY_DSN;
