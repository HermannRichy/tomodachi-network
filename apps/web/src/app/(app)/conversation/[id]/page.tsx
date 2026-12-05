'use client';
import Link from 'next/link';
import { use, useEffect, useRef, useState } from 'react';
import { clock, useApi, useConversation, useMessages, usePost, useSend } from '@tomodachi/client';
import { kamiMoods, type KamiMood } from '@tomodachi/design-tokens';
import type { MessageView } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { Avatar, cx, IconButton, Img, Kami } from '@/components/ui';
import { useSocket } from '@/lib/realtime';

function SharedPost({ id }: { id: string }) {
  const post = usePost(id);
  if (!post.data) return null;
  const img = post.data.media[0]?.url;
  return (
    <Link href={`/publication/${id}`} className="mt-1.5 flex w-[230px] items-center gap-2.5 overflow-hidden rounded-[16px] bg-surface p-2 text-ink">
      {img && <Img src={img} className="size-14 rounded-[12px]" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-bold">{post.data.author.displayName}</span>
        <span className="line-clamp-2 block text-[12px] text-ink-muted">{post.data.text}</span>
      </span>
    </Link>
  );
}

function Bubble({ m, showAvatar, group }: { m: MessageView; showAvatar: boolean; group: boolean }) {
  if (m.kind === 'sticker' && m.sticker) {
    return (
      <div className={cx('flex items-end gap-2', m.isMine && 'flex-row-reverse')}>
        {!m.isMine && <span className="w-8">{showAvatar && <Avatar src={m.sender.avatarUrl} size={32} />}</span>}
        <Kami mood={m.sticker} size={110} className="animate-pop" />
      </div>
    );
  }
  return (
    <div className={cx('flex items-end gap-2', m.isMine && 'flex-row-reverse')}>
      {!m.isMine && <span className="w-8 flex-none">{showAvatar && <Avatar src={m.sender.avatarUrl} size={32} />}</span>}
      <div className={cx('flex max-w-[78%] flex-col', m.isMine ? 'items-end' : 'items-start')}>
        {group && !m.isMine && showAvatar && <span className="mb-0.5 pl-1 text-[11.5px] font-bold text-primary-strong">{m.sender.displayName}</span>}
        {m.removed ? (
          <span className="rounded-[20px] border border-line px-3.5 py-2 text-body-sm text-ink-muted italic">Message retiré</span>
        ) : (
          m.text && (
            <span className={cx('px-4 py-2.5 text-[14.5px] leading-snug font-medium', m.isMine ? 'rounded-[20px_20px_4px_20px] bg-primary text-white' : 'glass rounded-[20px_20px_20px_4px]')}>{m.text}</span>
          )
        )}
        {m.sharedPostId && <SharedPost id={m.sharedPostId} />}
        <span className="mt-0.5 px-1 text-[11px] font-medium text-ink-muted">{clock(m.createdAt)}</span>
      </div>
    </div>
  );
}

export default function ConversationPage({ params }: PageProps<'/conversation/[id]'>) {
  const { id } = use(params);
  const conv = useConversation(id);
  const msgs = useMessages(id);
  const send = useSend(id);
  const api = useApi();
  const socket = useSocket();
  const [text, setText] = useState('');
  const [stickers, setStickers] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const items = [...(msgs.data?.items ?? [])].reverse();
  const c = conv.data;
  const group = c?.type === 'guild';

  useEffect(() => { void api.markRead(id); }, [api, id, items.length]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [items.length]);
  useEffect(() => {
    if (!socket) return;
    const onTyping = (e: { conversationId: string; name?: string }) => {
      if (e.conversationId !== id) return;
      setTyping(e.name ?? 'Quelqu’un');
      setTimeout(() => setTyping(null), 3000);
    };
    socket.on('typing', onTyping);
    return () => { socket.off('typing', onTyping); };
  }, [socket, id]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim()) return;
    send.mutate({ text: text.trim() });
    setText('');
  };
  const sticker = (mood: KamiMood) => {
    send.mutate({ sticker: mood });
    setStickers(false);
  };

  return (
    <div className="flex min-h-dvh flex-col lg:min-h-[calc(100dvh-0px)]">
      <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur-xl backdrop-saturate-150 flex items-center gap-3 rounded-b-xl px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3">
        <IconButton icon="arrow-left" label="Retour" href="/messages" variant="plain" />
        {c && (group ? (
          <Link href="/guild" className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-[16px] text-white" style={{ background: c.guild!.emblemColor }}><Icon name="shield" size={22} weight="fill" /></span>
            <span className="min-w-0"><span className="block truncate font-bold">{c.guild!.name}</span><span className="block text-caption text-ink-muted">{typing ? `${typing} écrit…` : `${c.guild!.memberCount} membres`}</span></span>
          </Link>
        ) : (
          <Link href={`/membre/${c.user?.username}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar src={c.user?.avatarUrl} size={44} online={c.user?.online} />
            <span className="min-w-0"><span className="block truncate font-bold">{c.user?.displayName}</span><span className={cx('block text-caption', typing ? 'font-bold text-primary' : 'text-ink-muted')}>{typing ? 'écrit…' : c.user?.online ? 'En ligne' : 'Hors ligne'}</span></span>
          </Link>
        ))}
        {!group && <IconButton icon="phone" label="Appel vocal" href={`/appel-vocal?c=${id}`} variant="plain" />}
        <IconButton icon="video-camera" label="Appel vidéo" href={`/appel-video?c=${id}`} variant="plain" />
      </header>

      <div className="flex flex-1 flex-col gap-2 px-3 pt-4 pb-4">
        <p className="mx-auto mb-2 rounded-pill bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary-strong">Aujourd’hui</p>
        {items.map((m, i) => <Bubble key={m.id} m={m} group={group} showAvatar={items[i + 1]?.sender.id !== m.sender.id} />)}
        <div ref={end} />
      </div>

      <div className="sticky bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:pb-4">
        {stickers && (
          <div className="glass animate-pop mb-2 grid grid-cols-4 gap-1 rounded-xl p-2" role="menu" aria-label="Stickers Kami-sama">
            {kamiMoods.map((m) => (
              <button key={m} type="button" role="menuitem" onClick={() => sticker(m)} className="flex items-center justify-center rounded-lg p-1 hover:bg-primary-soft">
                <Kami mood={m} size={68} animated={false} />
              </button>
            ))}
          </div>
        )}
        <form onSubmit={submit} className="flex items-center gap-2 lg:mr-0">
          <IconButton icon="sticker" label="Stickers Kami-sama" onClick={() => setStickers((s) => !s)} variant={stickers ? 'primary' : 'glass'} size={50} />
          <div className="glass flex h-[50px] min-w-0 flex-1 items-center rounded-pill px-4">
            <label htmlFor="msg" className="sr-only">Message</label>
            <input
              id="msg"
              value={text}
              onChange={(e) => { setText(e.target.value); socket?.emit('typing', { conversationId: id }); }}
              placeholder="Écris un message…"
              maxLength={2000}
              className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-muted"
            />
          </div>
          <IconButton icon="paper-plane-right" label="Envoyer" type="submit" variant="primary" size={50} weight="fill" disabled={!text.trim()} />
        </form>
      </div>
    </div>
  );
}
