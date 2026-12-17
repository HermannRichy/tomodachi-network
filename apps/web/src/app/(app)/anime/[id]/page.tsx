'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { compact, timecode, useAddMoment, useAnime, useApi, useHeat } from '@tomodachi/client';
import { useQueryClient } from '@tanstack/react-query';
import { Lens } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Button, Card, cx, Empty, Img, JpMark, Pill, Progress, SectionTitle, Skeleton } from '@/components/ui';
import { buzz } from '@/lib/haptics';

/** Carte de chaleur d'un épisode : les réactions horodatées des nakama, minute par minute. */
function Heatmap({ animeId, episode }: { animeId: string; episode: number }) {
  const heat = useHeat(animeId, episode);
  const add = useAddMoment(animeId, episode);
  const [pos, setPos] = useState(0.58);
  const [sent, setSent] = useState(false);
  const h = heat.data;
  if (!h) return <Skeleton className="h-40 rounded-xl" />;
  const max = Math.max(1, ...h.buckets);
  const at = Math.round(pos * h.duration);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <span className="flex-1 font-bold">Épisode {episode} · moments forts</span>
        <span className="text-caption text-ink-muted">{compact(h.total)} réactions</span>
      </div>
      <div
        className="relative flex h-[72px] cursor-pointer items-end gap-[3px]"
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); setSent(false); }}
        role="slider"
        aria-label="Moment de l’épisode"
        aria-valuemin={0}
        aria-valuemax={h.duration}
        aria-valuenow={at}
        aria-valuetext={timecode(at)}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') setPos((p) => Math.min(1, p + 1 / 48)); if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 1 / 48)); }}
      >
        {h.buckets.map((v, i) => {
          const peak = v === max;
          return <span key={i} className={cx('flex-1 rounded-[3px] transition-[height] duration-500', peak ? 'bg-primary' : v / max > 0.6 ? 'bg-primary/55' : 'bg-lilac')} style={{ height: `${10 + (v / max) * 90}%` }} />;
        })}
        <span className="pointer-events-none absolute -top-1 bottom-0 w-0.5 rounded bg-ink" style={{ left: `${pos * 100}%` }}>
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-background">{timecode(at)}</span>
        </span>
      </div>
      <div className="flex justify-between text-[11.5px] font-semibold text-ink-muted">
        <span>0:00</span>
        {h.peakAt != null && <span className="font-bold text-primary-strong">Pic Sugoi à {timecode(h.peakAt)}</span>}
        <span>{timecode(h.duration)}</span>
      </div>
      <Button
        variant={sent ? 'soft' : 'primary'}
        icon={sent ? 'check' : 'sparkle'}
        iconWeight="fill"
        onClick={() => { buzz([14, 30, 24]); add.mutate(at); setSent(true); }}
      >
        {sent ? `Sugoi posé à ${timecode(at)}` : `Réagir Sugoi à ${timecode(at)}`}
      </Button>
    </Card>
  );
}

export default function AnimePage({ params }: PageProps<'/anime/[id]'>) {
  const { id } = use(params);
  const anime = useAnime(id);
  const api = useApi();
  const qc = useQueryClient();
  const a = anime.data;
  if (anime.isPending) return <div className="p-5"><Skeleton className="h-80 rounded-xl" /></div>;
  if (!a) return <Empty mood="question" title="Anime introuvable" />;
  const w = a.me?.watchlist;
  const ep = Math.max(1, w?.episode ?? 1);
  const later = async () => { buzz(10); await api.updateEntry(a.id, { status: 'planned' }); void qc.invalidateQueries({ queryKey: ['anime', id] }); void qc.invalidateQueries({ queryKey: ['watchlist'] }); };
  const next = async () => { buzz(12); await api.nextEpisode(a.id); void qc.invalidateQueries({ queryKey: ['anime', id] }); void qc.invalidateQueries({ queryKey: ['watchlist'] }); };
  return (
    <>
      <JpMark text="アニメ" top={300} />
      <div className="relative h-[300px] overflow-hidden rounded-b-[36px]">
        <Img src={a.bannerUrl ?? a.coverUrl} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,19,60,.1),rgba(17,19,60,.8))]" />
        <div className="absolute inset-x-5 top-[max(env(safe-area-inset-top),20px)] flex justify-between lg:top-6">
          <Lens icon="arrow-left" label="Retour" onClick={() => history.back()} />
          <Lens icon={a.me?.favorite ? 'heart' : 'bookmark'} label="Favori" />
        </div>
        <div className="absolute inset-x-5 bottom-5 text-white">
          <div className="flex flex-wrap gap-1.5">{a.genres.map((g) => <span key={g} className="glass-light rounded-pill px-2.5 py-0.5 text-[11.5px] font-bold">{g}</span>)}</div>
          <h1 className="font-display mt-2 text-[26px] leading-tight font-semibold">{a.title}</h1>
          <p className="mt-1 text-body-sm opacity-85">{a.year} · {a.episodes ?? '?'} épisodes{a.averageScore ? ` · ${a.averageScore} %` : ''}</p>
        </div>
      </div>
      <div className="flex flex-col gap-5 px-4 pt-5">
        <Card className="flex items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-overline tracking-[.08em] text-ink-muted uppercase">Ma progression</p>
            <p className="font-display mt-1 text-[18px] font-semibold">{w ? `Épisode ${w.episode}${a.episodes ? ` / ${a.episodes}` : ''}` : 'Pas encore commencé'}</p>
            {w && a.episodes && <Progress value={w.episode / a.episodes} className="mt-2" />}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Button icon="plus" onClick={next}>{w ? 'Épisode vu' : 'Commencer'}</Button>
            {w ? (
              <Link href="/grimoire" className="text-caption font-bold text-primary-strong">Dans mon grimoire</Link>
            ) : (
              <button type="button" onClick={later} className="text-caption font-bold text-primary-strong">Plus tard : « À voir »</button>
            )}
          </div>
        </Card>
        {a.description && <p className="px-1 text-body">{a.description}</p>}
        <div className="flex gap-2 px-1">
          <Pill>{compact(a.stats.fans)} fans</Pill>
          <Pill>{compact(a.stats.watching)} le regardent</Pill>
          {a.nextEpisodeAt && <Pill tone="night"><Icon name="clock" size={12} />Prochain ép. {new Date(a.nextEpisodeAt).toLocaleDateString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</Pill>}
        </div>
        <section className="flex flex-col gap-2">
          <SectionTitle>Réactions horodatées</SectionTitle>
          <p className="px-1 text-body-sm text-ink-muted">Pose un Sugoi au moment exact où une scène t’a marqué. La courbe montre les moments forts de l’épisode.</p>
          <Heatmap animeId={a.id} episode={ep} />
        </section>
        <Button href={`/publier?anime=${a.id}`} variant="night" icon="pencil-simple" iconWeight="regular" block>Publier sur cet anime</Button>
      </div>
    </>
  );
}
