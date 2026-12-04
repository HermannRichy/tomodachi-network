import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Session } from '@thallesp/nestjs-better-auth';
import { PresignInput } from '@tomodachi/types';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { UploadsService } from './uploads.service.js';

@ApiTags('Images')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('presign')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiZodBody(PresignInput)
  presign(@Session() s: AppSession, @Body(new ZodPipe(PresignInput)) body: z.infer<typeof PresignInput>) {
    return this.uploads.presign(s.user.id, body);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  confirm(@Session() s: AppSession, @Param('id') id: string) {
    return this.uploads.confirm(s.user.id, id);
  }
}
