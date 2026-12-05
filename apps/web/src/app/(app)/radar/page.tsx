'use client';
import Link from 'next/link';
import { useState } from 'react';
import { classLabel, useMe, useRadar } from '@tomodachi/client';
import type { RadarEntry } from '@tomodachi/types';
import { Avatar, Button, Card, cx, JpMark, Kami, TopBar } from '@/components/ui';

/** Radar nakama : plus l'affinité est forte, plus le nakama est proche du centre. */
export default function RadarPage() {
  const radar = useRadar();
  const me = useMe();
  const [sel, setSel] = useState<RadarEntry | null>(null);
  const list = radar.data ?? [];
  const S = 340;
  return (
    <>
      <JpMark text="なかま" />
      <TopBar title="Radar nakama" back="/explorer" />
      <p className="px-6 pt-1 text-center text-body-sm text-ink-muted">Les otakus qui partagent tes animes. Plus ils sont proches du centre, plus vos goûts se ressemblent.</p>
      <div className="relative mx-auto mt-5" style={{ width: S, height: S }}>
        {[1, 0.72, 0.44].map((k) => (
          <span key={k} className="absolute rounded-full border border-primary/25 bg-primary/[.04]" style={{ inset: (S * (1 - k)) / 2 }} />
        ))}
        <span aria-hidden className="absolute inset-0 rounded-full" style={{ background: 'conic-gradient(from 0deg, rgba(132,67,255,.28), transparent 22%)', animation: 'spin 4s linear infinite' }} />
        <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"><Avatar src={me.data?.avatarUrl} size={60} ring /></span>
        {list.map((e, i) => {
          const r = 72 + Math.min(1, (100 - e.affinity) / 55) * (S / 2 - 34 - 72);
          const a = (i / list.length) * Math.PI * 2 - Math.PI / 2;
          const x = S / 2 + Math.min(S / 2 - 26, r) * Math.cos(a);
          const y = S / 2 + Math.min(S / 2 - 26, r) * Math.sin(a);
          return (
            <button
              key={e.user.id}
              type="button"
              onClick={() => setSel(e)}
              aria-label={`${e.user.displayName}, ${e.affinity} % d’affinité`}
              className={cx('animate-pop absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-110', sel?.user.id === e.user.id && 'scale-110')}
              style={{ left: x, top: y, animationDelay: `${i * 0.08}s` }}
            >
              <Avatar src={e.user.avatarUrl} size={e.affinity > 80 ? 52 : 44} ring={sel?.user.id === e.user.id} online={e.user.online} />
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-pill bg-primary px-1.5 text-[10.5px] font-bold text-white">{e.affinity}%</span>
            </button>
          );
        })}
      </div>
      <div className="px-4 pt-6">
        {sel ? (
          <Card className="animate-enter flex items-center gap-3 p-4">
            <Avatar src={sel.user.avatarUrl} size={56} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{sel.user.displayName}</p>
              <p className="text-caption text-ink-muted">{classLabel[sel.user.playerClass]} · {sel.common} animes en commun{sel.topAnime ? ` · fan de ${sel.topAnime}` : ''}</p>
            </div>
            <Button href={`/membre/${sel.user.username}`} size="sm">Voir</Button>
          </Card>
        ) : (
          <div className="flex items-center gap-3 rounded-xl bg-primary-soft p-4">
            <Kami mood="clin" size={60} animated={false} className="-my-2" />
            <p className="flex-1 text-body-sm font-semibold text-primary-strong">Touche un nakama sur le radar pour voir ce que vous avez en commun.</p>
          </div>
        )}
        <ul className="mt-4 flex flex-col gap-2">
          {list.map((e) => (
            <li key={e.user.id}>
              <Link href={`/membre/${e.user.username}`} className="glass flex items-center gap-3 rounded-xl p-3">
                <Avatar src={e.user.avatarUrl} size={44} online={e.user.online} />
                <span className="min-w-0 flex-1"><span className="block font-bold">{e.user.displayName}</span><span className="block truncate text-caption text-ink-muted">{e.topAnime}</span></span>
                <span className="font-display text-[16px] font-semibold text-primary">{e.affinity} %</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
