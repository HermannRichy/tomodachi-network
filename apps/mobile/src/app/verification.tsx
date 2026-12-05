import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AuthScreen } from '@/components/auth';
import { Button, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function Verification() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [sent, setSent] = useState(false);
  const resend = async () => {
    if (!DEMO && email) await auth.sendVerificationEmail({ email, callbackURL: '/isekai' });
    setSent(true);
  };
  return (
    <AuthScreen title="Vérifie ton email" mood="surpris" jp="かくにん" sub={<T variant="body-sm" className="mt-1.5 max-w-xs text-center text-ink-muted">Kami-sama a envoyé un lien magique à <T variant="body-sm" weight="bold">{email || 'ton adresse'}</T>. Ouvre-le pour activer ton compte.</T>}>
      <Button size="lg" href="/connexion">J’ai cliqué sur le lien</Button>
      <Button size="lg" variant="glass" onPress={resend} disabled={sent}>{sent ? 'Email renvoyé' : 'Renvoyer l’email'}</Button>
      <T variant="caption" className="text-center text-ink-muted">Pense à regarder dans les spams.</T>
    </AuthScreen>
  );
}
