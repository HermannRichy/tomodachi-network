import { createHash } from 'node:crypto';

/** Identifiant Cloudinary d'un fichier : la clé sans son extension (post/<membre>/<uuid>). */
export const publicIdOf = (key: string) => key.replace(/\.[a-z0-9]+$/i, '');

/** Signature Cloudinary : paramètres triés « a=1&b=2 » suivis du secret, en SHA-1. */
export function cloudinarySignature(params: Record<string, string | number>, secret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(payload + secret).digest('hex');
}
