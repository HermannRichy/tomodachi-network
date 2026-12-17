'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { playerClasses } from '@tomodachi/fixtures';
import { classLabel, useApi, useSuggestions, useTrendingAnimes } from '@tomodachi/client';
import type { PlayerClassId } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { DrawCeremony } from '@/components/grimoire';
import { Avatar, Button, cx, Img, Kami } from '@/components/ui';
import { buzz } from '@/lib/haptics';

/** Onboarding « isekai » : Kami-sama t'invoque dans un autre monde, en quatre chapitres (le dernier : le tirage du grimoire). */
export default function IsekaiPage() {
  const router = useRouter();
  const api = useApi();
  const animes = useTrendingAnimes();
  const suggestions = useSuggestions();
  const [step, setStep] = useState(0);
  const [cls, setCls] = useState<PlayerClassId | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [follow, setFollow] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const finish = async () => {
    setBusy(true);
    try {
      await api.onboarding({ playerClass: cls!, animeIds: picked, followUserIds: follow });
      buzz([20, 50, 30]);
      setStep(3);
    } finally {
      setBusy(false);
    }
  };
  const steps = ['異世界', 'アニメ', 'なかま', '魔導書'];
  return (
    <div className="flex min-h-dvh flex-col pb-[max(env(safe-area-inset-bottom),24px)]">
      <span aria-hidden className="jp-vertical fixed top-28 right-1 text-[10.5px] text-primary-strong opacity-75">{steps[step]}</span>
      <div className="flex items-center gap-2 px-6 pt-[max(env(safe-area-inset-top),24px)]">
        {[0, 1, 2, 3].map((i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full transition-colors', i <= step ? 'bg-primary' : 'bg-lilac')} />)}
      </div>

      {step === 0 && (
        <div key="s0" className="animate-enter flex flex-1 flex-col px-6">
          <div className="relative mx-auto mt-6 flex size-[220px] items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-dashed border-primary/40" style={{ animation: 'spin 18s linear infinite' }} />
            <span className="absolute inset-5 rounded-full border border-primary/25" style={{ animation: 'spin 12s linear infinite reverse' }} />
            <span className="absolute inset-10 rounded-full bg-primary/15 blur-xl" />
            <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
            <Kami mood="surpris" size={150} className="relative" />
          </div>
          <p className="mt-4 text-center text-overline tracking-[.12em] text-primary-strong uppercase">Chapitre 1 · L’invocation</p>
          <h1 className="font-display mt-1.5 text-center text-[26px] leading-tight font-semibold">Tu viens d’être invoqué dans un autre monde.</h1>
          <p className="mt-2 text-center text-body-sm text-ink-muted">Kami-sama a besoin de savoir qui tu es. Choisis ta classe.</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {playerClasses.map((c) => (
              <button key={c.id} type="button" onClick={() => { buzz(10); setCls(c.id); }} aria-pressed={cls === c.id} className={cx('flex flex-col items-start gap-1.5 rounded-xl p-4 text-left transition-all', cls === c.id ? 'slime -translate-y-1 text-white' : 'glass')}>
                <Icon name={c.icon} size={28} weight={cls === c.id ? 'fill' : 'regular'} className={cls === c.id ? '' : 'text-primary'} />
                <span className="font-display text-[15px] font-semibold">{c.name}</span>
                <span className={cx('text-[12.5px] leading-snug font-medium', cls === c.id ? 'text-white/85' : 'text-ink-muted')}>{c.description}</span>
              </button>
            ))}
          </div>
          <Button size="lg" className="mt-auto" disabled={!cls} onClick={() => setStep(1)}>{cls ? `Devenir ${classLabel[cls]}` : 'Choisis une classe'}</Button>
        </div>
      )}

      {step === 1 && (
        <div key="s1" className="animate-enter flex flex-1 flex-col px-6">
          <p className="mt-8 text-overline tracking-[.12em] text-primary-strong uppercase">Chapitre 2 · Tes animes</p>
          <h1 className="font-display mt-1.5 text-[24px] leading-tight font-semibold">Quels animes t’ont marqué ?</h1>
          <p className="mt-1.5 text-body-sm text-ink-muted">Choisis-en au moins 3. Ils remplissent ton fil et ton radar nakama.</p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {(animes.data ?? []).map((a) => {
              const on = picked.includes(a.id);
              return (
                <button key={a.id} type="button" onClick={() => toggle(picked, setPicked, a.id)} aria-pressed={on} className={cx('relative aspect-[3/4] overflow-hidden rounded-lg transition-transform', on && 'scale-[.96] ring-[3px] ring-primary ring-offset-2 ring-offset-background')}>
                  <Img src={a.coverUrl} className="absolute inset-0 h-full w-full" />
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(17,19,60,.85))]" />
                  <span className="absolute inset-x-2 bottom-2 text-left text-[11.5px] leading-tight font-bold text-white">{a.title}</span>
                  {on && <span className="animate-pop absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-white"><Icon name="check" size={14} weight="bold" /></span>}
                </button>
              );
            })}
          </div>
          <div className="mt-auto flex gap-2.5 pt-6">
            <Button size="lg" variant="glass" onClick={() => setStep(0)}>Retour</Button>
            <Button size="lg" className="flex-1" disabled={picked.length < 3} onClick={() => setStep(2)}>{picked.length < 3 ? `Encore ${3 - picked.length}` : 'Continuer'}</Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div key="s2" className="animate-enter flex flex-1 flex-col px-6">
          <p className="mt-8 text-overline tracking-[.12em] text-primary-strong uppercase">Chapitre 3 · Ta party</p>
          <h1 className="font-display mt-1.5 text-[24px] leading-tight font-semibold">Aucun héros ne part seul.</h1>
          <p className="mt-1.5 text-body-sm text-ink-muted">Voici des otakus qui ont tes goûts. Ajoute tes premiers nakama.</p>
          <ul className="mt-5 flex flex-col gap-2">
            {(suggestions.data ?? []).map((u) => {
              const on = follow.includes(u.id);
              return (
                <li key={u.id} className="glass flex items-center gap-3 rounded-xl p-3">
                  <Avatar src={u.avatarUrl} size={48} online={u.online} />
                  <span className="min-w-0 flex-1"><span className="block font-bold">{u.displayName}</span><span className="block text-caption text-ink-muted">{classLabel[u.playerClass]} · {u.commonAnimes ?? 0} animes en commun</span></span>
                  <Button size="sm" variant={on ? 'soft' : 'primary'} icon={on ? 'check' : 'user-plus'} onClick={() => toggle(follow, setFollow, u.id)}>{on ? 'Ajouté' : 'Ajouter'}</Button>
                </li>
              );
            })}
          </ul>
          <div className="mt-auto flex gap-2.5 pt-6">
            <Button size="lg" variant="glass" onClick={() => setStep(1)}>Retour</Button>
            <Button size="lg" className="flex-1" onClick={finish} disabled={busy}>{busy ? 'Invocation…' : 'Continuer'}</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div key="s3" className="animate-enter flex flex-1 flex-col px-6">
          <p className="mt-8 text-center text-overline tracking-[.12em] text-primary-strong uppercase">Chapitre 4 · Le grimoire</p>
          <DrawCeremony doneLabel="Entrer dans le monde" onDone={() => router.push('/feed')} />
        </div>
      )}
    </div>
  );
}
