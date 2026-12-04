import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import { MarkReadInput, NotificationsQuery, PushTokenInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from './notifications.service.js';

@ApiTags('Notifications')
@Controller()
export class NotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('notifications')
  @ApiZodQuery(NotificationsQuery)
  list(@Session() s: AppSession, @Query(new ZodPipe(NotificationsQuery)) q: z.infer<typeof NotificationsQuery>) {
    return this.notifications.list(s.user.id, q.filter, q.cursor, q.limit);
  }

  @Get('notifications/unread-count')
  async unread(@Session() s: AppSession) {
    return { count: await this.notifications.unreadCount(s.user.id) };
  }

  @Post('notifications/read')
  @HttpCode(200)
  @ApiZodBody(MarkReadInput)
  read(@Session() s: AppSession, @Body(new ZodPipe(MarkReadInput)) body: z.infer<typeof MarkReadInput>) {
    return this.notifications.markRead(s.user.id, body.ids);
  }

  /** Clé publique à donner au navigateur pour s'abonner au Web Push. */
  @AllowAnonymous()
  @Get('push/vapid-public-key')
  vapid() {
    return { key: env.VAPID_PUBLIC_KEY ?? null };
  }

  @Post('push/tokens')
  @HttpCode(204)
  @ApiZodBody(PushTokenInput)
  async register(@Session() s: AppSession, @Body(new ZodPipe(PushTokenInput)) body: z.infer<typeof PushTokenInput>) {
    const token = body.kind === 'expo' ? body.token : body.subscription.endpoint;
    const subscription = body.kind === 'web' ? body.subscription : undefined;
    await this.prisma.pushToken.upsert({
      where: { token },
      create: { userId: s.user.id, kind: body.kind, token, subscription },
      update: { userId: s.user.id, subscription, lastUsedAt: new Date() },
    });
  }

  @Delete('push/tokens/:token')
  @HttpCode(204)
  async unregister(@Session() s: AppSession, @Param('token') token: string) {
    await this.prisma.pushToken.deleteMany({ where: { userId: s.user.id, token: decodeURIComponent(token) } });
  }
}
