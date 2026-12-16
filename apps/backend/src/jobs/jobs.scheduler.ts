import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobsService } from './jobs.service.js';

/** Horloge interne d'un serveur permanent (désactivée si JOBS_ENABLED=false et en serverless). */
@Injectable()
export class JobsScheduler {
  constructor(private readonly jobs: JobsService) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  guildRanks() {
    return this.jobs.guildRanks();
  }

  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  cleanupMedia() {
    return this.jobs.cleanupMedia();
  }

  @Cron(CronExpression.EVERY_DAY_AT_5AM)
  cleanup() {
    return this.jobs.cleanup();
  }
}
