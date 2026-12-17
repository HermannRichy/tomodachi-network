import { z } from 'zod';
import { PlayerClass, Username } from './user.js';
import { ReactionKind } from './post.js';
import { GuildRole } from './guild.js';

// Corps des requêtes de l'API, partagés par l'API (validation) et les clients (formulaires).

export const Cursor = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type Cursor = z.infer<typeof Cursor>;

/** Une page de résultats et le marque-page de la suivante (null s'il n'y en a plus). */
export type Page<T> = { items: T[]; nextCursor: string | null };

// Membres

export const UpdateMeInput = z
  .object({
    username: Username,
    displayName: z.string().trim().min(1).max(40),
    bio: z.string().trim().max(160).nullable(),
    city: z.string().trim().max(60).nullable(),
    playerClass: PlayerClass,
    isPrivate: z.boolean(),
    hideSpoilers: z.boolean(),
    pushEnabled: z.boolean(),
    avatarMediaId: z.string().nullable(),
    bannerMediaId: z.string().nullable(),
  })
  .partial();
export type UpdateMeInput = z.infer<typeof UpdateMeInput>;

export const OnboardingInput = z.object({
  /** Obligatoire pour un compte créé avec Google ou Discord, qui n'a pas encore de pseudo. */
  username: Username.optional(),
  playerClass: PlayerClass,
  animeIds: z.array(z.string().min(1)).min(1).max(20),
  followUserIds: z.array(z.string()).max(20).default([]),
});
export type OnboardingInput = z.infer<typeof OnboardingInput>;

export const FavoriteAnimesInput = z.object({ animeIds: z.array(z.string().min(1)).max(20) });
export type FavoriteAnimesInput = z.infer<typeof FavoriteAnimesInput>;

// Publications

export const FeedFilter = z.enum(['pour-toi', 'nakama', 'guilds']);
export type FeedFilter = z.infer<typeof FeedFilter>;

export const FeedQuery = Cursor.extend({ filter: FeedFilter.default('pour-toi') });
export type FeedQuery = z.infer<typeof FeedQuery>;

export const CreateCommentInput = z.object({
  text: z.string().trim().min(1).max(500),
  parentId: z.string().optional(),
});
export type CreateCommentInput = z.infer<typeof CreateCommentInput>;

export const CommentsQuery = Cursor.extend({ sort: z.enum(['populaires', 'recents']).default('populaires') });
export type CommentsQuery = z.infer<typeof CommentsQuery>;

export const ReactInput = z.object({ kind: ReactionKind });
export type ReactInput = z.infer<typeof ReactInput>;

// Médias

export const MediaKind = z.enum(['avatar', 'banner', 'post']);
export const ImageType = z.enum(['image/jpeg', 'image/png', 'image/webp']);
export const PresignInput = z.object({
  kind: MediaKind,
  contentType: ImageType,
  /** Taille en octets, 5 Mo au maximum. */
  size: z.number().int().min(1).max(5 * 1024 * 1024),
});
export type PresignInput = z.infer<typeof PresignInput>;

// Animes

export const WatchStatus = z.enum(['watching', 'completed', 'planned', 'dropped']);
export type WatchStatus = z.infer<typeof WatchStatus>;

export const WatchlistUpdateInput = z
  .object({
    status: WatchStatus,
    episode: z.number().int().min(0).max(5000),
    /** Sceaux du grimoire (Pépite, Poignant, Fou rire, Chill). */
    seals: z.array(z.enum(['pepite', 'poignant', 'fou_rire', 'chill'])).max(4),
    note: z.string().trim().max(280).nullable(),
  })
  .partial();
export type WatchlistUpdateInput = z.infer<typeof WatchlistUpdateInput>;

export const AnimeSearchQuery = z.object({
  q: z.string().trim().min(1).max(100),
  page: z.coerce.number().int().min(1).max(20).default(1),
});

// Guilds

export const CreateGuildBody = z.object({
  name: z.string().trim().min(3).max(32),
  description: z.string().trim().max(280).nullable().default(null),
  genre: z.string().trim().max(40).nullable().default(null),
  emblemColor: z.string().regex(/^#[0-9a-f]{6}$/i).default('#c2416a'),
  isOpen: z.boolean().default(true),
});
export type CreateGuildBody = z.infer<typeof CreateGuildBody>;

export const UpdateGuildBody = CreateGuildBody.omit({ name: true }).partial();
export type UpdateGuildBody = z.infer<typeof UpdateGuildBody>;

export const SetGuildRoleInput = z.object({ role: GuildRole });

// Messagerie

export const OpenDirectInput = z.object({ userId: z.string().min(1) });
export const KamiMood = z.enum(['base', 'joie', 'clin', 'question', 'surpris', 'agace', 'dodo']);
export const SendMessageInput = z
  .object({
    text: z.string().trim().max(2000).default(''),
    sharedPostId: z.string().optional(),
    /** Sticker Kami-sama (humeur) à la place du texte. */
    sticker: KamiMood.optional(),
  })
  .refine((m) => m.text.length > 0 || m.sticker, { message: 'Écris un message ou choisis un sticker.', path: ['text'] });
export type SendMessageInput = z.infer<typeof SendMessageInput>;

// Notifications

export const NotificationsQuery = Cursor.extend({ filter: z.enum(['tout', 'mentions', 'guild']).default('tout') });
export const MarkReadInput = z.object({ ids: z.array(z.string()).max(200).optional() });

// Direct (routes HTTP utilisées avec Ably en serverless)

export const TypingInput = z.object({ conversationId: z.string().min(1).max(64) });
export type TypingInput = z.infer<typeof TypingInput>;
export const PresenceQueryInput = z.object({ userIds: z.array(z.string().min(1).max(64)).max(100) });
export type PresenceQueryInput = z.infer<typeof PresenceQueryInput>;
export const PushTokenInput = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('expo'), token: z.string().min(10).max(300) }),
  z.object({
    kind: z.literal('web'),
    subscription: z.object({
      endpoint: z.url(),
      keys: z.object({ p256dh: z.string(), auth: z.string() }),
    }),
  }),
]);
export type PushTokenInput = z.infer<typeof PushTokenInput>;

// Modération

export const ReportTarget = z.enum(['post', 'comment', 'user', 'message']);
export const ReportReason = z.enum(['spoiler', 'spam', 'harcelement', 'choquant', 'faux', 'autre']);
export const CreateReportInput = z.object({
  targetType: ReportTarget,
  targetId: z.string().min(1),
  reason: ReportReason,
  details: z.string().trim().max(500).optional(),
});
export type CreateReportInput = z.infer<typeof CreateReportInput>;

export const ResolveReportInput = z.object({
  action: z.enum(['dismiss', 'hide', 'remove', 'warn', 'suspend']),
  reason: z.string().trim().min(3).max(500),
  days: z.number().int().min(1).max(365).default(7),
});
export type ResolveReportInput = z.infer<typeof ResolveReportInput>;

export const SuspendInput = z.object({ reason: z.string().trim().min(3).max(500), days: z.number().int().min(1).max(3650) });
export const WarnInput = z.object({ reason: z.string().trim().min(3).max(500) });
export const SetRoleInput = z.object({ role: z.enum(['user', 'moderator', 'admin']) });

// Parrainage

export const MentorshipRequestInput = z.object({ kohaiId: z.string().min(1) });

// V1.1 : versus, réactions horodatées, watch parties, spoilers

export const VersusVoteInput = z.object({ side: z.enum(['left', 'right']) });
export type VersusVoteInput = z.infer<typeof VersusVoteInput>;

export const EpisodeMomentInput = z.object({
  atSeconds: z.number().int().min(0).max(4 * 3600),
  kind: ReactionKind.default('sugoi'),
});
export type EpisodeMomentInput = z.infer<typeof EpisodeMomentInput>;

export const CreateWatchPartyInput = z.object({
  animeId: z.string().min(1),
  episode: z.number().int().min(1).max(5000),
  startsAt: z.iso.datetime(),
  title: z.string().trim().max(80).optional(),
  /** Réservée à ma guild. */
  guild: z.boolean().default(false),
});
export type CreateWatchPartyInput = z.infer<typeof CreateWatchPartyInput>;

export const WatchPartyStateInput = z.object({
  action: z.enum(['start', 'pause', 'resume', 'seek', 'end']),
  position: z.number().int().min(0).max(4 * 3600).optional(),
});
export type WatchPartyStateInput = z.infer<typeof WatchPartyStateInput>;

export const DanmakuInput = z.object({ text: z.string().trim().min(1).max(80), atSeconds: z.number().int().min(0).max(4 * 3600) });
export type DanmakuInput = z.infer<typeof DanmakuInput>;

export const SpoilerCheckInput = z.object({ text: z.string().max(2000) });
