'use client';
// Navigation : sur téléphone, un seul bouton-goutte en bas à droite. Il se divise en gouttelettes
// de slime (filtre SVG « goo ») qui glissent le long d'un arc. Sur ordinateur, une barre latérale en verre.
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useConversations, useMe } from '@tomodachi/client';
import type { CloverLeaves } from '@tomodachi/design-tokens';
import { CloverIcon } from './grimoire';
import { Icon, type IconName } from './icon';
import { Avatar, cx, Kami } from './ui';

gsap.registerPlugin(useGSAP);

type NavItem = { icon: IconName | 'clover'; label: string; href: string; match: string[]; badge?: 'messages' | 'notifications' };
const ITEMS: NavItem[] = [
  { icon: 'house', label: 'Fil', href: '/feed', match: ['/feed', '/publication'] },
  { icon: 'compass', label: 'Explorer', href: '/explorer', match: ['/explorer', '/anime', '/radar'] },
  { icon: 'clover', label: 'Grimoire', href: '/grimoire', match: ['/grimoire', '/watchlist'] },
  { icon: 'shield', label: 'Guild', href: '/guild', match: ['/guild', '/arc'] },
  { icon: 'chat-circle', label: 'Messages', href: '/messages', match: ['/messages', '/conversation'], badge: 'messages' },
  { icon: 'bell-simple', label: 'Notifications', href: '/notifications', match: ['/notifications'], badge: 'notifications' },
];
const R = 160;
const RL = 220;
/** Six gouttes réparties sur un quart de cercle. */
const STEP = 90 / (ITEMS.length - 1);

/** L'icône d'une entrée : le trèfle du grimoire (3, 4 ou 5 feuilles) ou une icône Phosphor. */
function NavIcon({ icon, size, on, leaves }: { icon: NavItem['icon']; size: number; on: boolean; leaves: CloverLeaves }) {
  if (icon === 'clover') return <CloverIcon leaves={leaves} size={size} weight={on ? 'fill' : 'regular'} />;
  return <Icon name={icon} size={size} weight={on ? 'fill' : 'regular'} />;
}

function useBadges() {
  const me = useMe();
  const conv = useConversations();
  return {
    notifications: me.data?.unreadNotifications ?? 0,
    messages: (conv.data ?? []).reduce((n, c) => n + c.unread, 0),
  };
}

export function GooNav() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const badges = useBadges();
  const root = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useGSAP(
    () => {
      if (!open) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const drops = gsap.utils.toArray<HTMLElement>('[data-drop]');
      drops.forEach((el, i) => {
        gsap.fromTo(
          el,
          { x: Number(el.dataset.dx), y: Number(el.dataset.dy), scale: 0.35 },
          { x: 0, y: 0, scale: 1, duration: reduce ? 0 : 0.75, delay: reduce ? 0 : i * 0.05, ease: 'elastic.out(1, 0.62)' },
        );
      });
      gsap.fromTo('[data-drop-label]', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: reduce ? 0 : 0.35, delay: reduce ? 0 : 0.25, stagger: 0.05 });
      gsap.fromTo('[data-scrim]', { opacity: 0 }, { opacity: 1, duration: 0.25 });
    },
    { dependencies: [open], scope: root },
  );

  const me = useMe();
  const g = me.data?.grimoire;
  const pos = (i: number, r: number) => {
    const a = ((90 + STEP * i) * Math.PI) / 180;
    return { x: r * Math.cos(a), y: -r * Math.sin(a) };
  };

  if (path.startsWith('/conversation')) return null;
  return (
    <div ref={root} className="lg:hidden">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      {open && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal aria-label="Navigation">
          <button type="button" data-scrim aria-label="Fermer la navigation" onClick={() => setOpen(false)} className="absolute inset-0 bg-background/60 backdrop-blur-md backdrop-saturate-150" />
          {/* Les gouttes, fusionnées par le filtre goo */}
          <div className="pointer-events-none absolute right-[26px] bottom-[max(30px,calc(env(safe-area-inset-bottom)+18px))] size-[60px]" style={{ filter: 'url(#goo)' }}>
            <span className="absolute inset-0 rounded-full" style={{ background: 'var(--slime)' }} />
            {ITEMS.map((it, i) => {
              const { x, y } = pos(i, R);
              const on = it.match.some((m) => path.startsWith(m));
              const s = on ? 56 : 50;
              return (
                <span
                  key={it.href}
                  data-drop
                  data-dx={-x}
                  data-dy={-y}
                  className={cx('absolute rounded-full', it.icon === 'clover' && g && `magic-${g.magic}`)}
                  style={{ left: 30 + x - s / 2, top: 30 + y - s / 2, width: s, height: s, background: it.icon === 'clover' ? 'radial-gradient(circle at 32% 26%, color-mix(in srgb, var(--tomo-magic) 50%, white), var(--tomo-magic) 55%, var(--tomo-magic-strong))' : 'var(--slime)' }}
                />
              );
            })}
          </div>
          {/* Les icônes et libellés, nets, par-dessus */}
          <div className="absolute right-[26px] bottom-[max(30px,calc(env(safe-area-inset-bottom)+18px))] size-[60px]">
            {ITEMS.map((it, i) => {
              const { x, y } = pos(i, R);
              const l = pos(i, RL);
              const on = it.match.some((m) => path.startsWith(m));
              const s = on ? 56 : 50;
              const n = it.badge ? badges[it.badge] : 0;
              return (
                <div key={it.href}>
                  <Link
                    href={it.href}
                    data-drop
                    data-dx={-x}
                    data-dy={-y}
                    aria-label={it.label}
                    aria-current={on ? 'page' : undefined}
                    className={cx('absolute flex items-center justify-center rounded-full text-white', on && 'shadow-[0_0_0_3px_rgba(255,255,255,.9)]', it.icon === 'clover' && g && `magic-${g.magic} text-on-magic`)}
                    style={{ left: 30 + x - s / 2, top: 30 + y - s / 2, width: s, height: s }}
                  >
                    <NavIcon icon={it.icon} size={it.icon === 'clover' ? 26 : 23} on={on} leaves={g?.leaves ?? 4} />
                    {n > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#11133C] px-1 text-[10.5px] font-bold">{n}</span>
                    )}
                  </Link>
                  <span data-drop-label className={cx('pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[12px] font-bold whitespace-nowrap', on ? 'text-primary-strong' : 'text-ink')} style={{ left: 30 + l.x, top: 30 + l.y }}>
                    {it.label}
                  </span>
                </div>
              );
            })}
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer la navigation" className="absolute inset-0 flex items-center justify-center rounded-full text-white">
              <Icon name="x" size={24} weight="bold" />
            </button>
          </div>
        </div>
      )}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir la navigation"
          aria-expanded={open}
          className="slime fixed right-[26px] bottom-[max(30px,calc(env(safe-area-inset-bottom)+18px))] z-40 flex size-[60px] items-center justify-center rounded-full text-white transition-transform active:scale-90"
        >
          <Icon name="squares-four" size={26} weight="fill" />
          {badges.messages + badges.notifications > 0 && <span className="absolute top-1 right-1 size-3 rounded-full border-2 border-white bg-[#11133C]" />}
        </button>
      )}
    </div>
  );
}

const RAIL: NavItem[] = [
  ...ITEMS,
  { icon: 'trophy', label: 'Arc', href: '/arc', match: ['/arc'] },
  { icon: 'crosshair', label: 'Radar nakama', href: '/radar', match: ['/radar'] },
  { icon: 'scroll', label: 'Omikuji', href: '/omikuji', match: ['/omikuji'] },
];

/** Barre latérale sur ordinateur. */
export function Rail() {
  const path = usePathname();
  const badges = useBadges();
  const me = useMe();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] flex-none flex-col gap-1 p-4 lg:flex">
      <Link href="/feed" className="mb-4 flex items-center gap-2 px-2">
        <Kami size={44} animated={false} />
        <span className="font-display text-[19px] font-semibold">Tomodachi</span>
      </Link>
      {RAIL.map((it) => {
        const on = it.match.some((m) => path.startsWith(m));
        const n = it.badge ? badges[it.badge] : 0;
        const clover = it.icon === 'clover';
        const g = me.data?.grimoire;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? 'page' : undefined}
            className={cx(
              'flex h-12 items-center gap-3 rounded-pill px-4 text-[15px] font-bold transition-colors',
              on ? (clover ? 'magic-fill' : 'slime text-white') : 'text-ink hover:bg-primary-soft',
              clover && g && `magic-${g.magic}`,
            )}
          >
            <span className={cx('flex', clover && !on && 'text-magic-strong')}><NavIcon icon={it.icon} size={22} on={on} leaves={g?.leaves ?? 4} /></span>
            <span className="flex-1">{it.label}</span>
            {n > 0 && <span className={cx('rounded-full px-2 text-[11.5px]', on ? 'bg-white/25' : 'bg-night text-on-night dark:bg-primary')}>{n}</span>}
          </Link>
        );
      })}
      <Link href="/publier" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-pill bg-night text-[15px] font-bold text-on-night dark:bg-primary">
        <Icon name="plus" size={20} weight="bold" />
        Publier
      </Link>
      <div className="flex-1" />
      {me.data && (
        <div className="glass flex items-center gap-1 rounded-pill p-2 pr-2">
          <Link href="/profil" className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar src={me.data.avatarUrl} size={40} ring />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold">{me.data.displayName}</span>
              <span className="block truncate text-caption text-ink-muted">Niv {me.data.level}</span>
            </span>
          </Link>
          <Link href="/parametres" aria-label="Paramètres" className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-primary-soft"><Icon name="gear" size={20} /></Link>
        </div>
      )}
    </aside>
  );
}
