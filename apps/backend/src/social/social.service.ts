import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events, type FollowCreatedEvent } from '../common/events.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

export type FollowState = 'none' | 'pending' | 'accepted';

/** Relations entre membres : nakama (abonnements), demandes pour les comptes privés, blocages. */
@Injectable()
export class SocialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
  ) {}

  /** Les membres bloqués par moi ou qui m'ont bloqué. */
  async blockedIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.block.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      select: { blockerId: true, blockedId: true },
    });
    return rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId));
  }

  async isBlocked(a: string, b: string) {
    return (
      (await this.prisma.block.count({
        where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
      })) > 0
    );
  }

  /** Les membres que je suis (abonnement accepté). */
  async followingIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.follow.findMany({
      where: { followerId: userId, status: 'accepted' },
      select: { followingId: true },
    });
    return rows.map((r) => r.followingId);
  }

  async relation(viewerId: string | null, targetId: string) {
    if (!viewerId || viewerId === targetId) {
      return { isMe: viewerId === targetId, following: 'none' as FollowState, followsYou: false, blocked: false, blockedYou: false };
    }
    const [out, inc, blocks] = await Promise.all([
      this.prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: targetId } } }),
      this.prisma.follow.findUnique({ where: { followerId_followingId: { followerId: targetId, followingId: viewerId } } }),
      this.prisma.block.findMany({
        where: { OR: [{ blockerId: viewerId, blockedId: targetId }, { blockerId: targetId, blockedId: viewerId }] },
      }),
    ]);
    return {
      isMe: false,
      following: (out?.status ?? 'none') as FollowState,
      followsYou: inc?.status === 'accepted',
      blocked: blocks.some((b) => b.blockerId === viewerId),
      blockedYou: blocks.some((b) => b.blockerId === targetId),
    };
  }

  /** Le contenu d'un compte privé n'est visible que par ses nakama acceptés. */
  async canSeeContent(viewerId: string | null, targetId: string, staff = false) {
    if (staff || viewerId === targetId) return true;
    if (viewerId && (await this.isBlocked(viewerId, targetId))) return false;
    const profile = await this.prisma.profile.findUnique({ where: { userId: targetId }, select: { isPrivate: true } });
    if (!profile?.isPrivate) return true;
    if (!viewerId) return false;
    const f = await this.prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: viewerId, followingId: targetId } },
    });
    return f?.status === 'accepted';
  }

  private async userByUsername(username: string) {
    const user = await this.prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
    if (!user) throw new NotFoundException('Ce membre n’existe pas.');
    return user;
  }

  async follow(viewerId: string, targetId: string) {
    if (viewerId === targetId) throw new BadRequestException('Tu ne peux pas te suivre toi-même.');
    const target = await this.prisma.user.findUnique({ where: { id: targetId }, include: { profile: true } });
    if (!target) throw new NotFoundException('Ce membre n’existe pas.');
    if (await this.isBlocked(viewerId, targetId)) throw new ForbiddenException('Impossible de suivre ce membre.');
    const existing = await this.prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: viewerId, followingId: targetId } },
    });
    if (existing) return { following: existing.status };
    const status = target.profile?.isPrivate ? 'pending' : 'accepted';
    await this.prisma.follow.create({ data: { followerId: viewerId, followingId: targetId, status } });
    await this.notifications.notify({
      userId: targetId,
      actorId: viewerId,
      type: status === 'pending' ? 'follow_request' : 'follow',
    });
    this.events.emit(Events.FollowCreated, {
      followerId: viewerId,
      followingId: targetId,
      pending: status === 'pending',
    } satisfies FollowCreatedEvent);
    return { following: status };
  }

  async unfollow(viewerId: string, targetId: string) {
    await this.prisma.follow.deleteMany({ where: { followerId: viewerId, followingId: targetId } });
    return { following: 'none' };
  }

  async requests(userId: string) {
    const rows = await this.prisma.follow.findMany({
      where: { followingId: userId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
      include: { follower: { select: userCardSelect } },
      take: 100,
    });
    return rows.map((r) => ({ user: toUserCard(r.follower, this.storage), createdAt: r.createdAt.toISOString() }));
  }

  async accept(userId: string, followerId: string) {
    const { count } = await this.prisma.follow.updateMany({
      where: { followerId, followingId: userId, status: 'pending' },
      data: { status: 'accepted' },
    });
    if (!count) throw new NotFoundException('Aucune demande de ce membre.');
    await this.notifications.notify({ userId: followerId, actorId: userId, type: 'follow_accepted' });
    this.events.emit(Events.FollowCreated, { followerId, followingId: userId, pending: false } satisfies FollowCreatedEvent);
    return { ok: true };
  }

  async reject(userId: string, followerId: string) {
    await this.prisma.follow.deleteMany({ where: { followerId, followingId: userId, status: 'pending' } });
    return { ok: true };
  }

  /** Retire un abonné (il ne me suit plus). */
  async removeFollower(userId: string, followerId: string) {
    await this.prisma.follow.deleteMany({ where: { followerId, followingId: userId } });
    return { ok: true };
  }

  async list(viewerId: string, username: string, kind: 'followers' | 'following', staff: boolean, cursor?: string, limit = 20) {
    const user = await this.userByUsername(username);
    if (!(await this.canSeeContent(viewerId, user.id, staff))) throw new ForbiddenException('Ce compte est privé.');
    const blocked = await this.blockedIds(viewerId);
    const where =
      kind === 'followers'
        ? { followingId: user.id, status: 'accepted' as const, followerId: { notIn: blocked } }
        : { followerId: user.id, status: 'accepted' as const, followingId: { notIn: blocked } };
    const rows = await this.prisma.follow.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      include: { follower: { select: userCardSelect }, following: { select: userCardSelect } },
      take: limit + 1,
      skip: cursor ? Number(cursor) || 0 : 0,
    });
    const offset = cursor ? Number(cursor) || 0 : 0;
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((r) => toUserCard(kind === 'followers' ? r.follower : r.following, this.storage));
    return { items, nextCursor: hasMore ? String(offset + limit) : null };
  }

  async block(viewerId: string, targetId: string) {
    if (viewerId === targetId) throw new BadRequestException('Tu ne peux pas te bloquer toi-même.');
    const exists = await this.prisma.user.count({ where: { id: targetId } });
    if (!exists) throw new NotFoundException('Ce membre n’existe pas.');
    await this.prisma.$transaction([
      this.prisma.block.upsert({
        where: { blockerId_blockedId: { blockerId: viewerId, blockedId: targetId } },
        create: { blockerId: viewerId, blockedId: targetId },
        update: {},
      }),
      this.prisma.follow.deleteMany({
        where: {
          OR: [
            { followerId: viewerId, followingId: targetId },
            { followerId: targetId, followingId: viewerId },
          ],
        },
      }),
      this.prisma.mentorshipRequest.deleteMany({
        where: {
          OR: [
            { senpaiId: viewerId, kohaiId: targetId },
            { senpaiId: targetId, kohaiId: viewerId },
          ],
        },
      }),
    ]);
    return { blocked: true };
  }

  async unblock(viewerId: string, targetId: string) {
    await this.prisma.block.deleteMany({ where: { blockerId: viewerId, blockedId: targetId } });
    return { blocked: false };
  }

  async blocks(viewerId: string) {
    const rows = await this.prisma.block.findMany({
      where: { blockerId: viewerId },
      include: { blocked: { select: userCardSelect } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => toUserCard(r.blocked, this.storage));
  }
}
