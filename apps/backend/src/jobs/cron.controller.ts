import { Controller, Get, Headers, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { cronAuthorized } from '../common/cron-auth.js';
import { env } from '../config/env.js';
import { JobsService } from './jobs.service.js';

/**
 * Tâches d'entretien déclenchées de l'extérieur (cron-job.org) quand l'API tourne en serverless.
 * Protégées par CRON_SECRET ; introuvables tant qu'il n'est pas défini. Méthode GET (celle de cron-job.org par défaut).
 */
@ApiExcludeController()
@AllowAnonymous()
@SkipThrottle()
@Controller('cron')
export class CronController {
  constructor(private readonly jobs: JobsService) {}

  private check(authorization: string | undefined) {
    if (!env.CRON_SECRET) throw new NotFoundException();
    if (!cronAuthorized(authorization, env.CRON_SECRET)) throw new UnauthorizedException('Clé de tâche invalide.');
  }

  @Get('guild-ranks')
  guildRanks(@Headers('authorization') authorization?: string) {
    this.check(authorization);
    return this.jobs.guildRanks();
  }

  @Get('cleanup-media')
  cleanupMedia(@Headers('authorization') authorization?: string) {
    this.check(authorization);
    return this.jobs.cleanupMedia();
  }

  @Get('cleanup')
  cleanup(@Headers('authorization') authorization?: string) {
    this.check(authorization);
    return this.jobs.cleanup();
  }
}
