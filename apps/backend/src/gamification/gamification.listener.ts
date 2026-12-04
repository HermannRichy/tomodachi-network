import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  Events,
  type CommentCreatedEvent,
  type EpisodeWatchedEvent,
  type FollowCreatedEvent,
  type PostCreatedEvent,
  type ReactionAddedEvent,
  type UserEvent,
} from '../common/events.js';
import { ExpService } from './exp.service.js';
import { SeasonService } from './season.service.js';

/** Écoute ce qui se passe dans l'app et distribue EXP et progression des défis. */
@Injectable()
export class GamificationListener {
  private readonly logger = new Logger(GamificationListener.name);

  constructor(
    private readonly exp: ExpService,
    private readonly season: SeasonService,
  ) {}

  private async safe(fn: () => Promise<unknown>) {
    try {
      await fn();
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  @OnEvent(Events.PostCreated, { async: true, promisify: true })
  onPost(e: PostCreatedEvent) {
    return this.safe(async () => {
      await this.exp.award(e.authorId, 'post_created');
      await this.season.track(e.authorId, 'post_created');
      if (e.isReview) await this.season.track(e.authorId, 'review_published');
    });
  }

  @OnEvent(Events.CommentCreated, { async: true, promisify: true })
  onComment(e: CommentCreatedEvent) {
    return this.safe(async () => {
      await this.exp.award(e.authorId, 'comment_created');
      await this.season.track(e.authorId, 'comment_created');
    });
  }

  @OnEvent(Events.ReactionAdded, { async: true, promisify: true })
  onReaction(e: ReactionAddedEvent) {
    if (e.userId === e.postAuthorId) return;
    return this.safe(() => this.exp.award(e.postAuthorId, 'reaction_received'));
  }

  @OnEvent(Events.FollowCreated, { async: true, promisify: true })
  onFollow(e: FollowCreatedEvent) {
    if (e.pending) return;
    return this.safe(() => this.exp.award(e.followingId, 'follow_received'));
  }

  @OnEvent(Events.EpisodeWatched, { async: true, promisify: true })
  onEpisode(e: EpisodeWatchedEvent) {
    return this.safe(async () => {
      await this.exp.award(e.userId, 'episode_watched', { times: e.count });
      await this.season.track(e.userId, 'episode_watched', e.count);
    });
  }

  @OnEvent(Events.UserOnboarded, { async: true, promisify: true })
  onOnboarded(e: UserEvent) {
    return this.safe(() => this.exp.award(e.userId, 'onboarding'));
  }

  @OnEvent('user.email-verified', { async: true, promisify: true })
  onVerified(e: UserEvent) {
    return this.safe(() => this.exp.award(e.userId, 'email_verified'));
  }

  @OnEvent(Events.GuildJoined, { async: true, promisify: true })
  onGuild(e: UserEvent) {
    return this.safe(() => this.exp.award(e.userId, 'guild_joined'));
  }

  @OnEvent(Events.KohaiSponsored, { async: true, promisify: true })
  onKohai(e: UserEvent) {
    return this.safe(async () => {
      await this.exp.award(e.userId, 'kohai_sponsored');
      await this.season.track(e.userId, 'kohai_sponsored');
    });
  }
}
