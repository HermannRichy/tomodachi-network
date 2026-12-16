import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, Optional } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { defer } from '../common/defer.js';
import { cursorArgs, toPage } from '../common/pagination.js';
import { env } from '../config/env.js';
import type { NotificationType, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';
import { describe } from './describe.js';
import { PUSH_QUEUE } from './push.processor.js';
import { PushService, type PushJob } from './push.service.js';

const MENTIONS: NotificationType[] = ['comment', 'reply'];
const GUILD: NotificationType[] = ['guild_join', 'guild_request'];

export interface NotifyInput {
  userId: string;
  actorId?: string | null;
  type: NotificationType;
  data?: Record<string, unknown>;
}

/** Les notifications : enregistrées, envoyées en direct et en push. */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly storage: StorageService,
    private readonly pushService: PushService,
    @Optional() @InjectQueue(PUSH_QUEUE) private readonly queue?: Queue<PushJob>,
  ) {}

  async notify(input: NotifyInput) {
    const { userId, actorId = null, type, data = {} } = input;
    if (actorId && actorId === userId) return null;
    if (actorId) {
      const blocked = await this.prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: userId, blockedId: actorId },
            { blockerId: actorId, blockedId: userId },
          ],
        },
      });
      if (blocked) return null;
    }
    const row = await this.prisma.notification.create({
      data: { userId, actorId, type, data: data as Prisma.InputJsonValue },
      include: { actor: { select: userCardSelect } },
    });
    const item = this.map(row);
    this.realtime.toUser(userId, 'notification:new', item);
    await this.push(userId, item.title, item.body, { type, notificationId: row.id, ...data });
    return item;
  }

  /**
   * Notification push seule (sans entrée dans la liste), par exemple pour un message privé.
   * Serveur permanent : passe par la file BullMQ (3 essais). Serverless : envoyée directement, en arrière-plan.
   */
  async push(userId: string, title: string, body: string, data: Record<string, unknown> = {}) {
    if (!env.JOBS_ENABLED) return;
    const profile = await this.prisma.profile.findUnique({ where: { userId }, select: { pushEnabled: true } });
    if (!profile?.pushEnabled) return;
    const hasToken = await this.prisma.pushToken.count({ where: { userId } });
    if (!hasToken) return;
    const job: PushJob = { userId, title, body: body.slice(0, 180), data };
    if (!this.queue) {
      defer('Push', () => this.pushService.send(job));
      return;
    }
    await this.queue
      .add('send', job, { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 1000, removeOnFail: 1000 })
      .catch((e: Error) => this.logger.warn(`File push indisponible : ${e.message}`));
  }

  async list(userId: string, filter: 'tout' | 'mentions' | 'guild', cursor: string | undefined, limit: number) {
    const where: Prisma.NotificationWhereInput = { userId };
    if (filter === 'mentions') where.type = { in: MENTIONS };
    if (filter === 'guild') where.type = { in: GUILD };
    const rows = await this.prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { actor: { select: userCardSelect } },
      ...cursorArgs(cursor, limit),
    });
    return toPage(rows, limit, (r) => this.map(r));
  }

  unreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(userId: string, ids?: string[]) {
    const { count } = await this.prisma.notification.updateMany({
      where: { userId, readAt: null, ...(ids?.length ? { id: { in: ids } } : {}) },
      data: { readAt: new Date() },
    });
    return { updated: count, unread: await this.unreadCount(userId) };
  }

  private map(
    row: Prisma.NotificationGetPayload<{ include: { actor: { select: typeof userCardSelect } } }>,
  ) {
    const actor = row.actor ? toUserCard(row.actor, this.storage) : null;
    const data = (row.data ?? {}) as Record<string, unknown>;
    const text = describe(row.type, actor?.displayName ?? null, data);
    return {
      id: row.id,
      type: row.type,
      actor,
      data,
      title: text.title,
      body: text.body,
      read: row.readAt !== null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
