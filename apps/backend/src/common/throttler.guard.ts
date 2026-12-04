import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** Limite de requêtes par visiteur, identifié par sa vraie adresse IP (transmise par Cloudflare). */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const headers = (req.headers ?? {}) as Record<string, string | undefined>;
    return headers['cf-connecting-ip'] ?? (req.ip as string | undefined) ?? 'inconnu';
  }
}
