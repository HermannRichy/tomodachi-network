import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SocialService } from '../social/social.service.js';

/** Ce qu'il faut savoir sur la personne qui regarde pour filtrer les publications. */
export interface ViewerContext {
  id: string;
  staff: boolean;
  following: string[];
  blocked: string[];
  guildId: string | null;
}

@Injectable()
export class ViewerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly social: SocialService,
  ) {}

  async context(userId: string, staff = false): Promise<ViewerContext> {
    const [following, blocked, member] = await Promise.all([
      this.social.followingIds(userId),
      this.social.blockedIds(userId),
      this.prisma.guildMember.findUnique({ where: { userId }, select: { guildId: true } }),
    ]);
    return { id: userId, staff, following, blocked, guildId: member?.guildId ?? null };
  }

  /**
   * Règles de visibilité d'une publication :
   * - jamais celles d'un membre bloqué (dans un sens ou l'autre) ;
   * - masquées par la modération : seulement l'auteur et l'équipe ;
   * - « nakama » : l'auteur et ses abonnés acceptés ; « guild » : les membres de la guild ;
   * - compte privé : seulement ses abonnés acceptés.
   */
  where(v: ViewerContext): Prisma.PostWhereInput {
    const circle = [v.id, ...v.following];
    if (v.staff) return { deletedAt: null, authorId: { notIn: v.blocked } };
    return {
      deletedAt: null,
      authorId: { notIn: v.blocked },
      AND: [
        { OR: [{ hiddenAt: null }, { authorId: v.id }] },
        {
          OR: [
            { visibility: 'public', OR: [{ author: { profile: { isPrivate: false } } }, { authorId: { in: circle } }] },
            { visibility: 'nakama', authorId: { in: circle } },
            ...(v.guildId ? [{ visibility: 'guild' as const, guildId: v.guildId }] : []),
            { authorId: v.id },
          ],
        },
      ],
    };
  }
}
