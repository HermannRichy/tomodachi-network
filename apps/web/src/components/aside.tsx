'use client';
// Colonne de droite sur grand écran : omikuji, tendances, watch party en cours.
import Link from 'next/link';
import { useOmikuji, useTrends, useWatchParties, compact } from '@tomodachi/client';
import { Icon } from './icon';
import { Card, Kami, Overline, Pill } from './ui';

export function Aside() {
  const omikuji = useOmikuji();
  const trends = useTrends();
  const parties = useWatchParties();
  const live = parties.data?.find((p) => p.status === 'live');
  return (
    <aside className="sticky top-0 hidden h-dvh w-[300px] flex-none flex-col gap-4 overflow-y-auto p-5 pt-8 xl:flex">
      {omikuji.data && (
        <Link href="/omikuji" className="glass relative flex items-center gap-3 overflow-hidden rounded-xl p-4">
          <span className="font-jp text-[34px] leading-none font-bold text-primary">{omikuji.data.claimed ? omikuji.data.kanji : '？'}</span>
          <span className="flex-1">
            <span className="block text-[14px] font-bold">Omikuji du jour</span>
            <span className="block text-caption text-ink-muted">{omikuji.data.claimed ? omikuji.data.title : `Tire ta chance · +${omikuji.data.exp} EXP`}</span>
          </span>
          <Kami mood="clin" size={56} animated={false} className="-my-2" />
        </Link>
      )}
      {live && (
        <Link href={`/watch-party/${live.id}`} className="glass flex items-center gap-3 rounded-xl p-4">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-white"><Icon name="play" size={20} weight="fill" /></span>
          <span className="min-w-0 flex-1">
            <Pill tone="live">LIVE</Pill>
            <span className="mt-1 block truncate text-[14px] font-bold">{live.title}</span>
            <span className="block text-caption text-ink-muted">{live.members} nakama regardent</span>
          </span>
        </Link>
      )}
      <Card className="p-4">
        <Overline>Tendances</Overline>
        <ul className="mt-2 flex flex-col">
          {(trends.data ?? []).map((t) => (
            <li key={t.tag}>
              <Link href={`/explorer?q=${t.tag}`} className="flex items-center gap-3 rounded-md py-2 hover:text-primary-strong">
                <span className="font-display w-5 text-[13px] text-ink-muted">{t.rank}</span>
                <span className="flex-1 text-[14px] font-bold">#{t.display}</span>
                <span className="text-caption text-ink-muted">{compact(t.count)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <p className="px-2 text-caption text-ink-muted">Tomodachi · le réseau social des otakus</p>
    </aside>
  );
}
