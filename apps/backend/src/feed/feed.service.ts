import { Injectable, NotFoundException } from '@nestjs/common';
import type { FeedFilter } from '@tomodachi/types';
import { cursorArgs, toPage } from '../common/pagination.js';
import { normalizeTag } from '../common/text.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PostMapper, postInclude } from '../posts/post.mapper.js';
import { ViewerService } from '../posts/viewer.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

/**
 * Le fil d'actualité, chronologique pour la V1.
 * « Pour toi » : mes nakama, ma guild, les publications publiques sur mes animes favoris, puis tout le public.
 * La première page est gardée 30 s en cache par membre.
 */
@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly viewer: ViewerService,
    private readonly mapper: PostMapper,
  ) {}

  private async page(where: Prisma.PostWhereInput, viewerId: string, cursor: string | undefined, limit: number) {
    const rows = await this.prisma.post.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: postInclude,
      ...cursorArgs(cursor, limit),
    });
    const page = toPage(rows, limit, (r) => r);
    return { items: await this.mapper.map(page.items, viewerId), nextCursor: page.nextCursor };
  }

  async feed(userId: string, filter: FeedFilter, cursor: string | undefined, limit: number) {
    const v = await this.viewer.context(userId);
    const base = this.viewer.where(v);
    let scope: Prisma.PostWhereInput = {};
    if (filter === 'nakama') scope = { authorId: { in: [userId, ...v.following] } };
    if (filter === 'guilds') {
      if (!v.guildId) return { items: [], nextCursor: null };
      scope = { guildId: v.guildId };
    }
    const where = { AND: [base, scope] };
    if (filter === 'pour-toi' && !cursor && limit === 20) {
      // Le cache garde les ids (pas le contenu), pour que les réactions restent à jour.
      const ids = await this.redis.cached(`feed:${userId}`, 30, async () => {
        const rows = await this.prisma.post.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { id: true }, take: limit + 1 });
        return rows.map((r) => r.id);
      });
      const rows = await this.prisma.post.findMany({ where: { AND: [where, { id: { in: ids } }] }, include: postInclude });
      rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      const page = toPage(rows, limit, (r) => r);
      return { items: await this.mapper.map(page.items, userId), nextCursor: ids.length > limit ? page.nextCursor : null };
    }
    return this.page(where, userId, cursor, limit);
  }

  async byHashtag(tag: string, userId: string, cursor: string | undefined, limit: number) {
    const hashtag = await this.prisma.hashtag.findUnique({ where: { tag: normalizeTag(tag) } });
    if (!hashtag) return { hashtag: { tag: normalizeTag(tag), display: tag, count: 0 }, items: [], nextCursor: null };
    const v = await this.viewer.context(userId);
    const [result, count] = await Promise.all([
      this.page({ AND: [this.viewer.where(v), { hashtags: { some: { hashtagId: hashtag.id } } }] }, userId, cursor, limit),
      this.prisma.postHashtag.count({ where: { hashtagId: hashtag.id } }),
    ]);
    return { hashtag: { tag: hashtag.tag, display: hashtag.display, count }, ...result };
  }

  async byAnime(animeId: string, userId: string, cursor: string | undefined, limit: number) {
    const exists = await this.prisma.anime.count({ where: { id: animeId } });
    if (!exists) throw new NotFoundException('Cet anime est introuvable.');
    const v = await this.viewer.context(userId);
    return this.page({ AND: [this.viewer.where(v), { animes: { some: { animeId } } }] }, userId, cursor, limit);
  }

  /** Tendances : hashtags les plus utilisés sur 7 jours (cache 10 min). */
  trends() {
    return this.redis.cached('trends', 600, async () => {
      const since = new Date(Date.now() - 7 * 86_400_000);
      const groups = await this.prisma.postHashtag.groupBy({
        by: ['hashtagId'],
        where: { createdAt: { gte: since }, post: { deletedAt: null, hiddenAt: null, visibility: 'public' } },
        _count: { hashtagId: true },
        orderBy: { _count: { hashtagId: 'desc' } },
        take: 10,
      });
      const tags = await this.prisma.hashtag.findMany({ where: { id: { in: groups.map((g) => g.hashtagId) } } });
      return groups.map((g, i) => {
        const t = tags.find((x) => x.id === g.hashtagId)!;
        return { rank: i + 1, tag: t.tag, display: t.display, count: g._count.hashtagId };
      });
    });
  }
}
