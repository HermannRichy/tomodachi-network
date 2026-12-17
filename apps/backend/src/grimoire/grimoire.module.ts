import { Module } from '@nestjs/common';
import { GrimoireController } from './grimoire.controller.js';
import { GrimoireService } from './grimoire.service.js';

@Module({
  controllers: [GrimoireController],
  providers: [GrimoireService],
  exports: [GrimoireService],
})
export class GrimoireModule {}
