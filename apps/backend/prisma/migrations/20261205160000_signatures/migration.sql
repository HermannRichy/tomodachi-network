-- CreateEnum
CREATE TYPE "PostLayout" AS ENUM ('grid', 'manga');

-- CreateEnum
CREATE TYPE "MessageKind" AS ENUM ('text', 'sticker');

-- CreateEnum
CREATE TYPE "VersusSide" AS ENUM ('left', 'right');

-- CreateEnum
CREATE TYPE "WatchPartyStatus" AS ENUM ('scheduled', 'live', 'paused', 'ended');

-- AlterEnum
ALTER TYPE "ReactionKind" ADD VALUE 'bof';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'badge_earned';
ALTER TYPE "NotificationType" ADD VALUE 'watch_party';

-- AlterTable
ALTER TABLE "post" ADD COLUMN     "bofCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "layout" "PostLayout" NOT NULL DEFAULT 'grid';

-- AlterTable
ALTER TABLE "message" ADD COLUMN     "kind" "MessageKind" NOT NULL DEFAULT 'text',
ADD COLUMN     "sticker" TEXT;

-- CreateTable
CREATE TABLE "versus" (
    "postId" TEXT NOT NULL,
    "leftLabel" TEXT NOT NULL,
    "leftSub" TEXT,
    "leftMedia" TEXT,
    "rightLabel" TEXT NOT NULL,
    "rightSub" TEXT,
    "rightMedia" TEXT,
    "leftVotes" INTEGER NOT NULL DEFAULT 0,
    "rightVotes" INTEGER NOT NULL DEFAULT 0,
    "endsAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "versus_pkey" PRIMARY KEY ("postId")
);

-- CreateTable
CREATE TABLE "versus_vote" (
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "side" "VersusSide" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "versus_vote_pkey" PRIMARY KEY ("userId","postId")
);

-- CreateTable
CREATE TABLE "episode_moment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "animeId" TEXT NOT NULL,
    "episode" INTEGER NOT NULL,
    "atSeconds" INTEGER NOT NULL,
    "kind" "ReactionKind" NOT NULL DEFAULT 'sugoi',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "episode_moment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "omikuji_draw" (
    "userId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "fortune" TEXT NOT NULL,
    "animeId" TEXT,
    "claimedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "omikuji_draw_pkey" PRIMARY KEY ("userId","day")
);

-- CreateTable
CREATE TABLE "badge" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "badge_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "user_badge" (
    "userId" TEXT NOT NULL,
    "badgeSlug" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_badge_pkey" PRIMARY KEY ("userId","badgeSlug")
);

-- CreateTable
CREATE TABLE "watch_party" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guildId" TEXT,
    "animeId" TEXT NOT NULL,
    "episode" INTEGER NOT NULL,
    "title" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "status" "WatchPartyStatus" NOT NULL DEFAULT 'scheduled',
    "position" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watch_party_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watch_party_member" (
    "partyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watch_party_member_pkey" PRIMARY KEY ("partyId","userId")
);

-- CreateTable
CREATE TABLE "danmaku" (
    "id" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "atSeconds" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "danmaku_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "episode_moment_animeId_episode_idx" ON "episode_moment"("animeId", "episode");

-- CreateIndex
CREATE INDEX "watch_party_guildId_startsAt_idx" ON "watch_party"("guildId", "startsAt");

-- CreateIndex
CREATE INDEX "danmaku_partyId_atSeconds_idx" ON "danmaku"("partyId", "atSeconds");

-- AddForeignKey
ALTER TABLE "versus" ADD CONSTRAINT "versus_postId_fkey" FOREIGN KEY ("postId") REFERENCES "post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "versus_vote" ADD CONSTRAINT "versus_vote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "versus_vote" ADD CONSTRAINT "versus_vote_postId_fkey" FOREIGN KEY ("postId") REFERENCES "post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "episode_moment" ADD CONSTRAINT "episode_moment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "episode_moment" ADD CONSTRAINT "episode_moment_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "omikuji_draw" ADD CONSTRAINT "omikuji_draw_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badge" ADD CONSTRAINT "user_badge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badge" ADD CONSTRAINT "user_badge_badgeSlug_fkey" FOREIGN KEY ("badgeSlug") REFERENCES "badge"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_party" ADD CONSTRAINT "watch_party_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_party" ADD CONSTRAINT "watch_party_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_party" ADD CONSTRAINT "watch_party_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_party_member" ADD CONSTRAINT "watch_party_member_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "watch_party"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_party_member" ADD CONSTRAINT "watch_party_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "danmaku" ADD CONSTRAINT "danmaku_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "watch_party"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "danmaku" ADD CONSTRAINT "danmaku_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
