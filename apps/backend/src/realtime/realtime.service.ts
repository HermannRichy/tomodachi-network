import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import { RedisService } from '../redis/redis.service.js';

const PRESENCE_TTL = 90;

/** Pousse des événements en direct aux membres connectés et suit qui est en ligne. */
@Injectable()
export class RealtimeService {
  server: Server | null = null;

  constructor(private readonly redis: RedisService) {}

  toUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  toUsers(userIds: string[], event: string, payload: unknown) {
    if (!this.server || userIds.length === 0) return;
    this.server.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
  }

  toRoom(room: string, event: string, payload: unknown) {
    this.server?.to(room).emit(event, payload);
  }

  async connected(userId: string) {
    const key = `presence:${userId}`;
    await this.redis.client.multi().incr(key).expire(key, PRESENCE_TTL).exec();
  }

  async disconnected(userId: string) {
    const key = `presence:${userId}`;
    const left = await this.redis.client.decr(key);
    if (left <= 0) await this.redis.client.del(key);
    return left <= 0;
  }

  async ping(userId: string) {
    await this.redis.client.expire(`presence:${userId}`, PRESENCE_TTL);
  }

  async online(userIds: string[]): Promise<Record<string, boolean>> {
    if (userIds.length === 0) return {};
    const values = await this.redis.client.mget(userIds.map((id) => `presence:${id}`));
    return Object.fromEntries(userIds.map((id, i) => [id, Number(values[i] ?? 0) > 0]));
  }
}
