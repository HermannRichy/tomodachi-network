// Noms des événements internes (la « cloche » qui prévient les autres services).

export const Events = {
  UserCreated: 'user.created',
  UserOnboarded: 'user.onboarded',
  PostCreated: 'post.created',
  CommentCreated: 'comment.created',
  ReactionAdded: 'reaction.added',
  FollowCreated: 'follow.created',
  EpisodeWatched: 'episode.watched',
  GuildJoined: 'guild.joined',
  KohaiSponsored: 'kohai.sponsored',
  LevelUp: 'level.up',
  ChallengeClaimed: 'challenge.claimed',
  OmikujiClaimed: 'omikuji.claimed',
  WatchPartyJoined: 'watch-party.joined',
} as const;

export interface PostCreatedEvent {
  postId: string;
  authorId: string;
  isReview: boolean;
  guildId: string | null;
}
export interface CommentCreatedEvent {
  commentId: string;
  postId: string;
  authorId: string;
  postAuthorId: string;
  parentAuthorId: string | null;
}
export interface ReactionAddedEvent {
  postId: string;
  userId: string;
  postAuthorId: string;
  kind: string;
}
export interface FollowCreatedEvent {
  followerId: string;
  followingId: string;
  pending: boolean;
}
export interface EpisodeWatchedEvent {
  userId: string;
  animeId: string;
  episode: number;
  count: number;
}
export interface UserEvent {
  userId: string;
}
export interface LevelUpEvent {
  userId: string;
  level: number;
  coins: number;
}
