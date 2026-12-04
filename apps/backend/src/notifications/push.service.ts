import { Injectable, Logger } from '@nestjs/common';
import { Expo, type ExpoPushMessage } from 'expo-server-sdk';
import * as webpush from 'web-push';
import { env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PushJob {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/** Envoie les notifications sur les téléphones (Expo) et les navigateurs (Web Push). */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private readonly expo = new Expo(env.EXPO_ACCESS_TOKEN ? { accessToken: env.EXPO_ACCESS_TOKEN } : {});
  readonly webEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

  constructor(private readonly prisma: PrismaService) {
    if (this.webEnabled) webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  }

  async send(job: PushJob) {
    const tokens = await this.prisma.pushToken.findMany({ where: { userId: job.userId } });
    const dead: string[] = [];

    const expoTokens = tokens.filter((t) => t.kind === 'expo' && Expo.isExpoPushToken(t.token));
    if (expoTokens.length) {
      const messages: ExpoPushMessage[] = expoTokens.map((t) => ({
        to: t.token,
        title: job.title,
        body: job.body,
        data: job.data,
        sound: 'default',
      }));
      for (const chunk of this.expo.chunkPushNotifications(messages)) {
        const tickets = await this.expo.sendPushNotificationsAsync(chunk).catch((e: Error) => {
          this.logger.warn(`Expo : ${e.message}`);
          return [];
        });
        tickets.forEach((ticket, i) => {
          if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
            dead.push(String(chunk[i]?.to));
          }
        });
      }
    }

    if (this.webEnabled) {
      for (const t of tokens.filter((t) => t.kind === 'web' && t.subscription)) {
        try {
          await webpush.sendNotification(
            t.subscription as unknown as webpush.PushSubscription,
            JSON.stringify({ title: job.title, body: job.body, data: job.data }),
          );
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) dead.push(t.token);
          else this.logger.warn(`Web Push : ${(e as Error).message}`);
        }
      }
    }

    if (dead.length) await this.prisma.pushToken.deleteMany({ where: { token: { in: dead } } });
  }
}
