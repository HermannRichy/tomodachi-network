'use client';
import { useState } from 'react';
import { useBadges } from '@tomodachi/client';
import type { BadgeView } from '@tomodachi/types';
import { Badge3D, Button, Card, cx, JpMark, TopBar } from '@/components/ui';

export default function BadgesPage() {
  const badges = useBadges();
  const [sel, setSel] = useState<BadgeView | null>(null);
  const list = badges.data ?? [];
  const earned = list.filter((b) => b.earnedAt).length;
  return (
    <>
      <JpMark text="バッジ" />
      <TopBar title="Badges" sub={`${earned} sur ${list.length} sculptés`} back="/profil" />
      <div className="relative mx-4 mt-3 flex items-center gap-4 overflow-hidden rounded-xl bg-night p-5 text-white">
        <div className="flex-1">
          <p className="font-display text-[20px] font-semibold">Ta vitrine</p>
          <p className="mt-1 text-body-sm text-[#D6D0F9]">Chaque badge est sculpté en 3D. Les trois premiers brillent sur ta carte de joueur.</p>
        </div>
        <div className="flex -space-x-4">{list.filter((b) => b.earnedAt).slice(0, 3).map((b) => <Badge3D key={b.slug} icon={b.icon} size={64} className="drop-shadow-xl" />)}</div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pt-5">
        {list.map((b, i) => (
          <button key={b.slug} type="button" onClick={() => setSel(b)} className={cx('glass animate-enter flex flex-col items-center gap-1.5 rounded-xl p-3 text-center transition-transform hover:-translate-y-1')} style={{ animationDelay: `${i * 0.04}s` }}>
            <Badge3D icon={b.icon} size={72} locked={!b.earnedAt} />
            <span className={cx('text-[12.5px] leading-tight font-bold', !b.earnedAt && 'text-ink-muted')}>{b.name}</span>
          </button>
        ))}
      </div>
      {sel && (
        <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 sm:items-center" onClick={() => setSel(null)}>
          <Card className="animate-enter flex w-full max-w-sm flex-col items-center gap-2 p-6 text-center" >
            <Badge3D icon={sel.icon} size={150} locked={!sel.earnedAt} className="animate-bob" />
            <p className="font-display text-title">{sel.name}</p>
            <p className="text-body-sm text-ink-muted">{sel.description}</p>
            <p className="text-caption font-bold text-primary-strong">{sel.earnedAt ? `Obtenu le ${new Date(sel.earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Pas encore obtenu'}</p>
            <Button block className="mt-2" onClick={() => setSel(null)}>Fermer</Button>
          </Card>
        </div>
      )}
    </>
  );
}
