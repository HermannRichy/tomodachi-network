import { DeleteObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../config/env.js';
import { cloudinarySignature, publicIdOf } from './cloudinary.js';

/** Comment l'app doit déposer le fichier : PUT du fichier brut (R2) ou formulaire POST (Cloudinary). */
export interface UploadTarget {
  uploadUrl: string;
  method: 'PUT' | 'POST';
  headers: Record<string, string>;
  /** Champs à joindre au formulaire (POST), le fichier allant dans le champ « file ». */
  fields?: Record<string, string>;
}

interface Cloudinary {
  cloud: string;
  key: string;
  secret: string;
}

const cloudinary: Cloudinary | null =
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? { cloud: env.CLOUDINARY_CLOUD_NAME, key: env.CLOUDINARY_API_KEY, secret: env.CLOUDINARY_API_SECRET }
    : null;

/**
 * Le stockage des images : Cloudflare R2 (compatible S3) ou Cloudinary, au choix par les variables.
 * Le téléphone envoie l'image directement au stockage avec une autorisation signée : l'API ne porte jamais le fichier.
 */
@Injectable()
export class StorageService {
  private readonly cloudinary = cloudinary;
  private readonly client =
    !cloudinary && env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET
      ? new S3Client({
          region: 'auto',
          endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
        })
      : null;

  get configured() {
    return this.cloudinary !== null || this.client !== null;
  }

  /** Erreur 503 lisible si aucun stockage n'est configuré. */
  assertConfigured() {
    if (!this.configured) throw new ServiceUnavailableException("L'envoi d'images n'est pas encore configuré.");
  }

  private require(): S3Client {
    if (!this.client) throw new ServiceUnavailableException("L'envoi d'images n'est pas encore configuré.");
    return this.client;
  }

  /** Adresse publique d'un fichier. */
  url(key: string | null | undefined): string | null {
    if (!key) return null;
    if (/^https?:\/\//.test(key)) return key;
    if (this.cloudinary) return `https://res.cloudinary.com/${this.cloudinary.cloud}/image/upload/${key}`;
    const base = env.CDN_PUBLIC_URL?.replace(/\/$/, '');
    return base ? `${base}/${key}` : null;
  }

  /** Autorisation, valable 5 minutes, pour déposer un fichier précis. */
  async presignUpload(key: string, contentType: string, size: number): Promise<UploadTarget> {
    if (this.cloudinary) {
      const c = this.cloudinary;
      const params = { allowed_formats: 'jpg,png,webp', public_id: publicIdOf(key), timestamp: Math.floor(Date.now() / 1000) };
      return {
        uploadUrl: `https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`,
        method: 'POST',
        headers: {},
        fields: { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: c.key, signature: cloudinarySignature(params, c.secret) },
      };
    }
    return { uploadUrl: await this.presignPut(key, contentType, size), method: 'PUT', headers: { 'Content-Type': contentType } };
  }

  /** R2 : adresse signée pour déposer le fichier avec un PUT. */
  async presignPut(key: string, contentType: string, size: number): Promise<string> {
    const cmd = new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, ContentType: contentType, ContentLength: size });
    return getSignedUrl(this.require(), cmd, { expiresIn: 300 });
  }

  /** Taille et type du fichier déposé, ou null s'il n'existe pas. */
  async head(key: string): Promise<{ size: number; contentType: string | undefined } | null> {
    if (this.cloudinary) {
      const res = await fetch(this.url(key)!, { method: 'HEAD' });
      if (res.status === 404) return null;
      if (!res.ok) throw new ServiceUnavailableException('Le stockage des images ne répond pas. Réessaie.');
      return { size: Number(res.headers.get('content-length') ?? 0), contentType: res.headers.get('content-type') ?? undefined };
    }
    try {
      const res = await this.require().send(new HeadObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
      return { size: res.ContentLength ?? 0, contentType: res.ContentType };
    } catch (e) {
      if ((e as { name?: string }).name === 'NotFound') return null;
      throw e;
    }
  }

  async delete(key: string) {
    if (this.cloudinary) {
      const c = this.cloudinary;
      const params = { public_id: publicIdOf(key), timestamp: Math.floor(Date.now() / 1000) };
      const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: c.key, signature: cloudinarySignature(params, c.secret) });
      await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/destroy`, { method: 'POST', body });
      return;
    }
    if (!this.client) return;
    await this.client.send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
  }
}
