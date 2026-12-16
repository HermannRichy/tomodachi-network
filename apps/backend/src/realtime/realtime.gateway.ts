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
import { RealtimeAccess } from './realtime.access.js';
import { partyChannel, RealtimeService, userChannel } from './realtime.service.js';

/** Identifiant de watch party envoyé par l'app (`partyId`, ou `id` pour les anciennes versions). */
const partyIdOf = (body: { partyId?: unknown; id?: unknown } | undefined) => {
  const id = body?.partyId ?? body?.id;
  return typeof id === 'string' ? id : null;
};

/**
 * Le direct sur un serveur permanent (socket.io sur /api/socket.io). En serverless, Ably prend le relais.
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
    private readonly access: RealtimeAccess,
    private readonly auth: AuthService<Auth>,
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
      await client.join(userChannel(userId));
      await this.realtime.connected(userId);
      await this.access.broadcastPresence(userId, true);
    } catch (e) {
      this.logger.warn(`Connexion refusée : ${(e as Error).message}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId as string | undefined;
    if (!userId) return;
    const offline = await this.realtime.disconnected(userId);
    if (offline) await this.access.broadcastPresence(userId, false);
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
  async partyJoin(@ConnectedSocket() client: Socket, @MessageBody() body: { partyId?: string; id?: string }) {
    const userId = client.data.userId as string | undefined;
    const partyId = partyIdOf(body);
    if (!userId || !partyId || !(await this.access.isPartyMember(userId, partyId))) return { ok: false };
    await client.join(partyChannel(partyId));
    return { ok: true };
  }

  @SubscribeMessage('party:leave')
  async partyLeave(@ConnectedSocket() client: Socket, @MessageBody() body: { partyId?: string; id?: string }) {
    const partyId = partyIdOf(body);
    if (partyId) await client.leave(partyChannel(partyId));
    return { ok: true };
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId?: string }) {
    const userId = client.data.userId as string | undefined;
    if (!userId || typeof body?.conversationId !== 'string') return;
    await this.access.typing(userId, body.conversationId);
  }
}
