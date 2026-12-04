import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { CreateGuildBody, SetGuildRoleInput, UpdateGuildBody } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { GuildsService } from './guilds.service.js';

const ListQuery = z.object({ q: z.string().trim().max(40).optional() });

@ApiTags('Guilds')
@Controller()
export class GuildsController {
  constructor(private readonly guilds: GuildsService) {}

  @Get('guilds')
  @ApiZodQuery(ListQuery)
  list(@Session() s: AppSession, @Query(new ZodPipe(ListQuery)) q: z.infer<typeof ListQuery>) {
    return this.guilds.list(q.q, s.user.id);
  }

  @Get('me/guild')
  mine(@Session() s: AppSession) {
    return this.guilds.mine(s.user.id);
  }

  @Delete('me/guild')
  leave(@Session() s: AppSession) {
    return this.guilds.leave(s.user.id);
  }

  @Post('guilds')
  @ApiZodBody(CreateGuildBody)
  create(@Session() s: AppSession, @Body(new ZodPipe(CreateGuildBody)) body: z.infer<typeof CreateGuildBody>) {
    return this.guilds.create(s.user.id, body);
  }

  @Get('guilds/:slug')
  detail(@Session() s: AppSession, @Param('slug') slug: string) {
    return this.guilds.detail(slug, s.user.id);
  }

  @Patch('guilds/:slug')
  @ApiZodBody(UpdateGuildBody)
  update(@Session() s: AppSession, @Param('slug') slug: string, @Body(new ZodPipe(UpdateGuildBody)) body: z.infer<typeof UpdateGuildBody>) {
    return this.guilds.update(slug, s.user.id, body);
  }

  @Post('guilds/:slug/join')
  @HttpCode(200)
  join(@Session() s: AppSession, @Param('slug') slug: string) {
    return this.guilds.join(slug, s.user.id);
  }

  @Delete('guilds/:slug/join')
  cancel(@Session() s: AppSession, @Param('slug') slug: string) {
    return this.guilds.cancelRequest(slug, s.user.id);
  }

  @Get('guilds/:slug/members')
  members(@Session() s: AppSession, @Param('slug') slug: string) {
    return this.guilds.members(slug, s.user.id);
  }

  @Get('guilds/:slug/requests')
  requests(@Session() s: AppSession, @Param('slug') slug: string) {
    return this.guilds.requests(slug, s.user.id);
  }

  @Post('guilds/:slug/requests/:userId/accept')
  @HttpCode(200)
  accept(@Session() s: AppSession, @Param('slug') slug: string, @Param('userId') userId: string) {
    return this.guilds.answerRequest(slug, s.user.id, userId, true);
  }

  @Delete('guilds/:slug/requests/:userId')
  reject(@Session() s: AppSession, @Param('slug') slug: string, @Param('userId') userId: string) {
    return this.guilds.answerRequest(slug, s.user.id, userId, false);
  }

  @Put('guilds/:slug/members/:userId/role')
  @ApiZodBody(SetGuildRoleInput)
  role(
    @Session() s: AppSession,
    @Param('slug') slug: string,
    @Param('userId') userId: string,
    @Body(new ZodPipe(SetGuildRoleInput)) body: z.infer<typeof SetGuildRoleInput>,
  ) {
    return this.guilds.setRole(slug, s.user.id, userId, body.role);
  }

  @Delete('guilds/:slug/members/:userId')
  kick(@Session() s: AppSession, @Param('slug') slug: string, @Param('userId') userId: string) {
    return this.guilds.kick(slug, s.user.id, userId);
  }
}
