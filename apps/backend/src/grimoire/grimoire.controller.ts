import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { Throttle } from '@nestjs/throttler';
import { GrimoireImportInput, GrimoireImportMatchInput } from '@tomodachi/types';
import type { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { GrimoireService } from './grimoire.service.js';

@ApiTags('Grimoire')
@Controller('me/grimoire')
export class GrimoireController {
  constructor(private readonly grimoire: GrimoireService) {}

  /** Couverture (trèfle, magie), nombre d'animes par chapitre et « Mon année ». */
  @Get()
  view(@Session() s: AppSession) {
    return this.grimoire.view(s.user.id);
  }

  /** Tirage du trèfle et de la magie, une seule fois. */
  @Post('draw')
  @HttpCode(200)
  draw(@Session() s: AppSession) {
    return this.grimoire.draw(s.user.id);
  }

  /** Import d'une liste : reconnaissance des titres collés (60 lignes au plus). */
  @Post('import/match')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(GrimoireImportMatchInput)
  match(@Session() s: AppSession, @Body(new ZodPipe(GrimoireImportMatchInput)) body: z.infer<typeof GrimoireImportMatchInput>) {
    return this.grimoire.match(s.user.id, body.text);
  }

  /** Import d'une liste : ajout des animes confirmés. */
  @Post('import')
  @HttpCode(200)
  @ApiZodBody(GrimoireImportInput)
  import(@Session() s: AppSession, @Body(new ZodPipe(GrimoireImportInput)) body: z.infer<typeof GrimoireImportInput>) {
    return this.grimoire.import(s.user.id, body.items);
  }
}
