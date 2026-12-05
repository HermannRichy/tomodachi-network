import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AuthScreen, authError, Divider, SocialButtons } from '@/components/auth';
import { Button, Field, LinkText, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function Login() {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (DEMO) return router.replace('/feed');
    setBusy(true);
    setError(null);
    const res = id.includes('@') ? await auth.signIn.email({ email: id.trim(), password }) : await auth.signIn.username({ username: id.trim(), password });
    setBusy(false);
    if (res.error) return setError(authError(res.error));
    if ((res.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) return router.push('/deux-facteurs');
    router.replace('/feed');
  };
  return (
    <AuthScreen title="Bon retour !" sub="Kami-sama t’attendait." mood="clin" jp="おかえり">
      <SocialButtons />
      <Divider />
      <Field label="Email ou pseudo" value={id} onChangeText={setId} autoCapitalize="none" autoComplete="username" textContentType="username" />
      <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
      <View className="-mt-2 items-end"><LinkText href="/mot-de-passe">Mot de passe oublié ?</LinkText></View>
      {error && <T weight="semibold" className="text-body-sm text-danger">{error}</T>}
      <Button size="lg" onPress={submit} loading={busy}>Se connecter</Button>
      <View className="flex-row justify-center gap-1 pt-2"><T variant="body-sm" className="text-ink-muted">Pas encore de compte ?</T><LinkText href="/inscription">S’inscrire</LinkText></View>
    </AuthScreen>
  );
}
