import { classLabel, useMe, useRadar } from '@tomodachi/client';
import type { RadarEntry } from '@tomodachi/types';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/glass';
import { Avatar, Button, Glass, JpMark, Kami, T, TopBar } from '@/components/ui';
import { tap } from '@/lib/haptics';

/** Radar nakama : plus l'affinité est forte, plus le nakama est proche du centre. */
export default function Radar() {
  const radar = useRadar();
  const me = useMe();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState<RadarEntry | null>(null);
  const S = Math.min(width - 40, 340);
  const rot = useSharedValue(0);
  useEffect(() => { rot.value = withRepeat(withTiming(360, { duration: 4000, easing: Easing.linear }), -1); }, [rot]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const list = radar.data ?? [];
  return (
    <Screen>
      <JpMark text="なかま" />
      <TopBar title="Radar nakama" />
      <T variant="body-sm" className="px-6 pt-1 text-center text-ink-muted">Les otakus qui partagent tes animes. Plus ils sont proches du centre, plus vos goûts se ressemblent.</T>
      <View style={{ width: S, height: S, alignSelf: 'center', marginTop: 20 }}>
        {[1, 0.72, 0.44].map((k) => <View key={k} style={{ position: 'absolute', left: (S * (1 - k)) / 2, top: (S * (1 - k)) / 2, width: S * k, height: S * k, borderRadius: S, borderWidth: 1, borderColor: 'rgba(132,67,255,.25)', backgroundColor: 'rgba(132,67,255,.04)' }} />)}
        <Animated.View style={[{ position: 'absolute', width: S, height: S, borderRadius: S, overflow: 'hidden' }, sweep]}>
          <LinearGradient colors={['rgba(132,67,255,.3)', 'rgba(132,67,255,0)']} start={{ x: 0.5, y: 0.5 }} end={{ x: 1, y: 0.2 }} style={{ position: 'absolute', left: S / 2, top: 0, width: S / 2, height: S / 2 }} />
        </Animated.View>
        <View style={{ position: 'absolute', left: S / 2 - 30, top: S / 2 - 30 }}><Avatar src={me.data?.avatarUrl} size={60} ring /></View>
        {list.map((e, i) => {
          const r = 72 + Math.min(1, (100 - e.affinity) / 55) * (S / 2 - 34 - 72);
          const a = (i / list.length) * Math.PI * 2 - Math.PI / 2;
          const size = e.affinity > 80 ? 52 : 44;
          return (
            <Animated.View key={e.user.id} entering={ZoomIn.delay(i * 80).springify()} style={{ position: 'absolute', left: S / 2 + r * Math.cos(a) - size / 2, top: S / 2 + r * Math.sin(a) - size / 2 }}>
              <Pressable onPress={() => { tap(); setSel(e); }} accessibilityLabel={`${e.user.displayName}, ${e.affinity} % d’affinité`}>
                <Avatar src={e.user.avatarUrl} size={size} ring={sel?.user.id === e.user.id} online={e.user.online} />
                <View className="absolute -bottom-2 self-center rounded-pill bg-primary px-1.5"><T weight="bold" className="text-[10px] text-white">{e.affinity}%</T></View>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <View className="gap-2 px-4 pt-6">
        {sel ? (
          <Animated.View entering={FadeInDown}>
            <Glass className="flex-row items-center gap-3 p-4">
              <Avatar src={sel.user.avatarUrl} size={56} />
              <View className="flex-1"><T weight="bold">{sel.user.displayName}</T><T variant="caption" className="text-ink-muted">{classLabel[sel.user.playerClass]} · {sel.common} animes en commun{sel.topAnime ? ` · fan de ${sel.topAnime}` : ''}</T></View>
              <Button size="sm" href={`/membre/${sel.user.username}`}>Voir</Button>
            </Glass>
          </Animated.View>
        ) : (
          <View className="flex-row items-center gap-3 rounded-xl bg-primary-soft p-4">
            <Kami mood="clin" size={60} animated={false} />
            <T weight="semibold" className="flex-1 text-body-sm text-primary-strong">Touche un nakama sur le radar pour voir ce que vous avez en commun.</T>
          </View>
        )}
        {list.map((e) => (
          <Pressable key={e.user.id} onPress={() => router.push(`/membre/${e.user.username}`)}>
            <Glass className="flex-row items-center gap-3 p-3" radius={24}>
              <Avatar src={e.user.avatarUrl} size={44} online={e.user.online} />
              <View className="flex-1"><T weight="bold">{e.user.displayName}</T><T variant="caption" className="text-ink-muted" numberOfLines={1}>{e.topAnime}</T></View>
              <T variant="heading" className="text-primary">{e.affinity} %</T>
            </Glass>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
