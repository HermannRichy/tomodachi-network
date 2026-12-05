'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { classLabel, compact, useApi, useRadar, useSuggestions, useTrendingAnimes, useTrends } from '@tomodachi/client';
import type { UserCard } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { Avatar, Badge3D, Button, Card, Img, JpMark, Overline, PageTitle, SectionTitle } from '@/components/ui';

function Search() {
  const params = useSearchParams();
  const api = useApi();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [users, setUsers] = useState<UserCard[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => api.searchUsers(q.trim()).then(setUsers).catch(() => setUsers([])), 250);
    return () => clearTimeout(t);
  }, [q, api]);
  const animes = useTrendingAnimes();
  const shown = q.trim().length >= 2;
  return (
    <>
      <div className="px-5 pt-4">
        <label className="glass flex h-[52px] items-center gap-3 rounded-pill px-4">
          <Icon name="magnifying-glass" size={20} className="text-ink-muted" />
          <span className="sr-only">Rechercher</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nakama, animes, #tendances…" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-ink-muted" />
          {q && <button type="button" aria-label="Effacer" onClick={() => setQ('')}><Icon name="x" size={18} /></button>}
        </label>
      </div>
      {shown && (
        <div className="flex flex-col gap-2 px-4 pt-4">
          <Overline className="px-1">Nakama</Overline>
          {users.length === 0 ? <p className="px-1 text-body-sm text-ink-muted">Aucun nakama trouvé pour « {q} ».</p> : users.map((u) => (
            <Link key={u.id} href={`/membre/${u.username}`} className="glass flex items-center gap-3 rounded-lg p-3">
              <Avatar src={u.avatarUrl} size={44} online={u.online} />
              <span className="min-w-0 flex-1"><span className="block font-bold">{u.displayName}</span><span className="block text-caption text-ink-muted">@{u.username} · {classLabel[u.playerClass]} niv {u.level}</span></span>
            </Link>
          ))}
          <Overline className="px-1 pt-2">Animes</Overline>
          {(animes.data ?? []).filter((a) => a.title.toLowerCase().includes(q.toLowerCase())).map((a) => (
            <Link key={a.id} href={`/anime/${a.id}`} className="glass flex items-center gap-3 rounded-lg p-2.5">
              <Img src={a.coverUrl} className="h-14 w-11 rounded-md" />
              <span className="min-w-0 flex-1"><span className="block font-bold">{a.title}</span><span className="block text-caption text-ink-muted">{a.genres.join(' · ')}</span></span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function ExplorerPage() {
  const animes = useTrendingAnimes();
  const trends = useTrends();
  const suggestions = useSuggestions();
  const radar = useRadar();
  return (
    <>
      <JpMark text="探索" />
      <PageTitle right={<IconButton href="/radar" />}>Explorer</PageTitle>
      <Suspense>
        <Search />
      </Suspense>
      <div className="flex flex-col gap-6 pt-5">
        <section className="flex flex-col gap-3">
          <SectionTitle className="px-5">Animes du moment</SectionTitle>
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-5 pb-1">
            {(animes.data ?? []).map((a, i) => (
              <Link key={a.id} href={`/anime/${a.id}`} className="group relative h-[210px] w-[148px] flex-none snap-start overflow-hidden rounded-xl">
                <Img src={a.coverUrl} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(17,19,60,.85))]" />
                <span className="font-display absolute top-2.5 left-3 text-[28px] font-bold text-white/90 italic">{i + 1}</span>
                <span className="absolute inset-x-3 bottom-3 text-white">
                  <span className="block text-[14px] leading-tight font-bold">{a.title}</span>
                  <span className="mt-0.5 block text-[11.5px] font-semibold opacity-85">{a.genres[0]}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <Link href="/radar" className="relative mx-4 flex items-center gap-4 overflow-hidden rounded-xl bg-night p-4 text-white">
          <span aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full border border-white/10" />
          <span aria-hidden className="absolute -top-2 -right-2 size-24 rounded-full border border-white/15" />
          <span className="relative flex size-14 items-center justify-center rounded-full bg-primary"><Icon name="crosshair" size={28} weight="bold" /></span>
          <span className="relative flex-1">
            <span className="font-display block text-[16px] font-semibold">Radar nakama</span>
            <span className="block text-body-sm text-[#D6D0F9]">{radar.data ? `${radar.data.length} otakus qui ont tes goûts` : 'Trouve les otakus qui ont tes goûts'}</span>
          </span>
          <Icon name="caret-right" size={20} />
        </Link>

        <section className="flex flex-col gap-2 px-4">
          <SectionTitle className="px-1">Tendances</SectionTitle>
          <Card className="divide-y divide-line overflow-hidden">
            {(trends.data ?? []).map((t) => (
              <Link key={t.tag} href={`/explorer?q=${t.tag}`} className="flex items-center gap-3 px-4 py-3 hover:bg-primary-soft/50">
                <span className="font-display w-6 text-[15px] text-primary">{t.rank}</span>
                <span className="flex-1"><span className="block font-bold">#{t.display}</span><span className="block text-caption text-ink-muted">{compact(t.count)} publications</span></span>
                <Icon name="caret-right" size={18} className="text-ink-muted" />
              </Link>
            ))}
          </Card>
        </section>

        <section className="flex flex-col gap-2 px-4">
          <SectionTitle className="px-1">Nakama à découvrir</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            {(suggestions.data ?? []).map((u) => (
              <Card key={u.id} className="flex flex-col items-center gap-2 p-4 text-center">
                <Avatar src={u.avatarUrl} size={64} online={u.online} />
                <span className="font-bold">{u.displayName}</span>
                <span className="-mt-1.5 text-caption text-ink-muted">{classLabel[u.playerClass]} · {u.commonAnimes ?? 0} animes en commun</span>
                <Button href={`/membre/${u.username}`} size="sm" variant="soft" block>Voir</Button>
              </Card>
            ))}
          </div>
        </section>

        <div className="flex items-center gap-3 px-5 text-body-sm text-ink-muted">
          <Badge3D icon="torii" size={44} />
          <Link href="/badges" className="flex-1 font-bold text-primary-strong">Voir mes badges sculptés</Link>
        </div>
      </div>
    </>
  );
}

function IconButton({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="Radar nakama" className="glass flex size-11 items-center justify-center rounded-full"><Icon name="crosshair" size={22} /></Link>
  );
}
