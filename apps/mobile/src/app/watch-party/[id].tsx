import { useQueryClient } from '@tanstack/react-query';
import { reactionMeta, timecode, useAddMoment, useApi, useDanmaku, useHeat, useSendDanmaku, useWatchParty } from '@tomodachi/client';
import type { DanmakuView, ReactionKind } from '@tomodachi/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { Avatar, IconButton, Img, JpMark, Kami, Pill, T } from '@/components/ui';
import { heavy } from '@/lib/haptics';
import { useSocket } from '@/lib/realtime';

const DURATION = 1440;
const lane = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 6;

/** Un commentaire danmaku qui traverse l'écran de droite à gauche en 8 s. */
function Flying({ d, width, offset }: { d: DanmakuView; width: number; offset: number }) {
  const x = useSharedValue(width - offset * (width / 8));
  useEffect(() => {
    x.value = withTiming(-width * 0.9, { duration: Math.max(200, (8 - offset) * 1000), easing: Easing.linear });
  }, [x, width, offset]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const big = /[!?]{2,}|SUGOI|NANI|KAWAII/i.test(d.text);
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 70 + lane(d.id) * 34 }, st]} pointerEvents="none">
      <Text className={big ? 'font-text-bold text-[21px] text-white' : 'font-text-semibold text-[15px] text-white'} style={{ textShadowColor: 'rgba(17,19,60,.7)', textShadowRadius: 4 }} numberOfLines={1}>{d.text}</Text>
    </Animated.View>
  );
}

/** Watch party : minuteur commun (pas de vidéo), danmaku qui traverse l'écran, réactions horodatées. */
export default function WatchParty() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const party = useWatchParty(id);
  const danmaku = useDanmaku(id);
  const api = useApi();
  const qc = useQueryClient();
  const socket = useSocket();
  const p = party.data;
  const heat = useHeat(p?.anime.id ?? '', p?.episode ?? 1);
  const moment = useAddMoment(p?.anime.id ?? '', p?.episode ?? 1);
  const send = useSendDanmaku(id);
  const [text, setText] = useState('');
  const [base, setBase] = useState<{ pos: number; at: number; live: boolean } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => { if (p) setBase({ pos: p.position, at: Date.now(), live: p.status === 'live' }); }, [p]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  useEffect(() => { if (p && !p.joined) void api.joinParty(id); }, [p, api, id]);
  useEffect(() => {
    if (!socket) return;
    socket.emit('party:join', { id });
    const onSync = (e: { position: number; status: string }) => setBase({ pos: e.position, at: Date.now(), live: e.status === 'live' });
    const onNew = (d: DanmakuView) => qc.setQueryData<DanmakuView[]>(['danmaku', id], (l) => (l?.some((x) => x.id === d.id) ? l : [...(l ?? []), d]));
    socket.on('party:sync', onSync);
    socket.on('danmaku:new', onNew);
    return () => { socket.emit('party:leave', { id }); socket.off('party:sync', onSync); socket.off('danmaku:new', onNew); };
  }, [socket, id, qc]);

  const pos = base ? Math.min(DURATION, base.pos + (base.live ? (now - base.at) / 1000 : 0)) : 0;
  const flying = useMemo(() => (danmaku.data ?? []).filter((d) => d.atSeconds <= pos && d.atSeconds > pos - 8), [danmaku.data, pos]);
  const recent = useMemo(() => [...(danmaku.data ?? [])].filter((d) => d.atSeconds <= pos).slice(-5).reverse(), [danmaku.data, pos]);
  const react = (k: ReactionKind) => { heavy(); const at = Math.floor(pos); send.mutate({ text: reactionMeta[k].shout, at }); moment.mutate(at); };
  const submit = () => { if (!text.trim()) return; send.mutate({ text: text.trim(), at: Math.floor(pos) }); setText(''); };
  const host = async () => {
    const action = base?.live ? 'pause' : p?.status === 'scheduled' ? 'start' : 'resume';
    const v = await api.partyState(id, action, Math.floor(pos));
    setBase({ pos: v.position, at: Date.now(), live: v.status === 'live' });
  };
  const bars = heat.data?.buckets ?? [];
  const max = Math.max(1, ...bars);
  return (
    <KeyboardAvoidingView className="flex-1 bg-[#11133C]" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ height: 300, overflow: 'hidden' }}>
        <Img src={p?.anime.bannerUrl ?? p?.anime.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.5)' }} />
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text className="font-display-bold text-[54px] text-white" style={{ fontVariant: ['tabular-nums'], textShadowColor: 'rgba(17,19,60,.6)', textShadowRadius: 20 }}>{timecode(pos)}</Text>
          <T weight="bold" className="text-caption text-[#D6D0F9]">{base?.live ? 'Minuteur commun en cours' : p?.status === 'scheduled' ? 'Bientôt' : 'En pause'}</T>
        </View>
        {flying.map((d) => <Flying key={d.id} d={d} width={width} offset={pos - d.atSeconds} />)}
        <View className="absolute left-4 right-4 flex-row items-center gap-2.5" style={{ top: insets.top + 8 }}>
          <IconButton icon="arrow-left" label="Retour" variant="light" size={40} onPress={() => (router.canGoBack() ? router.back() : router.replace('/feed'))} />
          {base?.live && <Pill tone="primary">LIVE</Pill>}
          <T weight="bold" className="flex-1 text-[13.5px] text-white" numberOfLines={1}>{p?.title}</T>
          <View className="flex-row items-center gap-1.5 rounded-pill border border-white/40 bg-white/20 px-2.5 py-1"><Icon name="users" size={14} color="#fff" /><T weight="bold" className="text-[12px] text-white">{p?.members ?? 0}</T></View>
        </View>
      </View>
      <JpMark text="上映会" top={330} light />
      <View className="px-[18px] pt-3.5">
        <View className="h-9 flex-row items-end gap-0.5">{bars.map((v, i) => <View key={i} className="flex-1 rounded-[2px]" style={{ height: 6 + (v / max) * 30, backgroundColor: v === max ? '#8443FF' : 'rgba(214,208,249,.35)' }} />)}</View>
        <View className="mt-2 h-1 rounded-full bg-white/15"><View className="h-full rounded-full bg-white" style={{ width: `${(pos / DURATION) * 100}%` }} /></View>
        <View className="mt-2 flex-row justify-between">
          <T weight="semibold" className="text-[11.5px] text-[#D6D0F9]">{timecode(pos)}</T>
          {heat.data?.peakAt != null && <T weight="bold" className="text-[11.5px] text-white">Pic Sugoi à {timecode(heat.data.peakAt)}</T>}
          <T weight="semibold" className="text-[11.5px] text-[#D6D0F9]">{timecode(DURATION)}</T>
        </View>
        {p?.isHost && (
          <Pressable onPress={host} className="mt-3 h-10 flex-row items-center justify-center gap-2 rounded-pill bg-white/10">
            <Icon name={base?.live ? 'pause' : 'play'} size={16} weight="fill" color="#fff" />
            <T weight="bold" className="text-[13.5px] text-white">{base?.live ? 'Pause pour tous' : 'Lancer pour tous'}</T>
          </Pressable>
        )}
      </View>
      <ScrollView className="flex-1" contentContainerStyle={{ padding: 18, gap: 12 }}>
        {recent.length === 0 && <View className="flex-row items-center gap-3"><Kami mood="joie" size={56} animated={false} /><T variant="body-sm" className="flex-1 text-[#D6D0F9]">Les réactions de tes nakama apparaîtront ici, au bon moment de l’épisode.</T></View>}
        {recent.map((d) => (
          <Animated.View key={d.id} entering={FadeInDown} className="flex-row items-start gap-2.5">
            <Avatar src={d.user.avatarUrl} size={32} />
            <View className="flex-1">
              <T weight="bold" className="text-[13px] text-white">{d.user.displayName} <T weight="semibold" className="text-[13px] text-[#D6D0F9]">· à {timecode(d.atSeconds)}</T></T>
              <T weight="medium" className="mt-px text-[14px] text-[#E9E6FF]">{d.text}</T>
            </View>
          </Animated.View>
        ))}
      </ScrollView>
      <View className="flex-row items-center gap-2 px-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="h-[50px] flex-1 flex-row items-center rounded-pill border border-white/30 bg-white/15 px-4">
          <TextInput value={text} onChangeText={setText} maxLength={80} placeholder="Réagis en direct…" placeholderTextColor="rgba(255,255,255,.6)" className="flex-1 font-text text-[14.5px] text-white" onSubmitEditing={submit} returnKeyType="send" />
        </View>
        {(['sugoi', 'kawaii', 'nani'] as const).map((k) => (
          <Pressable key={k} onPress={() => react(k)} accessibilityLabel={reactionMeta[k].label} className="h-[50px] w-[50px] items-center justify-center rounded-full active:scale-90" style={{ backgroundColor: k === 'sugoi' ? '#8443FF' : k === 'kawaii' ? '#D6D0F9' : 'rgba(255,255,255,.12)' }}>
            <Icon name={reactionMeta[k].icon} size={22} weight="fill" color={k === 'kawaii' ? '#6A2EE6' : '#fff'} />
          </Pressable>
        ))}
      </View>
    </KeyboardAvoidingView>
  );
}
