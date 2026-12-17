import { BullModule } from '@nestjs/bullmq';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { LoggerModule } from 'nestjs-pino';
import { AnimesModule } from './animes/animes.module.js';
import { GrimoireModule } from './grimoire/grimoire.module.js';
import { BadgesModule } from './badges/badges.module.js';
import { OmikujiModule } from './omikuji/omikuji.module.js';
import { WatchPartiesModule } from './watch-parties/watch-parties.module.js';
import { createAuth } from './auth/auth.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { AppThrottlerGuard } from './common/throttler.guard.js';
import { env } from './config/env.js';
import { GamificationModule } from './gamification/gamification.module.js';
import { GuildsModule } from './guilds/guilds.module.js';
import { HealthModule } from './health/health.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { MailModule } from './mail/mail.module.js';
import { MailService } from './mail/mail.service.js';
import { MentorshipModule } from './mentorship/mentorship.module.js';
import { MessagingModule } from './messaging/messaging.module.js';
import { ModerationModule } from './moderation/moderation.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PostsModule } from './posts/posts.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { RedisModule } from './redis/redis.module.js';
import { SocialModule } from './social/social.module.js';
import { StorageModule } from './storage/storage.module.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { UsersModule } from './users/users.module.js';

// Serveur permanent : files d'attente BullMQ et tâches planifiées internes.
// Serverless : ni l'un ni l'autre ; les push partent directement et cron-job.org appelle /api/cron/*.
const server = env.RUNTIME === 'server';
const queues: DynamicModule[] = server ? [BullModule.forRoot({ connection: { url: env.REDIS_URL } })] : [];
const scheduler: DynamicModule[] = server && env.JOBS_ENABLED ? [ScheduleModule.forRoot(), JobsModule.withScheduler()] : [JobsModule.withoutScheduler()];

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.LOG_LEVEL,
        transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty', options: { singleLine: true } } : undefined,
        redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
        autoLogging: { ignore: (req) => req.url?.startsWith('/api/health') ?? false },
        customProps: () => ({ version: env.GIT_SHA }),
      },
    }),
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }],
      skipIf: () => env.NODE_ENV === 'test',
    }),
    ...queues,
    PrismaModule,
    RedisModule,
    MailModule,
    StorageModule,
    AuthModule.forRootAsync({
      inject: [PrismaService, MailService, EventEmitter2],
      useFactory: (prisma: PrismaService, mail: MailService, events: EventEmitter2) => ({
        auth: createAuth({ prisma, mail, events }),
        disableTrustedOriginsCors: true,
      }),
    }),
    RealtimeModule,
    NotificationsModule,
    SocialModule,
    AnimesModule,
    GrimoireModule,
    GamificationModule,
    UsersModule,
    UploadsModule,
    PostsModule,
    GuildsModule,
    MessagingModule,
    MentorshipModule,
    ModerationModule,
    BadgesModule,
    OmikujiModule,
    WatchPartiesModule,
    HealthModule,
    ...scheduler,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
