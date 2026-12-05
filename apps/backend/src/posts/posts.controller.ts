import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Session } from '@thallesp/nestjs-better-auth';
import { CommentsQuery, CreateCommentInput, CreatePostInput, Cursor, FeedQuery, ReactInput, SpoilerCheckInput, VersusVoteInput } from '@tomodachi/types';
import { detectSpoilerEpisode } from '../common/text.js';
import { z } from 'zod';
import { isStaff, type AppSession } from '../common/session.js';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../common/zod.js';
import { FeedService } from '../feed/feed.service.js';
import { PostsService } from './posts.service.js';

@ApiTags('Publications')
@Controller()
export class PostsController {
  constructor(
    private readonly posts: PostsService,
    private readonly feed: FeedService,
  ) {}

  @Get('feed')
  @ApiZodQuery(FeedQuery)
  getFeed(@Session() s: AppSession, @Query(new ZodPipe(FeedQuery)) q: z.infer<typeof FeedQuery>) {
    return this.feed.feed(s.user.id, q.filter, q.cursor, q.limit);
  }

  @Get('trends')
  trends() {
    return this.feed.trends();
  }

  @Get('hashtags/:tag/posts')
  @ApiZodQuery(Cursor)
  hashtag(@Session() s: AppSession, @Param('tag') tag: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.feed.byHashtag(tag, s.user.id, q.cursor, q.limit);
  }

  @Get('animes/:id/posts')
  @ApiZodQuery(Cursor)
  anime(@Session() s: AppSession, @Param('id') id: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.feed.byAnime(id, s.user.id, q.cursor, q.limit);
  }

  @Get('users/:username/posts')
  @ApiZodQuery(Cursor)
  byUser(@Session() s: AppSession, @Param('username') username: string, @Query(new ZodPipe(Cursor)) q: z.infer<typeof Cursor>) {
    return this.posts.byUser(username, s.user.id, isStaff(s), q.cursor, q.limit);
  }

  @Post('posts')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(CreatePostInput)
  create(@Session() s: AppSession, @Body(new ZodPipe(CreatePostInput)) body: z.infer<typeof CreatePostInput>) {
    return this.posts.create(s.user.id, body);
  }

  @Get('posts/:id')
  get(@Session() s: AppSession, @Param('id') id: string) {
    return this.posts.get(id, s.user.id, isStaff(s));
  }

  @Delete('posts/:id')
  remove(@Session() s: AppSession, @Param('id') id: string) {
    return this.posts.remove(id, s.user.id, isStaff(s));
  }

  @Post('posts/:id/reactions')
  @HttpCode(200)
  @ApiZodBody(ReactInput)
  react(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(ReactInput)) body: z.infer<typeof ReactInput>) {
    return this.posts.react(id, s.user.id, body.kind);
  }

  @Post('posts/:id/vote')
  @HttpCode(200)
  @ApiZodBody(VersusVoteInput)
  vote(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(VersusVoteInput)) body: z.infer<typeof VersusVoteInput>) {
    return this.posts.vote(id, s.user.id, body.side);
  }

  /** Repère un spoiler pendant la rédaction (« épisode 12 », « ep 12 », « S2E5 »…). */
  @Post('posts/spoiler-check')
  @HttpCode(200)
  @ApiZodBody(SpoilerCheckInput)
  spoilerCheck(@Body(new ZodPipe(SpoilerCheckInput)) body: z.infer<typeof SpoilerCheckInput>) {
    return { episode: detectSpoilerEpisode(body.text) };
  }

  @Get('posts/:id/comments')
  @ApiZodQuery(CommentsQuery)
  comments(@Session() s: AppSession, @Param('id') id: string, @Query(new ZodPipe(CommentsQuery)) q: z.infer<typeof CommentsQuery>) {
    return this.posts.comments(id, s.user.id, isStaff(s), q.sort, q.cursor, q.limit);
  }

  @Post('posts/:id/comments')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiZodBody(CreateCommentInput)
  comment(@Session() s: AppSession, @Param('id') id: string, @Body(new ZodPipe(CreateCommentInput)) body: z.infer<typeof CreateCommentInput>) {
    return this.posts.comment(id, s.user.id, body);
  }

  @Delete('comments/:id')
  removeComment(@Session() s: AppSession, @Param('id') id: string) {
    return this.posts.removeComment(id, s.user.id, isStaff(s));
  }

  @Post('comments/:id/like')
  @HttpCode(200)
  like(@Session() s: AppSession, @Param('id') id: string) {
    return this.posts.likeComment(id, s.user.id);
  }
}
