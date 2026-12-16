import type { TomoApi } from '@tomodachi/client';
import * as ImagePicker from 'expo-image-picker';

export type Picked = { uri: string; type: 'image/jpeg' | 'image/png' | 'image/webp'; size: number };

/** Ouvre la galerie (jusqu'à `max` images). */
export async function pickImages(max = 4): Promise<Picked[]> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: max > 1, selectionLimit: max, quality: 0.85 });
  if (res.canceled) return [];
  return res.assets.map((a) => ({
    uri: a.uri,
    type: a.mimeType === 'image/png' ? 'image/png' : a.mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg',
    size: a.fileSize ?? 1_000_000,
  }));
}

/**
 * Envoie une image directement au stockage (autorisation signée par l'API) et renvoie l'identifiant du média.
 * R2 : PUT du fichier brut. Cloudinary : formulaire POST avec les champs signés et le fichier dans « file ».
 */
export async function uploadImage(api: TomoApi, img: Picked, kind: 'avatar' | 'banner' | 'post' = 'post') {
  const { mediaId, uploadUrl, headers, method = 'PUT', fields } = await api.presign(kind, img.type, img.size);
  if (uploadUrl) {
    let res: Response;
    if (method === 'POST') {
      const form = new FormData();
      Object.entries(fields ?? {}).forEach(([k, v]) => form.append(k, v));
      const ext = img.type === 'image/png' ? 'png' : img.type === 'image/webp' ? 'webp' : 'jpg';
      // React Native : un fichier local se joint au formulaire avec son adresse, son nom et son type.
      form.append('file', { uri: img.uri, name: `image.${ext}`, type: img.type } as unknown as Blob);
      res = await fetch(uploadUrl, { method: 'POST', body: form });
    } else {
      const blob = await (await fetch(img.uri)).blob();
      res = await fetch(uploadUrl, { method: 'PUT', body: blob, headers });
    }
    if (!res.ok) throw new Error('L’envoi de l’image a échoué. Réessaie.');
  }
  await api.confirmUpload(mediaId);
  return mediaId;
}
