'use client';
import { useRouter } from 'next/navigation';
import { useMe, useUpdateMe } from '@tomodachi/client';
import { Toggle } from '@/components/tabs';
import { Card, Kami, Overline, Row, TopBar } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';
import { useTheme } from '@/lib/theme';

export default function SettingsPage() {
  const me = useMe();
  const update = useUpdateMe();
  const [theme, setTheme] = useTheme();
  const router = useRouter();
  const m = me.data;
  const logout = async () => {
    if (!DEMO) await auth.signOut().catch(() => {});
    router.push('/');
  };
  return (
    <>
      <TopBar title="Paramètres" back="/profil" />
      <div className="flex flex-col gap-5 px-4 pt-3">
        <Overline className="px-1">Apparence</Overline>
        <Card className="overflow-hidden">
          <Row icon={theme === 'dark' ? 'moon' : 'sun'} title="Mode sombre" sub="Le thème clair reste celui par défaut" right={<Toggle checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} label="Mode sombre" />} />
        </Card>
        <Overline className="px-1">Contenu</Overline>
        <Card className="divide-y divide-line overflow-hidden">
          <Row icon="eye-slash" title="Masquer les spoilers" sub="Selon ta progression dans la watchlist" right={<Toggle checked={!!m?.hideSpoilers} onChange={(v) => update.mutate({ hideSpoilers: v })} label="Masquer les spoilers" />} />
          <Row icon="bell-simple" title="Notifications push" right={<Toggle checked={!!m?.pushEnabled} onChange={(v) => update.mutate({ pushEnabled: v })} label="Notifications push" />} />
          <Row icon="lock" title="Profil privé" sub="Seuls tes nakama voient tes publications" right={<Toggle checked={!!m?.isPrivate} onChange={(v) => update.mutate({ isPrivate: v })} label="Profil privé" />} />
        </Card>
        <Overline className="px-1">Compte</Overline>
        <Card className="divide-y divide-line overflow-hidden">
          <Row icon="pencil-simple" title="Modifier le profil" href="/modifier-profil" />
          <Row icon="television" title="Ma watchlist" href="/watchlist" />
          <Row icon="handshake" title="Senpai et kohai" href="/senpai" />
          <Row icon="storefront" title="Boutique" sub={m ? `${m.coins} pièces` : undefined} href="/boutique" />
          <Row icon="shield-check" title="Double authentification" sub={m?.twoFactorEnabled ? 'Activée' : 'Désactivée'} href="/deux-facteurs" />
          <Row icon="key" title="Mot de passe" href="/mot-de-passe" />
        </Card>
        <Card className="overflow-hidden">
          <Row icon="sign-out" title="Se déconnecter" onClick={logout} danger />
        </Card>
        <div className="flex flex-col items-center gap-1 py-4 text-center">
          <Kami mood="clin" size={72} animated={false} />
          <p className="text-caption text-ink-muted">Tomodachi · {DEMO ? 'mode démo' : m?.email}</p>
        </div>
      </div>
    </>
  );
}
