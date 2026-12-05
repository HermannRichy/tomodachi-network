'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { AuthHeader, authError } from '@/components/auth';
import { Button } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState<string | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, '').slice(-1);
    const next = [...code];
    next[i] = d;
    setCode(next);
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO) return router.push('/feed');
    const res = await auth.twoFactor.verifyTotp({ code: code.join('') });
    if (res.error) return setError(authError(res.error));
    router.push('/feed');
  };
  return (
    <>
      <AuthHeader title="Double vérification" sub="Entre le code à 6 chiffres de ton application d’authentification." mood="question" back="/connexion" jp="にだんかい" />
      <form onSubmit={submit} className="flex flex-col gap-5 px-6 pt-8">
        <div className="flex justify-center gap-2" onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t.length === 6) { setCode(t.split('')); e.preventDefault(); } }}>
          {code.map((c, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              value={c}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => e.key === 'Backspace' && !c && i > 0 && refs.current[i - 1]?.focus()}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Chiffre ${i + 1}`}
              className="font-display glass h-14 w-12 rounded-lg text-center text-[22px] font-semibold outline-none focus:ring-2 focus:ring-primary"
            />
          ))}
        </div>
        {error && <p role="alert" className="text-center text-body-sm font-semibold text-danger">{error}</p>}
        <Button type="submit" size="lg" disabled={code.join('').length < 6}>Valider</Button>
      </form>
    </>
  );
}
