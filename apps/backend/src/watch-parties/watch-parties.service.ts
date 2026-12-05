import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { CreateWatchPartyInput, WatchPartyStateInput } from '@tomodachi/types';
import { AnimesService, toAnime } from '../animes/animes.service.js';
import { Events } from '../common/events.js';
import { ExpService } from '../gamification/exp.service.js';
import { SeasonService } from '../gamification/season.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

const include = {
  anime: true,
  host: { select: userCardSelect },
  guild: { select: { id: true, slug: true, name: true, emblemColor: true } },
  _count: { select: { members: true } },
} satisfies Prisma.WatchPartyInclude;
type Row = Prisma.WatchPartyGetPayload<{ include: typeof include }>;

/**
 * Watch parties : les droits interdisent de diffuser les épisodes, chacun regarde sur sa plateforme.
 * Tomodachi synchronise un minuteur commun, le danmaku et les réactions.
 */
@Injectable()
export class WatchPartiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly animes: AnimesService,
    private readonly realtime: RealtimeService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
    private readonly exp: ExpService,
    private readonly season: SeasonService,
    private readonly events: EventEmitter2,
  ) {}

  /** Position actuelle du minuteur commun. */
  static position(p: { status: string; position: number; startedAt: Date | null }) {
    if (p.status === 'live' && p.startedAt) return p.position + Math.floor((Date.now() - p.startedAt.getTime()) / 1000);
    return p.position;
  }

  private async map(p: Row, viewerId: string) {
    const joined = await this.prisma.watchPartyMember.count({ where: { partyId: p.id, userId: viewerId } });
    return {
      id: p.id,
      title: p.title,
      anime: toAnime(p.anime),
      episode: p.episode,
      host: toUserCard(p.host, this.storage),
      guild: p.guild,
      startsAt: p.startsAt.toISOString(),
      status: p.status,
      position: WatchPartiesService.position(p),
      startedAt: p.startedAt?.toISOString() ?? null,
      members: p._count.members,
      joined: joined > 0,
      isHost: p.hostId === viewerId,
    };
  }

  private async get(id: string) {
    const p = await this.prisma.watchParty.findUnique({ where: { id }, include });
    if (!p) throw new NotFoundException('Cette watch party est introuvable.');
    return p;
  }

  private async canSee(p: Row, userId: string) {
    if (!p.guildId) return true;
    const m = await this.prisma.guildMember.findUnique({ where: { userId } });
    return m?.guildId === p.guildId;
  }

  async create(userId: string, input: CreateWatchPartyInput) {
    await this.animes.ensure([input.animeId]);
    let guildId: string | null = null;
    if (input.guild) {
      const m = await this.prisma.guildMember.findUnique({ where: { userId }, include: { guild: true } });
      if (!m) throw new BadRequestException('Rejoins une guild pour lancer une watch party de guild.');
      guildId = m.guildId;
    }
    const p = await this.prisma.watchParty.create({
      data: { hostId: userId, guildId, animeId: input.animeId, episode: input.episode, title: input.title ?? null, startsAt: new Date(input.startsAt), members: { create: { userId } } },
      include,
    });
    if (guildId) {
      const members = await this.prisma.guildMember.findMany({ where: { guildId, userId: { not: userId } }, select: { userId: true }, take: 50 });
      const title = p.title ?? `${p.anime.title} · ép. ${p.episode}`;
      for (const m of members) await this.notifications.notify({ userId: m.userId, actorId: userId, type: 'watch_party', data: { partyId: p.id, title } });
    }
    return this.map(p, userId);
  }

  async list(userId: string) {
    const member = await this.prisma.guildMember.findUnique({ where: { userId } });
    const rows = await this.prisma.watchParty.findMany({
      where: {
        status: { not: 'ended' },
        startsAt: { gte: new Date(Date.now() - 6 * 3_600_000) },
        OR: [{ guildId: null }, ...(member ? [{ guildId: member.guildId }] : [])],
      },
      orderBy: [{ status: 'asc' }, { startsAt: 'asc' }],
      include,
      take: 30,
    });
    return Promise.all(rows.map((r) => this.map(r, userId)));
  }

  async detail(id: string, userId: string) {
    const p = await this.get(id);
    if (!(await this.canSee(p, userId))) throw new NotFoundException('Cette watch party est introuvable.');
    return this.map(p, userId);
  }

  async join(id: string, userId: string) {
    const p = await this.get(id);
    if (!(await this.canSee(p, userId))) throw new ForbiddenException('Watch party réservée à sa guild.');
    if (p.status === 'ended') throw new BadRequestException('Cette watch party est terminée.');
    const exists = await this.prisma.watchPartyMember.findUnique({ where: { partyId_userId: { partyId: id, userId } } });
    if (!exists) {
      await this.prisma.watchPartyMember.create({ data: { partyId: id, userId } });
      await this.exp.award(userId, 'watch_party');
      await this.season.track(userId, 'watch_party_joined');
      this.events.emit(Events.WatchPartyJoined, { userId });
    }
    return this.detail(id, userId);
  }

  async leave(id: string, userId: string) {
    await this.prisma.watchPartyMember.deleteMany({ where: { partyId: id, userId } });
    return { ok: true };
  }

  /** L'hôte pilote le minuteur commun ; tout le salon est resynchronisé en direct. */
  async state(id: string, userId: string, input: WatchPartyStateInput) {
    const p = await this.get(id);
    if (p.hostId !== userId) throw new ForbiddenException('Seul l’hôte pilote la watch party.');
    const now = new Date();
    const current = WatchPartiesService.position(p);
    const data: Prisma.WatchPartyUpdateInput =
      input.action === 'start' ? { status: 'live', position: input.position ?? 0, startedAt: now }
      : input.action === 'pause' ? { status: 'paused', position: current, startedAt: null }
      : input.action === 'resume' ? { status: 'live', position: current, startedAt: now }
      : input.action === 'seek' ? { position: input.position ?? current, startedAt: p.status === 'live' ? now : null }
      : { status: 'ended', position: current, startedAt: null };
    const fresh = await this.prisma.watchParty.update({ where: { id }, data, include });
    const view = await this.map(fresh, userId);
    this.realtime.toRoom(`party:${id}`, 'party:sync', { id, status: view.status, position: view.position, at: now.toISOString() });
    return view;
  }

  async danmaku(id: string, userId: string, from = 0, to = 4 * 3600) {
    const p = await this.get(id);
    if (!(await this.canSee(p, userId))) throw new NotFoundException('Cette watch party est introuvable.');
    const rows = await this.prisma.danmaku.findMany({
      where: { partyId: id, atSeconds: { gte: from, lte: to } },
      orderBy: { atSeconds: 'asc' },
      take: 300,
      include: { user: { select: userCardSelect } },
    });
    return rows.map((d) => ({ id: d.id, user: toUserCard(d.user, this.storage), text: d.text, atSeconds: d.atSeconds, createdAt: d.createdAt.toISOString() }));
  }

  async sendDanmaku(id: string, userId: string, text: string, atSeconds: number) {
    const member = await this.prisma.watchPartyMember.findUnique({ where: { partyId_userId: { partyId: id, userId } } });
    if (!member) throw new ForbiddenException('Rejoins la watch party pour réagir.');
    const d = await this.prisma.danmaku.create({ data: { partyId: id, userId, text, atSeconds }, include: { user: { select: userCardSelect } } });
    const view = { id: d.id, user: toUserCard(d.user, this.storage), text: d.text, atSeconds: d.atSeconds, createdAt: d.createdAt.toISOString() };
    this.realtime.toRoom(`party:${id}`, 'danmaku:new', view);
    return view;
  }
}
