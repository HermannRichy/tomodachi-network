import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Redis } from 'ioredis';
import pg from 'pg';

/** Repart d'une base vide et y applique les migrations Prisma (sans le CLI Prisma). */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://tomodachi:tomodachi@localhost:5432/tomodachi_test';
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  const dir = join(import.meta.dirname, '../../prisma/migrations');
  for (const name of readdirSync(dir).filter((d) => /^\d/.test(d)).sort()) {
    await client.query(readFileSync(join(dir, name, 'migration.sql'), 'utf8'));
  }
  await client.end();
  const redis = new Redis(process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/1');
  await redis.flushdb();
  await redis.quit();
}
