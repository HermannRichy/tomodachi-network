// Composants de base du design system V3 : verre, boutons pilule, avatars, Kami-sama, titres.
import Link from 'next/link';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { extendTailwindMerge } from 'tailwind-merge';
import { kamiLayers, kamiMoodLabel, type KamiMood } from '@tomodachi/design-tokens';
import { src as resolve } from '@/lib/asset';
import { Icon, type IconName } from './icon';

// tailwind-merge doit connaître les styles de texte et les couleurs du design system,
// sinon « text-caption text-ink-muted » serait vu comme deux couleurs et la taille disparaîtrait.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['display', 'title', 'heading', 'body', 'body-sm', 'label', 'caption', 'overline'],
      color: ['background', 'surface', 'lilac', 'primary', 'primary-strong', 'primary-soft', 'on-primary', 'ink', 'ink-muted', 'line', 'night', 'on-night', 'danger', 'glass', 'glass-border', 'magic', 'magic-strong', 'magic-soft', 'on-magic', 'gold'],
      radius: ['sm', 'md', 'lg', 'xl', '2xl', 'pill'],
    },
  },
});
export const cx = (...c: (string | false | null | undefined)[]) => twMerge(c.filter(Boolean).join(' '));

/* ------------------------------------------------------------------ Kami-sama */

/** Kami-sama en calques : ombre, corps, clignement, auréole. */
export function Kami({ mood = 'base', size = 120, animated = true, className, alt, style }: { mood?: KamiMood; size?: number; animated?: boolean; className?: string; alt?: string; style?: CSSProperties }) {
  const l = kamiLayers(mood);
  const layer = 'absolute inset-0 h-full w-full select-none';
  const a = (name: string, dur: number) => (animated ? { animation: `${name} ${dur}ms ease-in-out infinite` } : undefined);
  return (
    <span role="img" aria-label={alt ?? kamiMoodLabel[mood]} className={cx('relative inline-block flex-none', className)} style={{ width: size, height: size, ...style }}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src={`/kami/${l.shadow}`} alt="" draggable={false} className={layer} style={{ ...a('kami-shadow', 3000), transformOrigin: '50% 90%' }} />
      <span className={layer} style={a('kami-float', 3000)}>
        <img src={`/kami/${l.body}`} alt="" draggable={false} className={layer} />
        {l.blink && <img src={`/kami/${l.blink}`} alt="" draggable={false} className={layer} style={animated ? { animation: 'kami-blink 4200ms linear infinite', opacity: 0 } : { opacity: 0 }} />}
        <img src={`/kami/${l.halo}`} alt="" draggable={false} className={layer} style={a('kami-halo', 3600)} />
      </span>
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}

/* ------------------------------------------------------------------ Images */

export function Img({ src, alt = '', className, style }: { src: string | null | undefined; alt?: string; className?: string; style?: CSSProperties }) {
  const s = resolve(src);
  if (!s) return <span aria-hidden className={cx('block bg-lilac', className)} style={style} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={s} alt={alt} loading="lazy" draggable={false} className={cx('block object-cover', className)} style={style} />;
}

export function Avatar({ src, size = 40, ring, online, alt = '', className }: { src: string | null | undefined; size?: number; ring?: boolean; online?: boolean; alt?: string; className?: string }) {
  const dot = Math.max(10, Math.round(size / 4));
  return (
    <span className={cx('relative inline-block flex-none', className)} style={{ width: size, height: size }}>
      <Img src={src} alt={alt} className={cx('h-full w-full rounded-full', ring && 'shadow-[0_0_0_2px_var(--tomo-background),0_0_0_4px_var(--tomo-primary)]')} />
      {online && <span className="absolute right-0 bottom-0 rounded-full border-2 border-surface bg-primary" style={{ width: dot, height: dot }} aria-label="En ligne" />}
    </span>
  );
}

export function AvatarStack({ srcs, size = 24 }: { srcs: (string | null)[]; size?: number }) {
  return (
    <span className="inline-flex">
      {srcs.map((s, i) => (
        <span key={i} className="inline-flex rounded-full border-2 border-surface" style={{ marginLeft: i ? -8 : 0 }}>
          <Avatar src={s} size={size} />
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ Boutons */

type Variant = 'primary' | 'night' | 'glass' | 'soft' | 'ghost' | 'danger' | 'white';
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary shadow-[0_12px_26px_rgba(132,67,255,.32)] hover:bg-primary-strong dark:hover:bg-primary',
  night: 'bg-night text-on-night hover:opacity-90 dark:bg-surface dark:border dark:border-line',
  glass: 'glass text-ink',
  soft: 'bg-primary-soft text-primary-strong',
  ghost: 'text-primary-strong hover:bg-primary-soft',
  danger: 'bg-danger text-white',
  white: 'bg-white text-[#11133C]',
};
const sizes = { sm: 'h-10 px-4 text-[14px]', md: 'h-12 px-6 text-[15px]', lg: 'h-[52px] px-7 text-[15px]' };

type BtnProps = { variant?: Variant; size?: keyof typeof sizes; icon?: IconName; iconWeight?: 'regular' | 'fill' | 'bold'; block?: boolean; className?: string; children?: ReactNode };

export function Button({ variant = 'primary', size = 'md', icon, iconWeight = 'bold', block, className, children, href, ...rest }: BtnProps & ({ href: string } & Omit<ComponentProps<typeof Link>, 'href' | 'className'> | { href?: undefined } & Omit<ComponentProps<'button'>, 'className'>)) {
  const cls = cx(
    'inline-flex items-center justify-center gap-2 rounded-pill font-bold whitespace-nowrap transition-[transform,background-color,opacity] duration-150 active:scale-[.97] disabled:pointer-events-none disabled:opacity-50',
    variants[variant], sizes[size], block && 'w-full', className,
  );
  const inner = (
    <>
      {icon && <Icon name={icon} size={size === 'sm' ? 17 : 19} weight={iconWeight} />}
      {children}
    </>
  );
  if (href !== undefined) return <Link href={href} className={cls} {...(rest as Omit<ComponentProps<typeof Link>, 'href'>)}>{inner}</Link>;
  return <button type="button" className={cls} {...(rest as ComponentProps<'button'>)}>{inner}</button>;
}

type IconBtnVariant = 'glass' | 'plain' | 'night' | 'light' | 'soft' | 'primary';
const iconVariants: Record<IconBtnVariant, string> = {
  glass: 'glass text-ink',
  plain: 'text-ink-muted hover:bg-primary-soft',
  night: 'bg-night text-on-night dark:bg-primary',
  light: 'glass-light text-white',
  soft: 'bg-primary-soft text-primary-strong',
  primary: 'bg-primary text-on-primary',
};

export function IconButton({ icon, label, href, onClick, variant = 'glass', size = 44, weight = 'regular', className, badge, type = 'button', disabled }: {
  icon: IconName; label: string; href?: string; onClick?: () => void; variant?: IconBtnVariant; size?: number; weight?: 'regular' | 'fill' | 'bold'; className?: string; badge?: number; type?: 'button' | 'submit'; disabled?: boolean;
}) {
  const cls = cx('relative inline-flex flex-none items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-40', iconVariants[variant], className);
  const style = { width: size, height: size };
  const inner = (
    <>
      <Icon name={icon} size={Math.round(size / 2)} weight={weight} />
      {!!badge && (
        <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-night px-1 text-[10.5px] font-bold text-on-night dark:bg-primary">{badge > 99 ? '99+' : badge}</span>
      )}
    </>
  );
  if (href) return <Link href={href} aria-label={label} className={cls} style={style}>{inner}</Link>;
  return <button type={type} aria-label={label} onClick={onClick} disabled={disabled} className={cls} style={style}>{inner}</button>;
}

/* ------------------------------------------------------------------ Mise en page */

const blobs = [
  [[-120, -100, 320, 'var(--tomo-lilac)', 0.55], ['calc(100% - 160px)', 320, 280, 'var(--tomo-primary-soft)', 0.7], [-80, 640, 260, 'var(--tomo-lilac)', 0.45]],
  [['calc(100% - 190px)', -120, 320, 'var(--tomo-lilac)', 0.55], [-140, 380, 280, 'var(--tomo-primary-soft)', 0.7], ['calc(100% - 170px)', 700, 240, 'var(--tomo-lilac)', 0.45]],
] as const;

/** Taches de couleur floues derrière le verre (sans elles, le verre n'a rien à flouter). */
export function Blobs({ variant = 0 }: { variant?: 0 | 1 }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {blobs[variant].map(([x, y, s, c, o], i) => (
        <span key={i} className="absolute rounded-full dark:opacity-40" style={{ left: x, top: y, width: s, height: s, background: c, filter: 'blur(70px)', opacity: o }} />
      ))}
    </div>
  );
}

/** Mot japonais écrit à la verticale, dans la marge droite. */
export function JpMark({ text, top = 110, className }: { text: string; top?: number; className?: string }) {
  return (
    <span aria-hidden className={cx('jp-vertical pointer-events-none fixed right-[3px] z-[1] text-[10.5px] text-primary-strong opacity-75 select-none lg:absolute', className)} style={{ top }}>
      {text}
    </span>
  );
}

/** En-tête d'écran secondaire : retour, titre centré, action à droite. */
export function TopBar({ title, back = '/feed', right, className, sub }: { title?: ReactNode; back?: string | null; right?: ReactNode; className?: string; sub?: ReactNode }) {
  return (
    <header className={cx('relative z-10 flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] pb-2 lg:pt-6', className)}>
      {back ? <IconButton icon="arrow-left" label="Retour" href={back} /> : <span className="w-11" />}
      <div className="min-w-0 flex-1 text-center">
        {title && <p className="truncate text-[15px] font-bold">{title}</p>}
        {sub && <p className="truncate text-caption text-ink-muted">{sub}</p>}
      </div>
      {right ?? <span className="w-11" />}
    </header>
  );
}

/** Grand titre d'écran principal (Fil, Messages…). */
export function PageTitle({ children, right, left }: { children: ReactNode; right?: ReactNode; left?: ReactNode }) {
  return (
    <header className="relative z-10 flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-8">
      {left}
      <h1 className="font-display flex-1 text-title">{children}</h1>
      {right}
    </header>
  );
}

export function SectionTitle({ children, right, className }: { children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <h2 className="font-display flex-1 text-heading">{children}</h2>
      {right}
    </div>
  );
}

export function Overline({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-overline tracking-[.08em] text-ink-muted uppercase', className)}>{children}</p>;
}

export function Card({ children, className, as: As = 'div', style }: { children: ReactNode; className?: string; as?: 'div' | 'article' | 'section' | 'li'; style?: CSSProperties }) {
  return <As className={cx('glass rounded-xl', className)} style={style}>{children}</As>;
}

export function Chip({ children, icon, active, className, onClick }: { children: ReactNode; icon?: IconName; active?: boolean; className?: string; onClick?: () => void }) {
  const cls = cx('inline-flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors', active ? 'bg-night text-on-night dark:bg-primary' : 'glass', className);
  const inner = (<>{icon && <Icon name={icon} size={15} weight={active ? 'fill' : 'regular'} className={active ? '' : 'text-primary-strong'} />}{children}</>);
  return onClick ? <button type="button" onClick={onClick} className={cls} aria-pressed={active}>{inner}</button> : <span className={cls}>{inner}</span>;
}

export function Pill({ children, tone = 'soft', className }: { children: ReactNode; tone?: 'soft' | 'primary' | 'night' | 'live'; className?: string }) {
  const t = { soft: 'bg-primary-soft text-primary-strong', primary: 'bg-primary text-on-primary', night: 'bg-night text-on-night dark:bg-primary', live: 'bg-primary text-white tracking-[.06em]' }[tone];
  return <span className={cx('inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-[11.5px] font-bold', t, className)}>{children}</span>;
}

/** Barre de progression. */
export function Progress({ value, className, tone = 'primary' }: { value: number; className?: string; tone?: 'primary' | 'white' }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full', tone === 'white' ? 'bg-white/20' : 'bg-primary-soft', className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full transition-[width] duration-700', tone === 'white' ? 'bg-white' : 'bg-primary')} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

/** Anneau de progression autour d'un avatar ou d'une icône. */
export function Ring({ value, size = 92, stroke = 3.5, children, track = 'rgba(132,67,255,.15)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; track?: string }) {
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex flex-none items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--tomo-primary)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      {children}
    </span>
  );
}

/** Badge sculpté en 3D (rendu WebP). */
export function Badge3D({ icon, size = 56, locked, className }: { icon: string; size?: number; locked?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/badges/${icon}.webp`} alt="" width={size} height={size} className={cx('flex-none select-none', locked && 'opacity-35 grayscale', className)} draggable={false} />
  );
}

/** État vide ou erreur : Kami-sama et une phrase. */
export function Empty({ mood = 'question', title, text, action }: { mood?: KamiMood; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-8 py-10 text-center">
      <Kami mood={mood} size={120} />
      <p className="font-display text-heading">{title}</p>
      {text && <p className="text-body-sm text-ink-muted">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-lg bg-primary-soft', className)} />;
}

/** Liste chargée : squelettes de cartes. */
export function FeedSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3.5" aria-busy aria-label="Chargement">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="glass flex flex-col gap-3 rounded-xl p-4">
          <div className="flex items-center gap-3"><Skeleton className="size-[42px] rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-28" /><Skeleton className="h-3 w-40" /></div></div>
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-48 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function Row({ icon, title, sub, right, href, onClick, danger }: { icon?: IconName; title: ReactNode; sub?: ReactNode; right?: ReactNode; href?: string; onClick?: () => void; danger?: boolean }) {
  const inner = (
    <>
      {icon && (
        <span className={cx('flex size-10 flex-none items-center justify-center rounded-md', danger ? 'bg-danger/10 text-danger' : 'bg-primary-soft text-primary-strong')}>
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className={cx('block text-[15px] font-bold', danger && 'text-danger')}>{title}</span>
        {sub && <span className="block truncate text-caption text-ink-muted">{sub}</span>}
      </span>
      {right ?? (href && <Icon name="caret-right" size={18} className="text-ink-muted" />)}
    </>
  );
  const cls = 'flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 transition-colors hover:bg-primary-soft/60';
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export function Field({ label, id, error, hint, className, ...input }: { label: string; id: string; error?: string; hint?: string; className?: string } & ComponentProps<'input'>) {
  return (
    <label htmlFor={id} className={cx('flex flex-col gap-1.5', className)}>
      <span className="text-label">{label}</span>
      <input
        id={id}
        className={cx('glass h-[52px] rounded-lg px-4 text-[15px] font-medium outline-none placeholder:text-ink-muted/70 focus:ring-2 focus:ring-primary', error && 'ring-2 ring-danger')}
        aria-invalid={!!error}
        {...input}
      />
      {error ? <span className="text-caption font-semibold text-danger">{error}</span> : hint && <span className="text-caption text-ink-muted">{hint}</span>}
    </label>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex-1">
      <p className="font-display text-[17px] font-semibold">{value}</p>
      <p className="mt-px text-[11.5px] font-semibold text-ink-muted">{label}</p>
    </div>
  );
}
