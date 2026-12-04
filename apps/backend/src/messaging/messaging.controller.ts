import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Session } from '@thallesp/nestjs-better-auth';
import { Cursor, OpenDirectInput, SendMessageInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { MessagingService } from './messaging.service.js';

@ApiTags('Messagerie')
@Controller()
export class MessagingController {
  constructor(private readonly messaging: MessagingService) {}

  @Get('conversations')
  list(@Session() s: AppSession) {
    return this.messaging.list(s.user.id);
  }

  @Get('conversations/unread-count')
  unread(@Session() s: AppSession) {
    return this.messaging.unreadTotal(s.user.id);
  }

  @Post('conversations/direct')
  @HttpCode(200)
  @ApiZodBody(OpenDirectInput)
  open(@Session() s: AppSession, @Body(new ZodPipe(OpenDirectInput)) body: z.infer<typeof OpenDirectInput>) {
    return this.messaging.openDirect(s.user.id, body.userId);
  }

  @Get('conversations/:id')
  detail(@Session() s: AppSession, @Param('id') id: string) {
    return this.messaging.detail(id, s.user.id);
  }

  @Get('conversations/:id/messages')
  @ApiZodQuery(Cursor)
  messages(@Session() s: AppSession, @Param('id') id: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.messaging.messages(id, s.user.id, q.cursor, q.limit);
  }

  @Post('conversations/:id/messages')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiZodBody(SendMessageInput)
  send(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(SendMessageInput)) body: z.infer<typeof SendMessageInput>) {
    return this.messaging.send(id, s.user.id, body);
  }

  @Post('conversations/:id/read')
  @HttpCode(200)
  read(@Session() s: AppSession, @Param('id') id: string) {
    return this.messaging.markRead(id, s.user.id);
  }

  @Delete('messages/:id')
  remove(@Session() s: AppSession, @Param('id') id: string) {
    return this.messaging.deleteMessage(id, s.user.id);
  }
}
