import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Configuration de la CLI Prisma (migrations, génération du client, seed).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node dist/seed.js',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
