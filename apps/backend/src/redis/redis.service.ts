import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';

/** Redis : cache des réponses fréquentes, présence en ligne, files d'attente. */
@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null, lazyConnect: false });

  /** Lit le cache ; sinon calcule, garde le résultat `ttl` secondes et le renvoie. */
  async cached<T>(key: string, ttl: number, compute: () => Promise<T>): Promise<T> {
    const hit = await this.client.get(key);
    if (hit !== null) return JSON.parse(hit) as T;
    const value = await compute();
    await this.client.set(key, JSON.stringify(value), 'EX', ttl);
    return value;
  }

  async del(...keys: string[]) {
    if (keys.length) await this.client.del(...keys);
  }

  async onModuleDestroy() {
    await this.client.quit().catch(() => undefined);
  }
}
