import { useApi, useWatchlist } from '@tomodachi/client';
import type { WatchlistItem } from '@tomodachi/types';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Empty, Glass, IconButton, Img, JpMark, Progress, T, Tabs, TopBar } from '@/components/ui';
import { thump } from '@/lib/haptics';

export default function Watchlist() {
  const list = useWatchlist();
  const api = useApi();
  const qc = useQueryClient();
  const [tab, setTab] = useState<WatchlistItem['status']>('watching');
  const items = (list.data ?? []).filter((w) => w.status === tab);
  return (
    <Screen onRefresh={() => list.refetch()}>
      <JpMark text="リスト" />
      <TopBar title="Ma watchlist" />
      <View className="px-5 pt-2"><Tabs items={[{ id: 'watching', label: 'En cours' }, { id: 'planned', label: 'À voir' }, { id: 'completed', label: 'Terminés' }]} value={tab} onChange={setTab} /></View>
      <View className="gap-2.5 px-4 pt-4">
        {items.length === 0 && <Empty mood="question" title="Rien ici" text="Ajoute des animes depuis Explorer." />}
        {items.map((w) => (
          <Glass key={w.anime.id} className="flex-row items-center gap-3.5 p-3" radius={24}>
            <Pressable onPress={() => router.push(`/anime/${w.anime.id}`)}><Img src={w.anime.coverUrl} style={{ width: 64, height: 84, borderRadius: 14 }} /></Pressable>
            <Pressable className="flex-1" onPress={() => router.push(`/anime/${w.anime.id}`)}>
              <T weight="bold" numberOfLines={1}>{w.anime.title}</T>
              <T variant="caption" className="text-ink-muted">Épisode {w.episode}{w.anime.episodes ? ` sur ${w.anime.episodes}` : ''}</T>
              {w.progress != null && <Progress value={w.progress} className="mt-2 h-1.5" />}
            </Pressable>
            {w.status === 'watching' && <IconButton icon="plus" label="Épisode vu" variant="primary" weight="bold" onPress={async () => { thump(); await api.nextEpisode(w.anime.id); void qc.invalidateQueries({ queryKey: ['watchlist'] }); }} />}
          </Glass>
        ))}
      </View>
    </Screen>
  );
}
