'use client';
import Link from 'next/link';
import { useState } from 'react';
import { timeAgo, useConversations } from '@tomodachi/client';
import type { ConversationSummary } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { Avatar, cx, Empty, IconButton, JpMark, Overline, PageTitle, Skeleton } from '@/components/ui';

function preview(c: ConversationSummary) {
  if (c.typing) return <span className="font-bold text-primary">{c.typing} écrit…</span>;
  const m = c.lastMessage;
  if (!m) return 'Nouvelle conversation';
  const who = m.isMine ? 'Toi : ' : c.type === 'guild' ? `${m.sender.displayName} : ` : '';
  if (m.kind === 'sticker') return `${who}a envoyé un sticker Kami-sama`;
  if (m.sharedPostId && !m.text) return `${who}a partagé une publication`;
  return `${who}${m.text ?? ''}`;
}

export default function MessagesPage() {
  const conv = useConversations();
  const [q, setQ] = useState('');
  const list = (conv.data ?? []).filter((c) => (c.user?.displayName ?? c.guild?.name ?? '').toLowerCase().includes(q.toLowerCase()));
  const online = (conv.data ?? []).filter((c) => c.user?.online);
  return (
    <>
      <JpMark text="メッセージ" />
      <PageTitle right={<IconButton icon="pencil-simple" label="Nouveau message" href="/explorer" />}>Messages</PageTitle>
      <div className="px-5 pt-4">
        <label className="glass flex h-[50px] items-center gap-3 rounded-pill px-4">
          <Icon name="magnifying-glass" size={20} className="text-ink-muted" />
          <span className="sr-only">Rechercher une conversation</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" className="min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:text-ink-muted" />
        </label>
      </div>
      {online.length > 0 && (
        <div className="pt-5">
          <Overline className="px-5">En ligne</Overline>
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 pt-3">
            {online.map((c) => (
              <Link key={c.id} href={`/conversation/${c.id}`} className="flex w-14 flex-none flex-col items-center gap-1.5">
                <Avatar src={c.user!.avatarUrl} size={56} online />
                <span className="w-full truncate text-center text-[12px] font-semibold">{c.user!.displayName}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      <ul className="flex flex-col gap-2 px-3 pt-5">
        {conv.isPending && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
        {!conv.isPending && list.length === 0 && <Empty mood="question" title="Aucune conversation" text="Écris à un nakama depuis son profil." />}
        {list.map((c) => {
          const guild = c.type === 'guild';
          return (
            <li key={c.id}>
              <Link href={`/conversation/${c.id}`} className={cx('flex items-center gap-3 rounded-xl p-3 transition-colors', guild ? 'glass' : 'hover:bg-surface/60', c.unread > 0 && !guild && 'bg-surface/50')}>
                {guild ? (
                  <span className="flex size-[52px] flex-none items-center justify-center rounded-[18px] text-white" style={{ background: c.guild!.emblemColor }}><Icon name="shield" size={26} weight="fill" /></span>
                ) : (
                  <Avatar src={c.user?.avatarUrl} size={52} online={c.user?.online} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-bold">{guild ? c.guild!.name : c.user?.displayName}</span>
                    {guild && <span className="rounded-pill bg-primary-soft px-2 text-[11px] font-bold text-primary-strong">Guild · {c.guild!.memberCount}</span>}
                    <span className="ml-auto flex-none text-caption text-ink-muted">{c.lastMessageAt ? timeAgo(c.lastMessageAt) : ''}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className={cx('min-w-0 flex-1 truncate text-body-sm', c.unread ? 'font-bold text-ink' : 'text-ink-muted')}>{preview(c)}</span>
                    {c.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">{c.unread}</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
