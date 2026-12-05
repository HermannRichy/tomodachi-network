'use client';
import Link from 'next/link';
import { useState } from 'react';
import { reactionMeta, timeAgo, useMarkNotificationsRead, useNotifications } from '@tomodachi/client';
import type { NotificationView, ReactionKind } from '@tomodachi/types';
import { Icon, type IconName } from '@/components/icon';
import { ReactionDot } from '@/components/post';
import { Tabs } from '@/components/tabs';
import { useNow } from '@/lib/now';
import { Avatar, Badge3D, Button, cx, Empty, Img, JpMark, Kami, Overline, PageTitle, Skeleton } from '@/components/ui';

const typeIcon: Partial<Record<NotificationView['type'], IconName>> = {
  comment: 'chat-circle', reply: 'chat-circle', follow: 'user-plus', follow_request: 'user-plus', follow_accepted: 'handshake', message: 'chat-text',
  challenge_completed: 'trophy', guild_join: 'shield', guild_request: 'shield', mentorship_request: 'handshake', mentorship_accepted: 'handshake',
  warning: 'warning', suspension: 'warning', report_resolved: 'shield-check', watch_party: 'play', system: 'sparkle',
};

function link(n: NotificationView): string {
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
  const d = n.data as { kind?: ReactionKind; image?: string; icon?: string; level?: number };
  let lead;
  if (n.type === 'level_up') lead = <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft"><Kami mood="joie" size={52} animated={false} /></span>;
  else if (n.type === 'badge_earned') lead = <Badge3D icon={d.icon ?? 'etoile'} size={50} />;
  else if (n.actor) lead = (
    <span className="relative">
      <Avatar src={n.actor.avatarUrl} size={48} />
      <span className="absolute -right-1 -bottom-1">
        {n.type === 'reaction' && d.kind ? <ReactionDot kind={d.kind} size={22} /> : (
          <span className="flex size-[22px] items-center justify-center rounded-full border-2 border-surface bg-night text-white dark:bg-primary"><Icon name={typeIcon[n.type] ?? 'bell-simple'} size={11} weight="fill" /></span>
        )}
      </span>
    </span>
  );
  else lead = <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"><Icon name={typeIcon[n.type] ?? 'bell-simple'} size={22} /></span>;
  return (
    <li>
      <Link href={link(n)} className={cx('flex items-center gap-3 rounded-xl p-3 transition-colors', !n.read ? 'glass' : 'hover:bg-surface/60')}>
        {lead}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[14px] leading-snug font-medium">
            {n.actor && <b>{n.actor.displayName} </b>}
            {n.actor ? n.body.replace(new RegExp(`^${n.actor.displayName}\\s*`), '') : <><b>{n.title}.</b> {n.body}</>}
          </span>
          <span className="mt-0.5 block text-caption text-ink-muted">{timeAgo(n.createdAt)}{n.type === 'reaction' && d.kind ? ` · ${reactionMeta[d.kind].label}` : ''}</span>
        </span>
        {d.image && <Img src={d.image} className="size-12 rounded-md" />}
        {n.type === 'follow_request' && <Button size="sm" className="h-9 px-3.5">Accepter</Button>}
        {!n.read && !d.image && n.type !== 'follow_request' && <span className="size-2.5 flex-none rounded-full bg-primary" aria-label="Non lue" />}
      </Link>
    </li>
  );
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<'tout' | 'mentions' | 'guild'>('tout');
  const notifs = useNotifications(filter);
  const read = useMarkNotificationsRead();
  const items = notifs.data?.items ?? [];
  const day = 24 * 3600_000;
  const now = useNow();
  const recent = items.filter((n) => now - new Date(n.createdAt).getTime() < day);
  const older = items.filter((n) => now - new Date(n.createdAt).getTime() >= day);
  return (
    <>
      <JpMark text="おしらせ" />
      <PageTitle right={<button type="button" onClick={() => read.mutate()} className="h-11 rounded-pill px-3 text-[13.5px] font-bold text-primary-strong hover:bg-primary-soft">Tout lire</button>}>Notifications</PageTitle>
      <div className="px-5 pt-4">
        <Tabs items={[{ id: 'tout', label: 'Tout' }, { id: 'mentions', label: 'Mentions' }, { id: 'guild', label: 'Guild' }]} value={filter} onChange={setFilter} />
      </div>
      <div className="flex flex-col gap-2 px-3 pt-4">
        {notifs.isPending && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[72px] rounded-xl" />)}
        {!notifs.isPending && items.length === 0 && <Empty mood="dodo" title="Tout est calme" text="Les réactions et messages de tes nakama arriveront ici." />}
        {recent.length > 0 && <><Overline className="px-2">Aujourd’hui</Overline><ul className="flex flex-col gap-1.5">{recent.map((n) => <Item key={n.id} n={n} />)}</ul></>}
        {older.length > 0 && <><Overline className="px-2 pt-3">Plus tôt</Overline><ul className="flex flex-col gap-1.5">{older.map((n) => <Item key={n.id} n={n} />)}</ul></>}
      </div>
    </>
  );
}
