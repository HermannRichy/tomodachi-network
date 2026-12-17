// Grimoire (mobile) : trèfle (icône et relief 3D), couverture, jauge de mana, sceaux, cérémonie du tirage.
// La couleur de la magie passe par les variables NativeWind (--tomo-magic…, vars()) ou magicColors().
import { cloverPaths, leavesLabel, leavesRarity, magicColors, magicOf, magicTitle, magicVars, seals, type CloverLeaves, type SealId } from '@tomodachi/design-tokens';
import { useDrawGrimoire, useMe } from '@tomodachi/client';
import type { GrimoireCover as Cover } from '@tomodachi/types';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { vars } from 'nativewind';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import { grimoireArt } from '@/lib/asset';
import { success, tap, thump } from '@/lib/haptics';
import { useTheme } from '@/lib/theme';
import { Icon } from './icon';
import { Button, cx, Kami, T } from './ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Mélange une couleur hex avec du blanc (0 : inchangée, 1 : blanc). */
const lighten = (hex: string, k: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('')}`;

/** Couleurs de la magie pour le thème en cours (violet si pas encore de magie). */
export function useMagic(magic: string | null | undefined) {
  const theme = useTheme();
  return magicColors(magic, theme) ?? (theme === 'dark' ? { base: '#9A66FF', strong: '#B79CFF', soft: '#231F5C', on: '#FFFFFF' } : { base: '#8443FF', strong: '#6A2EE6', soft: '#EFEAFF', on: '#FFFFFF' });
}

/** Conteneur aux couleurs d'une magie : les classes bg-magic, text-magic-strong… prennent sa couleur. */
export function MagicScope({ magic, children, className, style }: { magic: string | null | undefined; children: ReactNode; className?: string; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View className={className} style={[vars(magicVars(magic, theme)), style]}>{children}</View>;
}

/** Trèfle dans la grille des icônes Phosphor : contour (Regular) ou plein (Fill). */
export function CloverIcon({ leaves = 4, size = 22, weight = 'regular', color }: { leaves?: CloverLeaves; size?: number; weight?: 'regular' | 'fill'; color: string }) {
  const p = cloverPaths(leaves);
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <G fill={weight === 'fill' ? color : 'none'} stroke={color} strokeWidth={16} strokeLinejoin="round" strokeLinecap="round">
        {p.leaves.map((d) => <Path key={d} d={d} />)}
        <Path d={p.stem} fill="none" />
      </G>
    </Svg>
  );
}

/** Trèfle sculpté (rendu 3D mat) teinté de la couleur de la magie. */
export function Clover3D({ leaves, magic, size = 96 }: { leaves: CloverLeaves; magic: string; size?: number }) {
  const c = useMagic(magic);
  return (
    <View style={{ width: size, height: size, shadowColor: c.base, shadowOpacity: 0.8, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } }}>
      <Image source={grimoireArt.forme[leaves]} tintColor={c.base} style={{ position: 'absolute', width: size, height: size }} contentFit="contain" />
      <Image source={grimoireArt.relief[leaves]} style={{ position: 'absolute', width: size, height: size }} contentFit="contain" />
    </View>
  );
}

/** La couverture : cuir nuit, dorures, trèfle de la magie au centre du médaillon. */
export function GrimoireBook({ grimoire, name, width = 210, hideClover, children }: { grimoire: Cover; name: string; width?: number; hideClover?: boolean; children?: ReactNode }) {
  const m = magicOf(grimoire.magic);
  const c = useMagic(grimoire.magic);
  const theme = useTheme();
  const gold = theme === 'dark' ? '#E2C27A' : '#D8B25C';
  const h = (width * 4) / 3;
  const glow = useSharedValue(0.6);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) glow.value = withRepeat(withSequence(withTiming(0.95, { duration: 2100 }), withTiming(0.6, { duration: 2100 })), -1);
  }, [glow, reduced]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
  const clover = width * 0.33;
  return (
    <View style={{ width, height: h, alignSelf: 'center' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -width * 0.25, top: -h * 0.12, width: width * 1.5, height: h * 1.24, borderRadius: width, backgroundColor: c.base, opacity: 0.6, transform: [{ scaleY: 0.9 }] }, glowStyle, { shadowColor: c.base, shadowOpacity: 1, shadowRadius: 60 }]}>
        <View style={{ flex: 1, borderRadius: width, backgroundColor: theme === 'dark' ? '#0B0D29' : '#F4F2FD', opacity: 0.82, margin: 10 }} />
      </Animated.View>
      <Image source={grimoireArt.couverture} style={{ position: 'absolute', width, height: h }} contentFit="contain" />
      <T variant="heading" className="absolute text-center uppercase" style={{ top: h * 0.105, left: width * 0.06, right: 0, color: gold, fontSize: width * 0.052, letterSpacing: width * 0.016, textShadowColor: 'rgba(0,0,0,.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 }}>Grimoire</T>
      {!hideClover && (
        <View style={{ position: 'absolute', left: width * 0.515 - clover / 2, top: h * 0.456 - clover / 2 }}>
          <Clover3D leaves={grimoire.leaves} magic={grimoire.magic} size={clover} />
        </View>
      )}
      {children}
      <View style={{ position: 'absolute', left: width * 0.18, right: width * 0.12, bottom: h * 0.115, alignItems: 'center' }}>
        <T variant="heading" numberOfLines={1} style={{ color: gold, fontSize: width * 0.068, lineHeight: width * 0.09 }}>{name}</T>
        <T weight="semibold" className="uppercase" style={{ color: gold, opacity: 0.8, fontSize: width * 0.042, letterSpacing: 1.5 }}>{m?.kanji}  {m?.name}</T>
      </View>
    </View>
  );
}

/** Jauge des épisodes, façon mana. */
export function ManaGauge({ value, magic, className }: { value: number | null; magic: string | null | undefined; className?: string }) {
  const c = useMagic(magic);
  const v = Math.min(1, Math.max(0, value ?? 0));
  return (
    <View className={cx('h-2 overflow-hidden rounded-full', className)} style={{ backgroundColor: c.soft }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}>
      <View style={{ width: `${v * 100}%`, height: '100%', borderRadius: 99, overflow: 'hidden', shadowColor: c.base, shadowOpacity: 0.6, shadowRadius: 6 }}>
        <LinearGradient colors={[lighten(c.base, 0.5), c.base, c.strong]} locations={[0, 0.65, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

/** Sceau sculpté (Pépite, Poignant, Fou rire, Chill). */
export function Seal({ id, size = 40, off }: { id: SealId; size?: number; off?: boolean }) {
  return <Image source={grimoireArt.sceau[id]} style={{ width: size, height: size, opacity: off ? 0.3 : 1 }} contentFit="contain" accessibilityLabel={seals.find((s) => s.id === id)?.name} />;
}

/** Bouton plein à la couleur de la magie. */
export function MagicButton({ magic, children, onPress, icon, disabled, className, leaves }: { magic: string | null | undefined; children?: ReactNode; onPress: () => void; icon?: 'plus' | 'check' | 'magnifying-glass' | 'clover'; disabled?: boolean; className?: string; leaves?: CloverLeaves }) {
  const c = useMagic(magic);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      className={cx('h-12 flex-row items-center justify-center gap-2 rounded-pill px-6 active:opacity-80', disabled && 'opacity-50', className)}
      style={{ shadowColor: c.base, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}
    >
      <LinearGradient colors={[lighten(c.base, 0.45), c.base, c.strong]} locations={[0, 0.55, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.85, y: 1 }} style={{ position: 'absolute', inset: 0, borderRadius: 999 }} />
      {icon === 'clover' ? <CloverIcon leaves={leaves ?? 4} size={20} weight="fill" color={c.on} /> : icon ? <Icon name={icon} size={19} weight="bold" color={c.on} /> : null}
      {children != null && <T weight="bold" className="text-[15px]" style={{ color: c.on }}>{children}</T>}
    </Pressable>
  );
}

/** Petit badge de profil : trèfle et nom de la magie. */
export function MagicChip({ grimoire, onPress }: { grimoire: Cover; onPress?: () => void }) {
  const c = useMagic(grimoire.magic);
  const body = (
    <View className="mt-1.5 flex-row items-center gap-1.5 self-start rounded-pill py-1 pl-1.5 pr-3" style={{ backgroundColor: c.soft }}>
      <CloverIcon leaves={grimoire.leaves} size={18} weight="fill" color={c.base} />
      <T weight="bold" className="text-[12.5px]" style={{ color: c.strong }}>{magicTitle(grimoire.magic)}</T>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="link" accessibilityLabel="Ouvrir mon grimoire" onPress={onPress}>{body}</Pressable> : body;
}

/* ------------------------------------------------------------------ Cérémonie du tirage */

const STEP = 380;

function Leaf({ d, delay, reduced }: { d: string; delay: number; reduced: boolean }) {
  const o = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) o.value = withDelay(delay, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, [o, delay, reduced]);
  const props = useAnimatedProps(() => ({ fillOpacity: o.value, strokeOpacity: 0.35 + o.value * 0.65 }));
  return <AnimatedPath d={d} animatedProps={props} />;
}

/**
 * Le tirage : Kami-sama présente le grimoire, les feuilles s'allument une à une, puis la magie se révèle.
 * Fait par le serveur, une seule fois. « Réduire les animations » : tout apparaît d'un coup.
 */
export function DrawCeremony({ onDone, onStart, doneLabel = 'Ouvrir mon grimoire' }: { onDone: () => void; onStart?: () => void; doneLabel?: string }) {
  const me = useMe();
  const draw = useDrawGrimoire();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'drawing' | 'reveal' | 'done'>(me.data?.grimoire ? 'done' : 'idle');
  const g = draw.data ?? me.data?.grimoire ?? null;
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-6 + shake.value * 4}deg` }] }));

  useEffect(() => {
    if (phase !== 'reveal' || !g) return;
    const t = setTimeout(() => { setPhase('done'); success(); }, reduced ? 50 : 900 + g.leaves * STEP + 600);
    return () => clearTimeout(t);
  }, [phase, g, reduced]);

  const start = () => {
    setPhase('drawing');
    onStart?.();
    thump();
    if (!reduced) shake.value = withRepeat(withSequence(withTiming(1, { duration: 80 }), withTiming(-1, { duration: 80 })), -1, true);
    draw.mutate(undefined, {
      onSuccess: () => setTimeout(() => { shake.value = withTiming(0); setPhase('reveal'); }, 700),
      onError: () => { shake.value = withTiming(0); setPhase('idle'); },
    });
  };

  if (phase === 'idle' || phase === 'drawing' || !g) {
    return (
      <View className="items-center">
        <View style={{ height: 290, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(132,67,255,.4)' }} />
          <View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(132,67,255,.12)' }} />
          <Animated.View style={shakeStyle}>
            <Image source={grimoireArt.couverture} style={{ width: 150, height: 200 }} contentFit="contain" />
            <View style={{ position: 'absolute', left: 0, right: 0, top: 72, alignItems: 'center' }}><Icon name="question" size={40} weight="bold" color="rgba(255,255,255,.7)" /></View>
          </Animated.View>
          <View style={{ position: 'absolute', right: '6%', bottom: 0 }}><Kami mood={phase === 'drawing' ? 'surpris' : 'clin'} size={92} /></View>
        </View>
        <T variant="title" className="mt-4 text-center text-[24px] leading-[30px]">Ton grimoire t’attend.</T>
        <T variant="body-sm" className="mt-2 max-w-[320px] text-center text-ink-muted">Kami-sama va tirer ton trèfle et ta magie. Trois feuilles, quatre si la chance te sourit, cinq pour les légendes. Le tirage est définitif.</T>
        <Button size="lg" icon="sparkle" className="mt-6 w-full max-w-[320px]" loading={phase === 'drawing'} onPress={start}>{phase === 'drawing' ? 'Kami-sama consulte les étoiles…' : 'Tirer mon grimoire'}</Button>
        {draw.isError && <T weight="semibold" className="mt-3 text-caption text-danger">Le tirage n’a pas abouti. Réessaie.</T>}
      </View>
    );
  }

  return <Reveal g={g} name={me.data?.displayName ?? 'Otaku'} reduced={!!reduced} done={phase === 'done'} onDone={onDone} doneLabel={doneLabel} />;
}

function Reveal({ g, name, reduced, done, onDone, doneLabel }: { g: Cover; name: string; reduced: boolean; done: boolean; onDone: () => void; doneLabel: string }) {
  const c = useMagic(g.magic);
  const m = magicOf(g.magic)!;
  const p = cloverPaths(g.leaves);
  const lit = reduced ? 0 : 900;
  const revealAt = reduced ? 0 : lit + g.leaves * STEP;
  const rare = g.leaves > 3;
  const width = 220;
  const size = width * 0.33;
  const h = (width * 4) / 3;
  const [showClover, setShowClover] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setShowClover(true), revealAt);
    return () => clearTimeout(t);
  }, [reduced, revealAt]);
  return (
    <MagicScope magic={g.magic} className="items-center">
      <Animated.View entering={reduced ? undefined : ZoomIn.springify().damping(14)}>
        <GrimoireBook grimoire={g} name={name} width={width} hideClover>
          <View style={{ position: 'absolute', left: width * 0.515 - size / 2, top: h * 0.456 - size / 2 }}>
            {showClover ? (
              <Animated.View entering={reduced ? undefined : FadeIn.duration(500)}><Clover3D leaves={g.leaves} magic={g.magic} size={size} /></Animated.View>
            ) : (
              <Svg width={size} height={size} viewBox="0 0 256 256">
                <G fill={c.base} stroke={c.base} strokeWidth={16} strokeLinejoin="round">
                  {p.leaves.map((d, i) => <Leaf key={d} d={d} delay={lit + i * STEP} reduced={reduced} />)}
                </G>
              </Svg>
            )}
          </View>
        </GrimoireBook>
      </Animated.View>
      <Animated.View entering={reduced ? undefined : FadeInDown.delay(revealAt + 200).duration(500)} className="items-center">
        <T variant="jp" className="mt-6 text-[44px] leading-[50px]" style={{ color: c.strong }}>{m.kanji}</T>
        <T variant="title" className="mt-1 text-center text-[24px] leading-[30px]">{magicTitle(g.magic)}</T>
        <T weight="semibold" className="mt-1.5 text-body-sm text-ink-muted">
          {leavesLabel[g.leaves]} · <T weight="semibold" className="text-body-sm" style={rare ? { color: c.strong } : undefined}>{leavesRarity[g.leaves]}</T>
        </T>
        <View className="mt-4 flex-row items-center gap-2">
          <Kami mood={rare ? 'surpris' : 'joie'} size={64} />
          <T variant="body-sm" className="max-w-[230px]">{rare ? (g.leaves === 5 ? 'Cinq feuilles… Je n’en avais pas vu depuis des siècles.' : 'Quatre feuilles ! La chance t’accompagne.') : 'Un grimoire solide. À toi de le remplir.'}</T>
        </View>
      </Animated.View>
      {done && (
        <Animated.View entering={FadeInDown} className="mt-6 w-full max-w-[320px]">
          <MagicButton magic={g.magic} icon="clover" leaves={g.leaves} onPress={onDone} className="h-[54px]">{doneLabel}</MagicButton>
        </Animated.View>
      )}
    </MagicScope>
  );
}
