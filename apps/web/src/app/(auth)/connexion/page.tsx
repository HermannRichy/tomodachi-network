'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthHeader, authError, Divider, FootLink, SocialButtons } from '@/components/auth';
import { Button, Field } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO) return router.push('/feed');
    setBusy(true);
    setError(null);
    const isEmail = email.includes('@');
    const res = isEmail ? await auth.signIn.email({ email, password }) : await auth.signIn.username({ username: email, password });
    setBusy(false);
    if (res.error) return setError(authError(res.error));
    router.push('/feed');
  };
  return (
    <>
      <AuthHeader title="Bon retour !" sub="Kami-sama t’attendait." mood="clin" jp="おかえり" />
      <form onSubmit={submit} className="flex flex-col gap-4 px-6 pt-6">
        <SocialButtons />
        <Divider />
        <Field id="email" label="Email ou pseudo" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field id="password" label="Mot de passe" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Link href="/mot-de-passe" className="-mt-2 self-end text-body-sm font-bold text-primary-strong">Mot de passe oublié ?</Link>
        {error && <p role="alert" className="text-body-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</Button>
        <FootLink text="Pas encore de compte ?" link="S’inscrire" href="/inscription" />
      </form>
    </>
  );
}
