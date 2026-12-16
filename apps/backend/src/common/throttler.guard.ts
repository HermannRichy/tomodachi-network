import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { env } from '../config/env.js';

/**
 * Limite de requêtes par visiteur, identifié par sa vraie adresse IP.
 * Derrière Cloudflare : cf-connecting-ip. Sur Vercel : la première adresse de x-forwarded-for, car la version web
 * passe par son propre domaine avant d'arriver à l'API (sans ça, tous les visiteurs auraient la même adresse).
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const headers = (req.headers ?? {}) as Record<string, string | undefined>;
    if (headers['cf-connecting-ip']) return headers['cf-connecting-ip'];
    if (env.RUNTIME === 'serverless') {
      const first = headers['x-forwarded-for']?.split(',')[0]?.trim();
      if (first) return first;
    }
    return (req.ip as string | undefined) ?? 'inconnu';
  }
}
