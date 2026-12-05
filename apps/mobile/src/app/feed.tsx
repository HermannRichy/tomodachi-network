import { useFeed, useMe, useOmikuji, useWatchParties, type FeedFilter } from '@tomodachi/client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { KamiPeek, Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { PostCard } from '@/components/post';
import { Avatar, Empty, Glass, IconButton, JpMark, Kami, PageTitle, Skeleton, T, Tabs } from '@/components/ui';

export default function Feed() {
  const [filter, setFilter] = useState<FeedFilter>('pour-toi');
  const me = useMe();
  const feed = useFeed(filter);
  const parties = useWatchParties();
  const omikuji = useOmikuji();
  const posts = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const hosts = new Set((parties.data ?? []).map((p) => p.host.id));
  const authors = posts.map((p) => p.author).filter((a, i, all) => all.findIndex((b) => b.id === a.id) === i && !hosts.has(a.id)).slice(0, 5);
  return (
    <>
      <Screen onRefresh={() => feed.refetch()}>
        <JpMark text="フィード" />
        <PageTitle
          left={<Pressable accessibilityLabel="Mon profil" onPress={() => router.push('/profil')}><Avatar src={me.data?.avatarUrl} size={40} ring /></Pressable>}
          right={<View className="flex-row gap-2"><IconButton icon="magnifying-glass" label="Rechercher" href="/explorer" /><IconButton icon="plus" label="Publier" href="/publier" variant="night" weight="bold" /></View>}
        >
          Fil
        </PageTitle>
        <View className="px-5 pt-4">
          <Tabs items={[{ id: 'pour-toi', label: 'Pour toi' }, { id: 'nakama', label: 'Nakama' }, { id: 'guilds', label: 'Guilds' }]} value={filter} onChange={setFilter} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingTop: 16 }}>
          <Pressable onPress={() => router.push('/watch-party')} className="w-[60px] items-center gap-1.5">
            <View className="h-[60px] w-[60px] items-center justify-center rounded-full border-[1.5px] border-dashed border-lilac bg-surface/60"><Icon name="plus" size={22} weight="bold" className="text-primary-strong" /></View>
            <T weight="semibold" className="text-[12px] text-ink-muted">Lancer</T>
          </Pressable>
          {(parties.data ?? []).map((p) => (
            <Pressable key={p.id} onPress={() => router.push(`/watch-party/${p.id}`)} className="w-[60px] items-center gap-1.5">
              <View>
                <Avatar src={p.host.avatarUrl} size={60} ring={p.status === 'live'} />
                {p.status === 'live' && <View className="absolute -bottom-1.5 self-center rounded-md border-2 border-background bg-primary px-1.5"><T weight="bold" className="text-[9.5px] text-white">LIVE</T></View>}
              </View>
              <T weight="semibold" className="text-[12px]" numberOfLines={1}>{p.host.displayName}</T>
            </Pressable>
          ))}
          {authors.map((a) => (
            <Pressable key={a.id} onPress={() => router.push(`/membre/${a.username}`)} className="w-[60px] items-center gap-1.5">
              <Avatar src={a.avatarUrl} size={60} />
              <T weight="semibold" className="text-[12px] text-ink-muted" numberOfLines={1}>{a.displayName}</T>
            </Pressable>
          ))}
        </ScrollView>
        <View className="gap-3.5 px-4 pt-[18px]">
          {omikuji.data && !omikuji.data.claimed && (
            <Pressable onPress={() => router.push('/omikuji')}>
              <Glass className="flex-row items-center gap-3 px-4 py-2">
                <Kami mood="clin" size={58} animated={false} />
                <View className="flex-1">
                  <T weight="bold" className="text-[14px]">Ton omikuji t’attend</T>
                  <T variant="caption" className="text-ink-muted">Tire ta chance · +{omikuji.data.exp} EXP · série de {omikuji.data.streak} jours</T>
                </View>
                <Icon name="caret-right" size={18} className="text-ink-muted" />
              </Glass>
            </Pressable>
          )}
          {feed.isPending ? (
            <><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-56 rounded-xl" /></>
          ) : feed.isError ? (
            <Empty mood="agace" title="Le fil ne répond pas" text="Vérifie ta connexion et tire pour réessayer." />
          ) : posts.length === 0 ? (
            <Empty mood="question" title="Rien par ici" text={filter === 'guilds' ? 'Rejoins une guild pour voir ses publications.' : 'Ajoute des nakama pour remplir ton fil.'} />
          ) : (
            posts.map((p, i) => <Animated.View key={p.id} entering={FadeInDown.delay(Math.min(i, 4) * 60)}><PostCard post={p} /></Animated.View>)
          )}
          {feed.hasNextPage && <Pressable onPress={() => feed.fetchNextPage()} className="h-11 items-center justify-center"><T weight="bold" className="text-primary-strong">{feed.isFetchingNextPage ? 'Chargement…' : 'Voir plus'}</T></Pressable>}
        </View>
      </Screen>
      <KamiPeek text="Tire vers le bas : je m’étire pour recharger !" mood="joie" delay={4000} />
    </>
  );
}
