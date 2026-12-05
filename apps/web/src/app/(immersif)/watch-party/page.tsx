'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useApi, useTrendingAnimes, useWatchParties } from '@tomodachi/client';
import { Icon } from '@/components/icon';
import { Tabs } from '@/components/tabs';
import { Avatar, Blobs, Button, Card, Chip, Img, JpMark, Pill, TopBar } from '@/components/ui';

export default function WatchPartiesPage() {
  const parties = useWatchParties();
  const animes = useTrendingAnimes();
  const api = useApi();
  const router = useRouter();
  const [tab, setTab] = useState<'live' | 'lancer'>('live');
  const [anime, setAnime] = useState<string | null>(null);
  const [episode, setEpisode] = useState(1);
  const [guildOnly, setGuildOnly] = useState(true);
  const create = async () => {
    const p = await api.createParty({ animeId: anime!, episode, startsAt: new Date(Date.now() + 60_000).toISOString(), guild: guildOnly });
    router.push(`/watch-party/${p.id}`);
  };
  return (
    <>
      <Blobs />
      <JpMark text="上映会" />
      <TopBar title="Watch parties" back="/feed" />
      <div className="px-5 pt-2"><Tabs items={[{ id: 'live', label: 'En cours' }, { id: 'lancer', label: 'Lancer' }]} value={tab} onChange={setTab} /></div>
      {tab === 'live' ? (
        <ul className="flex flex-col gap-3 px-4 pt-4">
          {(parties.data ?? []).map((p) => (
            <li key={p.id}>
              <Link href={`/watch-party/${p.id}`} className="relative flex h-40 flex-col justify-end overflow-hidden rounded-xl p-4 text-white">
                <Img src={p.anime.bannerUrl ?? p.anime.coverUrl} className="absolute inset-0 h-full w-full" />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,19,60,.1),rgba(17,19,60,.85))]" />
                <span className="relative flex items-center gap-2">{p.status === 'live' ? <Pill tone="live">LIVE</Pill> : <Pill>Bientôt</Pill>}<span className="text-caption font-bold">{p.members} nakama</span></span>
                <span className="font-display relative mt-1.5 text-[17px] font-semibold">{p.title}</span>
                <span className="relative mt-1 flex items-center gap-2 text-caption"><Avatar src={p.host.avatarUrl} size={22} />Animée par {p.host.displayName}{p.guild ? ` · ${p.guild.name}` : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-4">
          <Card className="flex items-start gap-3 p-4">
            <Icon name="timer" size={24} className="mt-0.5 text-primary" />
            <p className="flex-1 text-body-sm text-ink-muted">Chacun lance l’épisode sur sa plateforme. Tomodachi synchronise un minuteur commun : les réactions et le danmaku tombent au même moment pour tout le monde.</p>
          </Card>
          <p className="px-1 text-label">Anime</p>
          <div className="flex flex-wrap gap-2">{(animes.data ?? []).map((a) => <Chip key={a.id} icon="television" active={anime === a.id} onClick={() => setAnime(a.id)}>{a.title}</Chip>)}</div>
          <div className="flex items-center gap-3 px-1">
            <span className="flex-1 text-label">Épisode</span>
            <button type="button" aria-label="Épisode précédent" onClick={() => setEpisode(Math.max(1, episode - 1))} className="glass flex size-11 items-center justify-center rounded-full">−</button>
            <span className="font-display w-10 text-center text-[20px] font-semibold">{episode}</span>
            <button type="button" aria-label="Épisode suivant" onClick={() => setEpisode(episode + 1)} className="glass flex size-11 items-center justify-center rounded-full">+</button>
          </div>
          <div className="flex gap-2"><Chip icon="shield" active={guildOnly} onClick={() => setGuildOnly(true)}>Ma guild</Chip><Chip icon="planet" active={!guildOnly} onClick={() => setGuildOnly(false)}>Tout le monde</Chip></div>
          <Button size="lg" icon="play" iconWeight="fill" disabled={!anime} onClick={create}>Lancer dans 1 minute</Button>
        </div>
      )}
    </>
  );
}
