'use client';
// Grimoire : trèfle (icône et relief 3D), couverture, jauge de mana, sceaux, cérémonie du tirage.
// La couleur de la magie passe par la classe .magic-<id> (variables --tomo-magic…), jamais en dur.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { cloverPaths, leavesLabel, leavesRarity, magicOf, magicTitle, seals, type CloverLeaves, type SealId } from '@tomodachi/design-tokens';
import { useDrawGrimoire, useMe } from '@tomodachi/client';
import type { GrimoireCover as Cover } from '@tomodachi/types';
import { buzz } from '@/lib/haptics';
import { Icon } from './icon';
import { Button, cx, Kami } from './ui';

/** Conteneur aux couleurs d'une magie. Sans magie (pas encore tirée), le violet reste. */
export function MagicScope({ magic, children, className, style, as: As = 'div' }: { magic: string | null | undefined; children: ReactNode; className?: string; style?: CSSProperties; as?: 'div' | 'span' | 'section' }) {
  return <As className={cx(magic && `magic-${magic}`, className)} style={style}>{children}</As>;
}

/** Trèfle dans la grille des icônes Phosphor : contour (Regular) ou plein (Fill). */
export function CloverIcon({ leaves = 4, size = 22, weight = 'regular', className, label }: { leaves?: CloverLeaves; size?: number; weight?: 'regular' | 'fill'; className?: string; label?: string }) {
  const p = cloverPaths(leaves);
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ flex: 'none' }}>
      <g fill={weight === 'fill' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={16} strokeLinejoin="round" strokeLinecap="round">
        {p.leaves.map((d) => <path key={d} d={d} />)}
        <path d={p.stem} fill="none" />
      </g>
    </svg>
  );
}

/** Trèfle sculpté (rendu 3D mat) teinté de la couleur de la magie. */
export function Clover3D({ leaves, size = 96, glow = true, className, style }: { leaves: CloverLeaves; size?: number; glow?: boolean; className?: string; style?: CSSProperties }) {
  const mask = `url(/grimoire/trefle-${leaves}-forme.webp)`;
  return (
    <span
      aria-hidden
      className={cx('relative inline-block flex-none', className)}
      style={{ width: size, height: size, filter: glow ? 'drop-shadow(0 0 14px color-mix(in srgb, var(--tomo-magic) 70%, transparent))' : undefined, ...style }}
    >
      <span className="absolute inset-0" style={{ background: 'var(--tomo-magic)', WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: 'contain', maskSize: 'contain' }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/grimoire/trefle-${leaves}-relief.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full select-none" />
    </span>
  );
}

/** La couverture : cuir nuit, dorures, trèfle de la magie au centre du médaillon. */
export function GrimoireBook({ grimoire, name, width = 220, tilt = true, cloverDelay, children }: { grimoire: Cover; name: string; width?: number; tilt?: boolean; cloverDelay?: number; children?: ReactNode }) {
  const m = magicOf(grimoire.magic);
  return (
    <div className="relative mx-auto [perspective:1100px]" style={{ width }}>
      <span aria-hidden className="absolute -inset-[18%] rounded-full" style={{ background: 'radial-gradient(closest-side, color-mix(in srgb, var(--tomo-magic) 55%, transparent), transparent)', filter: 'blur(18px)', animation: 'grimoire-glow 4.2s ease-in-out infinite' }} />
      <div
        className={cx('relative transition-transform duration-500', tilt && 'hover:[transform:none]')}
        style={{ aspectRatio: '3 / 4', transform: tilt ? 'rotateY(-9deg) rotateX(4deg)' : undefined, transformStyle: 'preserve-3d' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/grimoire/couverture.webp" alt="" draggable={false} className="absolute inset-0 h-full w-full select-none" />
        <p className="font-display absolute inset-x-0 top-[11.5%] pl-[6%] text-center font-semibold tracking-[.32em] text-gold uppercase [text-shadow:0_1px_0_rgba(0,0,0,.55)]" style={{ fontSize: width * 0.052 }}>
          Grimoire
        </p>
        <Clover3D leaves={grimoire.leaves} size={width * 0.33} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: '51.5%', top: '45.6%', animation: cloverDelay != null ? `fade .5s ease ${cloverDelay}ms both` : undefined }} />
        <div className="absolute inset-x-0 bottom-[12%] pl-[6%] text-center [text-shadow:0_1px_0_rgba(0,0,0,.55)]">
          <p className="font-display truncate px-[18%] text-gold" style={{ fontSize: width * 0.068 }}>{name}</p>
          <p className="mt-[2%] font-semibold tracking-[.12em] text-gold/80 uppercase" style={{ fontSize: width * 0.042 }}>
            <span className="font-jp mr-1.5">{m?.kanji}</span>{m?.name}
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Jauge des épisodes, façon mana. */
export function ManaGauge({ value, className }: { value: number | null; className?: string }) {
  const v = Math.min(1, Math.max(0, value ?? 0));
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-magic-soft', className)} role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="mana relative h-full overflow-hidden rounded-full transition-[width] duration-700" style={{ width: `${v * 100}%` }}>
        {v > 0.04 && <span className="animate-shine absolute inset-y-0 left-0 w-6 bg-white/45 blur-[3px]" />}
      </div>
    </div>
  );
}

/** Sceau sculpté (Pépite, Poignant, Fou rire, Chill). */
export function Seal({ id, size = 40, off, pressed, className }: { id: SealId; size?: number; off?: boolean; pressed?: boolean; className?: string }) {
  const s = seals.find((x) => x.id === id)!;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/grimoire/sceau-${id}.webp`}
      alt={s.name}
      title={s.name}
      width={size}
      height={size}
      draggable={false}
      className={cx('flex-none select-none transition-[opacity,filter] duration-300', off && 'opacity-30 grayscale', className)}
      style={pressed ? { animation: 'seal-press .45s cubic-bezier(.3,1.4,.5,1) both' } : undefined}
    />
  );
}

/** Petit badge de profil : trèfle et nom de la magie. */
export function MagicChip({ grimoire, className }: { grimoire: Cover; className?: string }) {
  return (
    <MagicScope as="span" magic={grimoire.magic} className={cx('inline-flex items-center gap-1.5 rounded-pill bg-magic-soft py-1 pr-3 pl-1.5 text-[12.5px] font-bold text-magic-strong', className)}>
      <CloverIcon leaves={grimoire.leaves} size={18} weight="fill" className="text-magic" />
      {magicTitle(grimoire.magic)}
    </MagicScope>
  );
}

/* ------------------------------------------------------------------ Cérémonie du tirage */

const STEP = 380;

/**
 * Le tirage : Kami-sama présente le grimoire, les feuilles s'allument une à une, puis la magie se révèle.
 * Le tirage est fait par le serveur et ne se refait pas. « Réduire les animations » : un simple fondu.
 */
export function DrawCeremony({ onDone, onStart, doneLabel = 'Ouvrir mon grimoire' }: { onDone: () => void; onStart?: () => void; doneLabel?: string }) {
  const me = useMe();
  const draw = useDrawGrimoire();
  const [phase, setPhase] = useState<'idle' | 'drawing' | 'reveal' | 'done'>(me.data?.grimoire ? 'done' : 'idle');
  const g = draw.data ?? me.data?.grimoire ?? null;
  const name = me.data?.displayName ?? 'Otaku';

  useEffect(() => {
    if (phase !== 'reveal' || !g) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => { setPhase('done'); buzz(g.leaves > 3 ? [30, 60, 30, 60, 80] : [30, 40, 60]); }, reduce ? 50 : 900 + g.leaves * STEP + 600);
    return () => clearTimeout(t);
  }, [phase, g]);

  const start = () => {
    setPhase('drawing');
    onStart?.();
    buzz(14);
    draw.mutate(undefined, { onSuccess: () => setTimeout(() => setPhase('reveal'), 700), onError: () => setPhase('idle') });
  };

  if (phase === 'idle' || phase === 'drawing' || !g) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="relative mt-4 flex h-[300px] w-full items-center justify-center">
          <span className="absolute size-[230px] rounded-full border-2 border-dashed border-primary/40" style={{ animation: 'rays 22s linear infinite' }} />
          <span className="absolute size-[180px] rounded-full bg-primary/15 blur-2xl" />
          <div className={cx('relative', phase === 'drawing' && 'animate-shake')} style={phase === 'drawing' ? { animationIterationCount: 'infinite' } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/grimoire/couverture.webp" alt="" className="w-[150px] -rotate-6 opacity-95 drop-shadow-xl" />
            <span className="absolute top-[45%] left-[51%] -translate-1/2 text-white/70"><Icon name="question" size={40} weight="bold" /></span>
          </div>
          <Kami mood={phase === 'drawing' ? 'surpris' : 'clin'} size={96} className="absolute right-[8%] bottom-0" />
        </div>
        <h2 className="font-display mt-4 text-[24px] leading-tight font-semibold">Ton grimoire t’attend.</h2>
        <p className="mt-2 max-w-[320px] text-body-sm text-ink-muted">Kami-sama va tirer ton trèfle et ta magie. Trois feuilles, quatre si la chance te sourit, cinq pour les légendes. Le tirage est définitif.</p>
        <Button size="lg" className="mt-6 w-full max-w-[320px]" onClick={start} disabled={phase === 'drawing'} icon="sparkle">
          {phase === 'drawing' ? 'Kami-sama consulte les étoiles…' : 'Tirer mon grimoire'}
        </Button>
        {draw.isError && <p className="mt-3 text-caption font-semibold text-danger">Le tirage n’a pas abouti. Réessaie.</p>}
      </div>
    );
  }

  const m = magicOf(g.magic)!;
  const p = cloverPaths(g.leaves);
  const lit = 900;
  const revealAt = lit + g.leaves * STEP;
  const rare = g.leaves > 3;
  return (
    <MagicScope magic={g.magic} className="flex flex-col items-center text-center">
      <div className="relative mt-2 w-full" style={{ animation: 'book-rise .8s cubic-bezier(.2,.8,.2,1) both' }}>
        {rare && (
          <span aria-hidden className="absolute top-1/2 left-1/2 size-[440px] -translate-1/2 opacity-60" style={{ background: 'repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--tomo-magic) 40%, transparent) 0deg 6deg, transparent 6deg 18deg)', maskImage: 'radial-gradient(closest-side, black 30%, transparent)', WebkitMaskImage: 'radial-gradient(closest-side, black 30%, transparent)', animation: 'rays 30s linear infinite' }} />
        )}
        <GrimoireBook grimoire={g} name={name} width={230} tilt={false} cloverDelay={revealAt}>
          {/* Les feuilles s'allument une à une, puis le trèfle sculpté apparaît */}
          <svg viewBox="0 0 256 256" aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2 text-magic" style={{ left: '51.5%', top: '45.6%', width: 230 * 0.33, height: 230 * 0.33, animation: `fade .3s ease ${revealAt}ms reverse both` }}>
            <g fill="currentColor" stroke="currentColor" strokeWidth={16} strokeLinejoin="round">
              {p.leaves.map((d, i) => <path key={d} d={d} style={{ animation: `leaf-light .35s ease ${lit + i * STEP}ms both` }} />)}
            </g>
          </svg>
        </GrimoireBook>
      </div>
      <div style={{ animation: `enter .5s cubic-bezier(.2,.8,.2,1) ${revealAt + 200}ms both` }}>
        <p className="font-jp mt-6 text-[44px] leading-none text-magic-strong">{m.kanji}</p>
        <h2 className="font-display mt-2 text-[24px] leading-tight font-semibold">{magicTitle(g.magic)}</h2>
        <p className="mt-1.5 text-body-sm font-semibold text-ink-muted">
          {leavesLabel[g.leaves]} · <span className={rare ? 'text-magic-strong' : undefined}>{leavesRarity[g.leaves]}</span>
        </p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <Kami mood={rare ? 'surpris' : 'joie'} size={64} />
          <p className="max-w-[240px] text-left text-body-sm">{rare ? (g.leaves === 5 ? 'Cinq feuilles… Je n’en avais pas vu depuis des siècles.' : 'Quatre feuilles ! La chance t’accompagne.') : 'Un grimoire solide. À toi de le remplir.'}</p>
        </div>
      </div>
      {phase === 'done' && (
        <button type="button" onClick={onDone} className="magic-fill animate-enter mt-6 inline-flex h-[52px] w-full max-w-[320px] items-center justify-center gap-2 rounded-pill text-[15px] font-bold transition-transform active:scale-[.97]">
          <CloverIcon leaves={g.leaves} size={20} weight="fill" />
          {doneLabel}
        </button>
      )}
    </MagicScope>
  );
}
