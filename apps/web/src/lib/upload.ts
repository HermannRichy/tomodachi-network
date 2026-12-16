import type { TomoApi } from '@tomodachi/client';

/**
 * Envoie une image directement au stockage (autorisation signée par l'API) et renvoie l'identifiant du média.
 * R2 : PUT du fichier brut. Cloudinary : formulaire POST avec les champs signés et le fichier dans « file ».
 */
export async function uploadImage(api: TomoApi, file: File, kind: 'avatar' | 'banner' | 'post' = 'post'): Promise<string> {
  const type = (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/jpeg') as 'image/jpeg' | 'image/png' | 'image/webp';
  const { mediaId, uploadUrl, headers, method = 'PUT', fields } = await api.presign(kind, type, file.size);
  if (uploadUrl) {
    let res: Response;
    if (method === 'POST') {
      const form = new FormData();
      Object.entries(fields ?? {}).forEach(([k, v]) => form.append(k, v));
      form.append('file', file);
      res = await fetch(uploadUrl, { method: 'POST', body: form });
    } else {
      res = await fetch(uploadUrl, { method: 'PUT', body: file, headers });
    }
    if (!res.ok) throw new Error('L’envoi de l’image a échoué. Réessaie.');
  }
  await api.confirmUpload(mediaId);
  return mediaId;
}
