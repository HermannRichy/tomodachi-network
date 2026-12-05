import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { AppSession } from '../common/session.js';
import { BadgesService } from './badges.service.js';

@ApiTags('Badges')
@Controller()
export class BadgesController {
  constructor(private readonly badges: BadgesService) {}

  @Get('me/badges')
  mine(@Session() s: AppSession) {
    return this.badges.list(s.user.id);
  }
}
