'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, cx, IconButton, JpMark, Kami, Progress } from '@/components/ui';
import { buzz } from '@/lib/haptics';
import { quiz } from '@/lib/quiz';

export default function QuizPage() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = quiz[i]!;
  const pick = (k: number) => {
    if (picked != null) return;
    setPicked(k);
    const good = k === q.ok;
    buzz(good ? [14, 30, 24] : 60);
    if (good) setScore((s) => s + 1);
  };
  const next = () => {
    if (i + 1 >= quiz.length) router.push(`/quiz-resultat?score=${score}&total=${quiz.length}`);
    else { setI(i + 1); setPicked(null); }
  };
  return (
    <>
      <JpMark text="クイズ" />
      <header className="flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-6">
        <IconButton icon="x" label="Quitter le quiz" href="/explorer" />
        <Progress value={(i + (picked != null ? 1 : 0)) / quiz.length} className="h-2.5 flex-1" />
        <span className="font-display w-12 text-right text-[14px] font-semibold">{i + 1}/{quiz.length}</span>
      </header>
      <div className="flex flex-col items-center px-5 pt-6 text-center">
        <Kami mood={picked == null ? 'question' : picked === q.ok ? 'joie' : 'surpris'} size={130} />
        <h1 className="font-display mt-3 text-[22px] leading-tight font-semibold">{q.q}</h1>
      </div>
      <div className="flex flex-col gap-2.5 px-5 pt-6">
        {q.a.map((a, k) => {
          const state = picked == null ? 'idle' : k === q.ok ? 'good' : k === picked ? 'bad' : 'dim';
          return (
            <button
              key={a}
              type="button"
              onClick={() => pick(k)}
              className={cx(
                'flex min-h-14 items-center gap-3 rounded-lg px-4 text-left text-[15px] font-bold transition-all',
                state === 'idle' && 'glass hover:-translate-y-0.5',
                state === 'good' && 'animate-pop bg-primary text-white',
                state === 'bad' && 'animate-shake bg-night text-white dark:bg-danger',
                state === 'dim' && 'glass opacity-50',
              )}
            >
              <span className={cx('flex size-8 items-center justify-center rounded-full text-[13px]', state === 'idle' || state === 'dim' ? 'bg-primary-soft text-primary-strong' : 'bg-white/20')}>{'ABCD'[k]}</span>
              {a}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className="px-5 pt-6">
          <Button block size="lg" onClick={next}>{i + 1 >= quiz.length ? 'Voir mon score' : 'Question suivante'}</Button>
        </div>
      )}
    </>
  );
}
