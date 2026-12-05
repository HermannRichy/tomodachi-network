import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OptionalAuth, Session } from '@thallesp/nestjs-better-auth';
import { AnimeSearchQuery, EpisodeMomentInput, WatchStatus, WatchlistUpdateInput } from '@tomodachi/types';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { AnimesService } from './animes.service.js';

const WatchlistQuery = z.object({ status: WatchStatus.optional() });

@ApiTags('Animes')
@Controller()
export class AnimesController {
  constructor(private readonly animes: AnimesService) {}

  @OptionalAuth()
  @Get('animes/search')
  @ApiZodQuery(AnimeSearchQuery)
  search(@Query(new ZodPipe(AnimeSearchQuery)) q: z.infer<typeof AnimeSearchQuery>) {
    return this.animes.search(q.q, q.page);
  }

  @OptionalAuth()
  @Get('animes/trending')
  trending() {
    return this.animes.trending();
  }

  @OptionalAuth()
  @Get('animes/:id')
  detail(@Session() s: AppSession | null, @Param('id') id: string) {
    return this.animes.detail(id, s?.user.id ?? null);
  }

  @OptionalAuth()
  @Get('animes/:id/episodes/:episode/heat')
  heat(@Param('id') id: string, @Param('episode', ParseIntPipe) episode: number) {
    return this.animes.heat(id, episode);
  }

  @Post('animes/:id/episodes/:episode/moments')
  @ApiZodBody(EpisodeMomentInput)
  moment(
    @Session() s: AppSession,
    @Param('id') id: string,
    @Param('episode', ParseIntPipe) episode: number,
    @Body(new ZodPipe(EpisodeMomentInput)) body: z.infer<typeof EpisodeMomentInput>,
  ) {
    return this.animes.addMoment(s.user.id, id, episode, body.atSeconds, body.kind);
  }

  @Get('me/watchlist')
  @ApiZodQuery(WatchlistQuery)
  watchlist(@Session() s: AppSession, @Query(new ZodPipe(WatchlistQuery)) q: z.infer<typeof WatchlistQuery>) {
    return this.animes.watchlist(s.user.id, q.status);
  }

  @Put('animes/:id/watchlist')
  @ApiZodBody(WatchlistUpdateInput)
  update(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(WatchlistUpdateInput)) body: z.infer<typeof WatchlistUpdateInput>) {
    return this.animes.updateWatchlist(s.user.id, id, body);
  }

  /** « J'ai vu l'épisode suivant » : +1 épisode. */
  @Post('animes/:id/watchlist/next')
  @HttpCode(200)
  next(@Session() s: AppSession, @Param('id') id: string) {
    return this.animes.nextEpisode(s.user.id, id);
  }

  @Delete('animes/:id/watchlist')
  remove(@Session() s: AppSession, @Param('id') id: string) {
    return this.animes.removeFromWatchlist(s.user.id, id);
  }

  @Put('animes/:id/favorite')
  favorite(@Session() s: AppSession, @Param('id') id: string) {
    return this.animes.setFavorite(s.user.id, id, true);
  }

  @Delete('animes/:id/favorite')
  unfavorite(@Session() s: AppSession, @Param('id') id: string) {
    return this.animes.setFavorite(s.user.id, id, false);
  }
}
