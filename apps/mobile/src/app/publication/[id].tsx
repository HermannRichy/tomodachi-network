import { classLabel, timeAgo, useComment, useComments, useLikeComment, useMe, usePost } from '@tomodachi/client';
import type { CommentView } from '@tomodachi/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { PostCard, RichText } from '@/components/post';
import { Avatar, cx, Empty, IconButton, JpMark, SectionTitle, Skeleton, T, Tabs, TopBar } from '@/components/ui';
import { tap } from '@/lib/haptics';
import { useTokens } from '@/lib/theme';

function Comment({ c, postId, onReply, depth = 0 }: { c: CommentView; postId: string; onReply: (c: CommentView) => void; depth?: number }) {
  const like = useLikeComment(postId);
  const [open, setOpen] = useState(depth === 0);
  return (
    <View className={cx('flex-row gap-3', depth > 0 && 'mt-3')}>
      <Pressable onPress={() => router.push(`/membre/${c.author.username}`)}><Avatar src={c.author.avatarUrl} size={depth ? 30 : 38} /></Pressable>
      <View className="flex-1">
        <View className={cx('rounded-[20px] rounded-tl-[4px] px-3.5 py-2.5', depth ? 'bg-primary-soft' : 'border border-line bg-surface')}>
          <T weight="bold" className="text-[13.5px]">{c.author.displayName} <T weight="semibold" className="text-[11.5px] text-ink-muted">· {classLabel[c.author.playerClass]} niv {c.author.level}</T></T>
          {c.deleted || c.hidden ? <T variant="body-sm" className="italic text-ink-muted">Commentaire retiré.</T> : <RichText text={c.text ?? ''} className="text-[14.5px]" />}
        </View>
        <View className="mt-1 flex-row items-center gap-4 pl-2">
          <T variant="caption" className="text-ink-muted">{timeAgo(c.createdAt)}</T>
          <Pressable onPress={() => { tap(); like.mutate(c.id); }} className="min-h-8 flex-row items-center gap-1" hitSlop={6}>
            <Icon name="sparkle" size={15} weight={c.likedByMe ? 'fill' : 'regular'} className={c.likedByMe ? 'text-primary' : 'text-ink-muted'} />
            <T weight="bold" className={cx('text-[12.5px]', c.likedByMe ? 'text-primary' : 'text-ink-muted')}>Sugoi{c.sugoiCount > 0 ? ` · ${c.sugoiCount}` : ''}</T>
          </Pressable>
          {depth === 0 && <Pressable onPress={() => onReply(c)} hitSlop={6} className="min-h-8 justify-center"><T weight="bold" className="text-[12.5px] text-ink-muted">Répondre</T></Pressable>}
        </View>
        {!!c.replies?.length && (open
          ? <View className="border-l-2 border-line pl-3">{c.replies.map((r) => <Comment key={r.id} c={r} postId={postId} onReply={onReply} depth={1} />)}</View>
          : <Pressable onPress={() => setOpen(true)} className="mt-1 pl-2"><T weight="bold" className="text-[12.5px] text-primary-strong">Voir {c.replies.length} réponse{c.replies.length > 1 ? 's' : ''}</T></Pressable>)}
      </View>
    </View>
  );
}

export default function Publication() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  const comments = useComments(id);
  const me = useMe();
  const send = useComment(id);
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const [sort, setSort] = useState<'populaires' | 'recents'>('populaires');
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentView | null>(null);
  const list = [...(comments.data?.items ?? [])].sort((a, b) => (sort === 'recents' ? b.createdAt.localeCompare(a.createdAt) : b.sugoiCount - a.sugoiCount));
  const submit = () => {
    if (!text.trim()) return;
    send.mutate({ text: text.trim(), parentId: replyTo?.id }, { onSuccess: () => { setText(''); setReplyTo(null); } });
  };
  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen bottom={110} onRefresh={() => Promise.all([post.refetch(), comments.refetch()])}>
        <JpMark text="投稿" />
        <TopBar title={post.data?.versus ? 'Versus' : 'Publication'} />
        <View className="gap-5 px-4 pt-3">
          {post.isPending ? <Skeleton className="h-80 rounded-xl" /> : post.data ? <PostCard post={post.data} detail /> : <Empty mood="question" title="Publication introuvable" text="Elle a peut-être été supprimée." />}
          {post.data && (
            <View className="gap-3 px-1">
              <SectionTitle right={<View className="rounded-pill bg-primary-soft px-2.5 py-0.5"><T weight="bold" className="text-[12px] text-primary-strong">{post.data.commentCount}</T></View>}>{post.data.versus ? 'Arguments' : 'Commentaires'}</SectionTitle>
              <Tabs items={[{ id: 'populaires', label: 'Populaires' }, { id: 'recents', label: 'Récents' }]} value={sort} onChange={setSort} />
              {list.length === 0 && !comments.isPending ? <Empty mood="joie" title="Lance la discussion" text="Sois le premier à commenter." /> : <View className="gap-4">{list.map((c) => <Comment key={c.id} c={c} postId={id} onReply={(x) => { setReplyTo(x); setText(`@${x.author.username} `); }} />)}</View>}
            </View>
          )}
        </View>
      </Screen>
      <View className="absolute left-3 right-3" style={{ bottom: insets.bottom + 12 }}>
        {replyTo && (
          <View className="mb-1.5 flex-row items-center gap-2 rounded-pill border border-line bg-surface px-3.5 py-1.5">
            <T variant="caption" weight="semibold" className="flex-1">Réponse à {replyTo.author.displayName}</T>
            <Pressable onPress={() => { setReplyTo(null); setText(''); }} accessibilityLabel="Annuler la réponse"><Icon name="x" size={16} /></Pressable>
          </View>
        )}
        <View className="h-[54px] flex-row items-center gap-2 rounded-pill border border-line bg-surface px-1.5" style={{ shadowColor: '#11133C', shadowOpacity: 0.12, shadowRadius: 18, elevation: 6 }}>
          <Avatar src={me.data?.avatarUrl} size={40} />
          <TextInput value={text} onChangeText={setText} placeholder="Écris un commentaire…" placeholderTextColor={t.inkMuted} maxLength={1000} className="flex-1 font-text text-[14.5px] text-ink" onSubmitEditing={submit} returnKeyType="send" />
          <IconButton icon="paper-plane-right" label="Envoyer" variant="primary" size={42} weight="fill" onPress={submit} disabled={!text.trim() || send.isPending} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
