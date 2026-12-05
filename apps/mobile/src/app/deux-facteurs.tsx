import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { AuthScreen, authError } from '@/components/auth';
import { Button, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';
import { useTokens } from '@/lib/theme';

export default function TwoFactor() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const t = useTokens();
  const submit = async () => {
    if (DEMO) return router.replace('/feed');
    const res = await auth.twoFactor.verifyTotp({ code });
    if (res.error) return setError(authError(res.error));
    router.replace('/feed');
  };
  return (
    <AuthScreen title="Double vérification" sub="Entre le code à 6 chiffres de ton application d’authentification." mood="question" jp="にだんかい">
      <TextInput
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        placeholder="000000"
        placeholderTextColor={t.lilac}
        accessibilityLabel="Code à 6 chiffres"
        className="h-16 rounded-lg border border-line bg-surface text-center font-display text-[28px] tracking-[10px] text-ink"
      />
      {error && <T weight="semibold" className="text-center text-body-sm text-danger">{error}</T>}
      <Button size="lg" onPress={submit} disabled={code.length < 6}>Valider</Button>
    </AuthScreen>
  );
}
