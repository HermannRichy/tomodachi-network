import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AuthScreen, authError } from '@/components/auth';
import { Button, Field, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { API_URL, DEMO } from '@/lib/config';

export default function Password() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = async () => {
    if (!DEMO) {
      const res = await auth.requestPasswordReset({ email: email.trim(), redirectTo: `${process.env.EXPO_PUBLIC_WEB_URL ?? API_URL}/mot-de-passe` });
      if (res.error) return setError(authError(res.error));
    }
    setDone(true);
  };
  const reset = async () => {
    const res = await auth.resetPassword({ newPassword: password, token: token! });
    if (res.error) return setError(authError(res.error));
    router.replace('/connexion');
  };
  return (
    <AuthScreen title="Mot de passe oublié" sub="Ça arrive même aux plus grands senpai." mood="question" jp="パスワード">
      {token ? (
        <>
          <Field label="Nouveau mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
          {error && <T weight="semibold" className="text-body-sm text-danger">{error}</T>}
          <Button size="lg" onPress={reset}>Changer le mot de passe</Button>
        </>
      ) : done ? (
        <T className="text-center text-ink-muted">Si un compte existe pour {email}, un lien de réinitialisation vient de partir.</T>
      ) : (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          {error && <T weight="semibold" className="text-body-sm text-danger">{error}</T>}
          <Button size="lg" onPress={request}>Envoyer le lien</Button>
        </>
      )}
    </AuthScreen>
  );
}
