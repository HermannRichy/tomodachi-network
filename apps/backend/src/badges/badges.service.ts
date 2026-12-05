import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Events, type LevelUpEvent, type PostCreatedEvent, type ReactionAddedEvent, type UserEvent } from '../common/events.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Catalogue des badges sculptés. `icon` = nom du rendu 3D côté app (etoile, coeur, bouclier, flamme, couronne, torii). */
export const BADGES = [
  { slug: 'premier-pas', name: 'Premier pas', description: 'Publier pour la première fois.', icon: 'etoile' },
  { slug: 'sugoi-100', name: 'Sugoi x100', description: 'Recevoir 100 réactions Sugoi.', icon: 'etoile' },
  { slug: 'kawaii-50', name: 'Kawaii', description: 'Recevoir 50 réactions Kawaii.', icon: 'coeur' },
  { slug: 'guild', name: 'Compagnon de guild', description: 'Rejoindre une guild.', icon: 'bouclier' },
  { slug: 'serie-7', name: 'Série de 7 jours', description: 'Tirer l’omikuji 7 jours de suite.', icon: 'flamme' },
  { slug: 'pelerin', name: 'Pèlerin', description: 'Récupérer une récompense de défi d’arc.', icon: 'torii' },
  { slug: 'critique', name: 'Critique', description: 'Publier 10 critiques.', icon: 'etoile' },
  { slug: 'legende', name: 'Légende en devenir', description: 'Atteindre le niveau 20.', icon: 'couronne' },
  { slug: 'watch-party', name: 'Spectateur', description: 'Rejoindre une watch party.', icon: 'torii' },
] as const;

@Injectable()
export class BadgesService implements OnModuleInit {
  private readonly logger = new Logger(BadgesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async onModuleInit() {
    for (const [i, b] of BADGES.entries()) {
      await this.prisma.badge.upsert({ where: { slug: b.slug }, create: { ...b, position: i }, update: { ...b, position: i } });
    }
  }

  async award(userId: string, slug: (typeof BADGES)[number]['slug']) {
    const exists = await this.prisma.userBadge.findUnique({ where: { userId_badgeSlug: { userId, badgeSlug: slug } } });
    if (exists) return false;
    await this.prisma.userBadge.create({ data: { userId, badgeSlug: slug } });
    const b = BADGES.find((x) => x.slug === slug)!;
    await this.notifications.notify({ userId, type: 'badge_earned', data: { slug, name: b.name, icon: b.icon } });
    return true;
  }

  /** Tous les badges, obtenus ou non, pour l'écran Badges. */
  async list(userId: string) {
    const [all, mine] = await Promise.all([
      this.prisma.badge.findMany({ orderBy: { position: 'asc' } }),
      this.prisma.userBadge.findMany({ where: { userId } }),
    ]);
    return all.map((b) => ({
      slug: b.slug,
      name: b.name,
      description: b.description,
      icon: b.icon,
      earnedAt: mine.find((m) => m.badgeSlug === b.slug)?.earnedAt.toISOString() ?? null,
    }));
  }

  private async safe(fn: () => Promise<unknown>) {
    try {
      await fn();
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  @OnEvent(Events.PostCreated, { async: true, promisify: true })
  onPost(e: PostCreatedEvent) {
    return this.safe(async () => {
      await this.award(e.authorId, 'premier-pas');
      if (e.isReview) {
        const n = await this.prisma.challengeProgress.findFirst({ where: { userId: e.authorId, challenge: { metric: 'review_published' } }, select: { progress: true } });
        if ((n?.progress ?? 0) >= 10) await this.award(e.authorId, 'critique');
      }
    });
  }

  @OnEvent(Events.ReactionAdded, { async: true, promisify: true })
  onReaction(e: ReactionAddedEvent) {
    if (e.kind !== 'sugoi' && e.kind !== 'kawaii') return;
    return this.safe(async () => {
      const field = e.kind === 'sugoi' ? 'sugoiCount' : 'kawaiiCount';
      const agg = await this.prisma.post.aggregate({ where: { authorId: e.postAuthorId }, _sum: { [field]: true } });
      const total = (agg._sum as Record<string, number | null>)[field] ?? 0;
      if (e.kind === 'sugoi' && total >= 100) await this.award(e.postAuthorId, 'sugoi-100');
      if (e.kind === 'kawaii' && total >= 50) await this.award(e.postAuthorId, 'kawaii-50');
    });
  }

  @OnEvent(Events.GuildJoined, { async: true, promisify: true })
  onGuild(e: UserEvent) {
    return this.safe(() => this.award(e.userId, 'guild'));
  }

  @OnEvent(Events.ChallengeClaimed, { async: true, promisify: true })
  onChallenge(e: UserEvent) {
    return this.safe(() => this.award(e.userId, 'pelerin'));
  }

  @OnEvent(Events.LevelUp, { async: true, promisify: true })
  onLevel(e: LevelUpEvent) {
    if (e.level < 20) return;
    return this.safe(() => this.award(e.userId, 'legende'));
  }

  @OnEvent(Events.WatchPartyJoined, { async: true, promisify: true })
  onParty(e: UserEvent) {
    return this.safe(() => this.award(e.userId, 'watch-party'));
  }

  @OnEvent(Events.OmikujiClaimed, { async: true, promisify: true })
  onOmikuji(e: UserEvent & { streak: number }) {
    if (e.streak < 7) return;
    return this.safe(() => this.award(e.userId, 'serie-7'));
  }
}
