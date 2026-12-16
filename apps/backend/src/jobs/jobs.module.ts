import { type DynamicModule, Module } from '@nestjs/common';
import { CronController } from './cron.controller.js';
import { JobsScheduler } from './jobs.scheduler.js';
import { JobsService } from './jobs.service.js';

/** Les tâches d'entretien : toujours appelables par /api/cron, horloge interne en option. */
@Module({})
export class JobsModule {
  /** Serveur permanent : l'horloge interne lance les tâches (ScheduleModule requis). */
  static withScheduler(): DynamicModule {
    return { module: JobsModule, controllers: [CronController], providers: [JobsService, JobsScheduler], exports: [JobsService] };
  }

  /** Serverless (ou tests) : uniquement les routes /api/cron. */
  static withoutScheduler(): DynamicModule {
    return { module: JobsModule, controllers: [CronController], providers: [JobsService], exports: [JobsService] };
  }
}
