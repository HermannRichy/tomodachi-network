import { z } from 'zod';

/** Réactions thématiques à la place du simple like. */
export const ReactionKind = z.enum(['sugoi', 'kawaii', 'nani', 'bof']);
export type ReactionKind = z.infer<typeof ReactionKind>;

/** Un spoiler est toujours lié à un anime et à un épisode. `text` est la partie masquée. */
export const Spoiler = z.object({
  animeId: z.string().min(1),
  episode: z.number().int().min(1).max(5000),
  text: z.string().max(500).optional(),
});
export type Spoiler = z.infer<typeof Spoiler>;

export const CreatePostInput = z.object({
  text: z.string().trim().min(1).max(500),
  mediaIds: z.array(z.string()).max(4).default([]),
  animeIds: z.array(z.string()).max(3).default([]),
  /** Hashtags en plus de ceux écrits dans le texte (ils sont extraits automatiquement). */
  hashtags: z.array(z.string().max(40)).max(10).default([]),
  spoiler: Spoiler.nullable().default(null),
  visibility: z.enum(['public', 'nakama', 'guild']).default('public'),
  /** Plusieurs images : grille classique ou planche de manga. */
  layout: z.enum(['grid', 'manga']).default('grid'),
  /** Publication versus : deux camps et une durée de vote. */
  versus: z
    .object({
      left: z.object({ label: z.string().trim().min(1).max(40), sub: z.string().trim().max(60).optional(), mediaId: z.string().optional() }),
      right: z.object({ label: z.string().trim().min(1).max(40), sub: z.string().trim().max(60).optional(), mediaId: z.string().optional() }),
      hours: z.number().int().min(1).max(168).default(48),
    })
    .nullable()
    .default(null),
});
export type CreatePostInput = z.infer<typeof CreatePostInput>;

export const Post = z.object({
  id: z.string(),
  authorId: z.string(),
  text: z.string(),
  mediaUrls: z.array(z.url()),
  animeIds: z.array(z.string()),
  hashtags: z.array(z.string()),
  spoiler: Spoiler.nullable(),
  visibility: z.enum(['public', 'nakama', 'guild']),
  reactionCounts: z.record(ReactionKind, z.number().int().min(0)),
  commentCount: z.number().int().min(0),
  repostCount: z.number().int().min(0),
  createdAt: z.iso.datetime(),
});
export type Post = z.infer<typeof Post>;
