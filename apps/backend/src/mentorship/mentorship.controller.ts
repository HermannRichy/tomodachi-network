import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { MentorshipRequestInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { MentorshipService } from './mentorship.service.js';

@ApiTags('Parrainage')
@Controller('mentorship')
export class MentorshipController {
  constructor(private readonly mentorship: MentorshipService) {}

  @Get()
  overview(@Session() s: AppSession) {
    return this.mentorship.overview(s.user.id);
  }

  @Get('candidates')
  candidates(@Session() s: AppSession) {
    return this.mentorship.candidates(s.user.id);
  }

  /** Le senpai propose son parrainage à un kohai. */
  @Post('requests')
  @HttpCode(200)
  @ApiZodBody(MentorshipRequestInput)
  request(@Session() s: AppSession, @Body(new ZodPipe(MentorshipRequestInput)) body: z.infer<typeof MentorshipRequestInput>) {
    return this.mentorship.request(s.user.id, body.kohaiId);
  }

  /** Le senpai retire sa proposition. */
  @Delete('requests/:kohaiId')
  cancel(@Session() s: AppSession, @Param('kohaiId') kohaiId: string) {
    return this.mentorship.cancel(s.user.id, kohaiId);
  }

  /** Le kohai accepte la proposition d'un senpai. */
  @Post('offers/:senpaiId/accept')
  @HttpCode(200)
  accept(@Session() s: AppSession, @Param('senpaiId') senpaiId: string) {
    return this.mentorship.accept(s.user.id, senpaiId);
  }

  @Delete('offers/:senpaiId')
  decline(@Session() s: AppSession, @Param('senpaiId') senpaiId: string) {
    return this.mentorship.decline(s.user.id, senpaiId);
  }

  /** Met fin au parrainage (côté senpai ou kohai). */
  @Delete(':userId')
  end(@Session() s: AppSession, @Param('userId') userId: string) {
    return this.mentorship.end(s.user.id, userId);
  }
}
