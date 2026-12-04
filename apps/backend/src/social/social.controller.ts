import { Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { Cursor } from '@tomodachi/types';
import { isStaff, type AppSession } from '../common/session.js';
import { ApiZodQuery, ZodPipe } from '../common/zod.js';
import { SocialService } from './social.service.js';

@ApiTags('Nakama')
@Controller()
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Post('users/:id/follow')
  @HttpCode(200)
  follow(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.follow(s.user.id, id);
  }

  @Delete('users/:id/follow')
  unfollow(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.unfollow(s.user.id, id);
  }

  @Delete('users/:id/follower')
  removeFollower(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.removeFollower(s.user.id, id);
  }

  @Get('me/follow-requests')
  requests(@Session() s: AppSession) {
    return this.social.requests(s.user.id);
  }

  @Post('me/follow-requests/:id/accept')
  @HttpCode(200)
  accept(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.accept(s.user.id, id);
  }

  @Delete('me/follow-requests/:id')
  reject(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.reject(s.user.id, id);
  }

  @Get('users/:username/followers')
  @ApiZodQuery(Cursor)
  followers(@Session() s: AppSession, @Param('username') username: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.social.list(s.user.id, username, 'followers', isStaff(s), q.cursor, q.limit);
  }

  @Get('users/:username/following')
  @ApiZodQuery(Cursor)
  following(@Session() s: AppSession, @Param('username') username: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.social.list(s.user.id, username, 'following', isStaff(s), q.cursor, q.limit);
  }

  @Post('users/:id/block')
  @HttpCode(200)
  block(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.block(s.user.id, id);
  }

  @Delete('users/:id/block')
  unblock(@Session() s: AppSession, @Param('id') id: string) {
    return this.social.unblock(s.user.id, id);
  }

  @Get('me/blocks')
  blocks(@Session() s: AppSession) {
    return this.social.blocks(s.user.id);
  }
}
