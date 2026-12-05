import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { SendMessageInput } from '@tomodachi/types';
import { cursorArgs, toPage } from '../common/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { SocialService } from '../social/social.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

const messageInclude = { sender: { select: userCardSelect } } satisfies Prisma.MessageInclude;

/** Messagerie : conversations privées à deux et discussion de guild. */
@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly notifications: NotificationsService,
    private readonly social: SocialService,
    private readonly storage: StorageService,
  ) {}

  private mapMessage(m: Prisma.MessageGetPayload<{ include: typeof messageInclude }>, viewerId: string, staff = false) {
    const removed = m.deletedAt !== null || (m.hiddenAt !== null && !staff && m.senderId !== viewerId);
    return {
      id: m.id,
      conversationId: m.conversationId,
      sender: toUserCard(m.sender, this.storage),
      kind: m.kind,
      text: removed ? null : m.text || null,
      sticker: removed ? null : m.sticker,
      sharedPostId: removed ? null : m.sharedPostId,
      removed,
      isMine: m.senderId === viewerId,
      createdAt: m.createdAt.toISOString(),
    };
  }

  private async membership(conversationId: string, userId: string) {
    const m = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      include: { conversation: { include: { members: { select: { userId: true } }, guild: true } } },
    });
    if (!m) throw new NotFoundException('Cette conversation est introuvable.');
    return m;
  }

  async list(userId: string) {
    const rows = await this.prisma.conversationMember.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            guild: { select: { id: true, slug: true, name: true, emblemColor: true, memberCount: true } },
            members: { where: { userId: { not: userId } }, include: { user: { select: userCardSelect } }, take: 1 },
            messages: { orderBy: { createdAt: 'desc' }, take: 1, include: messageInclude },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: { sort: 'desc', nulls: 'last' } } },
    });
    const otherIds = rows.flatMap((r) => r.conversation.members.map((m) => m.userId));
    const online = await this.realtime.online(otherIds);
    return Promise.all(
      rows.map(async (r) => {
        const c = r.conversation;
        const other = c.members[0]?.user;
        const unread = await this.prisma.message.count({
          where: { conversationId: c.id, senderId: { not: userId }, deletedAt: null, ...(r.lastReadAt ? { createdAt: { gt: r.lastReadAt } } : {}) },
        });
        const last = c.messages[0];
        return {
          id: c.id,
          type: c.type,
          guild: c.guild,
          user: c.type === 'direct' && other ? { ...toUserCard(other, this.storage), online: online[other.id] ?? false } : null,
          lastMessage: last ? this.mapMessage(last, userId) : null,
          unread,
          lastMessageAt: c.lastMessageAt?.toISOString() ?? null,
        };
      }),
    );
  }

  /** Ouvre (ou retrouve) la conversation privée avec un membre. */
  async openDirect(userId: string, otherId: string) {
    if (userId === otherId) throw new BadRequestException('Tu ne peux pas t’écrire à toi-même.');
    const other = await this.prisma.user.findUnique({ where: { id: otherId }, select: { id: true } });
    if (!other) throw new NotFoundException('Ce membre n’existe pas.');
    if (await this.social.isBlocked(userId, otherId)) throw new ForbiddenException('Impossible d’écrire à ce membre.');
    const directKey = [userId, otherId].sort().join(':');
    const c = await this.prisma.conversation.upsert({
      where: { directKey },
      create: { type: 'direct', directKey, members: { create: [{ userId }, { userId: otherId }] } },
      update: {},
    });
    return this.detail(c.id, userId);
  }

  async detail(conversationId: string, userId: string) {
    const m = await this.membership(conversationId, userId);
    const c = m.conversation;
    const otherId = c.type === 'direct' ? c.members.find((x) => x.userId !== userId)?.userId : undefined;
    const other = otherId ? await this.prisma.user.findUnique({ where: { id: otherId }, select: userCardSelect }) : null;
    const online = otherId ? await this.realtime.online([otherId]) : {};
    return {
      id: c.id,
      type: c.type,
      guild: c.guild ? { id: c.guild.id, slug: c.guild.slug, name: c.guild.name, emblemColor: c.guild.emblemColor, memberCount: c.guild.memberCount } : null,
      user: other ? { ...toUserCard(other, this.storage), online: online[other.id] ?? false } : null,
      blocked: otherId ? await this.social.isBlocked(userId, otherId) : false,
    };
  }

  async messages(conversationId: string, userId: string, cursor: string | undefined, limit: number) {
    await this.membership(conversationId, userId);
    const rows = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: messageInclude,
      ...cursorArgs(cursor, limit),
    });
    // Du plus récent au plus ancien : l'app les affiche à l'envers.
    return toPage(rows, limit, (m) => this.mapMessage(m, userId));
  }

  async send(conversationId: string, userId: string, input: SendMessageInput) {
    const m = await this.membership(conversationId, userId);
    const c = m.conversation;
    const others = c.members.map((x) => x.userId).filter((id) => id !== userId);
    if (c.type === 'direct' && others[0] && (await this.social.isBlocked(userId, others[0]))) {
      throw new ForbiddenException('Impossible d’écrire à ce membre.');
    }
    if (input.sharedPostId) {
      const exists = await this.prisma.post.count({ where: { id: input.sharedPostId, deletedAt: null } });
      if (!exists) throw new BadRequestException('La publication partagée est introuvable.');
    }
    const now = new Date();
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          kind: input.sticker ? 'sticker' : 'text',
          text: input.text,
          sticker: input.sticker ?? null,
          sharedPostId: input.sharedPostId ?? null,
        },
        include: messageInclude,
      }),
      this.prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now } }),
      this.prisma.conversationMember.update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadAt: now },
      }),
    ]);
    this.realtime.toUsers([userId, ...others], 'message:new', this.mapMessage(message, userId));
    const sender = message.sender.profile?.displayName ?? message.sender.name;
    const title = c.type === 'guild' ? `${c.guild?.name ?? 'Guild'} · ${sender}` : sender;
    for (const id of others) {
      await this.notifications.push(id, title, input.sticker ? 'a envoyé un sticker Kami-sama' : input.text, { type: 'message', conversationId });
    }
    return this.mapMessage(message, userId);
  }

  async markRead(conversationId: string, userId: string) {
    const m = await this.membership(conversationId, userId);
    const at = new Date();
    await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: at },
    });
    this.realtime.toUsers(
      m.conversation.members.map((x) => x.userId),
      'message:read',
      { conversationId, userId, at: at.toISOString() },
    );
    return { ok: true };
  }

  async deleteMessage(messageId: string, userId: string) {
    const msg = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!msg || msg.senderId !== userId) throw new NotFoundException('Message introuvable.');
    await this.prisma.message.update({ where: { id: messageId }, data: { deletedAt: new Date() } });
    const members = await this.prisma.conversationMember.findMany({ where: { conversationId: msg.conversationId }, select: { userId: true } });
    this.realtime.toUsers(members.map((x) => x.userId), 'message:deleted', { conversationId: msg.conversationId, messageId });
    return { ok: true };
  }

  async unreadTotal(userId: string) {
    const memberships = await this.prisma.conversationMember.findMany({ where: { userId } });
    let total = 0;
    for (const r of memberships) {
      total += await this.prisma.message.count({
        where: { conversationId: r.conversationId, senderId: { not: userId }, deletedAt: null, ...(r.lastReadAt ? { createdAt: { gt: r.lastReadAt } } : {}) },
      });
    }
    return { count: total };
  }
}
