import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { PUSH_QUEUE, PushProcessor } from './push.processor.js';
import { PushService } from './push.service.js';

@Global()
@Module({
  imports: [BullModule.registerQueue({ name: PUSH_QUEUE })],
  controllers: [NotificationsController],
  providers: [NotificationsService, PushService, PushProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
