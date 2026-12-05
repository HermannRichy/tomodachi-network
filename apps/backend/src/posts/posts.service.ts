import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { CreateCommentInput, CreatePostInput, ReactionKind } from '@tomodachi/types';
import { AnimesService } from '../animes/animes.service.js';
import {
  Events,
  type CommentCreatedEvent,
  type PostCreatedEvent,
  type ReactionAddedEvent,
} from '../common/events.js';
import { cursorArgs, toPage } from '../common/pagination.js';
import { extractHashtags } from '../common/text.js';
import type { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';
import { PostMapper, postInclude } from './post.mapper.js';
import { ViewerService, type ViewerContext } from './viewer.js';

const COUNTER = { sugoi: 'sugoiCount', kawaii: 'kawaiiCount', nani: 'naniCount', bof: 'bofCount' } as const;
const excerpt = (t: string) => (t.length > 80 ? `${t.slice(0, 77)}…` : t);

/** Publications, commentaires et réactions Sugoi / Kawaii / Nani. */
@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly viewer: ViewerService,
    private readonly mapper: PostMapper,
    private readonly animes: AnimesService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
  ) {}

  /** Une publication visible par cette personne, sinon 404 (on ne révèle pas son existence). */
  async findVisible(postId: string, v: ViewerContext) {
    const row = await this.prisma.post.findFirst({ where: { AND: [{ id: postId }, this.viewer.where(v)] }, include: postInclude });
    if (!row) throw new NotFoundException('Cette publication est introuvable.');
    return row;
  }

  async create(userId: string, input: CreatePostInput) {
    const v = await this.viewer.context(userId);
    if (input.visibility === 'guild' && !v.guildId) throw new BadRequestException('Rejoins une guild pour publier dans sa guild.');
    const versusMedia = [input.versus?.left.mediaId, input.versus?.right.mediaId].filter((x): x is string => !!x);
    const vMedia = versusMedia.length
      ? await this.prisma.media.findMany({ where: { id: { in: versusMedia }, ownerId: userId, status: 'ready' } })
      : [];
    if (vMedia.length !== versusMedia.length) throw new BadRequestException('Une image du versus est introuvable.');
    const media = input.mediaIds.length
      ? await this.prisma.media.findMany({ where: { id: { in: input.mediaIds }, ownerId: userId, status: 'ready', kind: 'post', postId: null } })
      : [];
    if (media.length !== input.mediaIds.length) throw new BadRequestException('Une image est introuvable ou déjà utilisée.');
    const animeIds = [...new Set([...input.animeIds, ...(input.spoiler ? [input.spoiler.animeId] : [])])];
    await this.animes.ensure(animeIds);
    const tags = extractHashtags(input.text, input.hashtags);

    const post = await this.prisma.$transaction(async (tx) => {
      const hashtags = [];
      for (const t of tags) hashtags.push(await tx.hashtag.upsert({ where: { tag: t.tag }, create: t, update: {} }));
      const created = await tx.post.create({
        data: {
          authorId: userId,
          text: input.text,
          visibility: input.visibility,
          guildId: input.visibility === 'guild' ? v.guildId : null,
          spoilerAnimeId: input.spoiler?.animeId ?? null,
          spoilerEpisode: input.spoiler?.episode ?? null,
          spoilerText: input.spoiler?.text ?? null,
          layout: input.layout,
          versus: input.versus
            ? {
                create: {
                  leftLabel: input.versus.left.label,
                  leftSub: input.versus.left.sub ?? null,
                  leftMedia: vMedia.find((m) => m.id === input.versus!.left.mediaId)?.key ?? null,
                  rightLabel: input.versus.right.label,
                  rightSub: input.versus.right.sub ?? null,
                  rightMedia: vMedia.find((m) => m.id === input.versus!.right.mediaId)?.key ?? null,
                  endsAt: new Date(Date.now() + input.versus.hours * 3_600_000),
                },
              }
            : undefined,
          animes: { create: animeIds.map((animeId) => ({ animeId })) },
          hashtags: { create: hashtags.map((h) => ({ hashtagId: h.id })) },
        },
      });
      for (const [position, id] of input.mediaIds.entries()) {
        await tx.media.update({ where: { id }, data: { postId: created.id, position } });
      }
      return tx.post.findUniqueOrThrow({ where: { id: created.id }, include: postInclude });
    });

    await this.redis.del(`feed:${userId}`);
    const isReview = animeIds.length > 0 && (input.text.length >= 200 || tags.some((t) => ['review', 'critique', 'avis'].includes(t.tag)));
    this.events.emit(Events.PostCreated, { postId: post.id, authorId: userId, isReview, guildId: post.guildId } satisfies PostCreatedEvent);
    return this.mapper.one(post, userId);
  }

  async get(postId: string, userId: string, staff: boolean) {
    const v = await this.viewer.context(userId, staff);
    return this.mapper.one(await this.findVisible(postId, v), userId);
  }

  async remove(postId: string, userId: string, staff: boolean) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.deletedAt) throw new NotFoundException('Cette publication est introuvable.');
    if (post.authorId !== userId && !staff) throw new ForbiddenException('Ce n’est pas ta publication.');
    await this.prisma.post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
    if (post.authorId !== userId) {
      await this.prisma.moderationLog.create({ data: { moderatorId: userId, action: 'post.remove', targetType: 'post', targetId: postId } });
    }
    return { ok: true };
  }

  async byUser(username: string, userId: string, staff: boolean, cursor: string | undefined, limit: number) {
    const author = await this.prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
    if (!author) throw new NotFoundException('Ce membre n’existe pas.');
    const v = await this.viewer.context(userId, staff);
    const rows = await this.prisma.post.findMany({
      where: { AND: [{ authorId: author.id }, this.viewer.where(v)] },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: postInclude,
      ...cursorArgs(cursor, limit),
    });
    const page = toPage(rows, limit, (r) => r);
    return { items: await this.mapper.map(page.items, userId), nextCursor: page.nextCursor };
  }

  /** Ajoute ou retire une réaction (un même membre peut mettre plusieurs réactions différentes). */
  async react(postId: string, userId: string, kind: ReactionKind) {
    const v = await this.viewer.context(userId);
    const post = await this.findVisible(postId, v);
    const field = COUNTER[kind];
    const key = { userId_postId_kind: { userId, postId, kind } };
    const added = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.reaction.findUnique({ where: key });
      if (existing) {
        await tx.reaction.delete({ where: key });
        await tx.post.update({ where: { id: postId }, data: { [field]: { decrement: 1 } } });
        return false;
      }
      await tx.reaction.create({ data: { userId, postId, kind } });
      await tx.post.update({ where: { id: postId }, data: { [field]: { increment: 1 } } });
      return true;
    });
    if (added) {
      this.events.emit(Events.ReactionAdded, { postId, userId, postAuthorId: post.authorId, kind } satisfies ReactionAddedEvent);
      await this.notifications.notify({ userId: post.authorId, actorId: userId, type: 'reaction', data: { postId, kind } });
    }
    const fresh = await this.prisma.post.findUniqueOrThrow({ where: { id: postId }, select: { sugoiCount: true, kawaiiCount: true, naniCount: true, bofCount: true } });
    const mine = await this.prisma.reaction.findMany({ where: { userId, postId }, select: { kind: true } });
    return {
      added,
      reactions: { sugoi: fresh.sugoiCount, kawaii: fresh.kawaiiCount, nani: fresh.naniCount, bof: fresh.bofCount },
      myReactions: mine.map((m) => m.kind),
    };
  }

  /** Vote dans un versus : un vote par membre, modifiable tant que le vote est ouvert. */
  async vote(postId: string, userId: string, side: 'left' | 'right') {
    const v = await this.viewer.context(userId);
    const post = await this.findVisible(postId, v);
    if (!post.versus) throw new BadRequestException('Cette publication n’est pas un versus.');
    if (post.versus.endsAt.getTime() < Date.now()) throw new BadRequestException('Le vote est terminé.');
    await this.prisma.$transaction(async (tx) => {
      const prev = await tx.versusVote.findUnique({ where: { userId_postId: { userId, postId } } });
      if (prev?.side === side) return;
      if (prev) {
        await tx.versusVote.update({ where: { userId_postId: { userId, postId } }, data: { side } });
        await tx.versus.update({ where: { postId }, data: prev.side === 'left' ? { leftVotes: { decrement: 1 }, rightVotes: { increment: 1 } } : { rightVotes: { decrement: 1 }, leftVotes: { increment: 1 } } });
      } else {
        await tx.versusVote.create({ data: { userId, postId, side } });
        await tx.versus.update({ where: { postId }, data: side === 'left' ? { leftVotes: { increment: 1 } } : { rightVotes: { increment: 1 } } });
      }
    });
    const fresh = await this.prisma.versus.findUniqueOrThrow({ where: { postId } });
    return this.mapper.versus(fresh, side);
  }

  // Commentaires

  private mapComment(
    c: Prisma.CommentGetPayload<{ include: { author: { select: typeof userCardSelect } } }>,
    liked: Set<string>,
    viewerId: string,
  ) {
    return {
      id: c.id,
      postId: c.postId,
      parentId: c.parentId,
      author: toUserCard(c.author, this.storage),
      text: c.deletedAt ? null : c.text,
      deleted: c.deletedAt !== null,
      hidden: c.hiddenAt !== null,
      sugoiCount: c.sugoiCount,
      likedByMe: liked.has(c.id),
      isMine: c.authorId === viewerId,
      createdAt: c.createdAt.toISOString(),
    };
  }

  async comments(postId: string, userId: string, staff: boolean, sort: 'populaires' | 'recents', cursor: string | undefined, limit: number) {
    const v = await this.viewer.context(userId, staff);
    await this.findVisible(postId, v);
    const visible: Prisma.CommentWhereInput = {
      authorId: { notIn: v.blocked },
      ...(staff ? {} : { OR: [{ hiddenAt: null }, { authorId: userId }] }),
    };
    const rows = await this.prisma.comment.findMany({
      where: { postId, parentId: null, ...visible },
      orderBy: sort === 'populaires' ? [{ sugoiCount: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] : [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        author: { select: userCardSelect },
        replies: { where: visible, orderBy: { createdAt: 'asc' }, take: 20, include: { author: { select: userCardSelect } } },
        _count: { select: { replies: true } },
      },
      ...cursorArgs(cursor, limit),
    });
    const allIds = rows.flatMap((r) => [r.id, ...r.replies.map((x) => x.id)]);
    const likes = await this.prisma.commentReaction.findMany({ where: { userId, commentId: { in: allIds } }, select: { commentId: true } });
    const liked = new Set(likes.map((l) => l.commentId));
    return toPage(rows, limit, (r) => ({
      ...this.mapComment(r, liked, userId),
      replyCount: r._count.replies,
      replies: r.replies.map((x) => this.mapComment(x, liked, userId)),
    }));
  }

  async comment(postId: string, userId: string, input: CreateCommentInput) {
    const v = await this.viewer.context(userId);
    const post = await this.findVisible(postId, v);
    let parent: { id: string; authorId: string } | null = null;
    if (input.parentId) {
      const p = await this.prisma.comment.findUnique({ where: { id: input.parentId } });
      if (!p || p.postId !== postId || p.deletedAt) throw new BadRequestException('Le commentaire auquel tu réponds est introuvable.');
      // Un seul niveau de réponses : répondre à une réponse revient à répondre au fil.
      parent = { id: p.parentId ?? p.id, authorId: p.authorId };
    }
    const [created] = await this.prisma.$transaction([
      this.prisma.comment.create({
        data: { postId, authorId: userId, text: input.text, parentId: parent?.id ?? null },
        include: { author: { select: userCardSelect } },
      }),
      this.prisma.post.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } }),
    ]);
    this.events.emit(Events.CommentCreated, {
      commentId: created.id,
      postId,
      authorId: userId,
      postAuthorId: post.authorId,
      parentAuthorId: parent?.authorId ?? null,
    } satisfies CommentCreatedEvent);
    const data = { postId, commentId: created.id, excerpt: excerpt(input.text) };
    if (parent && parent.authorId !== post.authorId) {
      await this.notifications.notify({ userId: parent.authorId, actorId: userId, type: 'reply', data });
    }
    await this.notifications.notify({ userId: post.authorId, actorId: userId, type: parent ? 'reply' : 'comment', data });
    return this.mapComment(created, new Set(), userId);
  }

  async removeComment(commentId: string, userId: string, staff: boolean) {
    const c = await this.prisma.comment.findUnique({ where: { id: commentId }, include: { post: { select: { authorId: true } } } });
    if (!c || c.deletedAt) throw new NotFoundException('Ce commentaire est introuvable.');
    // L'auteur du commentaire, l'auteur de la publication ou l'équipe peuvent le supprimer.
    if (c.authorId !== userId && c.post.authorId !== userId && !staff) throw new ForbiddenException();
    await this.prisma.$transaction([
      this.prisma.comment.update({ where: { id: commentId }, data: { deletedAt: new Date() } }),
      this.prisma.post.update({ where: { id: c.postId }, data: { commentCount: { decrement: 1 } } }),
    ]);
    return { ok: true };
  }

  async likeComment(commentId: string, userId: string) {
    const c = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!c || c.deletedAt) throw new NotFoundException('Ce commentaire est introuvable.');
    const v = await this.viewer.context(userId);
    await this.findVisible(c.postId, v);
    const key = { userId_commentId: { userId, commentId } };
    const liked = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.commentReaction.findUnique({ where: key });
      if (existing) {
        await tx.commentReaction.delete({ where: key });
        await tx.comment.update({ where: { id: commentId }, data: { sugoiCount: { decrement: 1 } } });
        return false;
      }
      await tx.commentReaction.create({ data: { userId, commentId } });
      await tx.comment.update({ where: { id: commentId }, data: { sugoiCount: { increment: 1 } } });
      return true;
    });
    const fresh = await this.prisma.comment.findUniqueOrThrow({ where: { id: commentId }, select: { sugoiCount: true } });
    return { liked, sugoiCount: fresh.sugoiCount };
  }
}
