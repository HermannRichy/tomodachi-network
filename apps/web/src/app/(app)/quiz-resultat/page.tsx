'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Button, JpMark, Kami } from '@/components/ui';

function Result() {
  const p = useSearchParams();
  const score = Number(p.get('score') ?? 0);
  const total = Number(p.get('total') ?? 7);
  const ratio = total ? score / total : 0;
  const title = ratio === 1 ? 'Score parfait !' : ratio >= 0.7 ? 'Vrai otaku' : ratio >= 0.4 ? 'Pas mal du tout' : 'Kohai en formation';
  return (
    <div className="flex flex-col items-center px-6 pt-[max(env(safe-area-inset-top),48px)] text-center">
      <Kami mood={ratio >= 0.7 ? 'joie' : ratio >= 0.4 ? 'clin' : 'surpris'} size={170} />
      <p className="font-display mt-2 text-[64px] leading-none font-bold text-primary">{score}<span className="text-[28px] text-ink-muted">/{total}</span></p>
      <h1 className="font-display mt-3 text-title">{title}</h1>
      <p className="mt-2 max-w-xs text-body-sm text-ink-muted">+{score * 10} EXP. Défie tes nakama : celui qui fait mieux gagne le droit de choisir la prochaine watch party.</p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
        <Button size="lg" icon="share-network" iconWeight="regular" onClick={() => navigator.share?.({ text: `J’ai fait ${score}/${total} au quiz otaku de Tomodachi !` })}>Défier mes nakama</Button>
        <Button size="lg" variant="glass" href="/quiz">Rejouer</Button>
      </div>
    </div>
  );
}

export default function QuizResultPage() {
  return (
    <>
      <JpMark text="結果" />
      <Suspense><Result /></Suspense>
    </>
  );
}
