import type { Prisma } from '../generated/prisma/client.js';
import type { StorageService } from '../storage/storage.service.js';
import { powerLevel } from '../gamification/levels.js';

/** Ce qu'il faut charger pour afficher un membre en résumé. */
export const userCardSelect = {
  id: true,
  username: true,
  displayUsername: true,
  name: true,
  image: true,
  role: true,
  profile: {
    select: { displayName: true, avatarKey: true, playerClass: true, level: true, exp: true, isPrivate: true, bio: true },
  },
  guildMembership: { select: { role: true, guild: { select: { id: true, slug: true, name: true, emblemColor: true } } } },
} satisfies Prisma.UserSelect;

export type UserCardRow = Prisma.UserGetPayload<{ select: typeof userCardSelect }>;

export function toUserCard(u: UserCardRow, storage: StorageService) {
  const p = u.profile;
  return {
    id: u.id,
    username: u.username ?? u.id,
    displayName: p?.displayName ?? u.name,
    avatarUrl: storage.url(p?.avatarKey) ?? u.image ?? null,
    playerClass: p?.playerClass ?? 'stratege',
    level: p?.level ?? 1,
    exp: p?.exp ?? 0,
    powerLevel: powerLevel(p?.exp ?? 0, p?.level ?? 1),
    isPrivate: p?.isPrivate ?? false,
    bio: p?.bio ?? null,
    isStaff: u.role === 'admin' || u.role === 'moderator',
    guild: u.guildMembership
      ? { ...u.guildMembership.guild, role: u.guildMembership.role }
      : null,
  };
}

export type UserCard = ReturnType<typeof toUserCard>;
