'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFeed, useMe, useOmikuji, useWatchParties, type FeedFilter } from '@tomodachi/client';
import { KamiPeek, PullToRefresh } from '@/components/glass';
import { Icon } from '@/components/icon';
import { PostCard } from '@/components/post';
import { Tabs } from '@/components/tabs';
import { Avatar, Empty, FeedSkeleton, IconButton, JpMark, Kami, PageTitle } from '@/components/ui';

export default function FeedPage() {
  const [filter, setFilter] = useState<FeedFilter>('pour-toi');
  const me = useMe();
  const feed = useFeed(filter);
  const parties = useWatchParties();
  const omikuji = useOmikuji();
  const posts = feed.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <>
      <JpMark text="フィード" />
      <PullToRefresh onRefresh={() => feed.refetch()}>
        <PageTitle
          left={<Link href="/profil" aria-label="Mon profil" className="flex lg:hidden"><Avatar src={me.data?.avatarUrl} size={40} ring /></Link>}
          right={
            <>
              <IconButton icon="magnifying-glass" label="Rechercher" href="/explorer" />
              <IconButton icon="plus" label="Publier" href="/publier" variant="night" weight="bold" />
            </>
          }
        >
          Fil
        </PageTitle>
        <div className="px-5 pt-4">
          <Tabs items={[{ id: 'pour-toi', label: 'Pour toi' }, { id: 'nakama', label: 'Nakama' }, { id: 'guilds', label: 'Guilds' }]} value={filter} onChange={setFilter} />
        </div>
        {/* Watch parties en cours, façon stories */}
        <div className="no-scrollbar flex gap-3.5 overflow-x-auto px-5 pt-4">
          <Link href="/watch-party" className="flex w-[60px] flex-none flex-col items-center gap-1.5 text-ink-muted">
            <span className="flex size-[60px] items-center justify-center rounded-full border-[1.5px] border-dashed border-lilac bg-surface/60 text-primary-strong"><Icon name="plus" size={22} weight="bold" /></span>
            <span className="text-[12px] font-semibold">Lancer</span>
          </Link>
          {(parties.data ?? []).map((p) => (
            <Link key={p.id} href={`/watch-party/${p.id}`} className="flex w-[60px] flex-none flex-col items-center gap-1.5">
              <span className="relative flex">
                <Avatar src={p.host.avatarUrl} size={60} ring={p.status === 'live'} />
                {p.status === 'live' && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md border-2 border-background bg-primary px-1.5 py-px text-[9.5px] font-bold tracking-[.04em] text-white">LIVE</span>}
              </span>
              <span className="truncate text-[12px] font-semibold">{p.host.displayName}</span>
            </Link>
          ))}
          {posts.map((p) => p.author).filter((a, i, all) => all.findIndex((b) => b.id === a.id) === i && !(parties.data ?? []).some((x) => x.host.id === a.id)).slice(0, 5).map((a) => (
            <Link key={a.id} href={`/membre/${a.username}`} className="flex w-[60px] flex-none flex-col items-center gap-1.5 text-ink-muted">
              <Avatar src={a.avatarUrl} size={60} />
              <span className="truncate text-[12px] font-semibold">{a.displayName}</span>
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-3.5 px-4 pt-[18px]">
          {omikuji.data && !omikuji.data.claimed && (
            <Link href="/omikuji" className="glass flex items-center gap-3 overflow-hidden rounded-xl px-4 py-3 xl:hidden">
              <Kami mood="clin" size={58} animated={false} className="-my-3" />
              <span className="flex-1">
                <span className="block text-[14px] font-bold">Ton omikuji t’attend</span>
                <span className="block text-caption text-ink-muted">Tire ta chance du jour · +{omikuji.data.exp} EXP · série de {omikuji.data.streak} jours</span>
              </span>
              <Icon name="caret-right" size={18} className="text-ink-muted" />
            </Link>
          )}
          {feed.isPending ? (
            <FeedSkeleton />
          ) : feed.isError ? (
            <Empty mood="agace" title="Le fil ne répond pas" text="Vérifie ta connexion et réessaie." />
          ) : posts.length === 0 ? (
            <Empty mood="question" title="Rien par ici" text={filter === 'guilds' ? 'Rejoins une guild pour voir ses publications.' : 'Ajoute des nakama pour remplir ton fil.'} />
          ) : (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          )}
          {feed.hasNextPage && (
            <button type="button" onClick={() => feed.fetchNextPage()} className="mx-auto h-11 rounded-pill px-5 text-[14px] font-bold text-primary-strong">
              {feed.isFetchingNextPage ? 'Chargement…' : 'Voir plus'}
            </button>
          )}
        </div>
      </PullToRefresh>
      <KamiPeek text="Tire vers le bas : je m’étire pour recharger !" mood="joie" delay={4000} />
    </>
  );
}
