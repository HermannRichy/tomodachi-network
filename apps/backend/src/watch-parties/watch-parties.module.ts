import { Body, Controller, Delete, Get, HttpCode, Module, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Session } from '@thallesp/nestjs-better-auth';
import { CreateWatchPartyInput, DanmakuInput, WatchPartyStateInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { WatchPartiesService } from './watch-parties.service.js';

const DanmakuQuery = z.object({ from: z.coerce.number().int().min(0).default(0), to: z.coerce.number().int().min(0).default(4 * 3600) });

@ApiTags('Watch parties')
@Controller('watch-parties')
class WatchPartiesController {
  constructor(private readonly parties: WatchPartiesService) {}

  @Get()
  list(@Session() s: AppSession) {
    return this.parties.list(s.user.id);
  }

  @Post()
  @ApiZodBody(CreateWatchPartyInput)
  create(@Session() s: AppSession, @Body(new ZodPipe(CreateWatchPartyInput)) body: z.infer<typeof CreateWatchPartyInput>) {
    return this.parties.create(s.user.id, body);
  }

  @Get(':id')
  detail(@Session() s: AppSession, @Param('id') id: string) {
    return this.parties.detail(id, s.user.id);
  }

  @Post(':id/join')
  @HttpCode(200)
  join(@Session() s: AppSession, @Param('id') id: string) {
    return this.parties.join(id, s.user.id);
  }

  @Delete(':id/join')
  leave(@Session() s: AppSession, @Param('id') id: string) {
    return this.parties.leave(id, s.user.id);
  }

  @Post(':id/state')
  @HttpCode(200)
  @ApiZodBody(WatchPartyStateInput)
  state(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(WatchPartyStateInput)) body: z.infer<typeof WatchPartyStateInput>) {
    return this.parties.state(id, s.user.id, body);
  }

  @Get(':id/danmaku')
  danmaku(@Session() s: AppSession, @Param('id') id: string, @Query(new ZodPipe(DanmakuQuery)) q: z.infer<typeof DanmakuQuery>) {
    return this.parties.danmaku(id, s.user.id, q.from, q.to);
  }

  @Post(':id/danmaku')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @ApiZodBody(DanmakuInput)
  send(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(DanmakuInput)) body: z.infer<typeof DanmakuInput>) {
    return this.parties.sendDanmaku(id, s.user.id, body.text, body.atSeconds);
  }
}

@Module({ controllers: [WatchPartiesController], providers: [WatchPartiesService] })
export class WatchPartiesModule {}
