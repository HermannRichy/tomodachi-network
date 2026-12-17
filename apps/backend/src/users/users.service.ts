import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { OnboardingInput, UpdateMeInput } from '@tomodachi/types';
import { AnimesService } from '../animes/animes.service.js';
import { Events } from '../common/events.js';
import { cardNumber, cardRarity, levelProgress } from '../gamification/levels.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { SocialService } from '../social/social.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toGrimoireCover } from '../grimoire/mappers.js';
import { toUserCard, userCardSelect } from './mappers.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly social: SocialService,
    private readonly animes: AnimesService,
    private readonly realtime: RealtimeService,
    private readonly events: EventEmitter2,
  ) {}

  private async stats(userId: string) {
    const [posts, followers, following, kohai] = await Promise.all([
      this.prisma.post.count({ where: { authorId: userId, deletedAt: null, hiddenAt: null } }),
      this.prisma.follow.count({ where: { followingId: userId, status: 'accepted' } }),
      this.prisma.follow.count({ where: { followerId: userId, status: 'accepted' } }),
      this.prisma.mentorship.count({ where: { senpaiId: userId } }),
    ]);
    return { posts, followers, following, kohai };
  }

  /** Mon compte complet (écran Profil et réglages). */
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...userCardSelect,
        email: true,
        emailVerified: true,
        twoFactorEnabled: true,
        createdAt: true,
        profile: true,
        kohaiOf: { select: { senpai: { select: userCardSelect } } },
        accounts: { select: { providerId: true } },
        grimoire: true,
      },
    });
    if (!user) throw new NotFoundException('Compte introuvable.');
    const p = user.profile;
    const card = toUserCard(user as Parameters<typeof toUserCard>[0], this.storage);
    const [stats, favorites, unread] = await Promise.all([
      this.stats(userId),
      this.animes.favorites(userId),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return {
      ...card,
      email: user.email,
      emailVerified: user.emailVerified,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      role: user.role ?? 'user',
      providers: [...new Set(user.accounts.map((a) => a.providerId))],
      city: p?.city ?? null,
      bannerUrl: this.storage.url(p?.bannerKey),
      coins: p?.coins ?? 0,
      hideSpoilers: p?.hideSpoilers ?? true,
      pushEnabled: p?.pushEnabled ?? true,
      onboarded: Boolean(p?.onboardedAt),
      needsUsername: !user.username,
      levelProgress: levelProgress(p?.exp ?? 0),
      stats,
      favorites,
      senpai: user.kohaiOf ? toUserCard(user.kohaiOf.senpai, this.storage) : null,
      unreadNotifications: unread,
      card: { rarity: cardRarity(p?.level ?? 1), number: cardNumber(user.id) },
      grimoire: toGrimoireCover(user.grimoire),
      createdAt: user.createdAt.toISOString(),
    };
  }

  private async mediaKey(userId: string, mediaId: string | null | undefined, kind: 'avatar' | 'banner') {
    if (mediaId === undefined) return undefined;
    if (mediaId === null) return null;
    const media = await this.prisma.media.findUnique({ where: { id: mediaId } });
    if (!media || media.ownerId !== userId || media.status !== 'ready') throw new BadRequestException('Image introuvable.');
    if (media.kind !== kind) throw new BadRequestException(`Cette image n’est pas un ${kind === 'avatar' ? 'avatar' : 'bandeau'}.`);
    return media.key;
  }

  private async setUsername(userId: string, username: string) {
    const lower = username.toLowerCase();
    const taken = await this.prisma.user.findFirst({ where: { username: lower, id: { not: userId } } });
    if (taken) throw new ConflictException('Ce pseudo est déjà pris.');
    await this.prisma.user.update({ where: { id: userId }, data: { username: lower, displayUsername: username } });
  }

  async update(userId: string, input: UpdateMeInput) {
    if (input.username) await this.setUsername(userId, input.username);
    const avatarKey = await this.mediaKey(userId, input.avatarMediaId, 'avatar');
    const bannerKey = await this.mediaKey(userId, input.bannerMediaId, 'banner');
    const data: Prisma.ProfileUpdateInput = {
      displayName: input.displayName,
      bio: input.bio,
      city: input.city,
      playerClass: input.playerClass,
      isPrivate: input.isPrivate,
      hideSpoilers: input.hideSpoilers,
      pushEnabled: input.pushEnabled,
      avatarKey,
      bannerKey,
    };
    await this.prisma.profile.update({ where: { userId }, data });
    if (input.displayName) await this.prisma.user.update({ where: { id: userId }, data: { name: input.displayName } });
    // Passer en public accepte les demandes en attente.
    if (input.isPrivate === false) {
      await this.prisma.follow.updateMany({ where: { followingId: userId, status: 'pending' }, data: { status: 'accepted' } });
    }
    return this.me(userId);
  }

  /** Fin de l'inscription : classe, animes favoris, premiers nakama. */
  async onboarding(userId: string, input: OnboardingInput) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!user) throw new NotFoundException();
    if (!user.username && !input.username) throw new BadRequestException('Choisis un pseudo.');
    if (input.username && input.username !== user.username) await this.setUsername(userId, input.username);
    await this.animes.setFavorites(userId, input.animeIds);
    for (const id of input.followUserIds.filter((id) => id !== userId)) {
      await this.social.follow(userId, id).catch(() => undefined);
    }
    const first = !user.profile?.onboardedAt;
    await this.prisma.profile.update({
      where: { userId },
      data: { playerClass: input.playerClass, onboardedAt: user.profile?.onboardedAt ?? new Date() },
    });
    if (first) this.events.emit(Events.UserOnboarded, { userId });
    return this.me(userId);
  }

  /** Profil public d'un membre (écran /membre/[username]). */
  async profile(username: string, viewerId: string, staff: boolean) {
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: { ...userCardSelect, banned: true, createdAt: true, grimoire: true, profile: { select: { ...userCardSelect.profile.select, city: true, bannerKey: true } } },
    });
    if (!user || (user.banned && !staff)) throw new NotFoundException('Ce membre n’existe pas.');
    const relation = await this.social.relation(viewerId, user.id);
    if (relation.blockedYou && !staff) throw new NotFoundException('Ce membre n’existe pas.');
    const canSee = await this.social.canSeeContent(viewerId, user.id, staff);
    const [stats, favorites, affinity, online, senpai, badges] = await Promise.all([
      this.stats(user.id),
      canSee ? this.animes.favorites(user.id) : [],
      viewerId !== user.id ? this.animes.affinity(viewerId, user.id) : null,
      this.realtime.online([user.id]),
      this.prisma.mentorship.findUnique({ where: { kohaiId: user.id }, select: { senpai: { select: userCardSelect } } }),
      this.prisma.userBadge.findMany({ where: { userId: user.id }, include: { badge: true }, orderBy: { earnedAt: 'desc' } }),
    ]);
    return {
      ...toUserCard(user, this.storage),
      city: user.profile?.city ?? null,
      bannerUrl: this.storage.url(user.profile?.bannerKey),
      levelProgress: levelProgress(user.profile?.exp ?? 0),
      relation,
      canSeeContent: canSee,
      online: online[user.id] ?? false,
      stats,
      favorites,
      affinity,
      senpai: senpai ? toUserCard(senpai.senpai, this.storage) : null,
      card: { rarity: cardRarity(user.profile?.level ?? 1), number: cardNumber(user.id) },
      badges: badges.map((b) => ({ slug: b.badge.slug, name: b.badge.name, description: b.badge.description, icon: b.badge.icon, earnedAt: b.earnedAt.toISOString() })),
      grimoire: toGrimoireCover(user.grimoire),
      createdAt: user.createdAt.toISOString(),
    };
  }

  /** Radar nakama : membres qui partagent des animes avec moi, classés par affinité. */
  async radar(viewerId: string, limit = 12) {
    const [blocked, mine] = await Promise.all([
      this.social.blockedIds(viewerId),
      this.prisma.favoriteAnime.findMany({ where: { userId: viewerId }, select: { animeId: true } }),
    ]);
    const watch = await this.prisma.watchlistEntry.findMany({ where: { userId: viewerId, status: { not: 'dropped' } }, select: { animeId: true } });
    const myIds = [...new Set([...mine, ...watch].map((r) => r.animeId))];
    if (!myIds.length) return [];
    const rows = await this.prisma.user.findMany({
      where: {
        id: { notIn: [viewerId, ...blocked] },
        banned: { not: true },
        username: { not: null },
        OR: [{ favoriteAnimes: { some: { animeId: { in: myIds } } } }, { watchlist: { some: { animeId: { in: myIds } } } }],
      },
      select: { ...userCardSelect, favoriteAnimes: { select: { animeId: true, anime: { select: { title: true } } } }, watchlist: { select: { animeId: true } } },
      take: 60,
    });
    const online = await this.realtime.online(rows.map((r) => r.id));
    return rows
      .map((u) => {
        const theirs = new Set([...u.favoriteAnimes, ...u.watchlist].map((r) => r.animeId));
        const common = myIds.filter((id) => theirs.has(id));
        const union = new Set([...myIds, ...theirs]).size;
        const top = u.favoriteAnimes.find((f) => myIds.includes(f.animeId))?.anime.title ?? null;
        return { user: { ...toUserCard(u, this.storage), online: online[u.id] ?? false }, affinity: union ? Math.round((common.length / union) * 100) : 0, common: common.length, topAnime: top };
      })
      .sort((a, b) => b.affinity - a.affinity)
      .slice(0, limit);
  }

  async search(q: string, viewerId: string) {
    const blocked = await this.social.blockedIds(viewerId);
    const rows = await this.prisma.user.findMany({
      where: {
        id: { notIn: blocked },
        banned: { not: true },
        username: { not: null },
        OR: [
          { username: { contains: q.toLowerCase() } },
          { profile: { displayName: { contains: q, mode: 'insensitive' } } },
        ],
      },
      select: userCardSelect,
      take: 20,
      orderBy: { profile: { exp: 'desc' } },
    });
    return rows.map((r) => toUserCard(r, this.storage));
  }

  /** Membres à suivre : ceux qui aiment les mêmes animes, puis les plus actifs. */
  async suggestions(viewerId: string, limit = 10) {
    const [blocked, following, favorites] = await Promise.all([
      this.social.blockedIds(viewerId),
      this.prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } }),
      this.prisma.favoriteAnime.findMany({ where: { userId: viewerId }, select: { animeId: true } }),
    ]);
    const exclude = [viewerId, ...blocked, ...following.map((f) => f.followingId)];
    const base = { id: { notIn: exclude }, banned: { not: true }, username: { not: null } } satisfies Prisma.UserWhereInput;
    const similar = favorites.length
      ? await this.prisma.user.findMany({
          where: { ...base, favoriteAnimes: { some: { animeId: { in: favorites.map((f) => f.animeId) } } } },
          select: { ...userCardSelect, favoriteAnimes: { where: { animeId: { in: favorites.map((f) => f.animeId) } }, select: { animeId: true } } },
          take: 50,
        })
      : [];
    similar.sort((a, b) => b.favoriteAnimes.length - a.favoriteAnimes.length);
    const picked = similar.slice(0, limit).map((u) => ({ ...toUserCard(u, this.storage), commonAnimes: u.favoriteAnimes.length }));
    if (picked.length < limit) {
      const more = await this.prisma.user.findMany({
        where: { ...base, id: { notIn: [...exclude, ...picked.map((p) => p.id)] } },
        select: userCardSelect,
        orderBy: { profile: { exp: 'desc' } },
        take: limit - picked.length,
      });
      picked.push(...more.map((u) => ({ ...toUserCard(u, this.storage), commonAnimes: 0 })));
    }
    return picked;
  }

  async affinity(viewerId: string, username: string) {
    const user = await this.prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
    if (!user) throw new NotFoundException('Ce membre n’existe pas.');
    if (await this.social.isBlocked(viewerId, user.id)) throw new ForbiddenException();
    return this.animes.affinity(viewerId, user.id);
  }

  /** Disponibilité d'un pseudo (formulaire d'inscription). */
  async usernameAvailable(username: string) {
    const taken = await this.prisma.user.count({ where: { username: username.toLowerCase() } });
    return { available: taken === 0 };
  }
}
