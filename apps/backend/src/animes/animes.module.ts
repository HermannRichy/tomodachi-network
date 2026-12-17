import { Global, Module } from '@nestjs/common';
import { AniListProvider, AnimeProvider } from './anime.provider.js';
import { AnimesController } from './animes.controller.js';
import { AnimesService } from './animes.service.js';

@Global()
@Module({
  controllers: [AnimesController],
  providers: [AnimesService, { provide: AnimeProvider, useClass: AniListProvider }],
  exports: [AnimesService, AnimeProvider],
})
export class AnimesModule {}
