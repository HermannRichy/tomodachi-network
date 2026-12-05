import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import { FavoriteAnimesInput, OnboardingInput, UpdateMeInput, Username } from '@tomodachi/types';
import { z } from 'zod';
import { AnimesService } from '../animes/animes.service.js';
import { isStaff, type AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { UsersService } from './users.service.js';

const SearchQuery = z.object({ q: z.string().trim().min(1).max(50) });
const UsernameQuery = z.object({ username: Username });

@ApiTags('Membres')
@Controller()
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly animes: AnimesService,
  ) {}

  @Get('me')
  me(@Session() s: AppSession) {
    return this.users.me(s.user.id);
  }

  @Patch('me')
  @ApiZodBody(UpdateMeInput)
  update(@Session() s: AppSession, @Body(new ZodPipe(UpdateMeInput)) body: z.infer<typeof UpdateMeInput>) {
    return this.users.update(s.user.id, body);
  }

  @Post('me/onboarding')
  @ApiZodBody(OnboardingInput)
  onboarding(@Session() s: AppSession, @Body(new ZodPipe(OnboardingInput)) body: z.infer<typeof OnboardingInput>) {
    return this.users.onboarding(s.user.id, body);
  }

  @Put('me/favorites')
  @ApiZodBody(FavoriteAnimesInput)
  favorites(@Session() s: AppSession, @Body(new ZodPipe(FavoriteAnimesInput)) body: z.infer<typeof FavoriteAnimesInput>) {
    return this.animes.setFavorites(s.user.id, body.animeIds);
  }

  @AllowAnonymous()
  @Get('users/username-available')
  @ApiZodQuery(UsernameQuery)
  available(@Query(new ZodPipe(UsernameQuery)) q: z.infer<typeof UsernameQuery>) {
    return this.users.usernameAvailable(q.username);
  }

  @Get('users/search')
  @ApiZodQuery(SearchQuery)
  search(@Session() s: AppSession, @Query(new ZodPipe(SearchQuery)) q: z.infer<typeof SearchQuery>) {
    return this.users.search(q.q, s.user.id);
  }

  @Get('users/suggestions')
  suggestions(@Session() s: AppSession) {
    return this.users.suggestions(s.user.id);
  }

  @Get('users/radar')
  radar(@Session() s: AppSession) {
    return this.users.radar(s.user.id);
  }

  @Get('users/:username')
  profile(@Session() s: AppSession, @Param('username') username: string) {
    return this.users.profile(username, s.user.id, isStaff(s));
  }

  @Get('users/:username/affinity')
  affinity(@Session() s: AppSession, @Param('username') username: string) {
    return this.users.affinity(s.user.id, username);
  }
}
