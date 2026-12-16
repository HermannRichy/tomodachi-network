import { Injectable, Logger } from '@nestjs/common';
import { GuildsService } from '../guilds/guilds.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';

/**
 * Les tâches d'entretien. Lancées par JobsScheduler sur un serveur permanent,
 * ou par cron-job.org via /api/cron/* en serverless.
 */
@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly guilds: GuildsService,
    private readonly storage: StorageService,
  ) {}

  async guildRanks() {
    const n = await this.guilds.recomputeRanks();
    this.logger.debug(`Rang de ${n} guilds recalculé`);
    return { guilds: n };
  }

  /** Images envoyées mais jamais confirmées, ou jamais utilisées dans une publication. */
  async cleanupMedia() {
    const day = new Date(Date.now() - 86_400_000);
    const stale = await this.prisma.media.findMany({
      where: { OR: [{ status: 'pending', createdAt: { lt: day } }, { status: 'ready', kind: 'post', postId: null, createdAt: { lt: day } }] },
      take: 500,
    });
    for (const m of stale) await this.storage.delete(m.key).catch(() => undefined);
    await this.prisma.media.deleteMany({ where: { id: { in: stale.map((m) => m.id) } } });
    if (stale.length) this.logger.log(`${stale.length} images orphelines supprimées`);
    return { media: stale.length };
  }

  async cleanup() {
    const old = new Date(Date.now() - 90 * 86_400_000);
    const n = await this.prisma.notification.deleteMany({ where: { readAt: { lt: old } } });
    const e = await this.prisma.expEvent.deleteMany({ where: { createdAt: { lt: old }, action: { notIn: ['email_verified', 'onboarding', 'guild_joined'] } } });
    const s = await this.prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    const v = await this.prisma.verification.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    this.logger.log(`Nettoyage : ${n.count} notifications, ${e.count} EXP, ${s.count} sessions, ${v.count} vérifications`);
    return { notifications: n.count, exp: e.count, sessions: s.count, verifications: v.count };
  }
}
