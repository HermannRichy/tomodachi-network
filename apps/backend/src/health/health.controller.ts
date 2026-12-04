import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

/** Le « pouls » de l'API : utilisé par Docker, Caddy, la CI et UptimeRobot. */
@ApiTags('Santé')
@AllowAnonymous()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check() {
    const [db, cache] = await Promise.all([
      this.prisma.$queryRaw`SELECT 1`.then(() => 'ok' as const).catch(() => 'down' as const),
      this.redis.client.ping().then(() => 'ok' as const).catch(() => 'down' as const),
    ]);
    const body = { status: db === 'ok' && cache === 'ok' ? 'ok' : 'degraded', db, redis: cache, version: env.GIT_SHA, uptime: Math.round(process.uptime()) };
    if (body.status !== 'ok') throw new ServiceUnavailableException(body);
    return body;
  }
}
