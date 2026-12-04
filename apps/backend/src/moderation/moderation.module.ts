import { Module } from '@nestjs/common';
import { AdminController, ReportsController } from './moderation.controller.js';
import { ModerationService } from './moderation.service.js';

@Module({ controllers: [ReportsController, AdminController], providers: [ModerationService] })
export class ModerationModule {}
