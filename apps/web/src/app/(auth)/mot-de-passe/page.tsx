'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthHeader, authError } from '@/components/auth';
import { Button, Field } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

function Reset() {
  const token = useSearchParams().get('token');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!DEMO) {
      const res = await auth.requestPasswordReset({ email, redirectTo: `${location.origin}/mot-de-passe` });
      if (res.error) return setError(authError(res.error));
    }
    setDone(true);
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await auth.resetPassword({ newPassword: password, token: token! });
    if (res.error) return setError(authError(res.error));
    router.push('/connexion');
  };
  if (token)
    return (
      <form onSubmit={reset} className="flex flex-col gap-4 px-6 pt-6">
        <Field id="password" label="Nouveau mot de passe" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="text-body-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg">Changer le mot de passe</Button>
      </form>
    );
  return done ? (
    <p className="px-8 pt-8 text-center text-body text-ink-muted">Si un compte existe pour <b className="text-ink">{email}</b>, un lien de réinitialisation vient de partir.</p>
  ) : (
    <form onSubmit={request} className="flex flex-col gap-4 px-6 pt-6">
      <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {error && <p role="alert" className="text-body-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg">Envoyer le lien</Button>
    </form>
  );
}

export default function PasswordPage() {
  return (
    <>
      <AuthHeader title="Mot de passe oublié" sub="Ça arrive même aux plus grands senpai." mood="question" back="/connexion" jp="パスワード" />
      <Suspense><Reset /></Suspense>
    </>
  );
}
