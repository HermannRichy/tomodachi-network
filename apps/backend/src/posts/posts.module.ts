import { Global, Module } from '@nestjs/common';
import { FeedService } from '../feed/feed.service.js';
import { PostMapper } from './post.mapper.js';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { ViewerService } from './viewer.js';

@Global()
@Module({
  controllers: [PostsController],
  providers: [PostsService, FeedService, PostMapper, ViewerService],
  exports: [PostsService, PostMapper, ViewerService],
})
export class PostsModule {}
