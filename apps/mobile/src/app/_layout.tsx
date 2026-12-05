import '../global.css';
import { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import { Unbounded_500Medium, Unbounded_600SemiBold, Unbounded_700Bold } from '@expo-google-fonts/unbounded';
import { ZenKakuGothicNew_700Bold } from '@expo-google-fonts/zen-kaku-gothic-new';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useIdle, VeilleScreen } from '@/components/glass';
import { GooNav } from '@/components/nav';
import { Providers } from '@/lib/providers';
import { restoreTheme, useTheme, useTokens } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const theme = useTheme();
  const t = useTokens();
  const path = usePathname();
  const idle = useIdle();
  const sleepy = !['/', '/bienvenue', '/connexion', '/inscription', '/watch-party', '/appel', '/live'].some((p) => (p === '/' ? path === '/' : path.startsWith(p)));
  return (
    <View style={{ flex: 1, backgroundColor: t.background }} onStartShouldSetResponderCapture={() => { idle.poke(); return false; }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="publier" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="omikuji" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="signaler" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="niveau" options={{ animation: 'fade' }} />
        <Stack.Screen name="feed" options={{ animation: 'fade' }} />
      </Stack>
      <GooNav />
      {idle.asleep && sleepy && <VeilleScreen onWake={idle.wake} />}
    </View>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [fonts] = useFonts({
    Unbounded_500Medium, Unbounded_600SemiBold, Unbounded_700Bold,
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
    ZenKakuGothicNew_700Bold,
  });
  useEffect(() => {
    restoreTheme().finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (fonts && ready) SplashScreen.hideAsync().catch(() => {});
  }, [fonts, ready]);
  if (!fonts || !ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Providers>
          <Shell />
        </Providers>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
