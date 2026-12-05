import { Controller, Get, HttpCode, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { AppSession } from '../common/session.js';
import { OmikujiService } from './omikuji.service.js';

@ApiTags('Omikuji')
@Controller('omikuji')
class OmikujiController {
  constructor(private readonly omikuji: OmikujiService) {}

  @Get('today')
  today(@Session() s: AppSession) {
    return this.omikuji.today(s.user.id);
  }

  @Post('today/claim')
  @HttpCode(200)
  claim(@Session() s: AppSession) {
    return this.omikuji.claim(s.user.id);
  }
}

@Module({ controllers: [OmikujiController], providers: [OmikujiService] })
export class OmikujiModule {}
