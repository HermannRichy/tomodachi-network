import { Global, Module } from '@nestjs/common';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';

@Global()
@Module({ controllers: [SocialController], providers: [SocialService], exports: [SocialService] })
export class SocialModule {}
