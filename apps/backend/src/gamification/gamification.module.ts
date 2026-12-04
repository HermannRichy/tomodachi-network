import { Global, Module } from '@nestjs/common';
import { ExpService } from './exp.service.js';
import { GamificationController } from './gamification.controller.js';
import { GamificationListener } from './gamification.listener.js';
import { SeasonService } from './season.service.js';

@Global()
@Module({
  controllers: [GamificationController],
  providers: [ExpService, SeasonService, GamificationListener],
  exports: [ExpService, SeasonService],
})
export class GamificationModule {}
