-- CreateEnum
CREATE TYPE "WatchSeal" AS ENUM ('pepite', 'poignant', 'fou_rire', 'chill');

-- AlterTable
ALTER TABLE "anime" ADD COLUMN     "prequelId" TEXT;

-- AlterTable
ALTER TABLE "watchlist_entry" ADD COLUMN     "finishedAt" TIMESTAMP(3),
ADD COLUMN     "note" TEXT,
ADD COLUMN     "seals" "WatchSeal"[] DEFAULT ARRAY[]::"WatchSeal"[];

-- Les animes déjà terminés gardent leur date de dernière mise à jour comme date de fin.
UPDATE "watchlist_entry" SET "finishedAt" = "updatedAt" WHERE "status" = 'completed';

-- CreateTable
CREATE TABLE "grimoire" (
    "userId" TEXT NOT NULL,
    "leaves" INTEGER NOT NULL,
    "magic" TEXT NOT NULL,
    "drawnAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grimoire_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "watch_log" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "animeId" TEXT NOT NULL,
    "episodes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watch_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "watch_log_userId_createdAt_idx" ON "watch_log"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "grimoire" ADD CONSTRAINT "grimoire_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_log" ADD CONSTRAINT "watch_log_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_log" ADD CONSTRAINT "watch_log_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;
