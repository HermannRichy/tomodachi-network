import { useMe } from '@tomodachi/client';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Kami, Progress, T } from '@/components/ui';
import { success } from '@/lib/haptics';

function Confetti({ i, height }: { i: number; height: number }) {
  const y = useSharedValue(-40);
  const r = useSharedValue(0);
  useEffect(() => {
    const d = 2600 + (i % 7) * 400;
    y.value = withDelay((i % 9) * 140, withRepeat(withTiming(height + 40, { duration: d, easing: Easing.linear }), -1));
    r.value = withRepeat(withTiming(540, { duration: d, easing: Easing.linear }), -1);
  }, [i, height, y, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  const s = 6 + (i % 4) * 3;
  return <Animated.View style={[{ position: 'absolute', top: 0, left: `${(i * 37) % 100}%`, width: s, height: s * 1.6, borderRadius: 2, backgroundColor: ['#8443FF', '#D6D0F9', '#FFFFFF', '#6A2EE6'][i % 4] }, st]} />;
}

/** Montée de niveau : Kami-sama en joie, confettis, récompense. */
export default function LevelUp() {
  const me = useMe();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const m = me.data;
  const lp = m?.levelProgress;
  useEffect(() => { success(); }, []);
  return (
    <View className="flex-1 items-center px-6">
      <LinearGradient colors={['#8443FF', '#2C1F7A', '#11133C']} style={{ position: 'absolute', inset: 0 }} />
      {Array.from({ length: 28 }, (_, i) => <Confetti key={i} i={i} height={height} />)}
      <Text className="font-jp text-[18px] tracking-[6px] text-[#D6D0F9]" style={{ marginTop: insets.top + 50 }}>レベルアップ</Text>
      <Animated.View entering={ZoomIn.springify().damping(8)}><Kami mood="joie" size={210} /></Animated.View>
      <T variant="overline" className="text-[#D6D0F9]">Niveau atteint</T>
      <Text className="font-display-bold text-[96px] leading-[104px] text-white" style={{ textShadowColor: 'rgba(132,67,255,.8)', textShadowRadius: 30 }}>{m?.level ?? '…'}</Text>
      <T className="mt-3 max-w-xs text-center text-[#E9E6FF]">Kami-sama t’offre 50 pièces.{(m?.level ?? 0) >= 10 ? ' Tu peux fonder une guild et devenir senpai.' : ''}</T>
      {lp && (
        <View className="mt-6 w-full max-w-xs">
          <Progress value={lp.current / lp.needed} tone="white" />
          <T variant="caption" className="mt-2 text-center text-[#D6D0F9]">{lp.current} / {lp.needed} EXP vers le niveau {lp.level + 1}</T>
        </View>
      )}
      <View className="mt-auto w-full gap-2.5" style={{ paddingBottom: insets.bottom + 28 }}>
        <Button variant="white" size="lg" href="/profil">Voir ma carte</Button>
        <Button variant="ghost" size="lg" href="/feed" className="bg-white/10">Continuer</Button>
      </View>
    </View>
  );
}
