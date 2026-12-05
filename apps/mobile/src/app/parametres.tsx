import { useMe, useUpdateMe } from '@tomodachi/client';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { View } from 'react-native';
import { Screen } from '@/components/glass';
import { Glass, Kami, Overline, Row, T, Toggle, TopBar } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';
import { setTheme, useTheme } from '@/lib/theme';

export default function Settings() {
  const me = useMe();
  const update = useUpdateMe();
  const theme = useTheme();
  const m = me.data;
  const logout = async () => {
    if (!DEMO) await auth.signOut().catch(() => {});
    router.replace('/bienvenue');
  };
  return (
    <Screen>
      <TopBar title="Paramètres" />
      <View className="gap-4 px-4 pt-3">
        <Overline className="px-1">Apparence</Overline>
        <Glass><Row icon={theme === 'dark' ? 'moon' : 'sun'} title="Mode sombre" sub="Le thème clair reste celui par défaut" right={<Toggle value={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} />} /></Glass>
        <Overline className="px-1">Contenu</Overline>
        <Glass>
          <Row icon="eye-slash" title="Masquer les spoilers" sub="Selon ta progression dans la watchlist" right={<Toggle value={!!m?.hideSpoilers} onChange={(v) => update.mutate({ hideSpoilers: v })} />} />
          <View className="h-px bg-line" />
          <Row icon="bell-simple" title="Notifications push" right={<Toggle value={!!m?.pushEnabled} onChange={(v) => update.mutate({ pushEnabled: v })} />} />
          <View className="h-px bg-line" />
          <Row icon="lock" title="Profil privé" sub="Seuls tes nakama voient tes publications" right={<Toggle value={!!m?.isPrivate} onChange={(v) => update.mutate({ isPrivate: v })} />} />
        </Glass>
        <Overline className="px-1">Compte</Overline>
        <Glass>
          <Row icon="pencil-simple" title="Modifier le profil" href="/modifier-profil" />
          <View className="h-px bg-line" />
          <Row icon="television" title="Ma watchlist" href="/watchlist" />
          <View className="h-px bg-line" />
          <Row icon="handshake" title="Senpai et kohai" href="/senpai" />
          <View className="h-px bg-line" />
          <Row icon="storefront" title="Boutique" sub={m ? `${m.coins} pièces` : undefined} href="/boutique" />
          <View className="h-px bg-line" />
          <Row icon="shield-check" title="Double authentification" sub={m?.twoFactorEnabled ? 'Activée' : 'Désactivée'} href="/deux-facteurs" />
          <View className="h-px bg-line" />
          <Row icon="key" title="Mot de passe" href="/mot-de-passe" />
        </Glass>
        <Glass><Row icon="sign-out" title="Se déconnecter" onPress={logout} danger /></Glass>
        <View className="items-center gap-1 py-4">
          <Kami mood="clin" size={72} animated={false} />
          <T variant="caption" className="text-ink-muted">Tomodachi {Constants.expoConfig?.version} · {DEMO ? 'mode démo' : m?.email}</T>
          <T variant="caption" className="text-ink-muted">Mise à jour {Updates.updateId ? Updates.updateId.slice(0, 8) : 'embarquée'}</T>
        </View>
      </View>
    </Screen>
  );
}
