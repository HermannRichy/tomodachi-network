import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { toAnime } from '../animes/animes.service.js';
import { Events } from '../common/events.js';
import { ExpService } from '../gamification/exp.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const FORTUNES = {
  daikichi: { kanji: '大吉', title: 'Grande chance', exp: 50, message: 'Les étoiles favorisent les rattrapages. Un épisode regardé ce soir te portera chance.' },
  kichi: { kanji: '吉', title: 'Chance', exp: 40, message: 'Une belle discussion t’attend. Réponds au premier commentaire que tu vois.' },
  chukichi: { kanji: '中吉', title: 'Chance moyenne', exp: 30, message: 'Un nouveau nakama partage tes goûts. Jette un œil au radar.' },
  shokichi: { kanji: '小吉', title: 'Petite chance', exp: 25, message: 'Les petits gestes comptent : un Sugoi bien placé fait des heureux.' },
  suekichi: { kanji: '末吉', title: 'Chance à venir', exp: 20, message: 'Patience, la fin de saison te réserve une surprise.' },
} as const;
type Fortune = keyof typeof FORTUNES;
const WEIGHTS: [Fortune, number][] = [['daikichi', 12], ['kichi', 26], ['chukichi', 28], ['shokichi', 22], ['suekichi', 12]];

const today = () => new Date().toISOString().slice(0, 10);
const hash = (s: string) => [...s].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);

/** Omikuji du jour : un papier de fortune par jour, un anime conseillé, de l'EXP à récupérer. */
@Injectable()
export class OmikujiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exp: ExpService,
    private readonly events: EventEmitter2,
  ) {}

  private async draw(userId: string, day: string) {
    let n = hash(userId + day) % 100;
    let fortune: Fortune = 'kichi';
    for (const [f, w] of WEIGHTS) {
      if (n < w) {
        fortune = f;
        break;
      }
      n -= w;
    }
    // Anime conseillé : aimé par mes nakama et absent de ma liste.
    const mine = await this.prisma.watchlistEntry.findMany({ where: { userId }, select: { animeId: true } });
    const following = await this.prisma.follow.findMany({ where: { followerId: userId, status: 'accepted' }, select: { followingId: true } });
    const pool = await this.prisma.favoriteAnime.findMany({
      where: { userId: { in: following.map((f) => f.followingId) }, animeId: { notIn: mine.map((m) => m.animeId) } },
      select: { animeId: true },
      take: 50,
    });
    const fallback = pool.length ? null : await this.prisma.anime.findMany({ select: { id: true }, take: 20 });
    const ids = pool.length ? pool.map((p) => p.animeId) : (fallback ?? []).map((a) => a.id);
    const animeId = ids.length ? ids[hash(day + userId) % ids.length]! : null;
    return this.prisma.omikujiDraw.create({ data: { userId, day, fortune, animeId } });
  }

  /** Jours consécutifs avec un omikuji récupéré, jusqu'à aujourd'hui (ou hier si pas encore tiré). */
  private async streak(userId: string) {
    const rows = await this.prisma.omikujiDraw.findMany({ where: { userId, claimedAt: { not: null } }, orderBy: { day: 'desc' }, take: 120, select: { day: true } });
    const days = new Set(rows.map((r) => r.day));
    const d = new Date(today() + 'T00:00:00Z');
    if (!days.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
    let streak = 0;
    while (days.has(d.toISOString().slice(0, 10))) {
      streak++;
      d.setUTCDate(d.getUTCDate() - 1);
    }
    return streak;
  }

  async today(userId: string) {
    const day = today();
    const row = (await this.prisma.omikujiDraw.findUnique({ where: { userId_day: { userId, day } } })) ?? (await this.draw(userId, day));
    const f = FORTUNES[row.fortune as Fortune] ?? FORTUNES.kichi;
    const anime = row.animeId ? await this.prisma.anime.findUnique({ where: { id: row.animeId } }) : null;
    return { day, fortune: row.fortune, kanji: f.kanji, title: f.title, message: f.message, anime: anime ? toAnime(anime) : null, exp: f.exp, claimed: !!row.claimedAt, streak: await this.streak(userId) };
  }

  async claim(userId: string) {
    const day = today();
    const view = await this.today(userId);
    const { count } = await this.prisma.omikujiDraw.updateMany({ where: { userId, day, claimedAt: null }, data: { claimedAt: new Date() } });
    if (!count) throw new BadRequestException('Tu as déjà récupéré l’omikuji du jour.');
    const exp = await this.exp.award(userId, 'omikuji', { amount: view.exp });
    const streak = await this.streak(userId);
    this.events.emit(Events.OmikujiClaimed, { userId, streak });
    return { ...view, claimed: true, streak, gained: exp };
  }
}
