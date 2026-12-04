import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateReportInput, ResolveReportInput } from '@tomodachi/types';
import { cursorArgs, toPage } from '../common/pagination.js';
import { env } from '../config/env.js';
import type { Prisma, ReportTarget } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { toUserCard, userCardSelect } from '../users/mappers.js';

const WARNINGS_BEFORE_SUSPENSION = 3;

/** Signalements, avertissements et suspensions (Kami-sama et son équipe). */
@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
  ) {}

  /** L'auteur du contenu signalé, ou une erreur 404 si le contenu n'existe pas. */
  private async targetOwner(type: ReportTarget, id: string): Promise<string> {
    const found =
      type === 'post'
        ? await this.prisma.post.findUnique({ where: { id }, select: { authorId: true } }).then((r) => r?.authorId)
        : type === 'comment'
          ? await this.prisma.comment.findUnique({ where: { id }, select: { authorId: true } }).then((r) => r?.authorId)
          : type === 'message'
            ? await this.prisma.message.findUnique({ where: { id }, select: { senderId: true } }).then((r) => r?.senderId)
            : await this.prisma.user.findUnique({ where: { id }, select: { id: true } }).then((r) => r?.id);
    if (!found) throw new NotFoundException('Le contenu signalé est introuvable.');
    return found;
  }

  private async hide(type: ReportTarget, id: string, at: Date | null) {
    if (type === 'post') await this.prisma.post.update({ where: { id }, data: { hiddenAt: at } });
    if (type === 'comment') await this.prisma.comment.update({ where: { id }, data: { hiddenAt: at } });
    if (type === 'message') await this.prisma.message.update({ where: { id }, data: { hiddenAt: at } });
  }

  async report(reporterId: string, input: CreateReportInput) {
    const owner = await this.targetOwner(input.targetType, input.targetId);
    if (owner === reporterId) throw new BadRequestException('Tu ne peux pas signaler ton propre contenu.');
    if (input.targetType === 'message') {
      const msg = await this.prisma.message.findUniqueOrThrow({ where: { id: input.targetId } });
      const member = await this.prisma.conversationMember.count({ where: { conversationId: msg.conversationId, userId: reporterId } });
      if (!member) throw new NotFoundException('Le contenu signalé est introuvable.');
    }
    try {
      await this.prisma.report.create({
        data: { reporterId, targetType: input.targetType, targetId: input.targetId, targetUserId: owner, reason: input.reason, details: input.details },
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Tu as déjà signalé ce contenu.');
      throw e;
    }
    // Masquage automatique quand plusieurs membres signalent le même contenu.
    const open = await this.prisma.report.count({ where: { targetType: input.targetType, targetId: input.targetId, status: 'open' } });
    let autoHidden = false;
    if (input.targetType !== 'user' && open >= env.REPORT_AUTOHIDE) {
      await this.hide(input.targetType, input.targetId, new Date());
      await this.log(null, 'auto.hide', input.targetType, input.targetId, { reports: open });
      autoHidden = true;
    }
    return { ok: true, autoHidden };
  }

  async reports(status: 'open' | 'resolved' | 'dismissed', cursor: string | undefined, limit: number) {
    const rows = await this.prisma.report.findMany({
      where: { status },
      orderBy: [{ createdAt: status === 'open' ? 'asc' : 'desc' }, { id: 'asc' }],
      include: { reporter: { select: userCardSelect }, resolvedBy: { select: userCardSelect } },
      ...cursorArgs(cursor, limit),
    });
    const targets = await Promise.all(rows.map((r) => this.preview(r.targetType, r.targetId)));
    const counts = await Promise.all(rows.map((r) => this.prisma.report.count({ where: { targetType: r.targetType, targetId: r.targetId, status: 'open' } })));
    let i = 0;
    return toPage(rows, limit, (r) => {
      const idx = i++;
      return {
        id: r.id,
        targetType: r.targetType,
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status,
        resolution: r.resolution,
        reporter: toUserCard(r.reporter, this.storage),
        resolvedBy: r.resolvedBy ? toUserCard(r.resolvedBy, this.storage) : null,
        target: targets[idx],
        openReports: counts[idx],
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
      };
    });
  }

  private async preview(type: ReportTarget, id: string) {
    if (type === 'post') {
      const p = await this.prisma.post.findUnique({ where: { id }, include: { author: { select: userCardSelect } } });
      return p ? { text: p.text, author: toUserCard(p.author, this.storage), hidden: !!p.hiddenAt, deleted: !!p.deletedAt } : null;
    }
    if (type === 'comment') {
      const c = await this.prisma.comment.findUnique({ where: { id }, include: { author: { select: userCardSelect } } });
      return c ? { text: c.text, postId: c.postId, author: toUserCard(c.author, this.storage), hidden: !!c.hiddenAt, deleted: !!c.deletedAt } : null;
    }
    if (type === 'message') {
      const m = await this.prisma.message.findUnique({ where: { id }, include: { sender: { select: userCardSelect } } });
      return m ? { text: m.text, author: toUserCard(m.sender, this.storage), hidden: !!m.hiddenAt, deleted: !!m.deletedAt } : null;
    }
    const u = await this.prisma.user.findUnique({ where: { id }, select: { ...userCardSelect, banned: true, profile: { select: { ...userCardSelect.profile.select, warningCount: true } } } });
    return u ? { author: toUserCard(u, this.storage), banned: !!u.banned, warnings: u.profile?.warningCount ?? 0 } : null;
  }

  async resolve(reportId: string, moderatorId: string, input: ResolveReportInput) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Signalement introuvable.');
    if (report.status !== 'open') throw new ConflictException('Ce signalement est déjà traité.');
    const owner = report.targetUserId;

    if (input.action === 'dismiss') {
      await this.hide(report.targetType, report.targetId, null);
    } else if (input.action === 'hide') {
      await this.hide(report.targetType, report.targetId, new Date());
    } else if (input.action === 'remove') {
      const now = new Date();
      if (report.targetType === 'post') await this.prisma.post.update({ where: { id: report.targetId }, data: { deletedAt: now } });
      if (report.targetType === 'comment') await this.prisma.comment.update({ where: { id: report.targetId }, data: { deletedAt: now } });
      if (report.targetType === 'message') await this.prisma.message.update({ where: { id: report.targetId }, data: { deletedAt: now } });
    }
    if ((input.action === 'warn' || input.action === 'remove') && owner) await this.warn(owner, moderatorId, input.reason, report.id);
    if (input.action === 'suspend' && owner) await this.suspend(owner, moderatorId, input.reason, input.days);

    // Tous les signalements ouverts sur ce même contenu sont clos ensemble.
    const status = input.action === 'dismiss' ? 'dismissed' : 'resolved';
    const others = await this.prisma.report.findMany({
      where: { targetType: report.targetType, targetId: report.targetId, status: 'open' },
      select: { id: true, reporterId: true },
    });
    await this.prisma.report.updateMany({
      where: { id: { in: others.map((o) => o.id) } },
      data: { status, resolvedById: moderatorId, resolution: `${input.action} : ${input.reason}`, resolvedAt: new Date() },
    });
    for (const o of others) await this.notifications.notify({ userId: o.reporterId, type: 'report_resolved', data: { reportId: o.id } });
    await this.log(moderatorId, `report.${input.action}`, report.targetType, report.targetId, { reason: input.reason, reportId });
    return { ok: true, closed: others.length };
  }

  /** Avertissement ; au 3e, suspension automatique de 7 jours. */
  async warn(userId: string, moderatorId: string, reason: string, reportId?: string) {
    await this.prisma.warning.create({ data: { userId, moderatorId, reason, reportId } });
    const profile = await this.prisma.profile.update({ where: { userId }, data: { warningCount: { increment: 1 } } });
    await this.notifications.notify({ userId, type: 'warning', data: { reason, count: profile.warningCount } });
    await this.log(moderatorId, 'user.warn', 'user', userId, { reason });
    if (profile.warningCount % WARNINGS_BEFORE_SUSPENSION === 0) {
      await this.suspend(userId, moderatorId, `${WARNINGS_BEFORE_SUSPENSION} avertissements : ${reason}`, 7);
    }
    return { warnings: profile.warningCount };
  }

  async suspend(userId: string, moderatorId: string, reason: string, days: number) {
    const target = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new NotFoundException('Ce membre n’existe pas.');
    if (target.role === 'admin') throw new ForbiddenException('Impossible de suspendre un administrateur.');
    const until = new Date(Date.now() + days * 86_400_000);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { banned: true, banReason: reason, banExpires: until } }),
      this.prisma.session.deleteMany({ where: { userId } }),
    ]);
    await this.notifications.notify({ userId, type: 'suspension', data: { reason, until: until.toLocaleDateString('fr-FR') } });
    await this.log(moderatorId, 'user.suspend', 'user', userId, { reason, days });
    return { banned: true, until: until.toISOString() };
  }

  async unsuspend(userId: string, moderatorId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { banned: false, banReason: null, banExpires: null } });
    await this.log(moderatorId, 'user.unsuspend', 'user', userId);
    return { banned: false };
  }

  async setRole(userId: string, adminId: string, role: 'user' | 'moderator' | 'admin') {
    if (userId === adminId) throw new BadRequestException('Tu ne peux pas changer ton propre rôle.');
    await this.prisma.user.update({ where: { id: userId }, data: { role } });
    await this.log(adminId, 'user.role', 'user', userId, { role });
    return { role };
  }

  async userDetail(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { ...userCardSelect, email: true, banned: true, banReason: true, banExpires: true, createdAt: true, profile: { select: { ...userCardSelect.profile.select, warningCount: true } }, warnings: { orderBy: { createdAt: 'desc' }, take: 20 } },
    });
    if (!u) throw new NotFoundException('Ce membre n’existe pas.');
    const reports = await this.prisma.report.count({ where: { targetUserId: userId } });
    return {
      ...toUserCard(u, this.storage),
      email: u.email,
      role: u.role,
      banned: !!u.banned,
      banReason: u.banReason,
      banExpires: u.banExpires?.toISOString() ?? null,
      warningCount: u.profile?.warningCount ?? 0,
      warnings: u.warnings.map((w) => ({ id: w.id, reason: w.reason, createdAt: w.createdAt.toISOString() })),
      reportsAgainst: reports,
      createdAt: u.createdAt.toISOString(),
    };
  }

  async stats() {
    const day = new Date(Date.now() - 86_400_000);
    const [users, newUsers, posts, postsToday, openReports, guilds, banned] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: day } } }),
      this.prisma.post.count({ where: { deletedAt: null } }),
      this.prisma.post.count({ where: { createdAt: { gte: day } } }),
      this.prisma.report.count({ where: { status: 'open' } }),
      this.prisma.guild.count(),
      this.prisma.user.count({ where: { banned: true } }),
    ]);
    return { users, newUsers, posts, postsToday, openReports, guilds, banned };
  }

  async logs(cursor: string | undefined, limit: number) {
    const rows = await this.prisma.moderationLog.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...cursorArgs(cursor, limit) });
    return toPage(rows, limit, (r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  private log(moderatorId: string | null, action: string, targetType: string, targetId: string, details?: Record<string, unknown>) {
    return this.prisma.moderationLog.create({
      data: { moderatorId, action, targetType, targetId, details: details as Prisma.InputJsonValue | undefined },
    });
  }
}
