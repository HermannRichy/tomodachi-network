import { DeleteObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../config/env.js';

/**
 * Le stockage des images (Cloudflare R2, compatible S3).
 * Le téléphone envoie l'image directement à R2 avec une adresse signée : l'API ne porte jamais le fichier.
 */
@Injectable()
export class StorageService {
  private readonly client =
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET
      ? new S3Client({
          region: 'auto',
          endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
        })
      : null;

  get configured() {
    return this.client !== null;
  }

  /** Erreur 503 lisible si R2 n'est pas configuré. */
  assertConfigured() {
    this.require();
  }

  private require(): S3Client {
    if (!this.client) throw new ServiceUnavailableException("L'envoi d'images n'est pas encore configuré.");
    return this.client;
  }

  /** Adresse publique d'un fichier. */
  url(key: string | null | undefined): string | null {
    if (!key) return null;
    if (/^https?:\/\//.test(key)) return key;
    const base = env.CDN_PUBLIC_URL?.replace(/\/$/, '');
    return base ? `${base}/${key}` : null;
  }

  /** Adresse signée, valable 5 minutes, pour déposer un fichier précis. */
  async presignPut(key: string, contentType: string, size: number): Promise<string> {
    const cmd = new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, ContentType: contentType, ContentLength: size });
    return getSignedUrl(this.require(), cmd, { expiresIn: 300 });
  }

  /** Taille et type du fichier déposé, ou null s'il n'existe pas. */
  async head(key: string): Promise<{ size: number; contentType: string | undefined } | null> {
    try {
      const res = await this.require().send(new HeadObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
      return { size: res.ContentLength ?? 0, contentType: res.ContentType };
    } catch (e) {
      if ((e as { name?: string }).name === 'NotFound') return null;
      throw e;
    }
  }

  async delete(key: string) {
    if (!this.client) return;
    await this.client.send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
  }
}
