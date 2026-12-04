import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';
import type { AppSession } from '../common/session.js';
import { ApiZodQuery, ZodPipe } from '../common/zod.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';
import { SeasonService } from './season.service.js';

const LeaderboardQuery = z.object({
  scope: z.enum(['global', 'nakama', 'guild']).default('global'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

@ApiTags('Arc et classements')
@Controller()
export class GamificationController {
  constructor(
    private readonly season: SeasonService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** L'arc en cours (écran /arc) : défis, progression, rang de ma guild. */
  @Get('season/current')
  current(@Session() s: AppSession) {
    return this.season.view(s.user.id);
  }

  @Post('season/challenges/:id/claim')
  @HttpCode(200)
  claim(@Session() s: AppSession, @Param('id') id: string) {
    return this.season.claim(s.user.id, id);
  }

  /** Classement des membres par EXP : tout le monde, mes nakama ou ma guild. */
  @Get('leaderboard/members')
  @ApiZodQuery(LeaderboardQuery)
  async members(@Session() s: AppSession, @Query(new ZodPipe(LeaderboardQuery)) q: z.infer<typeof LeaderboardQuery>) {
    let ids: string[] | undefined;
    if (q.scope === 'nakama') {
      const f = await this.prisma.follow.findMany({ where: { followerId: s.user.id, status: 'accepted' }, select: { followingId: true } });
      ids = [s.user.id, ...f.map((x) => x.followingId)];
    } else if (q.scope === 'guild') {
      const m = await this.prisma.guildMember.findUnique({ where: { userId: s.user.id } });
      if (!m) return [];
      const all = await this.prisma.guildMember.findMany({ where: { guildId: m.guildId }, select: { userId: true } });
      ids = all.map((x) => x.userId);
    }
    const rows = await this.prisma.profile.findMany({
      where: { ...(ids ? { userId: { in: ids } } : {}), user: { banned: { not: true } } },
      orderBy: [{ exp: 'desc' }, { createdAt: 'asc' }],
      take: q.limit,
      select: { user: { select: userCardSelect } },
    });
    return rows.map((r, i) => ({ rank: i + 1, user: toUserCard(r.user, this.storage) }));
  }

  @Get('leaderboard/guilds')
  async guilds() {
    const rows = await this.prisma.guild.findMany({ orderBy: [{ seasonPoints: 'desc' }, { createdAt: 'asc' }], take: 50 });
    return rows.map((g, i) => ({
      rank: i + 1,
      id: g.id,
      slug: g.slug,
      name: g.name,
      emblemColor: g.emblemColor,
      memberCount: g.memberCount,
      seasonPoints: g.seasonPoints,
    }));
  }
}
