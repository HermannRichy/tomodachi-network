import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AuthScreen, authError, Divider, SocialButtons } from '@/components/auth';
import { Button, Field, LinkText, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function Signup() {
  const [f, setF] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ok = /^[a-z0-9_]{3,20}$/.test(f.username);
  const submit = async () => {
    if (DEMO) return router.replace('/isekai');
    if (!ok) return setError('Pseudo : 3 à 20 caractères, lettres minuscules, chiffres ou _.');
    setBusy(true);
    setError(null);
    const res = await auth.signUp.email({ email: f.email.trim(), password: f.password, name: f.username, username: f.username, callbackURL: '/isekai' });
    setBusy(false);
    if (res.error) return setError(authError(res.error));
    router.push({ pathname: '/verification', params: { email: f.email.trim() } });
  };
  return (
    <AuthScreen title="Rejoins l’aventure" sub="Trois infos et Kami-sama t’invoque dans le monde de Tomodachi." mood="joie" jp="はじめまして">
      <SocialButtons />
      <Divider />
      <Field label="Pseudo" value={f.username} onChangeText={(v) => setF({ ...f, username: v.toLowerCase() })} autoCapitalize="none" hint="Visible par tous, par exemple shin_otaku" error={f.username && !ok ? '3 à 20 caractères : a-z, 0-9 ou _' : undefined} />
      <Field label="Email" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Mot de passe" value={f.password} onChangeText={(v) => setF({ ...f, password: v })} secureTextEntry hint="8 caractères minimum" autoComplete="new-password" />
      {error && <T weight="semibold" className="text-body-sm text-danger">{error}</T>}
      <Button size="lg" onPress={submit} loading={busy}>Créer mon compte</Button>
      <View className="flex-row justify-center gap-1 pt-2"><T variant="body-sm" className="text-ink-muted">Déjà inscrit ?</T><LinkText href="/connexion">Se connecter</LinkText></View>
    </AuthScreen>
  );
}
