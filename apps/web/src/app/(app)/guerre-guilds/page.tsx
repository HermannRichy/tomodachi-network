'use client';
import { useGuildRanking, useSeason } from '@tomodachi/client';
import { Icon } from '@/components/icon';
import { cx, JpMark, Kami, TopBar } from '@/components/ui';

export default function GuildWarPage() {
  const ranking = useGuildRanking();
  const season = useSeason();
  const top = ranking.data ?? [];
  const podium = [top[1], top[0], top[2]];
  const h = [130, 170, 104];
  return (
    <>
      <JpMark text="戦争" />
      <TopBar title="Guerre des guilds" sub={season.data ? `${season.data.name} · J-${season.data.daysLeft}` : undefined} back="/guild" />
      <div className="flex items-end justify-center gap-3 px-5 pt-10">
        {podium.map((g, i) => g && (
          <div key={g.id} className="flex w-[30%] flex-col items-center gap-2">
            {i === 1 && <Kami mood="joie" size={70} className="-mb-2" />}
            <span className="flex size-14 items-center justify-center rounded-[18px] text-white shadow-lg" style={{ background: g.emblemColor }}><Icon name="shield" size={28} weight="fill" /></span>
            <p className="text-center text-[13px] leading-tight font-bold">{g.name}</p>
            <div className={cx('flex w-full flex-col items-center justify-start rounded-t-[22px] pt-3', i === 1 ? 'slime text-white' : 'glass')} style={{ height: h[i] }}>
              <span className="font-display text-[30px] font-bold italic">{g.rank}</span>
              <span className="text-[12px] font-bold opacity-80">{g.seasonPoints.toLocaleString('fr-FR')} pts</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mx-4 rounded-b-xl bg-surface/70 p-4 text-center text-body-sm text-ink-muted">
        La guild en tête à la fin de l’arc gagne <b className="text-ink">{season.data?.finalReward ?? 'une récompense légendaire'}</b> pour chacun de ses membres.
      </div>
    </>
  );
}
