import { Global, Module } from '@nestjs/common';
import { GuildsController } from './guilds.controller.js';
import { GuildsService } from './guilds.service.js';

@Global()
@Module({ controllers: [GuildsController], providers: [GuildsService], exports: [GuildsService] })
export class GuildsModule {}
