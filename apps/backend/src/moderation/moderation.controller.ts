import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import { CreateReportInput, Cursor, ResolveReportInput, SetRoleInput, SuspendInput, WarnInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { ModerationService } from './moderation.service.js';

const ReportsQuery = Cursor.extend({ status: z.enum(['open', 'resolved', 'dismissed']).default('open') });

@ApiTags('Signalements')
@Controller('reports')
export class ReportsController {
  constructor(private readonly moderation: ModerationService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(CreateReportInput)
  report(@Session() s: AppSession, @Body(new ZodPipe(CreateReportInput)) body: z.infer<typeof CreateReportInput>) {
    return this.moderation.report(s.user.id, body);
  }
}

/** Espace Kami-sama : réservé aux modérateurs et administrateurs. */
@ApiTags('Administration')
@Roles(['admin', 'moderator'])
@Controller('admin')
export class AdminController {
  constructor(private readonly moderation: ModerationService) {}

  @Get('stats')
  stats() {
    return this.moderation.stats();
  }

  @Get('reports')
  @ApiZodQuery(ReportsQuery)
  reports(@Query(new ZodPipe(ReportsQuery)) q: z.infer<typeof ReportsQuery>) {
    return this.moderation.reports(q.status, q.cursor, q.limit);
  }

  @Post('reports/:id/resolve')
  @HttpCode(200)
  @ApiZodBody(ResolveReportInput)
  resolve(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(ResolveReportInput)) body: z.infer<typeof ResolveReportInput>) {
    return this.moderation.resolve(id, s.user.id, body);
  }

  @Get('users/:id')
  user(@Param('id') id: string) {
    return this.moderation.userDetail(id);
  }

  @Post('users/:id/warn')
  @HttpCode(200)
  @ApiZodBody(WarnInput)
  warn(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(WarnInput)) body: z.infer<typeof WarnInput>) {
    return this.moderation.warn(id, s.user.id, body.reason);
  }

  @Post('users/:id/suspend')
  @HttpCode(200)
  @ApiZodBody(SuspendInput)
  suspend(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(SuspendInput)) body: z.infer<typeof SuspendInput>) {
    return this.moderation.suspend(id, s.user.id, body.reason, body.days);
  }

  @Delete('users/:id/suspend')
  unsuspend(@Session() s: AppSession, @Param('id') id: string) {
    return this.moderation.unsuspend(id, s.user.id);
  }

  @Roles(['admin'])
  @Put('users/:id/role')
  @ApiZodBody(SetRoleInput)
  role(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(SetRoleInput)) body: z.infer<typeof SetRoleInput>) {
    return this.moderation.setRole(id, s.user.id, body.role);
  }

  @Get('logs')
  @ApiZodQuery(Cursor)
  logs(@Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.moderation.logs(q.cursor, q.limit);
  }
}
