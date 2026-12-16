import type { AnimeData } from '../../src/animes/anime.provider.js';
import { AnimeProvider } from '../../src/animes/anime.provider.js';

const anime = (id: string, title: string, episodes: number | null): AnimeData => ({
  id,
  title,
  titleNative: null,
  coverUrl: `https://img.test/${id}.jpg`,
  bannerUrl: null,
  episodes,
  year: 2026,
  genres: ['Action'],
  averageScore: 80,
  status: 'RELEASING',
  nextEpisodeAt: null,
  description: `Synopsis de ${title}`,
});

export const ANIMES = [anime('101', 'Lames du Crépuscule', 24), anime('102', 'Le Chat Astronaute', 12), anime('103', 'Forge des Étoiles', null)];

/** Catalogue d'animes local, pour ne pas appeler AniList pendant les tests. */
export class FakeAnimeProvider extends AnimeProvider {
  async search(q: string) {
    return ANIMES.filter((a) => a.title.toLowerCase().includes(q.toLowerCase()));
  }
  async get(id: string) {
    return ANIMES.find((a) => a.id === id) ?? null;
  }
  async trending() {
    return ANIMES;
  }
}

/** Faux stockage R2 : `uploaded` simule les fichiers effectivement déposés. */
export class FakeStorage {
  configured = true;
  uploaded = new Map<string, { size: number; contentType: string }>();
  assertConfigured() {}
  url(key: string | null | undefined) {
    return key ? `https://cdn.test/${key}` : null;
  }
  async presignPut(key: string) {
    return `https://r2.test/upload/${key}?signature=test`;
  }
  async presignUpload(key: string, contentType: string) {
    return { uploadUrl: await this.presignPut(key), method: 'PUT' as const, headers: { 'Content-Type': contentType } };
  }
  async head(key: string) {
    return this.uploaded.get(key) ?? null;
  }
  async delete(key: string) {
    this.uploaded.delete(key);
  }
}
