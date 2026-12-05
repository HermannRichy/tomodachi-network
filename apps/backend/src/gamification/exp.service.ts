import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events, type LevelUpEvent } from '../common/events.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { levelFor } from './levels.js';

/** Barème d'EXP : montant par action, plafond par jour (ou une seule fois). */
export const EXP_RULES = {
  email_verified: { amount: 50, once: true },
  onboarding: { amount: 50, once: true },
  post_created: { amount: 10, daily: 5 },
  comment_created: { amount: 3, daily: 20 },
  reaction_received: { amount: 1, daily: 50 },
  follow_received: { amount: 2, daily: 20 },
  episode_watched: { amount: 5, daily: 30 },
  guild_joined: { amount: 20, once: true },
  kohai_sponsored: { amount: 100, daily: 3 },
  omikuji: { amount: 30, daily: 1 },
  watch_party: { amount: 15, daily: 2 },
  challenge: { amount: 0 },
} as const satisfies Record<string, { amount: number; daily?: number; once?: boolean }>;

export type ExpAction = keyof typeof EXP_RULES;

const COINS_PER_LEVEL = 50;

@Injectable()
export class ExpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly events: EventEmitter2,
  ) {}

  /**
   * Donne de l'EXP en respectant les plafonds. `times` répète l'action (épisodes vus d'un coup).
   * Renvoie l'EXP réellement gagnée.
   */
  async award(userId: string, action: ExpAction, opts: { times?: number; amount?: number } = {}): Promise<number> {
    const rule: { amount: number; daily?: number; once?: boolean } = EXP_RULES[action];
    let times = opts.times ?? 1;
    if (rule.once) {
      const done = await this.prisma.expEvent.count({ where: { userId, action } });
      if (done) return 0;
      times = 1;
    } else if (rule.daily) {
      const since = new Date();
      since.setUTCHours(0, 0, 0, 0);
      const today = await this.prisma.expEvent.aggregate({
        where: { userId, action, createdAt: { gte: since } },
        _count: true,
      });
      times = Math.max(0, Math.min(times, rule.daily - today._count));
    }
    const per = opts.amount ?? rule.amount;
    const amount = per * times;
    if (amount <= 0 || times <= 0) return 0;

    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) return 0;
    const exp = profile.exp + amount;
    const level = levelFor(exp);
    const gained = level - profile.level;
    const coins = gained > 0 ? gained * COINS_PER_LEVEL : 0;

    const member = await this.prisma.guildMember.findUnique({ where: { userId } });
    await this.prisma.$transaction([
      this.prisma.expEvent.createMany({
        data: Array.from({ length: times }, () => ({ userId, action, amount: per })),
      }),
      this.prisma.profile.update({ where: { userId }, data: { exp, level, coins: { increment: coins } } }),
      ...(member
        ? [
            this.prisma.guildMember.update({ where: { userId }, data: { seasonPoints: { increment: amount } } }),
            this.prisma.guild.update({ where: { id: member.guildId }, data: { seasonPoints: { increment: amount } } }),
          ]
        : []),
    ]);

    if (gained > 0) {
      await this.notifications.notify({ userId, type: 'level_up', data: { level, coins } });
      this.events.emit(Events.LevelUp, { userId, level, coins } satisfies LevelUpEvent);
    }
    return amount;
  }
}
