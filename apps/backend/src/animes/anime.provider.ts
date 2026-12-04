import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../config/env.js';

export interface AnimeData {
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
  nextEpisodeAt: Date | null;
  description?: string | null;
}

/** Source du catalogue d'animes. En production : AniList. Les tests la remplacent par une fausse source. */
export abstract class AnimeProvider {
  abstract search(q: string, page: number): Promise<AnimeData[]>;
  abstract get(id: string): Promise<AnimeData | null>;
  abstract trending(): Promise<AnimeData[]>;
}

const FIELDS = `id title { romaji english native } coverImage { large } bannerImage episodes seasonYear genres averageScore status nextAiringEpisode { airingAt } description(asHtml: false)`;

interface AniListMedia {
  id: number;
  title: { romaji: string | null; english: string | null; native: string | null };
  coverImage: { large: string | null } | null;
  bannerImage: string | null;
  episodes: number | null;
  seasonYear: number | null;
  genres: string[] | null;
  averageScore: number | null;
  status: string | null;
  nextAiringEpisode: { airingAt: number } | null;
  description: string | null;
}

@Injectable()
export class AniListProvider extends AnimeProvider {
  private readonly logger = new Logger(AniListProvider.name);

  private async query<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const res = await fetch(env.ANILIST_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(8000),
    }).catch((e: Error) => {
      this.logger.warn(`AniList injoignable : ${e.message}`);
      throw new ServiceUnavailableException('Le catalogue d’animes ne répond pas. Réessaie dans un instant.');
    });
    if (!res.ok) {
      if (res.status === 404) return { data: { Media: null } } as T;
      throw new ServiceUnavailableException('Le catalogue d’animes ne répond pas. Réessaie dans un instant.');
    }
    return (await res.json()) as T;
  }

  private map(m: AniListMedia): AnimeData {
    return {
      id: String(m.id),
      title: m.title.english || m.title.romaji || m.title.native || 'Sans titre',
      titleNative: m.title.native,
      coverUrl: m.coverImage?.large ?? null,
      bannerUrl: m.bannerImage,
      episodes: m.episodes,
      year: m.seasonYear,
      genres: m.genres ?? [],
      averageScore: m.averageScore,
      status: m.status,
      nextEpisodeAt: m.nextAiringEpisode ? new Date(m.nextAiringEpisode.airingAt * 1000) : null,
      description: m.description?.replace(/<[^>]+>/g, '') ?? null,
    };
  }

  async search(q: string, page: number) {
    const data = await this.query<{ data: { Page: { media: AniListMedia[] } } }>(
      `query ($q: String, $page: Int) { Page(page: $page, perPage: 20) { media(search: $q, type: ANIME, isAdult: false, sort: POPULARITY_DESC) { ${FIELDS} } } }`,
      { q, page },
    );
    return data.data.Page.media.map((m) => this.map(m));
  }

  async get(id: string) {
    if (!/^\d+$/.test(id)) return null;
    const data = await this.query<{ data: { Media: AniListMedia | null } }>(
      `query ($id: Int) { Media(id: $id, type: ANIME) { ${FIELDS} } }`,
      { id: Number(id) },
    );
    return data.data.Media ? this.map(data.data.Media) : null;
  }

  async trending() {
    const data = await this.query<{ data: { Page: { media: AniListMedia[] } } }>(
      `query { Page(perPage: 20) { media(type: ANIME, isAdult: false, sort: TRENDING_DESC) { ${FIELDS} } } }`,
      {},
    );
    return data.data.Page.media.map((m) => this.map(m));
  }
}
