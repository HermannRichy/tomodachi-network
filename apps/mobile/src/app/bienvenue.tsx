import { View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Img, JpMark, Kami, T } from '@/components/ui';
import { useTokens } from '@/lib/theme';

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const H = Math.max(360, height * 0.5);
  const W = width - 32;
  const g = 6;
  return (
    <View className="flex-1 bg-background">
      <JpMark text="ようこそ" top={140} />
      <View style={{ height: H, paddingTop: insets.top + 12, paddingHorizontal: 16 }}>
        <View style={{ flex: 1, flexDirection: 'row', gap: g }}>
          <Img src="asset:rue" style={{ width: W * 0.36, height: '100%', borderTopLeftRadius: 22, borderBottomLeftRadius: 22 }} />
          <View style={{ flex: 1, gap: g }}>
            <Img src="asset:torii" style={{ flex: 1, borderTopRightRadius: 22 }} />
            <View style={{ flex: 1, flexDirection: 'row', gap: g }}>
              <Img src="asset:neon" style={{ flex: 1 }} />
              <Img src="asset:fuji" style={{ flex: 1, borderBottomRightRadius: 22 }} />
            </View>
          </View>
        </View>
        <LinearGradient colors={['transparent', t.background]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }} />
        <Animated.View entering={ZoomIn.springify().damping(10)} style={{ position: 'absolute', bottom: -26, alignSelf: 'center' }}>
          <Kami mood="joie" size={170} />
        </Animated.View>
      </View>
      <Animated.View entering={FadeInDown.delay(200)} className="flex-1 items-center px-6 pt-9" style={{ paddingBottom: insets.bottom + 24 }}>
        <T variant="display">Tomodachi</T>
        <T className="mt-2 max-w-xs text-center text-ink-muted">Le réseau social des otakus. Trouve tes nakama, rejoins une guild et vis chaque épisode ensemble.</T>
        <View className="mt-auto w-full gap-2.5 pt-6">
          <Button size="lg" href="/inscription">Commencer l’aventure</Button>
          <Button size="lg" variant="glass" href="/connexion">J’ai déjà un compte</Button>
        </View>
        <T variant="caption" className="mt-4 text-ink-muted">En continuant, tu acceptes les règles de la communauté.</T>
      </Animated.View>
    </View>
  );
}
