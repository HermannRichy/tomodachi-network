'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useApi } from '@tomodachi/client';
import { Button, cx, IconButton, Kami } from '@/components/ui';

const reasons = [
  ['spoiler', 'Spoiler non masqué'],
  ['harcelement', 'Harcèlement ou insulte'],
  ['choquant', 'Contenu choquant'],
  ['spam', 'Spam ou arnaque'],
  ['faux', 'Fausse information ou faux compte'],
  ['autre', 'Autre chose'],
] as const;

function Report() {
  const post = useSearchParams().get('post');
  const router = useRouter();
  const api = useApi();
  const [reason, setReason] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const submit = async () => {
    if (post && reason) await api.report({ targetType: 'post', targetId: post, reason: reason as (typeof reasons)[number][0] }).catch(() => {});
    setDone(true);
  };
  if (done)
    return (
      <div className="flex flex-col items-center px-6 pt-10 text-center">
        <Kami mood="joie" size={160} />
        <h1 className="font-display mt-2 text-title">Merci, nakama</h1>
        <p className="mt-2 max-w-xs text-body text-ink-muted">Kami-sama examine ton signalement. Au 3e signalement, le contenu est masqué automatiquement.</p>
        <Button size="lg" className="mt-6 w-full max-w-xs" onClick={() => router.back()}>Retour</Button>
      </div>
    );
  return (
    <div className="flex flex-col px-5">
      <div className="flex flex-col items-center pt-2 text-center">
        <Kami mood="question" size={130} />
        <h1 className="font-display mt-1 text-title">Que se passe-t-il ?</h1>
        <p className="mt-1.5 text-body-sm text-ink-muted">Ton signalement reste anonyme.</p>
      </div>
      <div className="mt-5 flex flex-col gap-2" role="radiogroup">
        {reasons.map(([id, label]) => (
          <button key={id} type="button" role="radio" aria-checked={reason === id} onClick={() => setReason(id)} className={cx('flex min-h-14 items-center gap-3 rounded-lg px-4 text-left text-[15px] font-bold', reason === id ? 'bg-primary text-white' : 'glass')}>
            <span className={cx('size-5 rounded-full border-2', reason === id ? 'border-white bg-white shadow-[inset_0_0_0_4px_#8443FF]' : 'border-lilac')} />
            {label}
          </button>
        ))}
      </div>
      <Button size="lg" className="mt-6 mb-8" disabled={!reason} onClick={submit}>Envoyer le signalement</Button>
    </div>
  );
}

export default function ReportPage() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="px-5 pt-[max(env(safe-area-inset-top),20px)]"><IconButton icon="x" label="Fermer" onClick={() => history.back()} /></div>
      <Suspense><Report /></Suspense>
    </div>
  );
}
