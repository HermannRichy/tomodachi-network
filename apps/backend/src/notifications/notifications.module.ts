import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { env } from '../config/env.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { PUSH_QUEUE, PushProcessor } from './push.processor.js';
import { PushService } from './push.service.js';

// La file d'attente des push n'existe que sur un serveur permanent (un « ouvrier » la vide en continu).
const server = env.RUNTIME === 'server';

@Global()
@Module({
  imports: server ? [BullModule.registerQueue({ name: PUSH_QUEUE })] : [],
  controllers: [NotificationsController],
  providers: [NotificationsService, PushService, ...(server ? [PushProcessor] : [])],
  exports: [NotificationsService],
})
export class NotificationsModule {}
