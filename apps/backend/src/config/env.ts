import 'dotenv/config';
import { z } from 'zod';

// Variables d'environnement, vérifiées au démarrage : l'API refuse de démarrer si une valeur
// obligatoire manque, avec un message qui dit laquelle.

const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');
const list = (fallback = '') =>
  z
  .string()
  .default(fallback)
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  GIT_SHA: z.string().default('dev'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Nombre de proxies devant l'API (Cloudflare + Caddy en prod). */
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),

  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET doit faire au moins 32 caractères'),
  /** Adresse publique de l'API, par exemple https://api.tomodachi.app */
  BETTER_AUTH_URL: z.url(),
  /** Sites autorisés à appeler l'API (CORS et Better Auth), séparés par des virgules. */
  WEB_ORIGINS: list(),
  /** Schémas de l'app mobile autorisés à recevoir la session (lien de retour). */
  APP_SCHEMES: list('tomodachi://,exp://'),
  AUTH_REQUIRE_EMAIL_VERIFICATION: bool.default(true),
  AUTH_RATE_LIMIT: bool.default(true),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  DISCORD_CLIENT_ID: z.string().optional(),
  DISCORD_CLIENT_SECRET: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),

  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().default('Tomodachi <kami-sama@tomodachi.app>'),
  /** Adresse du site web, utilisée dans les liens des emails. */
  WEB_URL: z.url().default('http://localhost:3001'),

  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  /** Adresse publique des fichiers, par exemple https://cdn.tomodachi.app */
  CDN_PUBLIC_URL: z.string().optional(),

  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:kami-sama@tomodachi.app'),
  EXPO_ACCESS_TOKEN: z.string().optional(),

  ANILIST_URL: z.url().default('https://graphql.anilist.co'),
  GUILD_MIN_LEVEL: z.coerce.number().int().min(1).default(10),
  GUILD_COST: z.coerce.number().int().min(0).default(500),
  REPORT_AUTOHIDE: z.coerce.number().int().min(1).default(3),

  SWAGGER_ENABLED: bool.optional(),
  SENTRY_DSN: z.string().optional(),
  /** Désactive les tâches planifiées et les files d'attente (tests). */
  JOBS_ENABLED: bool.default(true),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')} : ${i.message}`).join('\n');
    throw new Error(`Configuration invalide :\n${lines}`);
  }
  return parsed.data;
}

/** Configuration chargée une fois au démarrage. */
export const env: Env = loadEnv();
