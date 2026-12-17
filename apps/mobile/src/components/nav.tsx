// Navigation : un seul bouton-goutte en bas à droite. À l'appui, il se divise en gouttelettes de slime
// (Skia : flou + matrice de couleur = effet « goo ») qui glissent le long d'un arc jusqu'aux écrans.
import { Blur, Canvas, Circle, ColorMatrix, Group, Paint, LinearGradient as SkGradient, vec } from '@shopify/react-native-skia';
import { useConversations, useMe } from '@tomodachi/client';
import { BlurView } from 'expo-blur';
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { thump, tap } from '@/lib/haptics';
import { useTheme } from '@/lib/theme';
import { magicColors, type CloverLeaves } from '@tomodachi/design-tokens';
import { CloverIcon } from './grimoire';
import { Icon, type IconName } from './icon';
import { Slime, T } from './ui';

type NavItem = { icon: IconName | 'clover'; label: string; href: Href; match: string[]; badge?: 'messages' | 'notifications' };
const ITEMS: NavItem[] = [
  { icon: 'house', label: 'Fil', href: '/feed', match: ['/feed', '/publication'] },
  { icon: 'compass', label: 'Explorer', href: '/explorer', match: ['/explorer', '/anime', '/radar'] },
  { icon: 'clover', label: 'Grimoire', href: '/grimoire', match: ['/grimoire', '/watchlist'] },
  { icon: 'shield', label: 'Guild', href: '/guild', match: ['/guild', '/arc'] },
  { icon: 'chat-circle', label: 'Messages', href: '/messages', match: ['/messages'], badge: 'messages' },
  { icon: 'bell-simple', label: 'Notifications', href: '/notifications', match: ['/notifications'], badge: 'notifications' },
];
const R = 160;
const RL = 222;
/** Six gouttes réparties sur un quart de cercle. */
const STEP = 90 / (ITEMS.length - 1);
const FAB = 60;
/** Écrans où la navigation reste cachée (accueil, onboarding, plein écran, rédaction, conversation). */
const HIDDEN = ['/bienvenue', '/connexion', '/inscription', '/verification', '/mot-de-passe', '/deux-facteurs', '/isekai', '/hors-ligne', '/conversation', '/publier', '/watch-party', '/appel', '/live', '/niveau', '/avertissement', '/signaler', '/veille', '/omikuji', '/quiz'];

const pos = (i: number, r: number) => {
  const a = ((90 + STEP * i) * Math.PI) / 180;
  return { x: r * Math.cos(a), y: -r * Math.sin(a) };
};

function Drop({ i, p, cx, cy, active, colors }: { i: number; p: SharedValue<number>; cx: number; cy: number; active: boolean; colors?: string[] }) {
  const { x, y } = pos(i, R);
  const dx = useDerivedValue(() => cx + x * p.value);
  const dy = useDerivedValue(() => cy + y * p.value);
  const r = useDerivedValue(() => (active ? 28 : 25) * (0.35 + 0.65 * Math.min(1, p.value)));
  if (!colors) return <Circle cx={dx} cy={dy} r={r} />;
  // La goutte du grimoire prend la couleur de la magie (son propre dégradé remplace celui du slime).
  return (
    <Circle cx={dx} cy={dy} r={r}>
      <SkGradient start={vec(cx + x - 30, cy + y - 30)} end={vec(cx + x + 30, cy + y + 30)} colors={colors} />
    </Circle>
  );
}

function DropButton({ i, p, item, active, badge, grimoire }: { i: number; p: SharedValue<number>; item: NavItem; active: boolean; badge: number; grimoire: { leaves: CloverLeaves; on: string } }) {
  const { x, y } = pos(i, R);
  const l = pos(i, RL);
  const s = active ? 56 : 50;
  const btn = useAnimatedStyle(() => ({ transform: [{ translateX: x * p.value }, { translateY: y * p.value }], opacity: Math.min(1, p.value * 1.4) }));
  const lab = useAnimatedStyle(() => ({ transform: [{ translateX: l.x * p.value }, { translateY: l.y * p.value }], opacity: Math.max(0, p.value - 0.5) * 2 }));
  return (
    <>
      <Animated.View style={[styles.center, btn]}>
        <Pressable
          accessibilityLabel={item.label}
          accessibilityState={{ selected: active }}
          onPress={() => { tap(); router.navigate(item.href); }}
          style={{ width: s, height: s, borderRadius: s, alignItems: 'center', justifyContent: 'center', borderWidth: active ? 3 : 0, borderColor: 'rgba(255,255,255,.9)' }}
        >
          {item.icon === 'clover' ? (
            <CloverIcon leaves={grimoire.leaves} size={26} weight={active ? 'fill' : 'regular'} color={grimoire.on} />
          ) : (
            <Icon name={item.icon} size={23} weight={active ? 'fill' : 'regular'} color="#FFFFFF" />
          )}
          {badge > 0 && (
            <View style={styles.badge}><T weight="bold" className="text-[10px] text-white">{badge}</T></View>
          )}
        </Pressable>
      </Animated.View>
      <Animated.View style={[styles.center, lab]} pointerEvents="none">
        <T weight="bold" className={active ? 'text-[12px] text-primary-strong' : 'text-[12px] text-ink'} numberOfLines={1}>{item.label}</T>
      </Animated.View>
    </>
  );
}

export function GooNav() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const me = useMe();
  const conv = useConversations();
  const [open, setOpen] = useState(false);
  const p = useSharedValue(0);
  const scrim = useSharedValue(0);
  const hidden = path === '/' || HIDDEN.some((h) => path.startsWith(h));
  const badges = { notifications: me.data?.unreadNotifications ?? 0, messages: (conv.data ?? []).reduce((n, c) => n + c.unread, 0) };

  const close = () => {
    p.value = withTiming(0, { duration: 220 });
    scrim.value = withTiming(0, { duration: 220 });
    setTimeout(() => setOpen(false), 220);
  };
  useEffect(() => {
    if (open) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));
  if (hidden) return null;

  const cx = width - 26 - FAB / 2;
  const cy = height - Math.max(30, insets.bottom + 18) - FAB / 2;
  const toggle = () => {
    thump();
    setOpen(true);
    scrim.value = withTiming(1, { duration: 240 });
    p.value = 0;
    p.value = withDelay(30, withSpring(1, { damping: 11, stiffness: 140, mass: 0.9 }));
  };
  const g = me.data?.grimoire;
  const magic = magicColors(g?.magic, theme);
  const grimoire = { leaves: (g?.leaves ?? 4) as CloverLeaves, on: magic?.on ?? '#FFFFFF' };
  const isOn = (it: NavItem) => it.match.some((m) => path.startsWith(m));
  const total = badges.messages + badges.notifications;

  return (
    <>
      {open && (
        <View style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, scrimStyle]}>
            <BlurView intensity={30} tint={theme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
            <Pressable accessibilityLabel="Fermer la navigation" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: theme === 'dark' ? 'rgba(11,13,41,.55)' : 'rgba(244,242,253,.55)' }]} />
          </Animated.View>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Group
              layer={
                <Paint>
                  <Blur blur={9} />
                  <ColorMatrix matrix={[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 22, -9]} />
                </Paint>
              }
            >
              <SkGradient start={vec(cx - 220, cy - 220)} end={vec(cx + 30, cy + 30)} colors={['#B79CFF', '#8443FF', '#5A1FD4']} />
              <Circle cx={cx} cy={cy} r={FAB / 2} />
              {ITEMS.map((it, i) => <Drop key={i} i={i} p={p} cx={cx} cy={cy} active={isOn(it)} colors={it.icon === 'clover' && magic ? [magic.soft, magic.base, magic.strong] : undefined} />)}
            </Group>
          </Canvas>
          <View style={{ position: 'absolute', left: cx, top: cy }}>
            {ITEMS.map((it, i) => <DropButton key={i} i={i} p={p} item={it} active={isOn(it)} badge={it.badge ? badges[it.badge] : 0} grimoire={grimoire} />)}
            <View style={styles.center}>
              <Pressable accessibilityLabel="Fermer la navigation" onPress={close} style={{ width: FAB, height: FAB, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="x" size={24} weight="bold" color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </View>
      )}
      {!open && (
        <Pressable accessibilityLabel="Ouvrir la navigation" onPress={toggle} style={{ position: 'absolute', right: 26, bottom: Math.max(30, insets.bottom + 18) }}>
          <Slime size={FAB}>
            <Icon name="squares-four" size={26} weight="fill" color="#FFFFFF" />
          </Slime>
          {total > 0 && <View style={[styles.dot]} />}
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#11133C', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  dot: { position: 'absolute', top: 5, right: 5, width: 12, height: 12, borderRadius: 6, backgroundColor: '#11133C', borderWidth: 2, borderColor: '#fff' },
});
