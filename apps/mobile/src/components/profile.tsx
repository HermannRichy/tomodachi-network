import { classLabel, rarityLabel, useApi, useFollow, useProfile, useUserPosts } from '@tomodachi/client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, Text, View, useWindowDimensions } from 'react-native';
import { Holo, Lens, Screen } from './glass';
import { MagicChip } from './grimoire';
import { Icon } from './icon';
import { PostCard } from './post';
import { Avatar, Badge3D, Button, Empty, Glass, Img, JpMark, Ring, Skeleton, T, Tabs } from './ui';

export function Profile({ username, mine = false }: { username: string; mine?: boolean }) {
  const profile = useProfile(username);
  const posts = useUserPosts(username);
  const follow = useFollow();
  const api = useApi();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<'posts' | 'badges' | 'animes'>('posts');
  const p = profile.data;
  if (profile.isPending) return <Screen><Skeleton className="m-5 h-[420px] rounded-xl" /></Screen>;
  if (!p) return <Screen><Empty mood="question" title="Nakama introuvable" text="Ce profil n’existe pas ou a été supprimé." /></Screen>;
  const prog = p.levelProgress.needed ? p.levelProgress.current / p.levelProgress.needed : 0;
  const following = p.relation.following;
  const message = async () => {
    const c = await api.openDirect(p.id);
    router.push(`/conversation/${c.id}`);
  };
  const third = (width - 32 - 24) / 3;
  return (
    <Screen onRefresh={() => Promise.all([profile.refetch(), posts.refetch()])}>
      <Img src={p.bannerUrl} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 250, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }} />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 250, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, backgroundColor: 'rgba(17,19,60,.2)' }} />
      <JpMark text="プロフィール" top={262} />
      <View className="flex-row justify-between px-5 pt-14">
        <Lens icon={mine ? 'gear' : 'arrow-left'} label={mine ? 'Paramètres' : 'Retour'} onPress={() => (mine ? router.push('/parametres') : router.canGoBack() ? router.back() : router.replace('/feed'))} />
        <Lens icon="share-network" label="Partager la carte" onPress={() => Share.share({ message: `La carte de ${p.displayName} sur Tomodachi : @${p.username}` })} />
      </View>
      <View className="px-[18px] pt-[62px]">
        <Holo>
          <View className="p-[18px] pb-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 rounded-pill bg-[#11133C] py-1 pl-1.5 pr-2.5">
                <Icon name="crown" size={14} weight="fill" color="#fff" />
                <T weight="bold" className="text-[11px] tracking-[0.5px] text-white">{rarityLabel[p.card.rarity].toUpperCase()}</T>
              </View>
              <Text className="font-jp text-[11px] tracking-[2px] text-primary-strong">ナカマ · Nº {p.card.number}</Text>
            </View>
            <View className="mt-4 flex-row items-center gap-4">
              <Ring value={prog} size={92}><View className="rounded-full border-[3px] border-white"><Avatar src={p.avatarUrl} size={78} /></View></Ring>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <T variant="title" className="shrink" numberOfLines={1}>{p.displayName}</T>
                  {p.level >= 10 && <Icon name="seal-check" size={19} weight="fill" className="text-primary" />}
                </View>
                <T className="mt-0.5 text-[13px] text-ink-muted">@{p.username}{p.city ? ` · ${p.city}` : ''}</T>
                <T weight="bold" className="mt-2 text-[13px] text-primary-strong">{classLabel[p.playerClass]} · Niv {p.level}</T>
                {p.grimoire && <MagicChip grimoire={p.grimoire} onPress={mine ? () => router.push('/grimoire') : undefined} />}
              </View>
            </View>
            <View className="mt-4 flex-row items-center border-t border-line pt-3.5">
              {([[p.stats.posts, 'Publications'], [p.stats.followers, 'Nakama'], [p.affinity ? `${p.affinity.score} %` : p.stats.following, p.affinity ? 'Affinité' : 'Suivis']] as const).map(([v, l]) => (
                <View key={l} className="flex-1">
                  <T variant="heading">{String(v)}</T>
                  <T weight="semibold" className="mt-px text-[11px] text-ink-muted">{l}</T>
                </View>
              ))}
              <View className="flex-row">{p.badges.slice(0, 3).map((b) => <View key={b.slug} style={{ marginLeft: -6 }}><Badge3D icon={b.icon} size={34} /></View>)}</View>
            </View>
          </View>
        </Holo>
      </View>
      <View className="flex-row gap-2.5 px-[18px] pt-[18px]">
        {mine ? (
          <>
            <Button className="flex-1" icon="pencil-simple" href="/modifier-profil">Modifier</Button>
            <Button className="flex-1" variant="night" icon="cards" href="/cartes">Mes cartes</Button>
            <Pressable accessibilityLabel="Badges" onPress={() => router.push('/badges')} className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft"><Icon name="medal" size={22} weight="fill" className="text-primary-strong" /></Pressable>
          </>
        ) : (
          <>
            <Button className="flex-1" variant={following === 'none' ? 'primary' : 'soft'} icon={following === 'accepted' ? 'check' : undefined} onPress={() => follow.mutate({ userId: p.id, follow: following === 'none' })}>
              {following === 'accepted' ? 'Nakama' : following === 'pending' ? 'Demande envoyée' : p.relation.followsYou ? 'Suivre en retour' : 'Suivre'}
            </Button>
            <Button className="flex-1" variant="night" icon="chat-circle" iconWeight="regular" onPress={message}>Message</Button>
          </>
        )}
      </View>
      {p.bio && <T weight="medium" className="px-[22px] pt-3.5 text-[14.5px] leading-[21px]">{p.bio}</T>}
      {!mine && p.affinity && p.affinity.common.length > 0 && <T variant="caption" className="px-[22px] pt-2 text-ink-muted">En commun : {p.affinity.common.map((a) => a.title).join(', ')}</T>}
      <View className="px-5 pt-4"><Tabs items={[{ id: 'posts', label: 'Publications' }, { id: 'badges', label: 'Badges', count: p.badges.length }, { id: 'animes', label: 'Animes' }]} value={tab} onChange={setTab} /></View>
      {!p.canSeeContent ? (
        <Empty mood="question" title="Profil privé" text="Deviens son nakama pour voir ses publications." />
      ) : tab === 'posts' ? (
        <View className="gap-3.5 px-4 pt-3">{(posts.data?.items ?? []).length === 0 ? <Empty mood="dodo" title="Aucune publication" /> : posts.data!.items.map((x) => <PostCard key={x.id} post={x} />)}</View>
      ) : tab === 'badges' ? (
        <View className="flex-row flex-wrap gap-3 px-4 pt-3">
          {p.badges.map((b) => (
            <Glass key={b.slug} className="items-center gap-1 p-3" style={{ width: third }} radius={22}>
              <Badge3D icon={b.icon} size={64} />
              <T weight="bold" className="text-center text-[12px] leading-[15px]">{b.name}</T>
            </Glass>
          ))}
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-2 px-4 pt-3">
          {p.favorites.map((a) => (
            <Pressable key={a.id} onPress={() => router.push(`/anime/${a.id}`)} style={{ width: (width - 32 - 16) / 3, height: ((width - 48) / 3) * 1.33, borderRadius: 22, overflow: 'hidden' }}>
              <Img src={a.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
              <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.3)' }} />
              <T weight="bold" className="absolute bottom-2 left-2 right-2 text-[12px] leading-[14px] text-white">{a.title}</T>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}
