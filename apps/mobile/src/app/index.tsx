// Écran de démarrage : Kami-sama animé surgit, puis on file vers le fil (ou l'accueil si pas connecté).
import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { Kami, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';

export default function Splash() {
  useEffect(() => {
    const t = setTimeout(async () => {
      if (DEMO) return router.replace('/bienvenue');
      const s = await auth.getSession().catch(() => null);
      router.replace(s?.data ? '/feed' : '/bienvenue');
    }, 1600);
    return () => clearTimeout(t);
  }, []);
  return (
    <View className="flex-1 items-center justify-center bg-background">
      <Animated.View entering={ZoomIn.springify().damping(9)}>
        <Kami mood="joie" size={190} />
      </Animated.View>
      <Animated.View entering={FadeInUp.delay(300)}>
        <T variant="display" className="mt-2">Tomodachi</T>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(600)}>
        <T className="mt-1 text-ink-muted">Le réseau social des otakus</T>
      </Animated.View>
    </View>
  );
}
