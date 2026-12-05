'use client';
// Publications : en-tête, planche de manga, versus, spoiler verrouillé, réactions (picker + impact frame).
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { classLabel, compact, reactionKinds, reactionMeta, timeAgo, useReact, useVote } from '@tomodachi/client';
import type { PostView, ReactionKind, UserCard } from '@tomodachi/types';
import { buzz } from '@/lib/haptics';
import { useNow } from '@/lib/now';
import { Icon } from './icon';
import { Avatar, cx, Img, Kami } from './ui';

/* ------------------------------------------------------------------ Texte enrichi */

export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/([#@][\p{L}\p{N}_]+)/u);
  return (
    <p className={cx('text-body break-words whitespace-pre-line', className)}>
      {parts.map((p, i) =>
        p.startsWith('#') ? (
          <Link key={i} href={`/explorer?q=${encodeURIComponent(p.slice(1))}`} className="font-bold text-primary-strong">{p}</Link>
        ) : p.startsWith('@') ? (
          <Link key={i} href={`/membre/${p.slice(1)}`} className="font-bold text-primary-strong">{p}</Link>
        ) : (
          p
        ),
      )}
    </p>
  );
}

export function AuthorLine({ user, meta, right }: { user: UserCard; meta?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Link href={`/membre/${user.username}`} className="flex"><Avatar src={user.avatarUrl} size={42} online={user.online} /></Link>
      <div className="min-w-0 flex-1">
        <Link href={`/membre/${user.username}`} className="flex items-center gap-1 text-[15px] font-bold">
          <span className="truncate">{user.displayName}</span>
          {user.level >= 10 && <Icon name="seal-check" size={16} weight="fill" className="text-primary" />}
        </Link>
        <p className="mt-px truncate text-caption text-ink-muted">{meta ?? `${classLabel[user.playerClass]} · niv ${user.level}`}</p>
      </div>
      {right}
    </div>
  );
}

/* ------------------------------------------------------------------ Médias */

/** Plusieurs images = une planche de manga : cases en diagonale, gouttières, onomatopée, Kami-sama qui déborde. */
export function MangaPanels({ media, height = 220, kami = true }: { media: PostView['media']; height?: number; kami?: boolean }) {
  const [a, b, c] = media;
  return (
    <div className="relative grid grid-cols-2 grid-rows-2 gap-1.5" style={{ height }}>
      <div className="row-span-2 overflow-hidden rounded-l-[18px]" style={{ clipPath: 'polygon(10% 0, 100% 0, 100% 100%, 0 100%)' }}>
        <Img src={a?.url} className="h-full w-full" />
      </div>
      <div className="overflow-hidden rounded-tr-[18px]" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 84%, 0 100%)' }}>
        <Img src={b?.url} className="h-full w-full" />
      </div>
      <div className="-mt-3.5 overflow-hidden rounded-br-[18px]" style={{ clipPath: 'polygon(0 18%, 100% 0, 100% 100%, 0 100%)' }}>
        <Img src={c?.url ?? b?.url} className="h-full w-full" />
      </div>
      <span className="font-jp absolute bottom-3 left-3 z-[1] rounded-md bg-white px-2 py-0.5 text-[12px] font-bold tracking-[.1em] text-[#11133C]">ドン!</span>
      {kami && <Kami mood="surpris" size={92} animated={false} className="absolute -top-8 -right-3 z-[2] drop-shadow-[0_8px_12px_rgba(17,19,60,.18)]" />}
    </div>
  );
}

function Media({ post }: { post: PostView }) {
  const m = post.media;
  if (!m.length) return null;
  if (post.layout === 'manga' && m.length >= 2) return <MangaPanels media={m} />;
  if (m.length === 1) return <Img src={m[0]!.url} className="max-h-[440px] w-full rounded-lg" />;
  return (
    <div className={cx('grid gap-1.5', m.length === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2')} style={{ height: 240 }}>
      {m.slice(0, 4).map((x, i) => (
        <Img key={x.id} src={x.url} className={cx('h-full w-full rounded-md', m.length === 3 && i === 0 && 'row-span-2')} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Versus */

export function Versus({ post, height = 170, interactive = true }: { post: PostView; height?: number; interactive?: boolean }) {
  const v = post.versus!;
  const vote = useVote();
  const side = (k: 'left' | 'right') => {
    const s = v[k];
    const left = k === 'left';
    const chosen = v.myVote === k;
    return (
      <button
        type="button"
        disabled={!interactive || v.closed}
        onClick={() => { buzz(15); vote.mutate({ id: post.id, side: k }); }}
        aria-label={`Voter pour ${s.label}`}
        aria-pressed={chosen}
        className={cx('relative overflow-hidden text-white transition-[filter] disabled:cursor-default', left ? '-mr-[22px]' : '-ml-[22px]', v.myVote && !chosen && 'brightness-75 saturate-50')}
        style={{ clipPath: left ? 'polygon(0 0, 100% 0, 86% 100%, 0 100%)' : 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' }}
      >
        <Img src={s.mediaUrl} className="absolute inset-0 h-full w-full" />
        <span className="absolute inset-0" style={{ background: left ? 'rgba(132,67,255,.35)' : 'rgba(17,19,60,.4)' }} />
        <span className={cx('absolute bottom-3 flex flex-col', left ? 'left-3.5 items-start text-left' : 'right-3.5 items-end text-right')}>
          <span className="font-display text-[15px] font-semibold">{s.label}</span>
          {s.sub && <span className="text-[11.5px] font-semibold opacity-90">{s.sub}</span>}
        </span>
        {chosen && <Icon name="check-circle" size={22} weight="fill" className={cx('absolute top-3', left ? 'left-3' : 'right-3')} />}
      </button>
    );
  };
  return (
    <div className="relative grid grid-cols-2 overflow-hidden rounded-[20px]" style={{ height }}>
      {side('left')}
      {side('right')}
      <span className="pointer-events-none absolute top-1/2 left-1/2 flex size-[58px] -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] items-center justify-center rounded-full bg-white shadow-[0_10px_26px_rgba(17,19,60,.3),0_0_0_6px_rgba(255,255,255,.35)]">
        <span className="font-display text-[21px] font-bold text-[#8443FF] italic">VS</span>
      </span>
    </div>
  );
}

export function VoteBar({ post }: { post: PostView }) {
  const v = post.versus!;
  const pct = v.total ? Math.round((v.left.votes / v.total) * 100) : 50;
  const now = useNow();
  const ends = new Date(v.endsAt).getTime() - now;
  const days = Math.ceil(ends / 86_400_000);
  return (
    <div className="flex flex-col gap-2">
      {v.myVote || v.closed ? (
        <div className="flex h-11 overflow-hidden rounded-pill bg-primary-soft">
          <div className="flex items-center justify-between gap-2 bg-primary px-3.5 text-[13.5px] font-bold whitespace-nowrap text-white transition-[width] duration-700" style={{ width: `${Math.max(pct, 22)}%` }}>
            <span className="flex items-center gap-1">{v.left.label}{v.myVote === 'left' && <Icon name="check-circle" size={18} weight="fill" />}</span>
            <span>{pct} %</span>
          </div>
          <div className="flex flex-1 items-center justify-end gap-1 px-3.5 text-[13.5px] font-bold whitespace-nowrap">
            {100 - pct} % · {v.right.label}{v.myVote === 'right' && <Icon name="check-circle" size={18} weight="fill" className="text-primary" />}
          </div>
        </div>
      ) : (
        <p className="text-center text-body-sm font-bold text-primary-strong">Touche un côté pour voter</p>
      )}
      <p className="text-caption text-ink-muted">
        {v.total.toLocaleString('fr-FR')} votes · {v.closed || ends <= 0 ? 'vote terminé' : days <= 1 ? 'se termine aujourd’hui' : `se termine dans ${days} jours`}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Spoiler verrouillé */

export function SpoilerLock({ post, children }: { post: PostView; children: ReactNode }) {
  const sp = post.spoiler;
  const [open, setOpen] = useState(!sp?.hidden);
  const [hold, setHold] = useState(0);
  const raf = useRef<number | null>(null);
  if (!sp || open) return <>{children}</>;
  const DURATION = 1200;
  const start = () => {
    const t0 = performance.now();
    buzz(8);
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / DURATION);
      setHold(p);
      if (p >= 1) { buzz([10, 40, 20]); setOpen(true); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => { if (raf.current) cancelAnimationFrame(raf.current); setHold(0); };
  const C = 2 * Math.PI * 30;
  const cover = post.media[0]?.url ?? post.versus?.left.mediaUrl;
  return (
    <div className="relative h-[330px] overflow-hidden rounded-[22px] bg-night select-none">
      {cover && <Img src={cover} className="absolute inset-0 h-full w-full scale-125 blur-[20px] saturate-[1.2]" />}
      <div className="absolute inset-0 bg-[rgba(17,19,60,.35)]" />
      <Kami mood="agace" size={150} className="absolute top-7 left-1/2 -translate-x-1/2" alt="Kami-sama bloque le spoiler" />
      <div className="absolute inset-x-0 top-[176px] px-4 text-center text-white">
        <p className="font-display text-[17px] font-semibold">Pas si vite !</p>
        <p className="mt-1 text-[13px] opacity-90">
          Spoiler de l’épisode {sp.episode}{sp.animeTitle ? ` de ${sp.animeTitle}` : ''}{sp.seen != null ? ` · tu en es au ${sp.seen}` : ''}
        </p>
      </div>
      <button
        type="button"
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpen(true)}
        aria-label="Maintiens pour révéler le spoiler"
        className="absolute bottom-5 left-1/2 flex -translate-x-1/2 touch-none flex-col items-center gap-1.5"
      >
        <span className="relative flex size-16 items-center justify-center text-white">
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden className="absolute inset-0">
            <circle cx="32" cy="32" r="30" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)" strokeWidth="3" />
            <circle cx="32" cy="32" r="30" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${C * hold} ${C}`} transform="rotate(-90 32 32)" />
          </svg>
          <Icon name="hand-pointing" size={26} weight="fill" />
        </span>
        <span className="text-[12px] font-bold text-white">Maintiens pour révéler</span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Réactions */

const rStyle: Record<ReactionKind, string> = {
  sugoi: 'bg-[#8443FF] text-white',
  kawaii: 'bg-[#D6D0F9] text-[#6A2EE6]',
  nani: 'bg-[#11133C] text-white',
  bof: 'bg-white text-[#11133C]',
};

export function ReactionDot({ kind, size = 20 }: { kind: ReactionKind; size?: number }) {
  return (
    <span className={cx('inline-flex flex-none items-center justify-center rounded-full border-2 border-surface', rStyle[kind])} style={{ width: size, height: size }}>
      <Icon name={reactionMeta[kind].icon} size={Math.round(size * 0.55)} weight="fill" />
    </span>
  );
}

export function ReactionSummary({ post, href }: { post: PostView; href?: string }) {
  const kinds = reactionKinds.filter((k) => post.reactions[k] > 0).sort((a, b) => post.reactions[b] - post.reactions[a]).slice(0, 3);
  const total = reactionKinds.reduce((n, k) => n + post.reactions[k], 0);
  if (!total && !post.commentCount) return null;
  const mine = post.myReactions.length > 0;
  const names = post.reactedBy.slice(0, 2);
  const others = total - names.length - (mine ? 1 : 0);
  const who = [mine ? 'Toi' : null, ...names].filter(Boolean).join(', ');
  return (
    <div className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
      {kinds.length > 0 && <span className="inline-flex">{kinds.map((k, i) => <span key={k} style={{ marginLeft: i ? -6 : 0 }}><ReactionDot kind={k} /></span>)}</span>}
      <span className="min-w-0 flex-1 truncate">{total > 0 && (who ? `${who}${others > 0 ? ` et ${compact(others)} autres` : ''}` : compact(total))}</span>
      {post.commentCount > 0 && <Link href={href ?? `/publication/${post.id}`}>{compact(post.commentCount)} commentaire{post.commentCount > 1 ? 's' : ''}</Link>}
    </div>
  );
}

/** Impact frame : lignes de vitesse et onomatopée tamponnée au centre de l'écran. */
export function ImpactFrame({ kind, onDone }: { kind: ReactionKind; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 950);
    return () => clearTimeout(t);
  }, [onDone]);
  const m = reactionMeta[kind];
  const lines = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180;
    const r1 = 70 + (i % 3) * 14;
    return { x1: 200 + r1 * Math.cos(a), y1: 200 + r1 * Math.sin(a), x2: 200 + 300 * Math.cos(a), y2: 200 + 300 * Math.sin(a), w: i % 2 ? 2.5 : 5, o: i % 2 ? 0.18 : 0.3 };
  });
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center" aria-live="polite">
      <svg viewBox="0 0 400 400" className="absolute size-[min(140vw,900px)] text-ink" style={{ animation: 'burst .95s ease-out both' }} aria-hidden>
        {lines.map((l, i) => <line key={i} {...l} stroke="currentColor" strokeWidth={l.w} strokeLinecap="round" opacity={l.o} />)}
      </svg>
      <div className="absolute top-1/2 left-1/2 flex flex-col items-center" style={{ animation: 'stamp .95s cubic-bezier(.2,.9,.3,1.2) both' }}>
        <span className="font-jp -mb-1.5 text-[22px] font-bold tracking-[.2em] text-ink">{m.jp}</span>
        <span className="font-display text-[58px] font-bold whitespace-nowrap text-white italic" style={{ WebkitTextStroke: '3px #11133C', paintOrder: 'stroke fill', textShadow: '6px 6px 0 #8443FF' }}>{m.shout}</span>
      </div>
      <span className="sr-only">{m.label}</span>
    </div>
  );
}

/** Un seul bouton Sugoi. Appui long (ou clic droit) : le picker Sugoi, Kawaii, Nani, Bof. */
export function ReactButton({ post, onImpact }: { post: PostView; onImpact: (k: ReactionKind) => void }) {
  const react = useReact();
  const [picker, setPicker] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const long = useRef(false);
  const current = post.myReactions[0];
  const choose = (k: ReactionKind) => {
    setPicker(false);
    const adding = !post.myReactions.includes(k);
    react.mutate({ id: post.id, kind: k });
    if (adding) { buzz(k === 'bof' ? 10 : [14, 30, 24]); if (k !== 'bof') onImpact(k); }
  };
  const down = () => {
    long.current = false;
    timer.current = setTimeout(() => { long.current = true; buzz(10); setPicker(true); }, 420);
  };
  const up = () => { if (timer.current) clearTimeout(timer.current); };
  const click = () => {
    if (long.current) return;
    choose(current ?? 'sugoi');
  };
  const m = reactionMeta[current ?? 'sugoi'];
  return (
    <div className="relative flex-1">
      {picker && (
        <>
          <button type="button" aria-label="Fermer" className="fixed inset-0 z-20 cursor-default" onClick={() => setPicker(false)} />
          <div role="menu" aria-label="Choisir une réaction" className="animate-pop absolute bottom-[52px] left-0 z-30 flex gap-1.5 rounded-pill border border-line bg-surface p-1.5 shadow-[0_18px_40px_rgba(17,19,60,.18)]">
            {reactionKinds.map((k, i) => (
              <button
                key={k}
                type="button"
                role="menuitem"
                onClick={() => choose(k)}
                className="group flex flex-col items-center gap-1 transition-transform hover:-translate-y-1.5 hover:scale-110"
                style={{ animation: `pop .4s cubic-bezier(.3,1.4,.5,1) ${i * 0.04}s both` }}
              >
                <span className={cx('flex size-12 items-center justify-center rounded-full shadow-[0_6px_14px_rgba(17,19,60,.15)]', rStyle[k], post.myReactions.includes(k) && 'ring-2 ring-primary ring-offset-2 ring-offset-surface')}>
                  <Icon name={reactionMeta[k].icon} size={24} weight="fill" />
                </span>
                <span className="text-[11px] font-bold">{reactionMeta[k].label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <button
        type="button"
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={up}
        onContextMenu={(e) => { e.preventDefault(); setPicker(true); }}
        onClick={click}
        aria-haspopup="menu"
        aria-label={current ? `${m.label} (appui long pour changer)` : 'Sugoi (appui long pour plus de réactions)'}
        className={cx('flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-md text-[14px] font-semibold select-none hover:bg-primary-soft/60', current ? 'text-primary' : 'text-ink')}
      >
        <Icon name={m.icon} size={22} weight={current ? 'fill' : 'regular'} />
        {m.label}
      </button>
    </div>
  );
}

function ShareButton({ post }: { post: PostView }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = `${location.origin}/publication/${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${post.author.displayName} sur Tomodachi`, text: post.text.slice(0, 120), url });
      else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1600); }
    } catch {}
  };
  return (
    <button type="button" onClick={share} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md text-[14px] font-semibold hover:bg-primary-soft/60">
      <Icon name={done ? 'check' : 'share-network'} size={22} />
      {done ? 'Lien copié' : 'Partager'}
    </button>
  );
}

/* ------------------------------------------------------------------ Carte de publication */

export function PostCard({ post, detail = false }: { post: PostView; detail?: boolean }) {
  const [impact, setImpact] = useState<ReactionKind | null>(null);
  const router = useRouter();
  const href = `/publication/${post.id}`;
  const meta = `${classLabel[post.author.playerClass]} · niv ${post.author.level} · ${timeAgo(post.createdAt)}${post.guild ? ` · ${post.guild.name}` : ''}`;
  const isVersus = !!post.versus;
  return (
    <article className="glass relative flex flex-col gap-3 rounded-xl p-4 pb-2" style={impact ? { animation: 'jolt .35s ease both' } : undefined}>
      <AuthorLine user={post.author} meta={meta} right={<Link href={`/signaler?post=${post.id}`} aria-label="Options" className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-primary-soft"><Icon name="dots-three" size={22} /></Link>} />
      {isVersus ? (
        <Link href={href} className={cx('font-display font-semibold', detail ? 'text-[20px] leading-tight' : 'text-[16px]')}>{post.text.replace(/\s*#\S+/g, '') || 'Qui gagne ?'}</Link>
      ) : detail ? (
        <RichText text={post.text} />
      ) : (
        <div role="link" tabIndex={0} onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) router.push(href); }} onKeyDown={(e) => e.key === 'Enter' && router.push(href)} className="cursor-pointer">
          <RichText text={post.text} className={cx(!detail && 'line-clamp-6')} />
        </div>
      )}
      <SpoilerLock post={post}>
        {isVersus ? (
          <>
            <Versus post={post} height={detail ? 250 : 170} />
            <VoteBar post={post} />
          </>
        ) : (
          <Media post={post} />
        )}
      </SpoilerLock>
      {post.animes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {post.animes.map((a) => (
            <Link key={a.id} href={`/anime/${a.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-primary-soft px-3 text-[12.5px] font-bold text-primary-strong">
              <Icon name="television" size={14} />
              {a.title}
            </Link>
          ))}
        </div>
      )}
      <ReactionSummary post={post} href={href} />
      <div className="-mx-1 flex border-t border-line pt-1">
        <ReactButton post={post} onImpact={setImpact} />
        <Link href={href} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md text-[14px] font-semibold hover:bg-primary-soft/60">
          <Icon name="chat-circle" size={22} />
          Commenter
        </Link>
        <ShareButton post={post} />
      </div>
      {impact && <ImpactFrame kind={impact} onDone={() => setImpact(null)} />}
    </article>
  );
}
