import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import { PresenceQueryInput, TypingInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RealtimeAccess } from './realtime.access.js';
import { RealtimeService, userChannel } from './realtime.service.js';

/**
 * Le direct en HTTP. Avec Ably, les apps reçoivent les événements par Ably et envoient leurs signaux
 * (frappe, présence) ici. Avec socket.io, seules /info et /presence/query servent.
 */
@ApiTags('Direct')
@Controller('realtime')
export class RealtimeController {
  constructor(
    private readonly realtime: RealtimeService,
    private readonly access: RealtimeAccess,
  ) {}

  /** Comment se brancher au direct : « socketio », « ably » ou « none ». */
  @AllowAnonymous()
  @Get('info')
  info() {
    return { provider: this.realtime.provider };
  }

  /** Jeton Ably du membre (salon personnel et watch parties en cours). */
  @Get('token')
  async token(@Session() s: AppSession) {
    const parties = await this.access.activeParties(s.user.id);
    const tokenRequest = await this.realtime.ablyToken(s.user.id, parties);
    return { tokenRequest, userChannel: userChannel(s.user.id), parties };
  }

  @Post('presence/ping')
  @HttpCode(200)
  async ping(@Session() s: AppSession) {
    await this.realtime.ping(s.user.id);
    return { ok: true };
  }

  @Post('presence/offline')
  @HttpCode(200)
  async offline(@Session() s: AppSession) {
    await this.realtime.offline(s.user.id);
    return { ok: true };
  }

  @Post('presence/query')
  @HttpCode(200)
  @ApiZodBody(PresenceQueryInput)
  query(@Body(new ZodPipe(PresenceQueryInput)) body: z.infer<typeof PresenceQueryInput>) {
    return this.realtime.online(body.userIds);
  }

  @Post('typing')
  @HttpCode(200)
  @ApiZodBody(TypingInput)
  async typing(@Session() s: AppSession, @Body(new ZodPipe(TypingInput)) body: z.infer<typeof TypingInput>) {
    await this.access.typing(s.user.id, body.conversationId);
    return { ok: true };
  }
}
