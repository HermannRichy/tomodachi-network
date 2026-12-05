'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { classLabel, timeAgo, useComment, useComments, useLikeComment, useMe, usePost } from '@tomodachi/client';
import type { CommentView } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { PostCard, RichText } from '@/components/post';
import { Tabs } from '@/components/tabs';
import { Avatar, cx, Empty, FeedSkeleton, IconButton, JpMark, SectionTitle, TopBar } from '@/components/ui';
import { buzz } from '@/lib/haptics';

function Comment({ c, postId, onReply, depth = 0 }: { c: CommentView; postId: string; onReply: (c: CommentView) => void; depth?: number }) {
  const like = useLikeComment(postId);
  const [open, setOpen] = useState(depth === 0);
  return (
    <li className={cx('flex gap-3', depth > 0 && 'mt-3')}>
      <Link href={`/membre/${c.author.username}`} className="flex"><Avatar src={c.author.avatarUrl} size={depth ? 30 : 38} /></Link>
      <div className="min-w-0 flex-1">
        <div className={cx('rounded-[4px_20px_20px_20px] px-3.5 py-2.5', depth ? 'bg-primary-soft' : 'glass')}>
          <p className="flex items-center gap-1.5 text-[13.5px] font-bold">
            {c.author.displayName}
            <span className="text-[11.5px] font-semibold text-ink-muted">· {classLabel[c.author.playerClass]} niv {c.author.level}</span>
          </p>
          {c.deleted || c.hidden ? <p className="text-body-sm text-ink-muted italic">Commentaire retiré.</p> : <RichText text={c.text ?? ''} className="text-[14.5px]" />}
        </div>
        <div className="mt-1 flex items-center gap-4 pl-2 text-[12.5px] font-bold text-ink-muted">
          <span className="font-medium">{timeAgo(c.createdAt)}</span>
          <button type="button" onClick={() => { buzz(10); like.mutate(c.id); }} className={cx('flex min-h-8 items-center gap-1', c.likedByMe && 'text-primary')} aria-pressed={c.likedByMe}>
            <Icon name="sparkle" size={15} weight={c.likedByMe ? 'fill' : 'regular'} />Sugoi{c.sugoiCount > 0 && ` · ${c.sugoiCount}`}
          </button>
          {depth === 0 && <button type="button" onClick={() => onReply(c)} className="min-h-8">Répondre</button>}
        </div>
        {!!c.replies?.length && (
          open ? (
            <ul className="border-l-2 border-line pl-3">{c.replies.map((r) => <Comment key={r.id} c={r} postId={postId} onReply={onReply} depth={1} />)}</ul>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className="mt-1 pl-2 text-[12.5px] font-bold text-primary-strong">Voir {c.replies.length} réponse{c.replies.length > 1 ? 's' : ''}</button>
          )
        )}
      </div>
    </li>
  );
}

export default function PublicationPage({ params }: PageProps<'/publication/[id]'>) {
  const { id } = use(params);
  const post = usePost(id);
  const comments = useComments(id);
  const me = useMe();
  const send = useComment(id);
  const [sort, setSort] = useState<'populaires' | 'recents'>('populaires');
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentView | null>(null);
  const list = [...(comments.data?.items ?? [])].sort((a, b) => (sort === 'recents' ? b.createdAt.localeCompare(a.createdAt) : b.sugoiCount - a.sugoiCount));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    send.mutate({ text: text.trim(), parentId: replyTo?.id }, { onSuccess: () => { setText(''); setReplyTo(null); } });
  };
  return (
    <>
      <JpMark text="投稿" />
      <TopBar title={post.data?.versus ? 'Versus' : 'Publication'} back="/feed" right={<IconButton icon="share-network" label="Partager" onClick={() => navigator.share?.({ url: location.href })} />} />
      <div className="flex flex-col gap-5 px-4 pt-3">
        {post.isPending ? <FeedSkeleton count={1} /> : post.data ? <PostCard post={post.data} detail /> : <Empty mood="question" title="Publication introuvable" text="Elle a peut-être été supprimée." />}
        {post.data && (
          <section className="flex flex-col gap-3 px-1">
            <SectionTitle right={<span className="rounded-pill bg-primary-soft px-2.5 py-0.5 text-[12px] font-bold text-primary-strong">{post.data.commentCount}</span>}>
              {post.data.versus ? 'Arguments' : 'Commentaires'}
            </SectionTitle>
            <Tabs items={[{ id: 'populaires', label: 'Populaires' }, { id: 'recents', label: 'Récents' }]} value={sort} onChange={setSort} />
            {list.length === 0 && !comments.isPending ? (
              <Empty mood="joie" title="Lance la discussion" text="Sois le premier à commenter." />
            ) : (
              <ul className="flex flex-col gap-4 pb-4">{list.map((c) => <Comment key={c.id} c={c} postId={id} onReply={(x) => { setReplyTo(x); setText(`@${x.author.username} `); }} />)}</ul>
            )}
          </section>
        )}
      </div>
      <form onSubmit={submit} className="sticky bottom-[max(14px,env(safe-area-inset-bottom))] z-20 mx-3 mt-2 mr-[96px] lg:mr-3">
        {replyTo && (
          <p className="glass mb-1.5 flex items-center gap-2 rounded-pill px-3.5 py-1.5 text-caption font-semibold">
            <span className="flex-1 truncate">Réponse à {replyTo.author.displayName}</span>
            <button type="button" aria-label="Annuler la réponse" onClick={() => { setReplyTo(null); setText(''); }}><Icon name="x" size={16} /></button>
          </p>
        )}
        <div className="glass flex h-[54px] items-center gap-2 rounded-pill pr-1.5 pl-1.5 shadow-[0_14px_30px_rgba(17,19,60,.12)]">
          <Avatar src={me.data?.avatarUrl} size={40} />
          <label htmlFor="comment" className="sr-only">Ton commentaire</label>
          <input id="comment" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écris un commentaire…" maxLength={1000} className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-muted" />
          <IconButton icon="paper-plane-right" label="Envoyer" type="submit" variant="primary" size={42} weight="fill" disabled={!text.trim() || send.isPending} />
        </div>
      </form>
    </>
  );
}
