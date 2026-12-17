// Composants de base du design system V3 (mobile) : texte, verre, boutons pilule, avatars, Kami-sama.
import { Blur, Canvas, Circle, Group } from '@shopify/react-native-skia';
import type { KamiMood } from '@tomodachi/design-tokens';
import { BlurView } from 'expo-blur';
import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { extendTailwindMerge } from 'tailwind-merge';
import { badges, src as resolve } from '@/lib/asset';
import { tap } from '@/lib/haptics';
import { useTheme, useTokens } from '@/lib/theme';
import { Icon, type IconName } from './icon';
import { KamiArt } from './kami';


const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: ['display', 'title', 'heading', 'body', 'body-sm', 'label', 'caption', 'overline'] }] } },
});
export const cx = (...c: (string | false | null | undefined)[]) => twMerge(c.filter(Boolean).join(' '));

/* ------------------------------------------------------------------ Texte */

type Variant = 'display' | 'title' | 'heading' | 'body' | 'body-sm' | 'label' | 'caption' | 'overline' | 'jp';
type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
const variantClass: Record<Variant, string> = {
  display: 'font-display text-display',
  title: 'font-display text-title',
  heading: 'font-display text-heading',
  body: 'text-body',
  'body-sm': 'text-body-sm',
  label: 'text-label font-text-bold',
  caption: 'text-caption',
  overline: 'text-overline font-text-bold uppercase tracking-[1px]',
  jp: 'font-jp',
};
const weightClass: Record<Weight, string> = { regular: 'font-text-regular', medium: 'font-text', semibold: 'font-text-semibold', bold: 'font-text-bold' };

/** Tout texte passe par <T> (en React Native, la couleur ne s'hérite pas). */
export function T({ variant = 'body', weight, className, children, numberOfLines, style }: { variant?: Variant; weight?: Weight; className?: string; children: ReactNode; numberOfLines?: number; style?: object }) {
  const display = variant === 'display' || variant === 'title' || variant === 'heading' || variant === 'jp';
  const fam = display ? '' : weight ? weightClass[weight] : variant === 'label' || variant === 'overline' ? '' : 'font-text';
  return (
    <Text numberOfLines={numberOfLines} style={style} className={cx('text-ink', variantClass[variant], fam, className)}>
      {children}
    </Text>
  );
}

/* ------------------------------------------------------------------ Kami-sama, images */

export function Kami({ mood = 'base', size = 120, animated = true }: { mood?: KamiMood; size?: number; animated?: boolean }) {
  return <KamiArt mood={mood} size={size} animated={animated} />;
}

export function Img({ src, style, blur }: { src: string | null | undefined; style?: StyleProp<ImageStyle>; blur?: number }) {
  const s = resolve(src);
  if (!s) return <View style={style as StyleProp<ViewStyle>} className="bg-lilac" />;
  return <Image source={s} style={style} contentFit="cover" transition={180} blurRadius={blur} />;
}

export function Avatar({ src, size = 40, ring, online }: { src: string | null | undefined; size?: number; ring?: boolean; online?: boolean }) {
  const t = useTokens();
  const dot = Math.max(10, Math.round(size / 4));
  return (
    <View style={{ width: size, height: size }}>
      <View style={ring ? { borderRadius: size, borderWidth: 2, borderColor: t.primary, padding: 2 } : undefined}>
        <Img src={src} style={{ width: ring ? size - 8 : size, height: ring ? size - 8 : size, borderRadius: size }} />
      </View>
      {online && <View style={{ position: 'absolute', right: 0, bottom: 0, width: dot, height: dot, borderRadius: dot, backgroundColor: t.primary, borderWidth: 2, borderColor: t.surface }} />}
    </View>
  );
}

export function Badge3D({ icon, size = 56, locked }: { icon: string; size?: number; locked?: boolean }) {
  return <Image source={badges[icon] ?? badges.etoile} style={{ width: size, height: size, opacity: locked ? 0.3 : 1 }} contentFit="contain" />;
}

/* ------------------------------------------------------------------ Verre */

/** Carte en verre : voile clair + liseré. `blur` floute vraiment le fond (barres, menus). */
export function Glass({ children, className, style, blur, radius = 28 }: { children?: ReactNode; className?: string; style?: StyleProp<ViewStyle>; blur?: boolean; radius?: number }) {
  const theme = useTheme();
  const fill = theme === 'dark' ? 'rgba(22,25,70,0.72)' : 'rgba(255,255,255,0.78)';
  const border = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)';
  return (
    <View
      className={className}
      style={[{ borderRadius: radius, borderWidth: 1, borderColor: border, overflow: 'hidden', shadowColor: '#11133C', shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 2 }, style]}
    >
      {blur && <BlurView intensity={40} tint={theme === 'dark' ? 'dark' : 'light'} style={{ position: 'absolute', inset: 0 }} />}
      <View style={{ position: 'absolute', inset: 0, backgroundColor: blur ? (theme === 'dark' ? 'rgba(22,25,70,0.55)' : 'rgba(255,255,255,0.55)') : fill }} />
      {children}
    </View>
  );
}

/** Dégradé « slime » de Kami-sama (bouton de navigation, éléments actifs). */
export function Slime({ size, radius, children, style }: { size?: number; radius?: number; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ borderRadius: radius ?? 999, shadowColor: '#6A2EE6', shadowOpacity: 0.42, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 8 }, size ? { width: size, height: size } : null, style]}>
      <LinearGradient colors={['#C9B2FF', '#9A66FF', '#8443FF', '#5A1FD4']} locations={[0, 0.35, 0.62, 1]} start={{ x: 0.2, y: 0.1 }} end={{ x: 0.85, y: 1 }} style={{ position: 'absolute', inset: 0, borderRadius: radius ?? 999 }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}

/** Taches de couleur floues derrière l'écran : le verre a quelque chose à voiler. */
export function Blobs({ variant = 0 }: { variant?: 0 | 1 }) {
  const { width, height } = useWindowDimensions();
  const t = useTokens();
  const theme = useTheme();
  const o = theme === 'dark' ? 0.35 : 0.75;
  const spots = variant === 0
    ? [[0, 40, 170, t.lilac], [width, 420, 150, t.primarySoft], [20, height * 0.85, 140, t.lilac]]
    : [[width, 40, 170, t.lilac], [0, 460, 150, t.primarySoft], [width, height * 0.9, 140, t.lilac]];
  return (
    <Canvas style={{ position: 'absolute', width, height }} pointerEvents="none">
      <Group opacity={o}>
        {spots.map(([x, y, r, c], i) => <Circle key={i} cx={x as number} cy={y as number} r={r as number} color={c as string} />)}
        <Blur blur={60} />
      </Group>
    </Canvas>
  );
}

/* ------------------------------------------------------------------ Boutons */

type BtnVariant = 'primary' | 'night' | 'glass' | 'soft' | 'ghost' | 'white' | 'danger';
const btnBg: Record<BtnVariant, string> = {
  primary: 'bg-primary',
  night: 'bg-night',
  glass: 'bg-surface border border-line',
  soft: 'bg-primary-soft',
  ghost: 'bg-transparent',
  white: 'bg-white',
  danger: 'bg-danger',
};
const btnText: Record<BtnVariant, string> = { primary: 'text-white', night: 'text-on-night', glass: 'text-ink', soft: 'text-primary-strong', ghost: 'text-primary-strong', white: 'text-[#11133C]', danger: 'text-white' };

export function Button({ children, onPress, href, variant = 'primary', size = 'md', icon, iconWeight = 'bold', disabled, loading, className, block }: {
  children: ReactNode; onPress?: () => void; href?: Href; variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: IconName; iconWeight?: 'regular' | 'bold' | 'fill'; disabled?: boolean; loading?: boolean; className?: string; block?: boolean;
}) {
  const h = size === 'sm' ? 'h-10 px-4' : size === 'lg' ? 'h-[54px] px-7' : 'h-12 px-6';
  const press = () => {
    tap();
    if (href) router.push(href);
    else onPress?.();
  };
  return (
    <Pressable
      onPress={press}
      disabled={disabled || loading}
      accessibilityRole="button"
      className={cx('flex-row items-center justify-center gap-2 rounded-pill active:opacity-80', btnBg[variant], h, block && 'w-full', (disabled || loading) && 'opacity-50', className)}
      style={variant === 'primary' ? { shadowColor: '#8443FF', shadowOpacity: 0.32, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 } : undefined}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#fff' : '#8443FF'} /> : icon && <Icon name={icon} size={size === 'sm' ? 17 : 19} weight={iconWeight} className={btnText[variant]} />}
      <T weight="bold" className={cx(size === 'sm' ? 'text-[14px]' : 'text-[15px]', btnText[variant])}>{children}</T>
    </Pressable>
  );
}

type IBVariant = 'glass' | 'plain' | 'night' | 'light' | 'soft' | 'primary';
export function IconButton({ icon, label, onPress, href, variant = 'glass', size = 44, weight = 'regular', badge, disabled }: {
  icon: IconName; label: string; onPress?: () => void; href?: Href; variant?: IBVariant; size?: number; weight?: 'regular' | 'bold' | 'fill'; badge?: number; disabled?: boolean;
}) {
  const bg = { glass: 'bg-surface/90 border border-line', plain: 'bg-transparent', night: 'bg-night', light: 'bg-white/20 border border-white/40', soft: 'bg-primary-soft', primary: 'bg-primary' }[variant];
  const fg = { glass: 'text-ink', plain: 'text-ink-muted', night: 'text-on-night', light: 'text-white', soft: 'text-primary-strong', primary: 'text-white' }[variant];
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { tap(); if (href) router.push(href); else onPress?.(); }}
      hitSlop={6}
      className={cx('items-center justify-center rounded-full active:opacity-70', bg, disabled && 'opacity-40')}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={Math.round(size / 2)} weight={weight} className={fg} />
      {!!badge && (
        <View className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-night px-1">
          <T weight="bold" className="text-[10px] text-on-night">{badge > 99 ? '99+' : badge}</T>
        </View>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Mise en page */

/** Mot japonais vertical dans la marge droite (React Native n'a pas writing-mode : un caractère par ligne). */
export function JpMark({ text, top = 110, light }: { text: string; top?: number; light?: boolean }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 4, top, zIndex: 1, opacity: 0.75 }}>
      {[...text].map((c, i) => (
        <Text key={i} className={cx('font-jp text-[10.5px] leading-[15px]', light ? 'text-[#D6D0F9]' : 'text-primary-strong')} style={{ textAlign: 'center' }}>{c}</Text>
      ))}
    </View>
  );
}

export function TopBar({ title, sub, back = true, right, light }: { title?: string; sub?: string; back?: boolean | Href; right?: ReactNode; light?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="z-10 flex-row items-center gap-3 px-5 pb-2" style={{ paddingTop: insets.top + 8 }}>
      {back ? <IconButton icon="arrow-left" label="Retour" variant={light ? 'light' : 'glass'} onPress={() => (typeof back === 'string' || typeof back === 'object' ? router.replace(back) : router.canGoBack() ? router.back() : router.replace('/feed'))} /> : <View className="w-11" />}
      <View className="flex-1 items-center">
        {title && <T weight="bold" className={cx('text-[15px]', light && 'text-white')} numberOfLines={1}>{title}</T>}
        {sub && <T variant="caption" className="text-ink-muted" numberOfLines={1}>{sub}</T>}
      </View>
      {right ?? <View className="w-11" />}
    </View>
  );
}

export function PageTitle({ children, left, right }: { children: ReactNode; left?: ReactNode; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-row items-center gap-3 px-5" style={{ paddingTop: insets.top + 10 }}>
      {left}
      <T variant="title" className="flex-1">{children}</T>
      {right}
    </View>
  );
}

export function SectionTitle({ children, right, className }: { children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <View className={cx('flex-row items-center gap-2.5', className)}>
      <T variant="heading" className="flex-1">{children}</T>
      {right}
    </View>
  );
}

export function Overline({ children, className }: { children: ReactNode; className?: string }) {
  return <T variant="overline" className={cx('text-ink-muted', className)}>{children}</T>;
}

export function Chip({ children, icon, active, onPress }: { children: ReactNode; icon?: IconName; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} accessibilityState={{ selected: active }} className={cx('h-9 flex-row items-center gap-1.5 rounded-pill px-3.5', active ? 'bg-night' : 'border border-line bg-surface')}>
      {icon && <Icon name={icon} size={15} weight={active ? 'fill' : 'regular'} className={active ? 'text-on-night' : 'text-primary-strong'} />}
      <T weight="bold" className={cx('text-[13px]', active ? 'text-on-night' : 'text-ink')}>{children}</T>
    </Pressable>
  );
}

export function Pill({ children, tone = 'soft' }: { children: ReactNode; tone?: 'soft' | 'primary' | 'night' }) {
  const bg = { soft: 'bg-primary-soft', primary: 'bg-primary', night: 'bg-night' }[tone];
  const fg = { soft: 'text-primary-strong', primary: 'text-white', night: 'text-on-night' }[tone];
  return (
    <View className={cx('self-start rounded-pill px-2.5 py-0.5', bg)}>
      <T weight="bold" className={cx('text-[11px]', fg)}>{children}</T>
    </View>
  );
}

export function Progress({ value, tone = 'primary', className }: { value: number; tone?: 'primary' | 'white'; className?: string }) {
  return (
    <View className={cx('h-2 overflow-hidden rounded-full', tone === 'white' ? 'bg-white/20' : 'bg-primary-soft', className)}>
      <View className={cx('h-full rounded-full', tone === 'white' ? 'bg-white' : 'bg-primary')} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </View>
  );
}

export function Ring({ value, size = 92, stroke = 3.5, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <SvgCircle cx={size / 2} cy={size / 2} r={r} stroke="rgba(132,67,255,0.15)" strokeWidth={stroke} fill="none" />
        <SvgCircle cx={size / 2} cy={size / 2} r={r} stroke="#8443FF" strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}

export function Empty({ mood = 'question', title, text, action }: { mood?: KamiMood; title: string; text?: string; action?: ReactNode }) {
  return (
    <View className="items-center gap-2 px-8 py-10">
      <Kami mood={mood} size={120} />
      <T variant="heading" className="text-center">{title}</T>
      {text && <T variant="body-sm" className="text-center text-ink-muted">{text}</T>}
      {action && <View className="mt-3">{action}</View>}
    </View>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: StyleProp<ViewStyle> }) {
  return <View className={cx('rounded-lg bg-primary-soft', className)} style={style} />;
}

export function Row({ icon, title, sub, right, href, onPress, danger }: { icon?: IconName; title: string; sub?: string; right?: ReactNode; href?: Href; onPress?: () => void; danger?: boolean }) {
  const inner = (
    <>
      {icon && (
        <View className={cx('h-10 w-10 items-center justify-center rounded-md', danger ? 'bg-danger/10' : 'bg-primary-soft')}>
          <Icon name={icon} size={20} className={danger ? 'text-danger' : 'text-primary-strong'} />
        </View>
      )}
      <View className="flex-1">
        <T weight="bold" className={cx('text-[15px]', danger && 'text-danger')}>{title}</T>
        {sub && <T variant="caption" className="text-ink-muted" numberOfLines={1}>{sub}</T>}
      </View>
      {right ?? ((href || onPress) && <Icon name="caret-right" size={18} className="text-ink-muted" />)}
    </>
  );
  const cls = 'min-h-[60px] flex-row items-center gap-3 px-4 py-2.5';
  if (href || onPress)
    return <Pressable onPress={() => { tap(); if (href) router.push(href); else onPress?.(); }} className={cx(cls, 'active:bg-primary-soft/60')}>{inner}</Pressable>;
  return <View className={cls}>{inner}</View>;
}

export function Field({ label, error, hint, ...input }: { label: string; error?: string; hint?: string } & TextInputProps) {
  const t = useTokens();
  return (
    <View className="gap-1.5">
      <T variant="label">{label}</T>
      <TextInput
        placeholderTextColor={t.inkMuted}
        className={cx('h-[52px] rounded-lg border bg-surface px-4 font-text text-[15px] text-ink', error ? 'border-danger' : 'border-line')}
        {...input}
      />
      {error ? <T variant="caption" weight="semibold" className="text-danger">{error}</T> : hint ? <T variant="caption" className="text-ink-muted">{hint}</T> : null}
    </View>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <View className="flex-1">
      <T variant="heading">{value}</T>
      <T weight="semibold" className="mt-px text-[11.5px] text-ink-muted">{label}</T>
    </View>
  );
}

export function Tabs<K extends string>({ items, value, onChange, className, accent = 'primary' }: { items: { id: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; className?: string; accent?: 'primary' | 'magic' }) {
  return (
    <View className={cx('flex-row gap-[22px]', className)}>
      {items.map((t) => {
        const on = t.id === value;
        return (
          <Pressable key={t.id} onPress={() => { tap(); onChange(t.id); }} accessibilityRole="tab" accessibilityState={{ selected: on }} className="min-h-11 items-center justify-center pb-2">
            <View className="flex-row items-center gap-1.5">
              <T weight={on ? 'bold' : 'semibold'} className={cx('text-[15px]', on ? 'text-ink' : 'text-ink-muted')}>{t.label}</T>
              {t.count != null && <View className={cx('rounded-pill px-1.5', accent === 'magic' ? 'bg-magic-soft' : 'bg-primary-soft')}><T weight="bold" className={cx('text-[11px]', accent === 'magic' ? 'text-magic-strong' : 'text-primary-strong')}>{t.count}</T></View>}
            </View>
            {on && <View className={cx('absolute bottom-0 h-[3px] w-[18px] rounded-sm', accent === 'magic' ? 'bg-magic' : 'bg-primary')} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const t = useTokens();
  return <Switch value={value} onValueChange={(v) => { tap(); onChange(v); }} trackColor={{ true: t.primary, false: t.lilac }} thumbColor="#FFFFFF" ios_backgroundColor={t.lilac} />;
}

export function LinkText({ href, children }: { href: Href; children: ReactNode }) {
  return (
    <Link href={href}>
      <T weight="bold" className="text-primary-strong">{children}</T>
    </Link>
  );
}
