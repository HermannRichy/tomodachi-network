import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from '../common/events.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SocialService } from '../social/social.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

export const SENPAI_MIN_LEVEL = 10;
export const KOHAI_MAX_LEVEL = 5;
export const MAX_KOHAI = 3;

/** Parrainage senpai / kohai : un membre confirmé (niveau 10+) guide jusqu'à 3 nouveaux. */
@Injectable()
export class MentorshipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly social: SocialService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
  ) {}

  async overview(userId: string) {
    const [profile, senpai, kohai, incoming, outgoing] = await Promise.all([
      this.prisma.profile.findUniqueOrThrow({ where: { userId }, select: { level: true } }),
      this.prisma.mentorship.findUnique({ where: { kohaiId: userId }, include: { senpai: { select: userCardSelect } } }),
      this.prisma.mentorship.findMany({ where: { senpaiId: userId }, include: { kohai: { select: userCardSelect } } }),
      this.prisma.mentorshipRequest.findMany({ where: { kohaiId: userId }, include: { senpai: { select: userCardSelect } } }),
      this.prisma.mentorshipRequest.findMany({ where: { senpaiId: userId }, include: { kohai: { select: userCardSelect } } }),
    ]);
    return {
      canBeSenpai: profile.level >= SENPAI_MIN_LEVEL,
      slotsLeft: Math.max(0, MAX_KOHAI - kohai.length),
      senpai: senpai ? toUserCard(senpai.senpai, this.storage) : null,
      kohai: kohai.map((k) => ({ ...toUserCard(k.kohai, this.storage), since: k.createdAt.toISOString() })),
      requestsIn: incoming.map((r) => toUserCard(r.senpai, this.storage)),
      requestsOut: outgoing.map((r) => toUserCard(r.kohai, this.storage)),
    };
  }

  /** Nouveaux membres sans senpai, de préférence avec des animes en commun. */
  async candidates(userId: string) {
    const me = await this.prisma.profile.findUniqueOrThrow({ where: { userId } });
    if (me.level < SENPAI_MIN_LEVEL) return [];
    const blocked = await this.social.blockedIds(userId);
    const favs = await this.prisma.favoriteAnime.findMany({ where: { userId }, select: { animeId: true } });
    const since = new Date(Date.now() - 30 * 86_400_000);
    const rows = await this.prisma.user.findMany({
      where: {
        id: { notIn: [userId, ...blocked] },
        banned: { not: true },
        username: { not: null },
        createdAt: { gte: since },
        kohaiOf: null,
        profile: { level: { lt: KOHAI_MAX_LEVEL } },
      },
      select: { ...userCardSelect, favoriteAnimes: { where: { animeId: { in: favs.map((f) => f.animeId) } }, select: { animeId: true } } },
      take: 50,
      orderBy: { createdAt: 'desc' },
    });
    return rows
      .sort((a, b) => b.favoriteAnimes.length - a.favoriteAnimes.length)
      .slice(0, 20)
      .map((u) => ({ ...toUserCard(u, this.storage), commonAnimes: u.favoriteAnimes.length }));
  }

  async request(senpaiId: string, kohaiId: string) {
    if (senpaiId === kohaiId) throw new BadRequestException('Tu ne peux pas être ton propre senpai.');
    const [me, kohai, count] = await Promise.all([
      this.prisma.profile.findUniqueOrThrow({ where: { userId: senpaiId } }),
      this.prisma.user.findUnique({ where: { id: kohaiId }, include: { profile: true, kohaiOf: true } }),
      this.prisma.mentorship.count({ where: { senpaiId } }),
    ]);
    if (me.level < SENPAI_MIN_LEVEL) throw new ForbiddenException(`Il faut être niveau ${SENPAI_MIN_LEVEL} pour devenir senpai.`);
    if (count >= MAX_KOHAI) throw new ConflictException(`Tu guides déjà ${MAX_KOHAI} kohai.`);
    if (!kohai?.profile) throw new NotFoundException('Ce membre n’existe pas.');
    if (kohai.kohaiOf) throw new ConflictException('Ce membre a déjà un senpai.');
    if (kohai.profile.level >= KOHAI_MAX_LEVEL) throw new BadRequestException(`Un kohai doit être sous le niveau ${KOHAI_MAX_LEVEL}.`);
    if (await this.social.isBlocked(senpaiId, kohaiId)) throw new ForbiddenException();
    await this.prisma.mentorshipRequest.upsert({
      where: { senpaiId_kohaiId: { senpaiId, kohaiId } },
      create: { senpaiId, kohaiId },
      update: {},
    });
    await this.notifications.notify({ userId: kohaiId, actorId: senpaiId, type: 'mentorship_request' });
    return { ok: true };
  }

  async accept(kohaiId: string, senpaiId: string) {
    const req = await this.prisma.mentorshipRequest.findUnique({ where: { senpaiId_kohaiId: { senpaiId, kohaiId } } });
    if (!req) throw new NotFoundException('Aucune proposition de ce senpai.');
    if (await this.prisma.mentorship.findUnique({ where: { kohaiId } })) throw new ConflictException('Tu as déjà un senpai.');
    if ((await this.prisma.mentorship.count({ where: { senpaiId } })) >= MAX_KOHAI) {
      await this.prisma.mentorshipRequest.delete({ where: { senpaiId_kohaiId: { senpaiId, kohaiId } } });
      throw new ConflictException('Ce senpai guide déjà le maximum de kohai.');
    }
    await this.prisma.$transaction([
      this.prisma.mentorship.create({ data: { senpaiId, kohaiId } }),
      this.prisma.mentorshipRequest.deleteMany({ where: { kohaiId } }),
    ]);
    // Senpai et kohai deviennent nakama l'un de l'autre.
    await this.social.follow(kohaiId, senpaiId).catch(() => undefined);
    await this.social.follow(senpaiId, kohaiId).catch(() => undefined);
    await this.notifications.notify({ userId: senpaiId, actorId: kohaiId, type: 'mentorship_accepted' });
    this.events.emit(Events.KohaiSponsored, { userId: senpaiId });
    return this.overview(kohaiId);
  }

  async decline(kohaiId: string, senpaiId: string) {
    await this.prisma.mentorshipRequest.deleteMany({ where: { senpaiId, kohaiId } });
    return { ok: true };
  }

  async cancel(senpaiId: string, kohaiId: string) {
    await this.prisma.mentorshipRequest.deleteMany({ where: { senpaiId, kohaiId } });
    return { ok: true };
  }

  async end(userId: string, otherId: string) {
    await this.prisma.mentorship.deleteMany({
      where: { OR: [{ senpaiId: userId, kohaiId: otherId }, { senpaiId: otherId, kohaiId: userId }] },
    });
    return { ok: true };
  }
}
