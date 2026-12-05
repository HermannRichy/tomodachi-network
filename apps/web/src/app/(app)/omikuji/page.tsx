'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useClaimOmikuji, useOmikuji } from '@tomodachi/client';
import { Icon } from '@/components/icon';
import { Button, cx, IconButton, Img, JpMark, Kami, Skeleton } from '@/components/ui';
import { buzz } from '@/lib/haptics';

/** Omikuji : on secoue la boîte, Kami-sama tend un papier de chance. */
export default function OmikujiPage() {
  const o = useOmikuji();
  const claim = useClaimOmikuji();
  const [shaking, setShaking] = useState(false);
  const [gained, setGained] = useState<number | null>(null);
  const data = o.data;
  const draw = () => {
    setShaking(true);
    buzz([20, 60, 20, 60, 40]);
    setTimeout(() => {
      claim.mutate(undefined, { onSuccess: (r) => { setGained(r.gained ?? r.exp); setShaking(false); } });
    }, 1100);
  };
  return (
    <>
      <JpMark text="おみくじ" />
      <header className="flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-6">
        <IconButton icon="x" label="Fermer" href="/feed" />
        <p className="flex-1 text-center text-[15px] font-bold">Omikuji du jour</p>
        <span className="w-11" />
      </header>
      {!data ? (
        <div className="p-6"><Skeleton className="h-96 rounded-xl" /></div>
      ) : !data.claimed ? (
        <div className="flex flex-col items-center px-6 pt-6 text-center">
          <Kami mood={shaking ? 'surpris' : 'clin'} size={150} className="relative z-[2] -mb-8" />
          <div className={cx('relative flex h-[230px] w-[170px] flex-col items-center justify-center rounded-[22px] bg-[linear-gradient(180deg,#8443FF,#6A2EE6)] text-white shadow-[0_24px_50px_rgba(68,30,170,.3)]', shaking && 'animate-shake')} style={shaking ? { animationIterationCount: 3 } : undefined}>
            <span className="absolute -top-3 h-6 w-8 rounded-t-md bg-[#11133C]" />
            <span className="font-jp text-[44px] leading-none font-bold tracking-[.12em] [writing-mode:vertical-rl]">御神籤</span>
          </div>
          <p className="font-display mt-6 text-title">Tire ta chance</p>
          <p className="mt-1.5 max-w-xs text-body-sm text-ink-muted">Un tirage par jour. Kami-sama t’offre {data.exp} EXP et un anime à regarder.</p>
          <Button size="lg" icon="sparkle" iconWeight="fill" className="mt-5 w-full max-w-xs" onClick={draw} disabled={shaking}>{shaking ? 'Kami-sama secoue…' : 'Secouer la boîte'}</Button>
          <p className="mt-3 text-caption text-ink-muted">Série de {data.streak} jour{data.streak > 1 ? 's' : ''}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center px-6 pt-3.5">
          <Kami mood="clin" size={150} className="relative z-[2] -mb-9" />
          <div className="animate-pop relative w-[260px] rounded-md border-y-[10px] border-primary bg-white px-[22px] pt-10 pb-[22px] text-center text-[#11133C] shadow-[0_24px_50px_rgba(68,30,170,.2)]">
            <p className="font-jp text-[44px] leading-none font-bold tracking-[.1em] text-[#8443FF]">{data.kanji}</p>
            <p className="font-display mt-2.5 text-[16px] font-semibold">{data.title}</p>
            <p className="mt-2 text-[13px] leading-normal font-medium text-[#5E6082]">{data.message}</p>
            {data.anime && (
              <>
                <div className="my-4 h-px bg-[rgba(17,19,60,.08)]" />
                <Link href={`/anime/${data.anime.id}`} className="flex items-center gap-2.5 text-left">
                  <Img src={data.anime.coverUrl} className="h-14 w-11 rounded-[10px]" />
                  <span>
                    <span className="block text-[11px] font-bold tracking-[.06em] text-[#6A2EE6] uppercase">Anime du jour</span>
                    <span className="block text-[14px] font-bold">{data.anime.title}</span>
                  </span>
                </Link>
              </>
            )}
          </div>
          {gained != null && <p className="animate-pop mt-5 rounded-pill bg-primary px-4 py-1.5 text-[14px] font-bold text-white">+{gained} EXP</p>}
          <div className="mt-5 flex w-full max-w-xs gap-2.5">
            <Button className="flex-1" icon="share-network" iconWeight="regular" onClick={() => navigator.share?.({ text: `Mon omikuji Tomodachi : ${data.kanji} ${data.title}` })}>Partager</Button>
            <Button variant="glass" className="flex-1" href="/feed">Fil</Button>
          </div>
          <p className="mt-3 text-caption text-ink-muted">Nouveau tirage demain · série de {data.streak} jours <Icon name="fire" size={13} weight="fill" className="inline text-primary" /></p>
        </div>
      )}
    </>
  );
}
