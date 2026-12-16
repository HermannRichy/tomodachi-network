import { Injectable } from '@nestjs/common';
import * as Ably from 'ably';
import type { Server } from 'socket.io';
import { defer } from '../common/defer.js';
import { env, realtimeProvider } from '../config/env.js';
import { RedisService } from '../redis/redis.service.js';

const PRESENCE_TTL = 90;

/** Salon personnel d'un membre et salon d'une watch party (mêmes noms en socket.io et en Ably). */
export const userChannel = (userId: string) => `user:${userId}`;
export const partyChannel = (partyId: string) => `party:${partyId}`;

/**
 * Pousse des événements en direct aux membres connectés et suit qui est en ligne.
 * - socket.io (serveur permanent) : émission dans les salons du serveur.
 * - Ably (serverless) : publication sur les canaux Ably, auxquels les apps s'abonnent avec un jeton.
 */
@Injectable()
export class RealtimeService {
  readonly provider = realtimeProvider();
  server: Server | null = null;
  private readonly ably = env.ABLY_API_KEY ? new Ably.Rest({ key: env.ABLY_API_KEY }) : null;

  constructor(private readonly redis: RedisService) {}

  toUser(userId: string, event: string, payload: unknown) {
    this.toChannels([userChannel(userId)], event, payload);
  }

  toUsers(userIds: string[], event: string, payload: unknown) {
    this.toChannels(userIds.map(userChannel), event, payload);
  }

  toRoom(room: string, event: string, payload: unknown) {
    this.toChannels([room], event, payload);
  }

  private toChannels(channels: string[], event: string, payload: unknown) {
    if (channels.length === 0) return;
    if (this.ably) {
      const ably = this.ably;
      defer(`Direct ${event}`, () =>
        channels.length === 1
          ? ably.channels.get(channels[0]!).publish(event, payload)
          : ably.batchPublish({ channels, messages: [{ name: event, data: payload }] }),
      );
      return;
    }
    this.server?.to(channels).emit(event, payload);
  }

  /**
   * Jeton Ably d'un membre : abonnement à son salon personnel et aux watch parties dont il est membre.
   * Les apps ne peuvent rien publier : tout passe par l'API, qui vérifie les droits.
   */
  async ablyToken(userId: string, partyIds: string[]) {
    if (!this.ably) return null;
    const capability: Record<string, string[]> = { [userChannel(userId)]: ['subscribe'] };
    for (const id of partyIds) capability[partyChannel(id)] = ['subscribe'];
    return this.ably.auth.createTokenRequest({ clientId: userId, capability: JSON.stringify(capability), ttl: 60 * 60 * 1000 });
  }

  /** socket.io : une connexion de plus pour ce membre. */
  async connected(userId: string) {
    const key = `presence:${userId}`;
    await this.redis.client.multi().incr(key).expire(key, PRESENCE_TTL).exec();
  }

  /** socket.io : une connexion de moins ; vrai si le membre n'a plus aucune connexion. */
  async disconnected(userId: string) {
    const key = `presence:${userId}`;
    const left = await this.redis.client.decr(key);
    if (left <= 0) await this.redis.client.del(key);
    return left <= 0;
  }

  /** Signe de vie (toutes les minutes). Avec Ably, c'est lui qui marque le membre en ligne. */
  async ping(userId: string) {
    const key = `presence:${userId}`;
    if (this.provider === 'socketio') {
      await this.redis.client.expire(key, PRESENCE_TTL);
      return;
    }
    await this.redis.client.set(key, '1', 'EX', PRESENCE_TTL);
  }

  /** Avec Ably : le membre quitte l'app. */
  async offline(userId: string) {
    if (this.provider !== 'socketio') await this.redis.client.del(`presence:${userId}`);
  }

  async online(userIds: string[]): Promise<Record<string, boolean>> {
    if (userIds.length === 0) return {};
    const values = await this.redis.client.mget(userIds.map((id) => `presence:${id}`));
    return Object.fromEntries(userIds.map((id, i) => [id, Number(values[i] ?? 0) > 0]));
  }
}
