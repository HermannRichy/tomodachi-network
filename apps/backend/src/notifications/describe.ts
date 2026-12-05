import type { NotificationType } from '../generated/prisma/client.js';

type Data = Record<string, unknown>;

/** Texte lisible d'une notification (liste et notification push). */
export function describe(type: NotificationType, actor: string | null, data: Data): { title: string; body: string } {
  const who = actor ?? 'Quelqu’un';
  const reaction = { sugoi: 'Sugoi', kawaii: 'Kawaii', nani: 'Nani' }[String(data.kind)] ?? 'une réaction';
  switch (type) {
    case 'reaction':
      return { title: 'Nouvelle réaction', body: `${who} a réagi ${reaction} à ta publication.` };
    case 'comment':
      return { title: 'Nouveau commentaire', body: `${who} a commenté : ${String(data.excerpt ?? '')}` };
    case 'reply':
      return { title: 'Nouvelle réponse', body: `${who} t’a répondu : ${String(data.excerpt ?? '')}` };
    case 'follow':
      return { title: 'Nouveau nakama', body: `${who} te suit.` };
    case 'follow_request':
      return { title: 'Demande de nakama', body: `${who} veut te suivre.` };
    case 'follow_accepted':
      return { title: 'Demande acceptée', body: `${who} a accepté ta demande.` };
    case 'message':
      return { title: who, body: String(data.excerpt ?? 'Nouveau message') };
    case 'level_up':
      return { title: 'Niveau supérieur !', body: `Tu passes niveau ${String(data.level)}. +${String(data.coins)} pièces.` };
    case 'challenge_completed':
      return { title: 'Défi réussi', body: `« ${String(data.label)} » est terminé. Va chercher ta récompense.` };
    case 'guild_join':
      return { title: 'Guild', body: `${who} a rejoint ${String(data.guildName ?? 'ta guild')}.` };
    case 'guild_request':
      return { title: 'Guild', body: `${who} demande à rejoindre ${String(data.guildName ?? 'ta guild')}.` };
    case 'mentorship_request':
      return { title: 'Parrainage', body: `${who} propose de devenir ton senpai.` };
    case 'mentorship_accepted':
      return { title: 'Parrainage', body: `${who} est maintenant ton kohai.` };
    case 'warning':
      return { title: 'Avertissement de Kami-sama', body: String(data.reason ?? 'Respecte les règles de la communauté.') };
    case 'suspension':
      return { title: 'Compte suspendu', body: `Suspension jusqu’au ${String(data.until ?? '')}.` };
    case 'badge_earned':
      return { title: 'Nouveau badge', body: `Tu as obtenu le badge « ${String(data.name ?? '')} ».` };
    case 'watch_party':
      return { title: 'Watch party', body: `${who} lance une watch party : ${String(data.title ?? '')}.` };
    case 'report_resolved':
      return { title: 'Signalement traité', body: 'Kami-sama a traité ton signalement. Merci !' };
    default:
      return { title: 'Tomodachi', body: String(data.body ?? '') };
  }
}
