import { clock, useApi, useConversation, useMessages, usePost, useSend } from '@tomodachi/client';
import { kamiMoods, type KamiMood } from '@tomodachi/design-tokens';
import type { MessageView } from '@tomodachi/types';
import { BlurView } from 'expo-blur';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { Avatar, Blobs, cx, IconButton, Img, Kami, T } from '@/components/ui';
import { tap } from '@/lib/haptics';
import { useSocket } from '@/lib/realtime';
import { useTheme, useTokens } from '@/lib/theme';

function SharedPost({ id }: { id: string }) {
  const post = usePost(id);
  if (!post.data) return null;
  const img = post.data.media[0]?.url;
  return (
    <Pressable onPress={() => router.push(`/publication/${id}`)} className="mt-1.5 w-[230px] flex-row items-center gap-2.5 rounded-[16px] border border-line bg-surface p-2">
      {img && <Img src={img} style={{ width: 56, height: 56, borderRadius: 12 }} />}
      <View className="flex-1">
        <T weight="bold" className="text-[12.5px]">{post.data.author.displayName}</T>
        <T className="text-[12px] text-ink-muted" numberOfLines={2}>{post.data.text}</T>
      </View>
    </Pressable>
  );
}

function Bubble({ m, showAvatar, group }: { m: MessageView; showAvatar: boolean; group: boolean }) {
  const side = m.isMine ? 'flex-row-reverse' : 'flex-row';
  if (m.kind === 'sticker' && m.sticker)
    return (
      <View className={cx('items-end gap-2', side)}>
        {!m.isMine && <View className="w-8">{showAvatar && <Avatar src={m.sender.avatarUrl} size={32} />}</View>}
        <Animated.View entering={ZoomIn.springify().damping(10)}><Kami mood={m.sticker} size={110} /></Animated.View>
      </View>
    );
  return (
    <View className={cx('items-end gap-2', side)}>
      {!m.isMine && <View className="w-8">{showAvatar && <Avatar src={m.sender.avatarUrl} size={32} />}</View>}
      <View className={cx('max-w-[78%]', m.isMine ? 'items-end' : 'items-start')}>
        {group && !m.isMine && showAvatar && <T weight="bold" className="mb-0.5 pl-1 text-[11.5px] text-primary-strong">{m.sender.displayName}</T>}
        {m.removed ? (
          <View className="rounded-[20px] border border-line px-3.5 py-2"><T variant="body-sm" className="italic text-ink-muted">Message retiré</T></View>
        ) : m.text ? (
          <View className={cx('px-4 py-2.5', m.isMine ? 'rounded-[20px] rounded-br-[4px] bg-primary' : 'rounded-[20px] rounded-bl-[4px] border border-line bg-surface')}>
            <T weight="medium" className={cx('text-[14.5px] leading-[20px]', m.isMine && 'text-white')}>{m.text}</T>
          </View>
        ) : null}
        {m.sharedPostId && <SharedPost id={m.sharedPostId} />}
        <T className="mt-0.5 px-1 text-[11px] text-ink-muted">{clock(m.createdAt)}</T>
      </View>
    </View>
  );
}

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conv = useConversation(id);
  const msgs = useMessages(id);
  const send = useSend(id);
  const api = useApi();
  const socket = useSocket();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const theme = useTheme();
  const [text, setText] = useState('');
  const [stickers, setStickers] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const items = msgs.data?.items ?? [];
  const c = conv.data;
  const group = c?.type === 'guild';
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { void api.markRead(id); }, [api, id, items.length]);
  useEffect(() => {
    if (!socket) return;
    const on = (e: { conversationId: string; name?: string }) => {
      if (e.conversationId !== id) return;
      setTyping(e.name ?? 'Quelqu’un');
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(null), 3000);
    };
    socket.on('typing', on);
    return () => { socket.off('typing', on); };
  }, [socket, id]);

  const submit = () => {
    if (!text.trim()) return;
    tap();
    send.mutate({ text: text.trim() });
    setText('');
  };
  const sticker = (mood: KamiMood) => { tap(); send.mutate({ sticker: mood }); setStickers(false); };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Blobs />
      <View className="z-10 overflow-hidden border-b border-line" style={{ paddingTop: insets.top + 6 }}>
        <BlurView intensity={40} tint={theme === 'dark' ? 'dark' : 'light'} style={{ position: 'absolute', inset: 0 }} />
        <View className="flex-row items-center gap-2 px-3 pb-2.5">
          <IconButton icon="arrow-left" label="Retour" variant="plain" onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} />
          {c && (
            <Pressable className="flex-1 flex-row items-center gap-3" onPress={() => router.push(group ? '/guild' : `/membre/${c.user?.username}`)}>
              {group ? (
                <View className="h-11 w-11 items-center justify-center rounded-[16px]" style={{ backgroundColor: c.guild!.emblemColor }}><Icon name="shield" size={22} weight="fill" color="#fff" /></View>
              ) : (
                <Avatar src={c.user?.avatarUrl} size={44} online={c.user?.online} />
              )}
              <View className="flex-1">
                <T weight="bold" numberOfLines={1}>{group ? c.guild!.name : c.user?.displayName}</T>
                <T variant="caption" weight={typing ? 'bold' : 'medium'} className={typing ? 'text-primary' : 'text-ink-muted'}>{typing ? `${group ? typing + ' ' : ''}écrit…` : group ? `${c.guild!.memberCount} membres` : c.user?.online ? 'En ligne' : 'Hors ligne'}</T>
              </View>
            </Pressable>
          )}
          {!group && <IconButton icon="phone" label="Appel vocal" variant="plain" href={{ pathname: '/appel-vocal', params: { c: id } }} />}
          <IconButton icon="video-camera" label="Appel vidéo" variant="plain" href={{ pathname: '/appel-video', params: { c: id } }} />
        </View>
      </View>
      <FlatList
        data={items}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item, index }) => (
          <Animated.View entering={index === 0 ? FadeInUp : undefined}>
            <Bubble m={item} group={group} showAvatar={items[index - 1]?.sender.id !== item.sender.id} />
          </Animated.View>
        )}
        ListFooterComponent={<View className="mb-2 self-center rounded-pill bg-primary-soft px-3 py-1"><T weight="bold" className="text-[12px] text-primary-strong">Aujourd’hui</T></View>}
      />
      <View className="px-3" style={{ paddingBottom: insets.bottom + 10 }}>
        {stickers && (
          <Animated.View entering={ZoomIn.springify().damping(14)} className="mb-2 flex-row flex-wrap rounded-xl border border-line bg-surface p-2">
            {kamiMoods.map((m) => (
              <Pressable key={m} onPress={() => sticker(m)} accessibilityLabel={`Sticker ${m}`} className="w-1/4 items-center rounded-lg p-1 active:bg-primary-soft">
                <Kami mood={m} size={68} animated={false} />
              </Pressable>
            ))}
          </Animated.View>
        )}
        <View className="flex-row items-center gap-2">
          <IconButton icon="sticker" label="Stickers Kami-sama" onPress={() => setStickers((s) => !s)} variant={stickers ? 'primary' : 'glass'} size={50} />
          <View className="h-[50px] flex-1 flex-row items-center rounded-pill border border-line bg-surface px-4">
            <TextInput
              value={text}
              onChangeText={(v) => { setText(v); socket?.emit('typing', { conversationId: id }); }}
              placeholder="Écris un message…"
              placeholderTextColor={t.inkMuted}
              maxLength={2000}
              className="flex-1 font-text text-[14.5px] text-ink"
              onSubmitEditing={submit}
              returnKeyType="send"
            />
          </View>
          <IconButton icon="paper-plane-right" label="Envoyer" variant="primary" size={50} weight="fill" onPress={submit} disabled={!text.trim()} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
