'use client';
import Link from 'next/link';
import { useGuildRanking, useMe } from '@tomodachi/client';
import { Icon } from '@/components/icon';
import { Button, Card, JpMark, Kami, TopBar } from '@/components/ui';

export default function GuildsPage() {
  const ranking = useGuildRanking();
  const me = useMe();
  const canFound = (me.data?.level ?? 0) >= 10;
  return (
    <>
      <JpMark text="ギルド" />
      <TopBar title="Guilds" back="/guild" />
      <div className="flex flex-col gap-4 px-4 pt-3">
        <Card className="relative flex items-center gap-4 overflow-hidden p-5">
          <div className="flex-1">
            <p className="font-display text-heading">Fonde ta guild</p>
            <p className="mt-1 text-body-sm text-ink-muted">{canFound ? 'Dès le niveau 10, pour 500 pièces. Tu en as ' + (me.data?.coins ?? 0) + '.' : 'Atteins le niveau 10 et réunis 500 pièces.'}</p>
            <Button size="sm" className="mt-3" icon="plus" disabled={!canFound || (me.data?.coins ?? 0) < 500}>Fonder</Button>
          </div>
          <Kami mood={canFound ? 'joie' : 'question'} size={96} />
        </Card>
        <p className="px-1 text-overline tracking-[.08em] text-ink-muted uppercase">Classement de la saison</p>
        <ul className="flex flex-col gap-2">
          {(ranking.data ?? []).map((g) => (
            <li key={g.id}>
              <Link href={`/guild?slug=${g.slug}`} className="glass flex items-center gap-3 rounded-xl p-3">
                <span className="font-display w-7 text-center text-[18px] font-bold text-primary">{g.rank}</span>
                <span className="flex size-12 items-center justify-center rounded-[16px] text-white" style={{ background: g.emblemColor }}><Icon name="shield" size={24} weight="fill" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{g.name}</span><span className="block text-caption text-ink-muted">{g.memberCount} membres</span></span>
                <span className="font-display text-[14px] font-semibold">{g.seasonPoints.toLocaleString('fr-FR')}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
