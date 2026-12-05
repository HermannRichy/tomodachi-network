import { classLabel, compact, useApi, useRadar, useSuggestions, useTrendingAnimes, useTrends } from '@tomodachi/client';
import type { UserCard } from '@tomodachi/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Avatar, Badge3D, Button, Glass, IconButton, Img, JpMark, Overline, PageTitle, SectionTitle, T } from '@/components/ui';
import { useTokens } from '@/lib/theme';

export default function Explorer() {
  const params = useLocalSearchParams<{ q?: string }>();
  const api = useApi();
  const t = useTokens();
  const [q, setQ] = useState(params.q ?? '');
  const [users, setUsers] = useState<UserCard[]>([]);
  const animes = useTrendingAnimes();
  const trends = useTrends();
  const suggestions = useSuggestions();
  const radar = useRadar();
  useEffect(() => {
    if (q.trim().length < 2) return;
    const h = setTimeout(() => api.searchUsers(q.trim()).then(setUsers).catch(() => setUsers([])), 250);
    return () => clearTimeout(h);
  }, [q, api]);
  const searching = q.trim().length >= 2;
  return (
    <Screen keyboardShouldPersistTaps="handled">
      <JpMark text="探索" />
      <PageTitle right={<IconButton icon="crosshair" label="Radar nakama" href="/radar" />}>Explorer</PageTitle>
      <View className="px-5 pt-4">
        <View className="h-[52px] flex-row items-center gap-3 rounded-pill border border-line bg-surface px-4">
          <Icon name="magnifying-glass" size={20} className="text-ink-muted" />
          <TextInput value={q} onChangeText={setQ} placeholder="Nakama, animes, #tendances…" placeholderTextColor={t.inkMuted} className="flex-1 font-text text-[15px] text-ink" autoCapitalize="none" />
          {!!q && <Pressable onPress={() => setQ('')} accessibilityLabel="Effacer"><Icon name="x" size={18} /></Pressable>}
        </View>
      </View>
      {searching ? (
        <View className="gap-2 px-4 pt-4">
          <Overline className="px-1">Nakama</Overline>
          {users.length === 0 ? <T variant="body-sm" className="px-1 text-ink-muted">Aucun nakama trouvé pour « {q} ».</T> : users.map((u) => (
            <Pressable key={u.id} onPress={() => router.push(`/membre/${u.username}`)}>
              <Glass className="flex-row items-center gap-3 p-3" radius={22}>
                <Avatar src={u.avatarUrl} size={44} online={u.online} />
                <View className="flex-1"><T weight="bold">{u.displayName}</T><T variant="caption" className="text-ink-muted">@{u.username} · {classLabel[u.playerClass]} niv {u.level}</T></View>
              </Glass>
            </Pressable>
          ))}
          <Overline className="px-1 pt-2">Animes</Overline>
          {(animes.data ?? []).filter((a) => a.title.toLowerCase().includes(q.toLowerCase())).map((a) => (
            <Pressable key={a.id} onPress={() => router.push(`/anime/${a.id}`)}>
              <Glass className="flex-row items-center gap-3 p-2.5" radius={22}>
                <Img src={a.coverUrl} style={{ width: 44, height: 56, borderRadius: 12 }} />
                <View className="flex-1"><T weight="bold">{a.title}</T><T variant="caption" className="text-ink-muted">{a.genres.join(' · ')}</T></View>
              </Glass>
            </Pressable>
          ))}
        </View>
      ) : (
        <View className="gap-6 pt-5">
          <View className="gap-3">
            <SectionTitle className="px-5">Animes du moment</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={160} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
              {(animes.data ?? []).map((a, i) => (
                <Pressable key={a.id} onPress={() => router.push(`/anime/${a.id}`)} style={{ width: 148, height: 210, borderRadius: 28, overflow: 'hidden' }}>
                  <Img src={a.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                  <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.3)' }} />
                  <T variant="display" className="absolute left-3 top-2 text-[28px] italic text-white/90">{i + 1}</T>
                  <View className="absolute bottom-3 left-3 right-3">
                    <T weight="bold" className="text-[14px] leading-[17px] text-white">{a.title}</T>
                    <T weight="semibold" className="mt-0.5 text-[11.5px] text-white/85">{a.genres[0]}</T>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          <Pressable onPress={() => router.push('/radar')} className="mx-4 flex-row items-center gap-4 overflow-hidden rounded-xl bg-night p-4">
            <View className="absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10" />
            <View className="h-14 w-14 items-center justify-center rounded-full bg-primary"><Icon name="crosshair" size={28} weight="bold" color="#fff" /></View>
            <View className="flex-1">
              <T variant="heading" className="text-white">Radar nakama</T>
              <T variant="body-sm" className="text-[#D6D0F9]">{radar.data ? `${radar.data.length} otakus qui ont tes goûts` : 'Trouve les otakus qui ont tes goûts'}</T>
            </View>
            <Icon name="caret-right" size={20} color="#fff" />
          </Pressable>
          <View className="gap-2 px-4">
            <SectionTitle className="px-1">Tendances</SectionTitle>
            <Glass>
              {(trends.data ?? []).map((tr, i) => (
                <Pressable key={tr.tag} onPress={() => setQ(tr.display)} className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}>
                  <T variant="heading" className="w-6 text-primary">{tr.rank}</T>
                  <View className="flex-1"><T weight="bold">#{tr.display}</T><T variant="caption" className="text-ink-muted">{compact(tr.count)} publications</T></View>
                  <Icon name="caret-right" size={18} className="text-ink-muted" />
                </Pressable>
              ))}
            </Glass>
          </View>
          <View className="gap-2 px-4">
            <SectionTitle className="px-1">Nakama à découvrir</SectionTitle>
            <View className="flex-row flex-wrap gap-3">
              {(suggestions.data ?? []).map((u) => (
                <Glass key={u.id} className="flex-1 items-center gap-2 p-4" style={{ minWidth: 150 }}>
                  <Avatar src={u.avatarUrl} size={64} online={u.online} />
                  <T weight="bold">{u.displayName}</T>
                  <T variant="caption" className="-mt-1.5 text-center text-ink-muted">{classLabel[u.playerClass]} · {u.commonAnimes ?? 0} en commun</T>
                  <Button size="sm" variant="soft" block href={`/membre/${u.username}`}>Voir</Button>
                </Glass>
              ))}
            </View>
          </View>
          <Pressable onPress={() => router.push('/badges')} className="flex-row items-center gap-3 px-5">
            <Badge3D icon="torii" size={44} />
            <T weight="bold" className="flex-1 text-primary-strong">Voir mes badges sculptés</T>
          </Pressable>
          <Pressable onPress={() => router.push('/quiz')} className="flex-row items-center gap-3 px-5">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft"><Icon name="game-controller" size={22} className="text-primary-strong" /></View>
            <T weight="bold" className="flex-1 text-primary-strong">Quiz otaku du jour</T>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}
