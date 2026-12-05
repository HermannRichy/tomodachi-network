import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { AllowAnonymous, AuthService } from '@thallesp/nestjs-better-auth';
import { fromNodeHeaders } from 'better-auth/node';
import type { Server, Socket } from 'socket.io';
import type { Auth } from '../auth/auth.js';
import { env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from './realtime.service.js';

/**
 * Le direct (socket.io sur /api/socket.io).
 * Connexion : cookie de session (web) ou `auth: { token }` (mobile, même jeton que l'en-tête Bearer).
 * Événements reçus : message:new, message:read, typing, notification:new, presence.
 */
@AllowAnonymous()
@WebSocketGateway({
  path: '/api/socket.io',
  cors: { origin: env.WEB_ORIGINS.length ? env.WEB_ORIGINS : true, credentials: true },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly realtime: RealtimeService,
    private readonly auth: AuthService<Auth>,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: Server) {
    this.realtime.server = server;
  }

  async handleConnection(client: Socket) {
    try {
      const headers = fromNodeHeaders(client.handshake.headers);
      const token = (client.handshake.auth as { token?: string } | undefined)?.token;
      if (token) headers.set('authorization', `Bearer ${token}`);
      const session = await this.auth.api.getSession({ headers });
      if (!session) {
        client.emit('error', { message: 'Session invalide.' });
        client.disconnect(true);
        return;
      }
      const userId = session.user.id;
      client.data.userId = userId;
      await client.join(`user:${userId}`);
      await this.realtime.connected(userId);
      await this.broadcastPresence(userId, true);
    } catch (e) {
      this.logger.warn(`Connexion refusée : ${(e as Error).message}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId as string | undefined;
    if (!userId) return;
    const offline = await this.realtime.disconnected(userId);
    if (offline) await this.broadcastPresence(userId, false);
  }

  /** Prévient les nakama (abonnés acceptés) qu'un membre arrive ou part. */
  private async broadcastPresence(userId: string, online: boolean) {
    const followers = await this.prisma.follow.findMany({
      where: { followingId: userId, status: 'accepted' },
      select: { followerId: true },
      take: 500,
    });
    this.realtime.toUsers(
      followers.map((f) => f.followerId),
      'presence',
      { userId, online },
    );
  }

  @SubscribeMessage('presence:ping')
  async ping(@ConnectedSocket() client: Socket) {
    const userId = client.data.userId as string | undefined;
    if (userId) await this.realtime.ping(userId);
    return { ok: true };
  }

  @SubscribeMessage('presence:query')
  async query(@MessageBody() body: { userIds?: string[] }) {
    const ids = Array.isArray(body?.userIds) ? body.userIds.slice(0, 100).map(String) : [];
    return this.realtime.online(ids);
  }

  /** Entrer dans le salon d'une watch party (membres seulement) pour recevoir danmaku et synchronisation. */
  @SubscribeMessage('party:join')
  async partyJoin(@ConnectedSocket() client: Socket, @MessageBody() body: { partyId?: string }) {
    const userId = client.data.userId as string | undefined;
    if (!userId || typeof body?.partyId !== 'string') return { ok: false };
    const member = await this.prisma.watchPartyMember.findUnique({ where: { partyId_userId: { partyId: body.partyId, userId } } });
    if (!member) return { ok: false };
    await client.join(`party:${body.partyId}`);
    return { ok: true };
  }

  @SubscribeMessage('party:leave')
  async partyLeave(@ConnectedSocket() client: Socket, @MessageBody() body: { partyId?: string }) {
    if (typeof body?.partyId === 'string') await client.leave(`party:${body.partyId}`);
    return { ok: true };
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId?: string }) {
    const userId = client.data.userId as string | undefined;
    if (!userId || typeof body?.conversationId !== 'string') return;
    const members = await this.prisma.conversationMember.findMany({
      where: { conversationId: body.conversationId },
      select: { userId: true },
    });
    if (!members.some((m) => m.userId === userId)) return;
    this.realtime.toUsers(
      members.map((m) => m.userId).filter((id) => id !== userId),
      'typing',
      { conversationId: body.conversationId, userId },
    );
  }
}
