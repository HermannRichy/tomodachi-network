import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PresignInput } from '@tomodachi/types';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX = 5 * 1024 * 1024;

/**
 * Envoi d'images en deux temps :
 * 1. POST /uploads/presign → autorisation signée ; l'app envoie le fichier directement au stockage
 *    (R2 : PUT du fichier ; Cloudinary : formulaire POST avec `fields` + le fichier dans « file »).
 * 2. POST /uploads/:id/confirm → l'API vérifie le fichier et le marque prêt.
 */
@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async presign(userId: string, input: PresignInput) {
    this.storage.assertConfigured();
    const pending = await this.prisma.media.count({ where: { ownerId: userId, status: 'pending' } });
    if (pending >= 20) throw new BadRequestException('Trop d’envois en attente. Termine-les ou réessaie plus tard.');
    const key = `${input.kind}/${userId}/${randomUUID()}.${EXT[input.contentType]}`;
    const media = await this.prisma.media.create({
      data: { ownerId: userId, key, kind: input.kind, contentType: input.contentType, size: input.size },
    });
    const target = await this.storage.presignUpload(key, input.contentType, input.size);
    return {
      mediaId: media.id,
      ...target,
      publicUrl: this.storage.url(key),
      expiresIn: 300,
    };
  }

  async confirm(userId: string, mediaId: string) {
    const media = await this.prisma.media.findUnique({ where: { id: mediaId } });
    if (!media || media.ownerId !== userId) throw new NotFoundException('Envoi introuvable.');
    if (media.status === 'ready') return { id: media.id, url: this.storage.url(media.key), kind: media.kind };
    const head = await this.storage.head(media.key);
    if (!head) throw new BadRequestException('Le fichier n’est pas encore arrivé. Renvoie-le puis réessaie.');
    if (head.size > MAX || (head.contentType && !EXT[head.contentType])) {
      await this.storage.delete(media.key);
      await this.prisma.media.delete({ where: { id: media.id } });
      throw new BadRequestException('Image refusée : JPEG, PNG ou WebP de 5 Mo au maximum.');
    }
    await this.prisma.media.update({ where: { id: media.id }, data: { status: 'ready', size: head.size } });
    return { id: media.id, url: this.storage.url(media.key), kind: media.kind };
  }
}
