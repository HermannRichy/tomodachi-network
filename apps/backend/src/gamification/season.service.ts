import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from '../common/events.js';
import type { ChallengeMetric } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExpService } from './exp.service.js';

/** L'arc (saison) en cours, ses défis et la progression de chacun. */
@Injectable()
export class SeasonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exp: ExpService,
    private readonly notifications: NotificationsService,
    private readonly events: EventEmitter2,
  ) {}

  current() {
    const now = new Date();
    return this.prisma.season
      .findFirst({
        where: { startsAt: { lte: now }, endsAt: { gte: now } },
        include: { challenges: { orderBy: { position: 'asc' } } },
        orderBy: { startsAt: 'desc' },
      })
      .then(
        (s) =>
          s ??
          this.prisma.season.findFirst({
            include: { challenges: { orderBy: { position: 'asc' } } },
            orderBy: { endsAt: 'desc' },
          }),
      );
  }

  async view(userId: string) {
    const season = await this.current();
    if (!season) return null;
    const [progress, member, guildCount] = await Promise.all([
      this.prisma.challengeProgress.findMany({
        where: { userId, challengeId: { in: season.challenges.map((c) => c.id) } },
      }),
      this.prisma.guildMember.findUnique({ where: { userId }, include: { guild: true } }),
      this.prisma.guild.count(),
    ]);
    const now = Date.now();
    const total = season.endsAt.getTime() - season.startsAt.getTime();
    const challenges = season.challenges.map((c) => {
      const p = progress.find((x) => x.challengeId === c.id);
      return {
        id: c.id,
        label: c.label,
        icon: c.icon,
        metric: c.metric,
        target: c.target,
        progress: Math.min(p?.progress ?? 0, c.target),
        completed: Boolean(p?.completedAt),
        claimed: Boolean(p?.claimedAt),
        reward: { exp: c.rewardExp, coins: c.rewardCoins, label: c.rewardLabel },
      };
    });
    return {
      id: season.id,
      slug: season.slug,
      name: season.name,
      hashtag: season.hashtag,
      startsAt: season.startsAt.toISOString(),
      endsAt: season.endsAt.toISOString(),
      daysLeft: Math.max(0, Math.ceil((season.endsAt.getTime() - now) / 86_400_000)),
      elapsed: total > 0 ? Math.min(1, Math.max(0, (now - season.startsAt.getTime()) / total)) : 1,
      finalReward: season.finalReward,
      challenges,
      completed: challenges.filter((c) => c.completed).length,
      guild: member
        ? { id: member.guild.id, name: member.guild.name, slug: member.guild.slug, rank: member.guild.rank, seasonPoints: member.guild.seasonPoints, myPoints: member.seasonPoints, totalGuilds: guildCount }
        : null,
    };
  }

  /** Fait avancer les défis de l'arc en cours qui comptent cette action. */
  async track(userId: string, metric: ChallengeMetric, by = 1) {
    const now = new Date();
    const challenges = await this.prisma.challenge.findMany({
      where: { metric, season: { startsAt: { lte: now }, endsAt: { gte: now } } },
    });
    for (const c of challenges) {
      const p = await this.prisma.challengeProgress.upsert({
        where: { userId_challengeId: { userId, challengeId: c.id } },
        create: { userId, challengeId: c.id, progress: by },
        update: { progress: { increment: by } },
      });
      if (!p.completedAt && p.progress >= c.target) {
        await this.prisma.challengeProgress.update({
          where: { userId_challengeId: { userId, challengeId: c.id } },
          data: { completedAt: new Date() },
        });
        await this.notifications.notify({ userId, type: 'challenge_completed', data: { challengeId: c.id, label: c.label } });
      }
    }
  }

  async claim(userId: string, challengeId: string) {
    const c = await this.prisma.challenge.findUnique({ where: { id: challengeId } });
    if (!c) throw new NotFoundException('Ce défi n’existe pas.');
    const claimed = await this.prisma.challengeProgress.updateMany({
      where: { userId, challengeId, completedAt: { not: null }, claimedAt: null },
      data: { claimedAt: new Date() },
    });
    if (!claimed.count) throw new BadRequestException('Ce défi n’est pas terminé ou sa récompense est déjà récupérée.');
    if (c.rewardCoins) await this.prisma.profile.update({ where: { userId }, data: { coins: { increment: c.rewardCoins } } });
    const exp = c.rewardExp ? await this.exp.award(userId, 'challenge', { amount: c.rewardExp }) : 0;
    this.events.emit(Events.ChallengeClaimed, { userId });
    return { exp, coins: c.rewardCoins, label: c.rewardLabel };
  }
}
