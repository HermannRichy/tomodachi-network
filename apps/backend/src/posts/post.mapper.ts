import { Injectable } from '@nestjs/common';
import type { Prisma, ReactionKind } from '../generated/prisma/client.js';
import { toAnime } from '../animes/animes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

export const postInclude = {
  author: { select: userCardSelect },
  media: { where: { status: 'ready' }, orderBy: { position: 'asc' }, select: { id: true, key: true } },
  animes: { include: { anime: true } },
  hashtags: { include: { hashtag: { select: { tag: true, display: true } } } },
  guild: { select: { id: true, slug: true, name: true, emblemColor: true } },
} satisfies Prisma.PostInclude;

export type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;

/** Transforme les publications en réponses d'API, selon la personne qui regarde (réactions, spoilers). */
@Injectable()
export class PostMapper {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async map(rows: PostRow[], viewerId: string | null) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const spoilerAnimes = [...new Set(rows.map((r) => r.spoilerAnimeId).filter((x): x is string => !!x))];
    const [reactions, profile, watch, spoilerTitles] = await Promise.all([
      viewerId
        ? this.prisma.reaction.findMany({ where: { userId: viewerId, postId: { in: ids } }, select: { postId: true, kind: true } })
        : [],
      viewerId ? this.prisma.profile.findUnique({ where: { userId: viewerId }, select: { hideSpoilers: true } }) : null,
      viewerId && spoilerAnimes.length
        ? this.prisma.watchlistEntry.findMany({ where: { userId: viewerId, animeId: { in: spoilerAnimes } }, select: { animeId: true, episode: true } })
        : [],
      spoilerAnimes.length ? this.prisma.anime.findMany({ where: { id: { in: spoilerAnimes } }, select: { id: true, title: true } }) : [],
    ]);
    const hide = profile?.hideSpoilers ?? true;

    return rows.map((p) => {
      const mine = reactions.filter((r) => r.postId === p.id).map((r) => r.kind as ReactionKind);
      let spoiler = null as null | { animeId: string; animeTitle: string | null; episode: number; text: string | null; hidden: boolean };
      if (p.spoilerAnimeId && p.spoilerEpisode) {
        const seen = watch.find((w) => w.animeId === p.spoilerAnimeId)?.episode ?? 0;
        const hidden = p.authorId !== viewerId && hide && seen < p.spoilerEpisode;
        spoiler = {
          animeId: p.spoilerAnimeId,
          animeTitle: spoilerTitles.find((a) => a.id === p.spoilerAnimeId)?.title ?? null,
          episode: p.spoilerEpisode,
          text: hidden ? null : p.spoilerText,
          hidden,
        };
      }
      return {
        id: p.id,
        author: toUserCard(p.author, this.storage),
        text: p.text,
        visibility: p.visibility,
        guild: p.guild,
        media: p.media.map((m) => ({ id: m.id, url: this.storage.url(m.key) })),
        animes: p.animes.map((a) => toAnime(a.anime)),
        hashtags: p.hashtags.map((h) => h.hashtag.display),
        spoiler,
        reactions: { sugoi: p.sugoiCount, kawaii: p.kawaiiCount, nani: p.naniCount },
        myReactions: mine,
        commentCount: p.commentCount,
        hidden: p.hiddenAt !== null,
        isMine: p.authorId === viewerId,
        createdAt: p.createdAt.toISOString(),
      };
    });
  }

  async one(row: PostRow, viewerId: string | null) {
    const [item] = await this.map([row], viewerId);
    return item!;
  }
}

export type PostView = Awaited<ReturnType<PostMapper['one']>>;
