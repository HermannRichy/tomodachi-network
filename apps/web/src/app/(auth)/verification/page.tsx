'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthHeader } from '@/components/auth';
import { Button } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

function Verify() {
  const email = useSearchParams().get('email') ?? '';
  const [sent, setSent] = useState(false);
  const resend = async () => {
    if (!DEMO && email) await auth.sendVerificationEmail({ email, callbackURL: `${location.origin}/isekai` });
    setSent(true);
  };
  return (
    <>
      <AuthHeader title="Vérifie ton email" mood="surpris" back="/inscription" jp="かくにん" sub={<>Kami-sama a envoyé un lien magique à <b className="text-ink">{email || 'ton adresse'}</b>. Clique dessus pour activer ton compte.</>} />
      <div className="flex flex-col gap-2.5 px-6 pt-8">
        <Button size="lg" href="/connexion">J’ai cliqué sur le lien</Button>
        <Button size="lg" variant="glass" onClick={resend} disabled={sent}>{sent ? 'Email renvoyé' : 'Renvoyer l’email'}</Button>
        <p className="pt-2 text-center text-caption text-ink-muted">Pense à regarder dans les spams.</p>
      </div>
    </>
  );
}

export default function VerificationPage() {
  return <Suspense><Verify /></Suspense>;
}
