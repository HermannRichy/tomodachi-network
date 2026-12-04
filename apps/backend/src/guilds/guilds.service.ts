import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { CreateGuildBody, UpdateGuildBody } from '@tomodachi/types';
import { Events } from '../common/events.js';
import { slugify } from '../common/text.js';
import { env } from '../config/env.js';
import type { Guild, GuildRole } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

const RANK: Record<GuildRole, number> = { membre: 0, veteran: 1, officier: 2, chef: 3 };
const MAX_MEMBERS = 50;

/** Les guilds : création (niveau et pièces requis), adhésion, rôles, classement de l'arc. */
@Injectable()
export class GuildsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
  ) {}

  private toGuild(g: Guild, extra: Record<string, unknown> = {}) {
    return {
      id: g.id,
      slug: g.slug,
      name: g.name,
      description: g.description,
      genre: g.genre,
      emblemColor: g.emblemColor,
      isOpen: g.isOpen,
      memberCount: g.memberCount,
      seasonPoints: g.seasonPoints,
      rank: g.rank,
      createdAt: g.createdAt.toISOString(),
      ...extra,
    };
  }

  private async bySlug(slug: string) {
    const g = await this.prisma.guild.findUnique({ where: { slug } });
    if (!g) throw new NotFoundException('Cette guild n’existe pas.');
    return g;
  }

  private async requireRole(userId: string, guildId: string, min: GuildRole) {
    const m = await this.prisma.guildMember.findUnique({ where: { userId } });
    if (!m || m.guildId !== guildId || RANK[m.role] < RANK[min]) {
      throw new ForbiddenException('Tu n’as pas le rôle nécessaire dans cette guild.');
    }
    return m;
  }

  async list(q: string | undefined, userId: string) {
    const rows = await this.prisma.guild.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : {},
      orderBy: [{ seasonPoints: 'desc' }, { memberCount: 'desc' }],
      take: 50,
    });
    const requests = await this.prisma.guildJoinRequest.findMany({ where: { userId }, select: { guildId: true } });
    return rows.map((g) => this.toGuild(g, { requested: requests.some((r) => r.guildId === g.id) }));
  }

  async detail(slug: string, userId: string) {
    const g = await this.bySlug(slug);
    const [me, officers, requested, totalGuilds] = await Promise.all([
      this.prisma.guildMember.findUnique({ where: { userId } }),
      this.prisma.guildMember.findMany({
        where: { guildId: g.id, role: { in: ['chef', 'officier'] } },
        include: { user: { select: userCardSelect } },
        orderBy: { role: 'desc' },
      }),
      this.prisma.guildJoinRequest.count({ where: { guildId: g.id, userId } }),
      this.prisma.guild.count(),
    ]);
    const isMember = me?.guildId === g.id;
    const online = isMember ? await this.onlineCount(g.id) : null;
    return this.toGuild(g, {
      totalGuilds,
      online,
      leaders: officers.map((o) => ({ ...toUserCard(o.user, this.storage), role: o.role })),
      me: isMember ? { role: me!.role, seasonPoints: me!.seasonPoints } : null,
      requested: requested > 0,
      conversationId: isMember ? g.conversationId : null,
    });
  }

  private async onlineCount(guildId: string) {
    const members = await this.prisma.guildMember.findMany({ where: { guildId }, select: { userId: true } });
    const map = await this.realtime.online(members.map((m) => m.userId));
    return Object.values(map).filter(Boolean).length;
  }

  async mine(userId: string) {
    const m = await this.prisma.guildMember.findUnique({ where: { userId }, include: { guild: true } });
    return m ? this.detail(m.guild.slug, userId) : null;
  }

  async create(userId: string, input: CreateGuildBody) {
    const [profile, member] = await Promise.all([
      this.prisma.profile.findUniqueOrThrow({ where: { userId } }),
      this.prisma.guildMember.findUnique({ where: { userId } }),
    ]);
    if (member) throw new ConflictException('Quitte ta guild actuelle avant d’en créer une.');
    if (profile.level < env.GUILD_MIN_LEVEL) throw new ForbiddenException(`Il faut être niveau ${env.GUILD_MIN_LEVEL} pour fonder une guild.`);
    if (profile.coins < env.GUILD_COST) throw new ForbiddenException(`Il faut ${env.GUILD_COST} pièces pour fonder une guild.`);
    const taken = await this.prisma.guild.findFirst({ where: { name: { equals: input.name, mode: 'insensitive' } } });
    if (taken) throw new ConflictException('Ce nom de guild est déjà pris.');
    let slug = slugify(input.name);
    if (await this.prisma.guild.count({ where: { slug } })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const guild = await this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.create({ data: { type: 'guild', members: { create: { userId } } } });
      const g = await tx.guild.create({
        data: { ...input, slug, ownerId: userId, memberCount: 1, conversationId: conversation.id },
      });
      await tx.guildMember.create({ data: { userId, guildId: g.id, role: 'chef' } });
      await tx.guildJoinRequest.deleteMany({ where: { userId } });
      await tx.profile.update({ where: { userId }, data: { coins: { decrement: env.GUILD_COST } } });
      return g;
    });
    this.events.emit(Events.GuildJoined, { userId });
    return this.detail(guild.slug, userId);
  }

  async update(slug: string, userId: string, input: UpdateGuildBody) {
    const g = await this.bySlug(slug);
    await this.requireRole(userId, g.id, 'officier');
    await this.prisma.guild.update({ where: { id: g.id }, data: input });
    return this.detail(slug, userId);
  }

  private async addMember(guildId: string, userId: string) {
    const g = await this.prisma.guild.findUniqueOrThrow({ where: { id: guildId } });
    if (g.memberCount >= MAX_MEMBERS) throw new ConflictException('Cette guild est complète.');
    await this.prisma.$transaction([
      this.prisma.guildMember.create({ data: { userId, guildId } }),
      this.prisma.guild.update({ where: { id: guildId }, data: { memberCount: { increment: 1 } } }),
      this.prisma.guildJoinRequest.deleteMany({ where: { userId } }),
      ...(g.conversationId
        ? [this.prisma.conversationMember.upsert({
            where: { conversationId_userId: { conversationId: g.conversationId, userId } },
            create: { conversationId: g.conversationId, userId },
            update: {},
          })]
        : []),
    ]);
    this.events.emit(Events.GuildJoined, { userId });
    const leaders = await this.prisma.guildMember.findMany({ where: { guildId, role: { in: ['chef', 'officier'] } } });
    for (const l of leaders) {
      await this.notifications.notify({ userId: l.userId, actorId: userId, type: 'guild_join', data: { guildId, guildName: g.name, slug: g.slug } });
    }
  }

  async join(slug: string, userId: string) {
    const g = await this.bySlug(slug);
    if (await this.prisma.guildMember.findUnique({ where: { userId } })) throw new ConflictException('Tu fais déjà partie d’une guild.');
    if (g.isOpen) {
      await this.addMember(g.id, userId);
      return { status: 'joined' as const };
    }
    await this.prisma.guildJoinRequest.upsert({
      where: { guildId_userId: { guildId: g.id, userId } },
      create: { guildId: g.id, userId },
      update: {},
    });
    const leaders = await this.prisma.guildMember.findMany({ where: { guildId: g.id, role: { in: ['chef', 'officier'] } } });
    for (const l of leaders) {
      await this.notifications.notify({ userId: l.userId, actorId: userId, type: 'guild_request', data: { guildId: g.id, guildName: g.name, slug } });
    }
    return { status: 'requested' as const };
  }

  async cancelRequest(slug: string, userId: string) {
    const g = await this.bySlug(slug);
    await this.prisma.guildJoinRequest.deleteMany({ where: { guildId: g.id, userId } });
    return { ok: true };
  }

  async requests(slug: string, userId: string) {
    const g = await this.bySlug(slug);
    await this.requireRole(userId, g.id, 'officier');
    const rows = await this.prisma.guildJoinRequest.findMany({
      where: { guildId: g.id },
      include: { user: { select: userCardSelect } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => ({ user: toUserCard(r.user, this.storage), createdAt: r.createdAt.toISOString() }));
  }

  async answerRequest(slug: string, userId: string, candidateId: string, accept: boolean) {
    const g = await this.bySlug(slug);
    await this.requireRole(userId, g.id, 'officier');
    const req = await this.prisma.guildJoinRequest.findUnique({ where: { guildId_userId: { guildId: g.id, userId: candidateId } } });
    if (!req) throw new NotFoundException('Aucune demande de ce membre.');
    if (!accept) {
      await this.prisma.guildJoinRequest.delete({ where: { guildId_userId: { guildId: g.id, userId: candidateId } } });
      return { ok: true };
    }
    if (await this.prisma.guildMember.findUnique({ where: { userId: candidateId } })) {
      await this.prisma.guildJoinRequest.deleteMany({ where: { userId: candidateId } });
      throw new ConflictException('Ce membre a déjà rejoint une autre guild.');
    }
    await this.addMember(g.id, candidateId);
    return { ok: true };
  }

  private async removeMember(guildId: string, userId: string) {
    const g = await this.prisma.guild.findUniqueOrThrow({ where: { id: guildId } });
    await this.prisma.$transaction([
      this.prisma.guildMember.delete({ where: { userId } }),
      this.prisma.guild.update({ where: { id: guildId }, data: { memberCount: { decrement: 1 } } }),
      ...(g.conversationId ? [this.prisma.conversationMember.deleteMany({ where: { conversationId: g.conversationId, userId } })] : []),
    ]);
  }

  async leave(userId: string) {
    const m = await this.prisma.guildMember.findUnique({ where: { userId }, include: { guild: true } });
    if (!m) throw new BadRequestException('Tu n’es dans aucune guild.');
    if (m.role === 'chef') {
      const successor = await this.prisma.guildMember.findFirst({
        where: { guildId: m.guildId, userId: { not: userId } },
        orderBy: [{ role: 'desc' }, { seasonPoints: 'desc' }, { joinedAt: 'asc' }],
      });
      if (!successor) {
        // Dernier membre : la guild est dissoute.
        await this.prisma.$transaction([
          this.prisma.guildMember.delete({ where: { userId } }),
          this.prisma.post.updateMany({ where: { guildId: m.guildId }, data: { guildId: null, visibility: 'nakama' } }),
          this.prisma.guild.delete({ where: { id: m.guildId } }),
          ...(m.guild.conversationId ? [this.prisma.conversation.delete({ where: { id: m.guild.conversationId } })] : []),
        ]);
        return { ok: true, dissolved: true };
      }
      await this.prisma.$transaction([
        this.prisma.guildMember.update({ where: { userId: successor.userId }, data: { role: 'chef' } }),
        this.prisma.guild.update({ where: { id: m.guildId }, data: { ownerId: successor.userId } }),
      ]);
    }
    await this.removeMember(m.guildId, userId);
    return { ok: true, dissolved: false };
  }

  async members(slug: string, userId: string) {
    const g = await this.bySlug(slug);
    const rows = await this.prisma.guildMember.findMany({
      where: { guildId: g.id },
      include: { user: { select: userCardSelect } },
      orderBy: [{ role: 'desc' }, { seasonPoints: 'desc' }],
    });
    const online = await this.realtime.online(rows.map((r) => r.userId));
    const me = rows.find((r) => r.userId === userId);
    return rows.map((r) => ({
      ...toUserCard(r.user, this.storage),
      role: r.role,
      seasonPoints: r.seasonPoints,
      online: me ? (online[r.userId] ?? false) : null,
      joinedAt: r.joinedAt.toISOString(),
    }));
  }

  async setRole(slug: string, userId: string, targetId: string, role: GuildRole) {
    const g = await this.bySlug(slug);
    const me = await this.requireRole(userId, g.id, 'officier');
    const target = await this.prisma.guildMember.findUnique({ where: { userId: targetId } });
    if (!target || target.guildId !== g.id) throw new NotFoundException('Ce membre n’est pas dans la guild.');
    if (targetId === userId) throw new BadRequestException('Tu ne peux pas changer ton propre rôle.');
    if (role === 'chef') {
      if (me.role !== 'chef') throw new ForbiddenException('Seul le chef peut transmettre son titre.');
      await this.prisma.$transaction([
        this.prisma.guildMember.update({ where: { userId }, data: { role: 'officier' } }),
        this.prisma.guildMember.update({ where: { userId: targetId }, data: { role: 'chef' } }),
        this.prisma.guild.update({ where: { id: g.id }, data: { ownerId: targetId } }),
      ]);
      return { ok: true };
    }
    if (RANK[target.role] >= RANK[me.role] || RANK[role] >= RANK[me.role]) {
      throw new ForbiddenException('Tu ne peux gérer que les membres de rang inférieur au tien.');
    }
    await this.prisma.guildMember.update({ where: { userId: targetId }, data: { role } });
    return { ok: true };
  }

  async kick(slug: string, userId: string, targetId: string) {
    const g = await this.bySlug(slug);
    const me = await this.requireRole(userId, g.id, 'officier');
    const target = await this.prisma.guildMember.findUnique({ where: { userId: targetId } });
    if (!target || target.guildId !== g.id) throw new NotFoundException('Ce membre n’est pas dans la guild.');
    if (RANK[target.role] >= RANK[me.role]) throw new ForbiddenException('Tu ne peux exclure que des membres de rang inférieur.');
    await this.removeMember(g.id, targetId);
    return { ok: true };
  }

  /** Recalcule le rang de chaque guild (tâche planifiée). */
  async recomputeRanks() {
    const guilds = await this.prisma.guild.findMany({ orderBy: [{ seasonPoints: 'desc' }, { createdAt: 'asc' }], select: { id: true } });
    await this.prisma.$transaction(guilds.map((g, i) => this.prisma.guild.update({ where: { id: g.id }, data: { rank: i + 1 } })));
    return guilds.length;
  }
}
