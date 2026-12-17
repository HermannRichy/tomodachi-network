import { Injectable } from '@nestjs/common';
import type { GrimoireView, ImportMatch, WatchSeal } from '@tomodachi/types';
import { AnimeProvider, type AnimeData } from '../animes/anime.provider.js';
import { fromData } from '../animes/animes.service.js';
import type { WatchStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { drawGrimoire } from './draw.js';
import { toGrimoireCover } from './mappers.js';
import { normalize, rank, splitLines } from './match.js';

const SEALS: WatchSeal[] = ['pepite', 'poignant', 'fou_rire', 'chill'];

/** Grimoire : tirage du trèfle et de la magie, « Mon année », import d'une liste d'animes. */
@Injectable()
export class GrimoireService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly provider: AnimeProvider,
  ) {}

  async view(userId: string): Promise<GrimoireView> {
    const year = new Date().getUTCFullYear();
    const since = new Date(Date.UTC(year, 0, 1));
    const [g, byStatus, episodes, completed, weeks, seals] = await Promise.all([
      this.prisma.grimoire.findUnique({ where: { userId } }),
      this.prisma.watchlistEntry.groupBy({ by: ['status'], where: { userId }, _count: { _all: true } }),
      this.prisma.watchLog.aggregate({ where: { userId, createdAt: { gte: since } }, _sum: { episodes: true } }),
      this.prisma.watchlistEntry.count({ where: { userId, status: 'completed', finishedAt: { gte: since } } }),
      this.prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(DISTINCT date_trunc('week', "createdAt")) AS n FROM "watch_log" WHERE "userId" = ${userId} AND "createdAt" >= ${since}`,
      Promise.all(SEALS.map((s) => this.prisma.watchlistEntry.count({ where: { userId, seals: { has: s } } }))),
    ]);
    const count = (s: WatchStatus) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
    return {
      grimoire: toGrimoireCover(g),
      counts: { watching: count('watching'), completed: count('completed'), planned: count('planned'), dropped: count('dropped') },
      year: {
        year,
        episodes: episodes._sum.episodes ?? 0,
        completed,
        activeWeeks: Number(weeks[0]?.n ?? 0),
        seals: Object.fromEntries(SEALS.map((s, i) => [s, seals[i]!])) as Record<WatchSeal, number>,
      },
    };
  }

  /** Tirage définitif : un second appel renvoie le même grimoire. */
  async draw(userId: string) {
    const existing = await this.prisma.grimoire.findUnique({ where: { userId } });
    if (existing) return toGrimoireCover(existing)!;
    const { leaves, magic } = drawGrimoire();
    const g = await this.prisma.grimoire.upsert({ where: { userId }, create: { userId, leaves, magic }, update: {} });
    return toGrimoireCover(g)!;
  }

  /** Import, étape 1 : chaque ligne collée est cherchée sur AniList (dix titres par requête, résultats gardés 6 h). */
  async match(userId: string, text: string): Promise<ImportMatch[]> {
    const lines = splitLines(text);
    const keys = lines.map((l) => `anime:match:${normalize(l)}`);
    const hits = keys.length ? await this.redis.client.mget(...keys) : [];
    const missing = lines.filter((_, i) => hits[i] == null);
    const fetched = missing.length ? await this.provider.searchMany(missing) : [];
    const results = new Map<string, AnimeData[]>();
    lines.forEach((l, i) => {
      if (hits[i] != null) results.set(l, JSON.parse(hits[i]!) as AnimeData[]);
    });
    missing.forEach((l, i) => results.set(l, fetched[i] ?? []));
    if (missing.length) {
      const pipe = this.redis.client.pipeline();
      missing.forEach((l, i) => pipe.set(`anime:match:${normalize(l)}`, JSON.stringify(fetched[i] ?? []), 'EX', 60 * 60 * 6));
      await pipe.exec();
    }
    // Les fiches proposées sont gardées en base : l'étape 2 n'a pas à les redemander.
    const all = [...results.values()].flat();
    if (all.length) {
      await this.prisma.anime.createMany({
        data: [...new Map(all.map((d) => [d.id, d])).values()].map(({ description: _d, altTitles: _t, ...d }) => ({ ...d, nextEpisodeAt: d.nextEpisodeAt ? new Date(d.nextEpisodeAt) : null })),
        skipDuplicates: true,
      });
    }
    const owned = new Set(
      (await this.prisma.watchlistEntry.findMany({ where: { userId, animeId: { in: all.map((a) => a.id) } }, select: { animeId: true } })).map((r) => r.animeId),
    );
    return lines.map((line) => {
      const found = results.get(line) ?? [];
      const { ranked, confidence } = rank(line, found.map((d) => ({ ...d, titles: [d.title, ...(d.altTitles ?? [])] })));
      const views = ranked.map(({ titles: _t, ...d }) => fromData(d));
      const match = views[0] ?? null;
      return { line, confidence, match, alternatives: views.slice(1, 4), owned: !!match && owned.has(match.id) };
    });
  }

  /**
   * Import, étape 2 : les animes confirmés entrent dans le grimoire.
   * Pas d'EXP ni de journal : ces épisodes n'ont pas été vus aujourd'hui. Un anime déjà présent n'est pas modifié.
   */
  async import(userId: string, items: { animeId: string; status: WatchStatus; episode?: number }[]) {
    const unique = [...new Map(items.map((i) => [i.animeId, i])).values()];
    const animes = await this.prisma.anime.findMany({ where: { id: { in: unique.map((i) => i.animeId) } } });
    const known = new Map(animes.map((a) => [a.id, a]));
    const data = unique
      .filter((i) => known.has(i.animeId))
      .map((i) => {
        const total = known.get(i.animeId)!.episodes;
        const episode = i.status === 'completed' ? (total ?? i.episode ?? 0) : Math.min(i.episode ?? 0, total ?? 5000);
        return { userId, animeId: i.animeId, status: i.status, episode };
      });
    const { count } = await this.prisma.watchlistEntry.createMany({ data, skipDuplicates: true });
    return { added: count, skipped: unique.length - count };
  }
}
