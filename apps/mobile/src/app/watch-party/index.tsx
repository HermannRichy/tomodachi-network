import { useApi, useTrendingAnimes, useWatchParties } from '@tomodachi/client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Avatar, Button, Chip, Glass, Img, JpMark, Pill, T, Tabs, TopBar } from '@/components/ui';

export default function WatchParties() {
  const parties = useWatchParties();
  const animes = useTrendingAnimes();
  const api = useApi();
  const [tab, setTab] = useState<'live' | 'lancer'>('live');
  const [anime, setAnime] = useState<string | null>(null);
  const [episode, setEpisode] = useState(1);
  const [guild, setGuild] = useState(true);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    try {
      const p = await api.createParty({ animeId: anime!, episode, startsAt: new Date(Date.now() + 60_000).toISOString(), guild });
      router.replace(`/watch-party/${p.id}`);
    } finally { setBusy(false); }
  };
  return (
    <Screen bottom={40}>
      <JpMark text="上映会" />
      <TopBar title="Watch parties" />
      <View className="px-5 pt-2"><Tabs items={[{ id: 'live', label: 'En cours' }, { id: 'lancer', label: 'Lancer' }]} value={tab} onChange={setTab} /></View>
      {tab === 'live' ? (
        <View className="gap-3 px-4 pt-4">
          {(parties.data ?? []).map((p) => (
            <Pressable key={p.id} onPress={() => router.push(`/watch-party/${p.id}`)} className="h-40 justify-end overflow-hidden rounded-xl p-4">
              <Img src={p.anime.bannerUrl ?? p.anime.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
              <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.5)' }} />
              <View className="flex-row items-center gap-2"><Pill tone={p.status === 'live' ? 'primary' : 'soft'}>{p.status === 'live' ? 'LIVE' : 'Bientôt'}</Pill><T weight="bold" className="text-caption text-white">{p.members} nakama</T></View>
              <T variant="heading" className="mt-1.5 text-white">{p.title}</T>
              <View className="mt-1 flex-row items-center gap-2"><Avatar src={p.host.avatarUrl} size={22} /><T variant="caption" className="text-white">Animée par {p.host.displayName}{p.guild ? ` · ${p.guild.name}` : ''}</T></View>
            </Pressable>
          ))}
        </View>
      ) : (
        <View className="gap-4 px-4 pt-4">
          <Glass className="flex-row items-start gap-3 p-4">
            <Icon name="timer" size={24} className="text-primary" />
            <T variant="body-sm" className="flex-1 text-ink-muted">Chacun lance l’épisode sur sa plateforme. Tomodachi synchronise un minuteur commun : réactions et danmaku tombent au même moment pour tout le monde.</T>
          </Glass>
          <T variant="label" className="px-1">Anime</T>
          <View className="flex-row flex-wrap gap-2">{(animes.data ?? []).map((a) => <Chip key={a.id} icon="television" active={anime === a.id} onPress={() => setAnime(a.id)}>{a.title}</Chip>)}</View>
          <View className="flex-row items-center gap-3 px-1">
            <T variant="label" className="flex-1">Épisode</T>
            <Pressable onPress={() => setEpisode(Math.max(1, episode - 1))} accessibilityLabel="Épisode précédent" className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"><T weight="bold">−</T></Pressable>
            <T variant="heading" className="w-10 text-center text-[20px]">{episode}</T>
            <Pressable onPress={() => setEpisode(episode + 1)} accessibilityLabel="Épisode suivant" className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"><T weight="bold">+</T></Pressable>
          </View>
          <View className="flex-row gap-2"><Chip icon="shield" active={guild} onPress={() => setGuild(true)}>Ma guild</Chip><Chip icon="planet" active={!guild} onPress={() => setGuild(false)}>Tout le monde</Chip></View>
          <Button size="lg" icon="play" iconWeight="fill" disabled={!anime} loading={busy} onPress={create}>Lancer dans 1 minute</Button>
        </View>
      )}
    </Screen>
  );
}
