import { reactionMeta, timeAgo, useMarkNotificationsRead, useNotifications } from '@tomodachi/client';
import type { NotificationView, ReactionKind } from '@tomodachi/types';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon, type IconName } from '@/components/icon';
import { ReactionDot } from '@/components/post';
import { Avatar, Badge3D, Button, Empty, Glass, Img, JpMark, Kami, Overline, PageTitle, Skeleton, T, Tabs } from '@/components/ui';

const typeIcon: Partial<Record<NotificationView['type'], IconName>> = {
  comment: 'chat-circle', reply: 'chat-circle', follow: 'user-plus', follow_request: 'user-plus', follow_accepted: 'handshake', message: 'chat-text',
  challenge_completed: 'trophy', guild_join: 'shield', guild_request: 'shield', mentorship_request: 'handshake', mentorship_accepted: 'handshake',
  warning: 'warning', suspension: 'warning', report_resolved: 'shield-check', watch_party: 'play', system: 'sparkle',
};

function link(n: NotificationView): Href {
  const d = n.data as { postId?: string; conversationId?: string; partyId?: string };
  if (d.postId) return `/publication/${d.postId}`;
  if (d.conversationId) return `/conversation/${d.conversationId}`;
  if (d.partyId) return `/watch-party/${d.partyId}`;
  if (n.type === 'level_up') return '/niveau';
  if (n.type === 'badge_earned') return '/badges';
  if (n.type === 'challenge_completed') return '/arc';
  if (n.type.startsWith('guild')) return '/guild';
  if (n.type.startsWith('mentorship')) return '/senpai';
  if (n.type === 'warning' || n.type === 'suspension') return '/avertissement';
  if (n.actor) return `/membre/${n.actor.username}`;
  return '/notifications';
}

function Item({ n }: { n: NotificationView }) {
  const d = n.data as { kind?: ReactionKind; image?: string; icon?: string };
  let lead;
  if (n.type === 'level_up') lead = <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft"><Kami mood="joie" size={52} animated={false} /></View>;
  else if (n.type === 'badge_earned') lead = <Badge3D icon={d.icon ?? 'etoile'} size={50} />;
  else if (n.actor) lead = (
    <View>
      <Avatar src={n.actor.avatarUrl} size={48} />
      <View className="absolute -bottom-1 -right-1">
        {n.type === 'reaction' && d.kind ? <ReactionDot kind={d.kind} size={22} /> : (
          <View className="h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-surface bg-night"><Icon name={typeIcon[n.type] ?? 'bell-simple'} size={11} weight="fill" color="#fff" /></View>
        )}
      </View>
    </View>
  );
  else lead = <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft"><Icon name={typeIcon[n.type] ?? 'bell-simple'} size={22} className="text-primary-strong" /></View>;
  const row = (
    <View className="flex-row items-center gap-3 p-3">
      {lead}
      <View className="flex-1">
        <T weight="medium" className="text-[14px] leading-[19px]" numberOfLines={2}>
          {n.actor ? <><T weight="bold" className="text-[14px]">{n.actor.displayName} </T>{n.body.replace(new RegExp(`^${n.actor.displayName}\\s*`), '')}</> : <><T weight="bold" className="text-[14px]">{n.title}. </T>{n.body}</>}
        </T>
        <T variant="caption" className="mt-0.5 text-ink-muted">{timeAgo(n.createdAt)}{n.type === 'reaction' && d.kind ? ` · ${reactionMeta[d.kind].label}` : ''}</T>
      </View>
      {d.image && <Img src={d.image} style={{ width: 48, height: 48, borderRadius: 14 }} />}
      {n.type === 'follow_request' && <Button size="sm">Accepter</Button>}
      {!n.read && !d.image && n.type !== 'follow_request' && <View className="h-2.5 w-2.5 rounded-full bg-primary" />}
    </View>
  );
  return <Pressable onPress={() => router.push(link(n))}>{n.read ? row : <Glass radius={28}>{row}</Glass>}</Pressable>;
}

export default function Notifications() {
  const [filter, setFilter] = useState<'tout' | 'mentions' | 'guild'>('tout');
  const notifs = useNotifications(filter);
  const read = useMarkNotificationsRead();
  const [now] = useState(() => Date.now());
  const items = notifs.data?.items ?? [];
  const day = 86_400_000;
  const recent = items.filter((n) => now - new Date(n.createdAt).getTime() < day);
  const older = items.filter((n) => now - new Date(n.createdAt).getTime() >= day);
  return (
    <Screen onRefresh={() => notifs.refetch()}>
      <JpMark text="おしらせ" />
      <PageTitle right={<Pressable onPress={() => read.mutate()} className="h-11 justify-center px-2"><T weight="bold" className="text-[13.5px] text-primary-strong">Tout lire</T></Pressable>}>Notifications</PageTitle>
      <View className="px-5 pt-4"><Tabs items={[{ id: 'tout', label: 'Tout' }, { id: 'mentions', label: 'Mentions' }, { id: 'guild', label: 'Guild' }]} value={filter} onChange={setFilter} /></View>
      <View className="gap-2 px-3 pt-4">
        {notifs.isPending && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[72px] rounded-xl" />)}
        {!notifs.isPending && items.length === 0 && <Empty mood="dodo" title="Tout est calme" text="Les réactions et messages de tes nakama arriveront ici." />}
        {recent.length > 0 && <><Overline className="px-2">Aujourd’hui</Overline>{recent.map((n) => <Item key={n.id} n={n} />)}</>}
        {older.length > 0 && <><Overline className="px-2 pt-3">Plus tôt</Overline>{older.map((n) => <Item key={n.id} n={n} />)}</>}
      </View>
    </Screen>
  );
}
