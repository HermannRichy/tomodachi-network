import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from './realtime.service.js';

/** Règles du direct communes à socket.io et à Ably : qui peut entrer où, qui prévenir. */
@Injectable()
export class RealtimeAccess {
  constructor(
    private readonly realtime: RealtimeService,
    private readonly prisma: PrismaService,
  ) {}

  /** Vrai si le membre fait partie de la watch party. */
  async isPartyMember(userId: string, partyId: string) {
    const member = await this.prisma.watchPartyMember.findUnique({ where: { partyId_userId: { partyId, userId } } });
    return member !== null;
  }

  /** Watch parties en cours ou à venir du membre (pour son jeton Ably). */
  async activeParties(userId: string) {
    const rows = await this.prisma.watchPartyMember.findMany({
      where: { userId, party: { status: { not: 'ended' } } },
      select: { partyId: true },
      take: 50,
    });
    return rows.map((r) => r.partyId);
  }

  /** « En train d'écrire… » : prévient les autres membres de la conversation. */
  async typing(userId: string, conversationId: string) {
    const members = await this.prisma.conversationMember.findMany({
      where: { conversationId },
      select: { userId: true },
    });
    if (!members.some((m) => m.userId === userId)) return;
    this.realtime.toUsers(
      members.map((m) => m.userId).filter((id) => id !== userId),
      'typing',
      { conversationId, userId },
    );
  }

  /** Prévient les nakama (abonnés acceptés) qu'un membre arrive ou part. */
  async broadcastPresence(userId: string, online: boolean) {
    const followers = await this.prisma.follow.findMany({
      where: { followingId: userId, status: 'accepted' },
      select: { followerId: true },
      take: 500,
    });
    this.realtime.toUsers(
      followers.map((f) => f.followerId),
      'presence',
      { userId, online },
    );
  }
}
