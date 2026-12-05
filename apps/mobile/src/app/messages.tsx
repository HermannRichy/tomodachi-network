import { timeAgo, useConversations } from '@tomodachi/client';
import type { ConversationSummary } from '@tomodachi/types';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Avatar, cx, Empty, Glass, IconButton, JpMark, Overline, PageTitle, Skeleton, T } from '@/components/ui';
import { useTokens } from '@/lib/theme';

function preview(c: ConversationSummary) {
  if (c.typing) return `${c.typing} écrit…`;
  const m = c.lastMessage;
  if (!m) return 'Nouvelle conversation';
  const who = m.isMine ? 'Toi : ' : c.type === 'guild' ? `${m.sender.displayName} : ` : '';
  if (m.kind === 'sticker') return `${who}a envoyé un sticker Kami-sama`;
  if (m.sharedPostId && !m.text) return `${who}a partagé une publication`;
  return `${who}${m.text ?? ''}`;
}

export default function Messages() {
  const conv = useConversations();
  const t = useTokens();
  const [q, setQ] = useState('');
  const list = (conv.data ?? []).filter((c) => (c.user?.displayName ?? c.guild?.name ?? '').toLowerCase().includes(q.toLowerCase()));
  const online = (conv.data ?? []).filter((c) => c.user?.online);
  return (
    <Screen onRefresh={() => conv.refetch()}>
      <JpMark text="メッセージ" />
      <PageTitle right={<IconButton icon="pencil-simple" label="Nouveau message" href="/explorer" />}>Messages</PageTitle>
      <View className="px-5 pt-4">
        <View className="h-[50px] flex-row items-center gap-3 rounded-pill border border-line bg-surface px-4">
          <Icon name="magnifying-glass" size={20} className="text-ink-muted" />
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher" placeholderTextColor={t.inkMuted} className="flex-1 font-text text-[15px] text-ink" />
        </View>
      </View>
      {online.length > 0 && (
        <View className="pt-5">
          <Overline className="px-5">En ligne</Overline>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingTop: 12 }}>
            {online.map((c) => (
              <Pressable key={c.id} onPress={() => router.push(`/conversation/${c.id}`)} className="w-14 items-center gap-1.5">
                <Avatar src={c.user!.avatarUrl} size={56} online />
                <T weight="semibold" className="text-[12px]" numberOfLines={1}>{c.user!.displayName}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <View className="gap-2 px-3 pt-5">
        {conv.isPending && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
        {!conv.isPending && list.length === 0 && <Empty mood="question" title="Aucune conversation" text="Écris à un nakama depuis son profil." />}
        {list.map((c) => {
          const guild = c.type === 'guild';
          const row = (
            <View className="flex-row items-center gap-3 p-3">
              {guild ? (
                <View className="h-[52px] w-[52px] items-center justify-center rounded-[18px]" style={{ backgroundColor: c.guild!.emblemColor }}><Icon name="shield" size={26} weight="fill" color="#fff" /></View>
              ) : (
                <Avatar src={c.user?.avatarUrl} size={52} online={c.user?.online} />
              )}
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <T weight="bold" className="shrink text-[15px]" numberOfLines={1}>{guild ? c.guild!.name : c.user?.displayName}</T>
                  {guild && <View className="rounded-pill bg-primary-soft px-2"><T weight="bold" className="text-[11px] text-primary-strong">Guild · {c.guild!.memberCount}</T></View>}
                  <T variant="caption" className="ml-auto text-ink-muted">{c.lastMessageAt ? timeAgo(c.lastMessageAt) : ''}</T>
                </View>
                <View className="mt-0.5 flex-row items-center gap-2">
                  <T variant="body-sm" weight={c.unread || c.typing ? 'bold' : 'medium'} className={cx('flex-1', c.typing ? 'text-primary' : c.unread ? 'text-ink' : 'text-ink-muted')} numberOfLines={1}>{preview(c)}</T>
                  {c.unread > 0 && <View className="h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5"><T weight="bold" className="text-[11px] text-white">{c.unread}</T></View>}
                </View>
              </View>
            </View>
          );
          return (
            <Pressable key={c.id} onPress={() => router.push(`/conversation/${c.id}`)}>
              {guild ? <Glass radius={28}>{row}</Glass> : row}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
