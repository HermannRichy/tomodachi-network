'use client';
import Link from 'next/link';
import { classLabel, rarityLabel, useRadar } from '@tomodachi/client';
import type { Rarity } from '@tomodachi/types';
import { Holo } from '@/components/glass';
import { Avatar, JpMark, TopBar } from '@/components/ui';

const rarity = (level: number): Rarity => (level >= 30 ? 'legendaire' : level >= 20 ? 'epique' : level >= 10 ? 'rare' : level >= 5 ? 'commune' : 'recrue');

export default function CardsPage() {
  const radar = useRadar();
  return (
    <>
      <JpMark text="カード" />
      <TopBar title="Cartes de nakama" back="/profil" />
      <p className="px-6 pt-1 text-center text-body-sm text-ink-muted">Chaque nakama a sa carte holographique. Sa rareté monte avec son niveau.</p>
      <div className="grid grid-cols-2 gap-4 px-4 pt-5">
        {(radar.data ?? []).map((e) => (
          <Link key={e.user.id} href={`/membre/${e.user.username}`}>
            <Holo>
              <div className="flex flex-col items-center gap-1.5 p-4 text-center">
                <span className="self-start rounded-pill bg-[#11133C] px-2 py-0.5 text-[10px] font-bold tracking-[.04em] text-white">{rarityLabel[rarity(e.user.level)].toUpperCase()}</span>
                <Avatar src={e.user.avatarUrl} size={72} className="rounded-full border-[3px] border-white" />
                <span className="font-display text-[15px] font-semibold">{e.user.displayName}</span>
                <span className="text-[11.5px] font-bold text-[#6A2EE6] dark:text-[#B79CFF]">{classLabel[e.user.playerClass]} · Niv {e.user.level}</span>
              </div>
            </Holo>
          </Link>
        ))}
      </div>
    </>
  );
}
