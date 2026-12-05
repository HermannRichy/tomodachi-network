import type { TomoApi } from '@tomodachi/client';

/** Envoie une image vers le stockage (adresse signée R2) et renvoie l'identifiant du média. */
export async function uploadImage(api: TomoApi, file: File, kind: 'avatar' | 'banner' | 'post' = 'post'): Promise<string> {
  const type = (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/jpeg') as 'image/jpeg' | 'image/png' | 'image/webp';
  const { mediaId, uploadUrl, headers } = await api.presign(kind, type, file.size);
  if (uploadUrl) {
    const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers });
    if (!res.ok) throw new Error('L’envoi de l’image a échoué. Réessaie.');
  }
  await api.confirmUpload(mediaId);
  return mediaId;
}
