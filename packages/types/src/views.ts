// Formes des réponses de l'API, partagées par le web, le mobile et les données de démo.
import type { ReactionKind } from './post.js';
import type { Page } from './api.js';
import type { GrimoireCover, WatchSeal } from './grimoire.js';
export type { Page };

export type PlayerClassId = 'stratege' | 'mage' | 'guerrier' | 'barde';
export type GuildRoleId = 'membre' | 'veteran' | 'officier' | 'chef';
export type KamiMoodId = 'base' | 'joie' | 'clin' | 'question' | 'surpris' | 'agace' | 'dodo';
export type Rarity = 'recrue' | 'commune' | 'rare' | 'epique' | 'legendaire';

export interface GuildChip {
  id: string;
  slug: string;
  name: string;
  emblemColor: string;
  role?: GuildRoleId;
}

export interface UserCard {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  playerClass: PlayerClassId;
  level: number;
  exp: number;
  powerLevel: number;
  isPrivate: boolean;
  bio: string | null;
  isStaff: boolean;
  guild: GuildChip | null;
  online?: boolean;
}

export interface LevelProgress {
  level: number;
  exp: number;
  current: number;
  needed: number;
  nextLevelAt: number;
}

/** La carte de joueur holographique : sa rareté suit le niveau. */
export interface PlayerCard {
  rarity: Rarity;
  number: string;
}

export interface Relation {
  isMe: boolean;
  following: 'none' | 'pending' | 'accepted';
  followsYou: boolean;
  blocked: boolean;
  blockedYou: boolean;
}

export interface AnimeView {
  id: string;
  title: string;
  titleNative: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  episodes: number | null;
  year: number | null;
  genres: string[];
  averageScore: number | null;
  status: string | null;
  nextEpisodeAt: string | null;
}

export interface BadgeView {
  slug: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: string | null;
}

export interface MeView extends UserCard {
  email: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  role: string;
  providers: string[];
  city: string | null;
  bannerUrl: string | null;
  coins: number;
  hideSpoilers: boolean;
  pushEnabled: boolean;
  onboarded: boolean;
  needsUsername: boolean;
  levelProgress: LevelProgress;
  stats: { posts: number; followers: number; following: number; kohai: number };
  favorites: AnimeView[];
  senpai: UserCard | null;
  unreadNotifications: number;
  card: PlayerCard;
  /** Trèfle et magie tirés à l'inscription (null tant que le tirage n'a pas eu lieu). */
  grimoire: GrimoireCover | null;
  createdAt: string;
}

export interface ProfileView extends UserCard {
  city: string | null;
  bannerUrl: string | null;
  levelProgress: LevelProgress;
  relation: Relation;
  canSeeContent: boolean;
  online: boolean;
  stats: { posts: number; followers: number; following: number; kohai: number };
  favorites: AnimeView[];
  affinity: { score: number; common: AnimeView[] } | null;
  senpai: UserCard | null;
  card: PlayerCard;
  badges: BadgeView[];
  grimoire: GrimoireCover | null;
  createdAt: string;
}

export interface VersusSideView {
  label: string;
  sub: string | null;
  mediaUrl: string | null;
  votes: number;
}

export interface VersusView {
  left: VersusSideView;
  right: VersusSideView;
  total: number;
  myVote: 'left' | 'right' | null;
  endsAt: string;
  closed: boolean;
}

export type Reactions = Record<ReactionKind, number>;

export interface PostView {
  id: string;
  author: UserCard;
  text: string;
  visibility: 'public' | 'nakama' | 'guild';
  layout: 'grid' | 'manga';
  guild: GuildChip | null;
  media: { id: string; url: string | null }[];
  animes: AnimeView[];
  hashtags: string[];
  spoiler: { animeId: string; animeTitle: string | null; episode: number; text: string | null; hidden: boolean; seen: number } | null;
  versus: VersusView | null;
  reactions: Reactions;
  myReactions: ReactionKind[];
  /** Quelques nakama qui ont réagi, pour « Ren, Sora et 212 autres ». */
  reactedBy: string[];
  commentCount: number;
  hidden: boolean;
  isMine: boolean;
  createdAt: string;
}

export interface CommentView {
  id: string;
  postId: string;
  parentId: string | null;
  author: UserCard;
  text: string | null;
  deleted: boolean;
  hidden: boolean;
  sugoiCount: number;
  likedByMe: boolean;
  isMine: boolean;
  createdAt: string;
  replyCount?: number;
  replies?: CommentView[];
}

export interface MessageView {
  id: string;
  conversationId: string;
  sender: UserCard;
  kind: 'text' | 'sticker';
  text: string | null;
  sticker: KamiMoodId | null;
  sharedPostId: string | null;
  removed: boolean;
  isMine: boolean;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  type: 'direct' | 'guild';
  guild: (GuildChip & { memberCount: number }) | null;
  user: (UserCard & { online: boolean }) | null;
  lastMessage: MessageView | null;
  unread: number;
  typing?: string | null;
  lastMessageAt: string | null;
}

export type NotificationTypeId =
  | 'reaction' | 'comment' | 'reply' | 'follow' | 'follow_request' | 'follow_accepted' | 'message' | 'level_up'
  | 'challenge_completed' | 'guild_join' | 'guild_request' | 'mentorship_request' | 'mentorship_accepted'
  | 'warning' | 'suspension' | 'report_resolved' | 'badge_earned' | 'watch_party' | 'system';

export interface NotificationView {
  id: string;
  type: NotificationTypeId;
  actor: UserCard | null;
  data: Record<string, unknown>;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface GuildDetail {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  genre: string | null;
  emblemColor: string;
  bannerUrl?: string | null;
  isOpen: boolean;
  memberCount: number;
  seasonPoints: number;
  rank: number | null;
  totalGuilds?: number;
  online?: number | null;
  leaders?: (UserCard & { role: GuildRoleId })[];
  me?: { role: GuildRoleId; seasonPoints: number } | null;
  requested?: boolean;
  conversationId?: string | null;
  createdAt: string;
}

export interface GuildMemberView extends UserCard {
  role: GuildRoleId;
  seasonPoints: number;
  joinedAt: string;
}

export interface ChallengeView {
  id: string;
  label: string;
  icon: string;
  metric: string;
  target: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  reward: { exp: number; coins: number; label: string | null };
}

export interface SeasonView {
  id: string;
  slug: string;
  name: string;
  hashtag: string | null;
  startsAt: string;
  endsAt: string;
  daysLeft: number;
  elapsed: number;
  finalReward: string | null;
  challenges: ChallengeView[];
  completed: number;
  guild: { id: string; name: string; slug: string; rank: number | null; seasonPoints: number; myPoints: number; totalGuilds: number } | null;
}

export interface WatchlistItem {
  anime: AnimeView;
  status: 'watching' | 'completed' | 'planned' | 'dropped';
  episode: number;
  progress: number | null;
  seals: WatchSeal[];
  note: string | null;
  finishedAt: string | null;
  /** Première saison connue de la même série : les saisons d'une série partagent cet identifiant. */
  franchiseId: string;
  /** Saison précédente, si elle est connue. */
  prequelId: string | null;
  updatedAt: string;
}

export interface AnimeDetail extends AnimeView {
  description: string | null;
  stats: { fans: number; watching: number };
  me: { favorite: boolean; watchlist: { status: WatchlistItem['status']; episode: number } | null } | null;
}

/** Carte de chaleur : réactions horodatées d'un épisode, regroupées en tranches. */
export interface EpisodeHeat {
  animeId: string;
  episode: number;
  duration: number;
  buckets: number[];
  peakAt: number | null;
  total: number;
}

export interface TrendView {
  rank: number;
  tag: string;
  display: string;
  count: number;
}

export interface OmikujiView {
  day: string;
  fortune: 'daikichi' | 'kichi' | 'chukichi' | 'shokichi' | 'suekichi';
  kanji: string;
  title: string;
  message: string;
  anime: AnimeView | null;
  exp: number;
  claimed: boolean;
  streak: number;
}

export interface RadarEntry {
  user: UserCard;
  affinity: number;
  common: number;
  topAnime: string | null;
}

export interface WatchPartyView {
  id: string;
  title: string | null;
  anime: AnimeView;
  episode: number;
  host: UserCard;
  guild: GuildChip | null;
  startsAt: string;
  status: 'scheduled' | 'live' | 'paused' | 'ended';
  /** Position actuelle du minuteur commun (secondes), calculée par l'API. */
  position: number;
  startedAt: string | null;
  members: number;
  joined: boolean;
  isHost: boolean;
}

export interface DanmakuView {
  id: string;
  user: UserCard;
  text: string;
  atSeconds: number;
  createdAt: string;
}

export interface MentorshipView {
  canBeSenpai: boolean;
  slotsLeft: number;
  senpai: UserCard | null;
  kohai: (UserCard & { since: string })[];
  requestsIn: UserCard[];
  requestsOut: UserCard[];
}
