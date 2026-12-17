import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events, type EpisodeWatchedEvent } from '../common/events.js';
import type { Anime, WatchSeal, WatchStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { AnimeProvider, type AnimeData } from './anime.provider.js';

const STALE_MS = 1000 * 60 * 60 * 24;

export function toAnime(a: Anime) {
  return {
    id: a.id,
    title: a.title,
    titleNative: a.titleNative,
    coverUrl: a.coverUrl,
    bannerUrl: a.bannerUrl,
    episodes: a.episodes,
    year: a.year,
    genres: a.genres,
    averageScore: a.averageScore,
    status: a.status,
    nextEpisodeAt: a.nextEpisodeAt?.toISOString() ?? null,
  };
}

/** Fiche AniList → vue de l'API (sans les champs internes). */
export function fromData({ description: _d, altTitles: _t, prequelId: _p, ...r }: AnimeData) {
  return { ...r, nextEpisodeAt: r.nextEpisodeAt ? new Date(r.nextEpisodeAt).toISOString() : null };
}

/** Catalogue d'animes (copie locale des fiches AniList) et liste de visionnage. */
@Injectable()
export class AnimesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly provider: AnimeProvider,
    private readonly events: EventEmitter2,
  ) {}

  private save(d: AnimeData) {
    const { description: _d, altTitles: _t, ...data } = d;
    return this.prisma.anime.upsert({
      where: { id: d.id },
      create: { ...data, fetchedAt: new Date() },
      update: { ...data, fetchedAt: new Date() },
    });
  }

  /** S'assure que ces animes existent en base (les récupère sur AniList sinon). */
  async ensure(ids: string[]): Promise<Anime[]> {
    const unique = [...new Set(ids)];
    if (!unique.length) return [];
    const found = await this.prisma.anime.findMany({ where: { id: { in: unique } } });
    const missing = unique.filter((id) => !found.some((a) => a.id === id));
    for (const id of missing) {
      const data = await this.provider.get(id);
      if (!data) throw new BadRequestException(`Anime inconnu : ${id}`);
      found.push(await this.save(data));
    }
    return found;
  }

  async search(q: string, page: number) {
    const results = await this.redis.cached(`anime:search:${q.toLowerCase()}:${page}`, 60 * 60 * 6, () =>
      this.provider.search(q, page),
    );
    const local = await this.prisma.anime.findMany({
      where: { title: { contains: q, mode: 'insensitive' }, id: { notIn: results.map((r) => r.id) } },
      take: 5,
    });
    return [...local.map(toAnime), ...results.map(fromData)];
  }

  async trending() {
    const list = await this.redis.cached('anime:trending', 60 * 60, async () => {
      try {
        return await this.provider.trending();
      } catch {
        return [];
      }
    });
    if (list.length) return list.map(fromData);
    const local = await this.prisma.anime.findMany({ orderBy: { favorites: { _count: 'desc' } }, take: 20 });
    return local.map(toAnime);
  }

  async detail(id: string, viewerId: string | null) {
    let anime = await this.prisma.anime.findUnique({ where: { id } });
    let description: string | null = null;
    if (!anime || Date.now() - anime.fetchedAt.getTime() > STALE_MS) {
      const data = await this.redis
        .cached(`anime:get:${id}`, 60 * 60 * 6, () => this.provider.get(id))
        .catch(() => null);
      if (data) {
        anime = await this.save({ ...data, nextEpisodeAt: data.nextEpisodeAt ? new Date(data.nextEpisodeAt) : null });
        description = data.description ?? null;
      }
    }
    if (!anime) throw new NotFoundException('Cet anime est introuvable.');
    const [fans, watching, entry, favorite] = await Promise.all([
      this.prisma.favoriteAnime.count({ where: { animeId: id } }),
      this.prisma.watchlistEntry.count({ where: { animeId: id, status: 'watching' } }),
      viewerId ? this.prisma.watchlistEntry.findUnique({ where: { userId_animeId: { userId: viewerId, animeId: id } } }) : null,
      viewerId ? this.prisma.favoriteAnime.count({ where: { userId: viewerId, animeId: id } }) : 0,
    ]);
    return {
      ...toAnime(anime),
      description,
      stats: { fans, watching },
      me: viewerId
        ? { favorite: favorite > 0, watchlist: entry ? { status: entry.status, episode: entry.episode } : null }
        : null,
    };
  }

  async watchlist(userId: string, status?: WatchStatus) {
    const rows = await this.prisma.watchlistEntry.findMany({
      where: { userId, ...(status ? { status } : {}) },
      include: { anime: true },
      orderBy: { updatedAt: 'desc' },
    });
    const franchise = await this.franchises(rows.map((r) => r.anime));
    return rows.map((r) => ({
      anime: toAnime(r.anime),
      status: r.status,
      episode: r.episode,
      progress: r.anime.episodes ? Math.min(1, r.episode / r.anime.episodes) : null,
      seals: r.seals,
      note: r.note,
      finishedAt: r.finishedAt?.toISOString() ?? null,
      franchiseId: franchise(r.anime.id),
      prequelId: r.anime.prequelId,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  /**
   * Regroupe les saisons d'une série : on remonte les relations « saison précédente » (jusqu'à 12)
   * avec les fiches connues. La série prend l'identifiant de la plus ancienne saison atteinte.
   */
  async franchises(animes: Pick<Anime, 'id' | 'prequelId'>[]) {
    const prequel = new Map<string, string | null>(animes.map((a) => [a.id, a.prequelId]));
    let frontier = [...new Set(animes.map((a) => a.prequelId).filter((id): id is string => !!id && !prequel.has(id)))];
    for (let i = 0; i < 6 && frontier.length; i++) {
      const found = await this.prisma.anime.findMany({ where: { id: { in: frontier } }, select: { id: true, prequelId: true } });
      for (const a of found) prequel.set(a.id, a.prequelId);
      frontier = [...new Set(found.map((a) => a.prequelId).filter((id): id is string => !!id && !prequel.has(id)))];
    }
    return (id: string) => {
      let cur = id;
      for (let i = 0; i < 12; i++) {
        const p = prequel.get(cur);
        if (!p || p === id) break;
        cur = p;
      }
      return cur;
    };
  }

  async updateWatchlist(userId: string, animeId: string, input: { status?: WatchStatus; episode?: number; seals?: WatchSeal[]; note?: string | null }) {
    const [anime] = await this.ensure([animeId]);
    const before = await this.prisma.watchlistEntry.findUnique({ where: { userId_animeId: { userId, animeId } } });
    let episode = input.episode ?? before?.episode ?? 0;
    if (anime!.episodes) episode = Math.min(episode, anime!.episodes);
    let status = input.status ?? before?.status ?? 'watching';
    // Dernier épisode vu : l'anime passe dans « Vus ». Marqué vu d'un coup : tous les épisodes le sont.
    if (anime!.episodes && episode >= anime!.episodes && input.status === undefined) status = 'completed';
    if (input.status === 'completed' && input.episode === undefined && anime!.episodes) episode = anime!.episodes;
    const finishedAt = status === 'completed' ? (before?.status === 'completed' ? before.finishedAt : new Date()) : null;
    const data = {
      status,
      episode,
      finishedAt,
      ...(input.seals !== undefined ? { seals: [...new Set(input.seals)] } : {}),
      ...(input.note !== undefined ? { note: input.note || null } : {}),
    };
    const entry = await this.prisma.watchlistEntry.upsert({
      where: { userId_animeId: { userId, animeId } },
      create: { userId, animeId, ...data },
      update: data,
    });
    const delta = entry.episode - (before?.episode ?? 0);
    if (delta > 0) {
      await this.prisma.watchLog.create({ data: { userId, animeId, episodes: delta } });
      this.events.emit(Events.EpisodeWatched, { userId, animeId, episode: entry.episode, count: delta } satisfies EpisodeWatchedEvent);
    }
    return { status: entry.status, episode: entry.episode, seals: entry.seals, note: entry.note, finishedAt: entry.finishedAt?.toISOString() ?? null };
  }

  async nextEpisode(userId: string, animeId: string) {
    const [anime] = await this.ensure([animeId]);
    const entry = await this.prisma.watchlistEntry.findUnique({ where: { userId_animeId: { userId, animeId } } });
    const episode = (entry?.episode ?? 0) + 1;
    // Un anime « À voir » ou abandonné qu'on reprend repasse « En cours » (sauf s'il est fini d'un coup).
    const resume = (entry?.status === 'planned' || entry?.status === 'dropped') && !(anime!.episodes && episode >= anime!.episodes);
    return this.updateWatchlist(userId, animeId, { episode, ...(resume ? { status: 'watching' as const } : {}) });
  }

  async removeFromWatchlist(userId: string, animeId: string) {
    await this.prisma.watchlistEntry.deleteMany({ where: { userId, animeId } });
    return { ok: true };
  }

  async setFavorite(userId: string, animeId: string, on: boolean) {
    if (on) {
      await this.ensure([animeId]);
      const count = await this.prisma.favoriteAnime.count({ where: { userId } });
      if (count >= 20) throw new BadRequestException('20 animes favoris au maximum.');
      await this.prisma.favoriteAnime.upsert({
        where: { userId_animeId: { userId, animeId } },
        create: { userId, animeId },
        update: {},
      });
    } else {
      await this.prisma.favoriteAnime.deleteMany({ where: { userId, animeId } });
    }
    return { favorite: on };
  }

  async setFavorites(userId: string, animeIds: string[]) {
    await this.ensure(animeIds);
    await this.prisma.$transaction([
      this.prisma.favoriteAnime.deleteMany({ where: { userId } }),
      this.prisma.favoriteAnime.createMany({ data: [...new Set(animeIds)].map((animeId) => ({ userId, animeId })) }),
    ]);
    return this.favorites(userId);
  }

  async favorites(userId: string) {
    const rows = await this.prisma.favoriteAnime.findMany({ where: { userId }, include: { anime: true }, orderBy: { createdAt: 'asc' } });
    return rows.map((r) => toAnime(r.anime));
  }

  /** Réaction horodatée : un instant précis d'un épisode. */
  async addMoment(userId: string, animeId: string, episode: number, atSeconds: number, kind: 'sugoi' | 'kawaii' | 'nani' | 'bof') {
    await this.ensure([animeId]);
    const count = await this.prisma.episodeMoment.count({ where: { userId, animeId, episode } });
    if (count >= 60) throw new BadRequestException('Tu as déjà beaucoup réagi à cet épisode.');
    await this.prisma.episodeMoment.create({ data: { userId, animeId, episode, atSeconds, kind } });
    return this.heat(animeId, episode);
  }

  /** Carte de chaleur d'un épisode : réactions regroupées en 24 tranches (épisode de 24 minutes par défaut). */
  async heat(animeId: string, episode: number, duration = 24 * 60, slots = 24) {
    const rows = await this.prisma.episodeMoment.findMany({ where: { animeId, episode }, select: { atSeconds: true } });
    const buckets = Array.from({ length: slots }, () => 0);
    for (const r of rows) buckets[Math.min(slots - 1, Math.floor((r.atSeconds / duration) * slots))]!++;
    const max = Math.max(...buckets);
    const peak = max > 0 ? buckets.indexOf(max) : -1;
    return { animeId, episode, duration, buckets, peakAt: peak >= 0 ? Math.round(((peak + 0.5) / slots) * duration) : null, total: rows.length };
  }

  /** Affinité entre deux membres : animes en commun (favoris et liste) sur l'ensemble (indice de Jaccard). */
  async affinity(a: string, b: string) {
    const ids = async (userId: string) => {
      const [fav, wl] = await Promise.all([
        this.prisma.favoriteAnime.findMany({ where: { userId }, select: { animeId: true } }),
        this.prisma.watchlistEntry.findMany({ where: { userId, status: { not: 'dropped' } }, select: { animeId: true } }),
      ]);
      return new Set([...fav, ...wl].map((r) => r.animeId));
    };
    const [sa, sb] = await Promise.all([ids(a), ids(b)]);
    const common = [...sa].filter((id) => sb.has(id));
    const union = new Set([...sa, ...sb]).size;
    const animes = common.length
      ? await this.prisma.anime.findMany({ where: { id: { in: common.slice(0, 12) } } })
      : [];
    return { score: union ? Math.round((common.length / union) * 100) : 0, common: animes.map(toAnime) };
  }
}
