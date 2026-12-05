'use client';
// Effets « signature » : verre qui réfracte, carte holographique, Kami-sama qui habite l'interface,
// rafraîchir en étirant Kami-sama, veille.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { KamiMood } from '@tomodachi/design-tokens';
import { Icon, type IconName } from './icon';
import { Button, cx, Kami } from './ui';

/** Filtres SVG partagés : réfraction du verre (déplacement des pixels derrière la lentille). */
export function GlassDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="tomo-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage
          href="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3CradialGradient id='g' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='.7' stop-color='rgb(150,150,128)'/%3E%3Cstop offset='1' stop-color='rgb(230,230,128)'/%3E%3C/radialGradient%3E%3Crect width='100' height='100' fill='url(%23g)'/%3E%3C/svg%3E"
          preserveAspectRatio="none"
          result="map"
        />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="28" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/** Le moteur Chromium sait appliquer un filtre SVG au fond (backdrop-filter: url()). Les autres gardent le flou. */
function useRefraction() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOk(/Chrome\//.test(ua) && !/Edg\/|OPR\//.test(ua) && !/iPhone|iPad/.test(ua));
  }, []);
  return ok;
}

/** Bouton en verre posé sur une photo : il grossit et courbe l'image derrière lui. */
export function Lens({ icon, label, href, onClick, size = 46, className }: { icon: IconName; label: string; href?: string; onClick?: () => void; size?: number; className?: string }) {
  const refract = useRefraction();
  const style: CSSProperties = {
    width: size,
    height: size,
    backdropFilter: refract ? 'url(#tomo-lens) saturate(160%) brightness(1.05)' : 'blur(6px) saturate(170%)',
    WebkitBackdropFilter: 'blur(6px) saturate(170%)',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.55), inset 0 10px 14px rgba(255,255,255,.35), inset 0 -10px 16px rgba(17,19,60,.28), 0 10px 24px rgba(17,19,60,.18)',
    background: 'rgba(255,255,255,.08)',
  };
  const cls = cx('relative z-[2] inline-flex flex-none items-center justify-center overflow-hidden rounded-full text-white transition-transform active:scale-95', className);
  const inner = <Icon name={icon} size={Math.round(size * 0.48)} />;
  if (href) return <Link href={href} aria-label={label} className={cls} style={style}>{inner}</Link>;
  return <button type="button" aria-label={label} onClick={onClick} className={cls} style={style}>{inner}</button>;
}

/** Carte holographique : reflet irisé qui suit l'inclinaison (souris ou gyroscope). */
export function Holo({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ rx: 5, ry: -7, gx: 70, gy: 30 });
  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      const ry = Math.max(-14, Math.min(14, e.gamma / 2));
      const rx = Math.max(-10, Math.min(10, (e.beta - 45) / 3));
      setT({ rx, ry, gx: 50 + ry * 2.5, gy: 50 - rx * 3 });
    };
    window.addEventListener('deviceorientation', onTilt);
    return () => window.removeEventListener('deviceorientation', onTilt);
  }, []);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = ref.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setT({ rx: Math.round(-y * 16), ry: Math.round(x * 20), gx: 50 + x * 80, gy: 50 + y * 80 });
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={() => setT({ rx: 5, ry: -7, gx: 70, gy: 30 })}
      className={cx('relative rounded-[30px] p-[3px] shadow-[0_24px_50px_rgba(68,30,170,.22)] transition-transform duration-200 ease-out', className)}
      style={{ transform: `perspective(900px) rotateX(${t.rx}deg) rotateY(${t.ry}deg)`, background: 'linear-gradient(135deg,#fff,var(--tomo-lilac) 40%,#fff 60%,var(--tomo-primary))' }}
    >
      <div className="relative overflow-hidden rounded-[27px] bg-[linear-gradient(160deg,#FFFFFF,#F4F2FD_55%,#E7E0FF)] text-[#11133C] dark:bg-[linear-gradient(160deg,#1C1F52,#161946_55%,#2C2F66)] dark:text-white">
        <div aria-hidden className="absolute inset-0 mix-blend-soft-light" style={{ background: `conic-gradient(from 210deg at ${t.gx}% ${t.gy}%, rgba(132,67,255,.28), rgba(214,208,249,.55), rgba(255,255,255,.7), rgba(132,67,255,.22), rgba(214,208,249,.5), rgba(132,67,255,.28))` }} />
        <div aria-hidden className="animate-shine absolute -top-[40%] left-0 h-[180%] w-[38%] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent)]" />
        <div aria-hidden className="absolute inset-0 opacity-35 mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.55) 1px,transparent 1.4px)', backgroundSize: '14px 14px' }} />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}

/** Kami-sama surgit du bord droit de l'écran avec une bulle, puis repart. */
export function KamiPeek({ text, mood = 'base', top = '52%', delay = 2500, href }: { text: ReactNode; mood?: KamiMood; top?: string; delay?: number; href?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setShow(true), delay);
    const t2 = setTimeout(() => setShow(false), delay + 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [delay]);
  if (!show) return null;
  const bubble = (
    <span className="glass block max-w-[200px] rounded-[18px_18px_4px_18px] px-3.5 py-2.5 text-[13px] font-semibold shadow-[0_14px_30px_rgba(17,19,60,.12)]">{text}</span>
  );
  return (
    <div className="animate-fade pointer-events-none fixed right-0 z-30 flex items-center lg:hidden" style={{ top }}>
      <div className="pointer-events-auto mr-1">{href ? <Link href={href}>{bubble}</Link> : bubble}</div>
      <div style={{ animation: 'peek 7s ease-in-out both', width: 130, height: 130 }}>
        <Kami mood={mood} size={130} />
      </div>
    </div>
  );
}

/** Après 2 minutes sans geste, Kami-sama s'endort ; un toucher le réveille. */
export function Veille({ idleMs = 120_000 }: { idleMs?: number }) {
  const [asleep, setAsleep] = useState(false);
  const path = usePathname();
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(t);
      t = setTimeout(() => setAsleep(true), idleMs);
    };
    const evts = ['pointerdown', 'keydown', 'scroll', 'pointermove'] as const;
    evts.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => { clearTimeout(t); evts.forEach((e) => window.removeEventListener(e, reset)); };
  }, [idleMs, path]);
  if (!asleep) return null;
  return <VeilleScreen onWake={() => setAsleep(false)} />;
}

export function VeilleScreen({ onWake, href }: { onWake?: () => void; href?: string }) {
  return (
    <div className="animate-fade fixed inset-0 z-50 flex flex-col items-center justify-center gap-2.5 bg-[rgba(17,19,60,.88)] px-10 text-center backdrop-blur-sm" onClick={onWake} role="dialog" aria-label="Veille">
      <span aria-hidden className="jp-vertical absolute top-24 right-1 text-[10.5px] text-[#B9A9FF] opacity-75">おやすみ</span>
      <div className="relative size-[240px]">
        <div aria-hidden className="absolute inset-[30px] rounded-full bg-primary opacity-45 blur-[50px]" />
        <Kami mood="dodo" size={240} className="relative" />
      </div>
      <p className="font-display text-title text-white">Kami-sama s’est endormi</p>
      <p className="max-w-sm text-body text-[#D6D0F9]">Tu n’as rien touché depuis 2 minutes. Touche l’écran pour le réveiller : de nouvelles publications t’attendent.</p>
      {href ? <Button href={href} variant="white" className="mt-3.5">Le réveiller</Button> : <Button variant="white" className="mt-3.5" onClick={onWake}>Le réveiller</Button>}
    </div>
  );
}

/** Tirer vers le bas pour rafraîchir : Kami-sama s'étire avant de recharger (écrans tactiles). */
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: ReactNode }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const MAX = 150;
  const TRIGGER = 100;
  const onStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 0 && !busy) { start.current = e.touches[0]!.clientY; setDragging(true); }
  };
  const onMove = (e: React.TouchEvent) => {
    if (start.current == null) return;
    const d = e.touches[0]!.clientY - start.current;
    setPull(d > 0 ? Math.min(MAX, d * 0.55) : 0);
  };
  const onEnd = async () => {
    start.current = null;
    setDragging(false);
    if (pull >= TRIGGER) {
      setBusy(true);
      setPull(90);
      try { await onRefresh(); } finally { setBusy(false); setPull(0); }
    } else setPull(0);
  };
  const k = Math.min(1, pull / TRIGGER);
  return (
    <div onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} className="relative">
      <div aria-hidden={pull === 0} className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center justify-end overflow-visible" style={{ height: pull, opacity: pull ? 1 : 0 }}>
        <div style={{ transform: `scaleY(${1 + k * 0.45}) scaleX(${1 - k * 0.18})`, transformOrigin: '50% 100%' }}>
          <Kami mood={busy ? 'joie' : 'surpris'} size={84} animated={busy} />
        </div>
        <p className="pb-1 text-caption font-bold text-primary-strong">{busy ? 'Kami-sama recharge…' : pull >= TRIGGER ? 'Relâche pour recharger' : 'Tire encore'}</p>
      </div>
      <div style={{ transform: `translateY(${pull}px)`, transition: !dragging ? 'transform .35s cubic-bezier(.3,1.3,.5,1)' : 'none' }}>{children}</div>
    </div>
  );
}
