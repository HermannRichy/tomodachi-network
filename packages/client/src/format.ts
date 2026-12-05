// Petits formatages partagés (français).
import type { PlayerClassId, Rarity, ReactionKind } from '@tomodachi/types';

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'à l’instant';
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return 'hier';
  if (d < 7) return `il y a ${d} j`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** 1284 → « 1,3 k ». */
export function compact(n: number): string {
  if (n < 1000) return String(n);
  return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace('.', ',').replace(',0', '')} k`;
}

/** 822 → « 13:42 ». */
export function timecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export const classLabel: Record<PlayerClassId, string> = { stratege: 'Stratège', mage: 'Mage', guerrier: 'Guerrier', barde: 'Barde' };
export const rarityLabel: Record<Rarity, string> = { recrue: 'Nouvelle recrue', commune: 'Commune', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire' };

/** Réactions : icône Phosphor, libellé, onomatopée japonaise de l'impact frame. */
export const reactionMeta: Record<ReactionKind, { label: string; icon: 'sparkle' | 'heart' | 'question' | 'thumbs-down'; jp: string; shout: string }> = {
  sugoi: { label: 'Sugoi', icon: 'sparkle', jp: 'スゴイ', shout: 'SUGOI!' },
  kawaii: { label: 'Kawaii', icon: 'heart', jp: 'カワイイ', shout: 'KAWAII!' },
  nani: { label: 'Nani', icon: 'question', jp: 'なに', shout: 'NANI?!' },
  bof: { label: 'Bof', icon: 'thumbs-down', jp: 'ふーん', shout: 'BOF…' },
};
export const reactionKinds: ReactionKind[] = ['sugoi', 'kawaii', 'nani', 'bof'];

/** Repère « épisode 12 », « ép. 12 », « ep12 », « S2E5 » dans un texte (même règle que l'API). */
export function detectSpoilerEpisode(text: string): number | null {
  const t = text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const m = t.match(/\b(?:episode|ep|eps)\.?\s*(\d{1,4})\b/) ?? t.match(/\bs\d{1,2}\s*e(\d{1,4})\b/);
  return m ? Number(m[1]) : null;
}

/** Katakana décoratifs des écrans (écrits à la verticale). */
export const screenJp = {
  fil: 'フィード', explorer: '探索', messages: 'メッセージ', notifications: 'おしらせ', guild: 'ギルド', arc: 'シーズン', profil: 'プロフィール',
  publication: '投稿', conversation: '会話', anime: 'アニメ', bienvenue: 'ようこそ', omikuji: 'おみくじ', watchParty: '上映会', radar: 'なかま',
  badges: 'バッジ', isekai: '異世界', versus: '対決', rediger: '書く', veille: 'おやすみ', parametres: '設定', quiz: 'クイズ', watchlist: 'リスト',
} as const;
