'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, useWatchlist } from '@tomodachi/client';
import type { WatchlistItem } from '@tomodachi/types';
import { Tabs } from '@/components/tabs';
import { Empty, IconButton, Img, JpMark, Progress, TopBar } from '@/components/ui';
import { buzz } from '@/lib/haptics';

export default function WatchlistPage() {
  const list = useWatchlist();
  const api = useApi();
  const qc = useQueryClient();
  const [tab, setTab] = useState<WatchlistItem['status']>('watching');
  const items = (list.data ?? []).filter((w) => w.status === tab);
  return (
    <>
      <JpMark text="リスト" />
      <TopBar title="Ma watchlist" back="/profil" />
      <div className="px-5 pt-2">
        <Tabs items={[{ id: 'watching', label: 'En cours' }, { id: 'planned', label: 'À voir' }, { id: 'completed', label: 'Terminés' }]} value={tab} onChange={setTab} />
      </div>
      <ul className="flex flex-col gap-2.5 px-4 pt-4">
        {items.length === 0 && <Empty mood="question" title="Rien ici" text="Ajoute des animes depuis Explorer." />}
        {items.map((w) => (
          <li key={w.anime.id} className="glass flex items-center gap-3.5 rounded-xl p-3">
            <Link href={`/anime/${w.anime.id}`}><Img src={w.anime.coverUrl} className="h-[84px] w-16 rounded-md" /></Link>
            <Link href={`/anime/${w.anime.id}`} className="min-w-0 flex-1">
              <span className="block truncate font-bold">{w.anime.title}</span>
              <span className="block text-caption text-ink-muted">Épisode {w.episode}{w.anime.episodes ? ` sur ${w.anime.episodes}` : ''}</span>
              {w.progress != null && <Progress value={w.progress} className="mt-2 h-1.5" />}
            </Link>
            {w.status === 'watching' && (
              <IconButton icon="plus" label="Épisode vu" variant="primary" weight="bold" onClick={async () => { buzz(12); await api.nextEpisode(w.anime.id); void qc.invalidateQueries({ queryKey: ['watchlist'] }); }} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
