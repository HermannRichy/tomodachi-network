// Effets signature (mobile) : lentille en verre liquide, carte holographique au gyroscope,
// Kami-sama qui surgit du bord, veille, écran de base.
import type { KamiMood } from '@tomodachi/design-tokens';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { DeviceMotion } from 'expo-sensors';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from '@/lib/haptics';
import { useTheme } from '@/lib/theme';
import { Icon, type IconName } from './icon';
import { Blobs, Button, Kami, T } from './ui';

const liquid = isLiquidGlassAvailable();

/** Bouton en verre posé sur une photo. iOS 26 : vrai verre liquide qui réfracte ; ailleurs : flou. */
export function Lens({ icon, label, onPress, href, size = 46 }: { icon: IconName; label: string; onPress?: () => void; href?: Href; size?: number }) {
  const press = () => { tap(); if (href) router.push(href); else onPress?.(); };
  const inner = <Icon name={icon} size={Math.round(size * 0.48)} color="#FFFFFF" />;
  const base = { width: size, height: size, borderRadius: size, alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const };
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={press} hitSlop={6}>
      {liquid ? (
        <GlassView glassEffectStyle="clear" isInteractive style={base}>{inner}</GlassView>
      ) : (
        <View style={[base, { borderWidth: 1, borderColor: 'rgba(255,255,255,.55)' }]}>
          <BlurView intensity={28} tint="light" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(255,255,255,.35)', 'rgba(255,255,255,.04)', 'rgba(17,19,60,.18)']} style={StyleSheet.absoluteFill} />
          {inner}
        </View>
      )}
    </Pressable>
  );
}

/** Carte holographique : reflet irisé qui suit l'inclinaison du téléphone. */
export function Holo({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const rx = useSharedValue(4);
  const ry = useSharedValue(-6);
  const shine = useSharedValue(-1);
  useEffect(() => {
    if (reduced) return;
    shine.value = withRepeat(withSequence(withTiming(-1, { duration: 0 }), withTiming(2, { duration: 3600 })), -1);
    DeviceMotion.setUpdateInterval(60);
    const sub = DeviceMotion.addListener((e) => {
      const r = e.rotation;
      if (!r) return;
      ry.value = withSpring(Math.max(-14, Math.min(14, (r.gamma * 180) / Math.PI / 2)), { damping: 20 });
      rx.value = withSpring(Math.max(-10, Math.min(10, ((r.beta * 180) / Math.PI - 45) / 3)), { damping: 20 });
    });
    return () => sub.remove();
  }, [reduced, rx, ry, shine]);
  const tilt = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }] }));
  const glare = useAnimatedStyle(() => ({ transform: [{ translateX: ry.value * 6 }, { translateY: -rx.value * 6 }, { rotate: '20deg' }] }));
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: shine.value * 220 }, { rotate: '20deg' }] }));
  return (
    <Animated.View style={[{ borderRadius: 30, padding: 3, shadowColor: '#441EAA', shadowOpacity: 0.22, shadowRadius: 26, shadowOffset: { width: 0, height: 20 }, elevation: 10 }, tilt]}>
      <LinearGradient colors={['#FFFFFF', '#D6D0F9', '#FFFFFF', '#8443FF']} locations={[0, 0.4, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 30 }]} />
      <View style={{ borderRadius: 27, overflow: 'hidden' }}>
        <LinearGradient colors={theme === 'dark' ? ['#1C1F52', '#161946', '#2C2F66'] : ['#FFFFFF', '#F4F2FD', '#E7E0FF']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -120, left: -60, width: 420, height: 420, opacity: 0.55 }, glare]}>
          <LinearGradient colors={['rgba(132,67,255,0)', 'rgba(214,208,249,.75)', 'rgba(255,255,255,.8)', 'rgba(132,67,255,.25)', 'rgba(132,67,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -80, left: -120, width: 90, height: 460 }, band]}>
          <LinearGradient colors={['transparent', 'rgba(255,255,255,.6)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
        {children}
      </View>
    </Animated.View>
  );
}

/** Kami-sama surgit du bord droit avec une bulle, puis repart. */
export function KamiPeek({ text, mood = 'base', delay = 2500, top = 420 }: { text: string; mood?: KamiMood; delay?: number; top?: number }) {
  const [show, setShow] = useState(false);
  const x = useSharedValue(140);
  useEffect(() => {
    const t1 = setTimeout(() => { setShow(true); x.value = withSpring(48, { damping: 12 }); }, delay);
    const t2 = setTimeout(() => { x.value = withTiming(140, { duration: 400 }); }, delay + 6500);
    const t3 = setTimeout(() => setShow(false), delay + 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [delay, x]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: '-90deg' }] }));
  if (!show) return null;
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="box-none" style={{ position: 'absolute', right: 0, top, flexDirection: 'row', alignItems: 'center' }}>
      <View className="mr-1 max-w-[200px] rounded-[18px] rounded-br-[4px] border border-line bg-surface px-3.5 py-2.5" style={{ shadowColor: '#11133C', shadowOpacity: 0.12, shadowRadius: 16, elevation: 4 }}>
        <T weight="semibold" className="text-[13px]">{text}</T>
      </View>
      <Animated.View style={st}>
        <Kami mood={mood} size={120} />
      </Animated.View>
    </Animated.View>
  );
}

/** Kami-sama s'endort après 2 minutes sans geste. */
export function VeilleScreen({ onWake }: { onWake: () => void }) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,19,60,.92)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, zIndex: 50 }]}>
      <Pressable onPress={onWake} style={StyleSheet.absoluteFill} accessibilityLabel="Réveiller Kami-sama" />
      <Kami mood="dodo" size={230} />
      <T variant="title" className="mt-2 text-center text-white">Kami-sama s’est endormi</T>
      <T className="mt-2 text-center text-[#D6D0F9]">Tu n’as rien touché depuis 2 minutes. Touche l’écran pour le réveiller.</T>
      <Button variant="white" className="mt-5" onPress={onWake}>Le réveiller</Button>
    </Animated.View>
  );
}

export function useIdle(ms = 120_000) {
  const [asleep, setAsleep] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poke = () => {
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setAsleep(true), ms);
  };
  useEffect(() => {
    poke();
    return () => { if (t.current) clearTimeout(t.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { asleep, wake: () => { setAsleep(false); poke(); }, poke };
}

/**
 * Écran défilant avec taches floues, marge pour le bouton de navigation et rafraîchissement
 * où Kami-sama s'étire quand on tire vers le bas.
 */
export function Screen({ children, onRefresh, blobs = 0, scroll = true, bottom = 130, ...rest }: { children: ReactNode; onRefresh?: () => Promise<unknown>; blobs?: 0 | 1 | false; scroll?: boolean; bottom?: number } & ScrollViewProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [pull, setPull] = useState(0);
  const insets = useSafeAreaInsets();
  const refresh = async () => {
    setRefreshing(true);
    try { await onRefresh?.(); } finally { setRefreshing(false); }
  };
  const k = Math.min(1, pull / 110);
  return (
    <View className="flex-1 bg-background">
      {blobs !== false && <Blobs variant={blobs} />}
      {onRefresh && (pull > 4 || refreshing) && (
        <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 6, left: 0, right: 0, alignItems: 'center', zIndex: 0 }}>
          <View style={{ transform: [{ scaleY: 1 + k * 0.45 }, { scaleX: 1 - k * 0.18 }] }}>
            <Kami mood={refreshing ? 'joie' : 'surpris'} size={76} animated={refreshing} />
          </View>
          <T weight="bold" className="text-caption text-primary-strong">{refreshing ? 'Kami-sama recharge…' : k >= 1 ? 'Relâche pour recharger' : 'Tire encore'}</T>
        </View>
      )}
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: bottom }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onRefresh ? (e) => setPull(Math.max(0, -e.nativeEvent.contentOffset.y)) : undefined}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="transparent" colors={['transparent']} progressBackgroundColor="transparent" progressViewOffset={-200} /> : undefined}
          {...rest}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  );
}
