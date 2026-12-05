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

/** Envoie une image vers le stockage (adresse signée) et renvoie l'identifiant du média. */
export async function uploadImage(api: TomoApi, img: Picked, kind: 'avatar' | 'banner' | 'post' = 'post') {
  const { mediaId, uploadUrl, headers } = await api.presign(kind, img.type, img.size);
  if (uploadUrl) {
    const blob = await (await fetch(img.uri)).blob();
    const res = await fetch(uploadUrl, { method: 'PUT', body: blob, headers });
    if (!res.ok) throw new Error('L’envoi de l’image a échoué. Réessaie.');
  }
  await api.confirmUpload(mediaId);
  return mediaId;
}
