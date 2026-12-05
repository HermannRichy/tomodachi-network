'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthHeader, authError, Divider, FootLink, SocialButtons } from '@/components/auth';
import { Button, Field } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function SignupPage() {
  const router = useRouter();
  const [f, setF] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const usernameOk = /^[a-z0-9_]{3,20}$/.test(f.username);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO) return router.push('/isekai');
    if (!usernameOk) return setError('Pseudo : 3 à 20 caractères, lettres minuscules, chiffres ou _.');
    setBusy(true);
    setError(null);
    const res = await auth.signUp.email({ email: f.email, password: f.password, name: f.username, username: f.username, callbackURL: `${location.origin}/isekai` });
    setBusy(false);
    if (res.error) return setError(authError(res.error));
    router.push(`/verification?email=${encodeURIComponent(f.email)}`);
  };
  return (
    <>
      <AuthHeader title="Rejoins l’aventure" sub="Trois infos et Kami-sama t’invoque dans le monde de Tomodachi." mood="joie" jp="はじめまして" />
      <form onSubmit={submit} className="flex flex-col gap-4 px-6 pt-6">
        <SocialButtons />
        <Divider />
        <Field id="username" label="Pseudo" autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} hint="Visible par tous, par exemple shin_otaku" error={f.username && !usernameOk ? '3 à 20 caractères : a-z, 0-9 ou _' : undefined} required />
        <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <Field id="password" label="Mot de passe" type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} hint="8 caractères minimum" required />
        {error && <p role="alert" className="text-body-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</Button>
        <FootLink text="Déjà inscrit ?" link="Se connecter" href="/connexion" />
      </form>
    </>
  );
}
