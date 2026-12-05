'use client';
import { useClaimChallenge, useSeason } from '@tomodachi/client';
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { Button, Card, cx, Empty, JpMark, Kami, Progress, SectionTitle, Skeleton, TopBar } from '@/components/ui';
import { buzz } from '@/lib/haptics';

export default function ArcPage() {
  const season = useSeason();
  const claim = useClaimChallenge();
  const [reward, setReward] = useState<string | null>(null);
  const s = season.data;
  if (season.isPending) return <div className="p-5"><Skeleton className="h-72 rounded-xl" /></div>;
  if (!s) return <Empty mood="dodo" title="Pas d’arc en cours" text="Le prochain arc saisonnier arrive bientôt." />;
  return (
    <>
      <JpMark text="シーズン" />
      <TopBar title="Arc de saison" back="/guild" />
      <div className="flex flex-col gap-5 px-4 pt-3">
        <div className="relative overflow-hidden rounded-xl bg-night p-5 text-white">
          <span aria-hidden className="font-jp absolute -right-2 -bottom-6 text-[110px] leading-none font-bold text-white/5">妖怪</span>
          <p className="text-overline tracking-[.1em] text-[#D6D0F9] uppercase">Arc en cours · J-{s.daysLeft}</p>
          <h1 className="font-display mt-1.5 text-[24px] leading-tight font-semibold">{s.name}</h1>
          {s.hashtag && <p className="mt-1 text-body-sm font-bold text-[#B79CFF]">{s.hashtag}</p>}
          <Progress value={s.elapsed} tone="white" className="mt-4" />
          <div className="mt-4 flex items-center gap-3 rounded-lg bg-white/10 p-3">
            <Icon name="crown" size={24} weight="fill" className="text-[#B79CFF]" />
            <p className="flex-1 text-body-sm"><span className="block text-[11.5px] font-bold text-[#D6D0F9] uppercase">Récompense finale</span>{s.finalReward}</p>
          </div>
        </div>
        <SectionTitle right={<span className="text-[13px] font-bold text-primary-strong">{s.completed}/{s.challenges.length}</span>}>Défis</SectionTitle>
        <ul className="flex flex-col gap-2.5">
          {s.challenges.map((c) => (
            <Card as="li" key={c.id} className="flex items-center gap-3.5 p-4">
              <span className={cx('flex size-12 flex-none items-center justify-center rounded-[16px]', c.completed ? 'bg-primary text-white' : 'bg-primary-soft text-primary-strong')}>
                <Icon name={c.claimed ? 'check' : c.icon} size={24} weight={c.completed ? 'bold' : 'regular'} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold">{c.label}</p>
                <p className="mt-0.5 text-caption text-ink-muted">+{c.reward.exp} EXP{c.reward.label ? ` · ${c.reward.label}` : ''}</p>
                {!c.completed && <Progress value={c.progress / c.target} className="mt-2 h-1.5" />}
              </div>
              {c.completed && !c.claimed ? (
                <Button size="sm" onClick={() => claim.mutate(c.id, { onSuccess: (r) => { buzz([20, 40, 30]); setReward(`+${r.exp} EXP${r.label ? ` · ${r.label}` : ''}`); } })}>Récupérer</Button>
              ) : (
                <span className="text-[13px] font-bold text-ink-muted">{c.claimed ? 'Récupéré' : `${c.progress}/${c.target}`}</span>
              )}
            </Card>
          ))}
        </ul>
      </div>
      {reward && (
        <div className="animate-fade fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-6" onClick={() => setReward(null)}>
          <Card className="animate-pop flex w-full max-w-xs flex-col items-center gap-2 p-6 text-center">
            <Kami mood="joie" size={130} />
            <p className="font-display text-title">Récompense !</p>
            <p className="text-body font-bold text-primary-strong">{reward}</p>
            <Button className="mt-2" block onClick={() => setReward(null)}>Super</Button>
          </Card>
        </div>
      )}
    </>
  );
}
