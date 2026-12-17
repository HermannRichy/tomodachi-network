'use client';
// Profil : bannière, carte de joueur holographique, actions, onglets publications / badges / animes.
import Link from 'next/link';
import { useState } from 'react';
import { classLabel, rarityLabel, useApi, useFollow, useProfile, useUserPosts } from '@tomodachi/client';
import { useRouter } from 'next/navigation';
import { Holo, Lens } from './glass';
import { MagicChip } from './grimoire';
import { Icon } from './icon';
import { PostCard } from './post';
import { Tabs } from './tabs';
import { Avatar, Badge3D, Button, Empty, Img, JpMark, Ring, Skeleton } from './ui';

export function Profile({ username, mine = false }: { username: string; mine?: boolean }) {
  const profile = useProfile(username);
  const posts = useUserPosts(username);
  const follow = useFollow();
  const api = useApi();
  const router = useRouter();
  const [tab, setTab] = useState<'posts' | 'badges' | 'animes'>('posts');
  const p = profile.data;
  if (profile.isPending) return <div className="p-5"><Skeleton className="h-[420px] rounded-xl" /></div>;
  if (!p) return <Empty mood="question" title="Nakama introuvable" text="Ce profil n’existe pas ou a été supprimé." />;
  const prog = p.levelProgress.needed ? p.levelProgress.current / p.levelProgress.needed : 0;
  const following = p.relation.following;
  const message = async () => {
    const c = await api.openDirect(p.id);
    router.push(`/conversation/${c.id}`);
  };
  return (
    <>
      <JpMark text="プロフィール" top={262} />
      <div className="absolute inset-x-0 top-0 h-[250px] overflow-hidden rounded-b-[36px]">
        <Img src={p.bannerUrl} className="h-full w-full" />
        <div className="absolute inset-0 bg-[rgba(17,19,60,.2)]" />
      </div>
      <div className="relative z-[2] flex justify-between px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-6">
        <Lens icon={mine ? 'gear' : 'arrow-left'} label={mine ? 'Paramètres' : 'Retour'} href={mine ? '/parametres' : undefined} onClick={mine ? undefined : () => router.back()} />
        <Lens icon="share-network" label="Partager la carte" onClick={() => navigator.share?.({ title: `Carte de ${p.displayName}`, url: `${location.origin}/membre/${p.username}` })} />
      </div>

      <div className="relative px-[18px] pt-[74px]">
        <Holo>
          <div className="p-[18px] pb-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-[#11133C] py-1 pr-2.5 pl-1.5 text-[11.5px] font-bold tracking-[.04em] text-white">
                <Icon name="crown" size={14} weight="fill" />{rarityLabel[p.card.rarity].toUpperCase()}
              </span>
              <span className="font-jp text-[11px] font-bold tracking-[.2em] text-[#6A2EE6] dark:text-[#B79CFF]">ナカマ · Nº {p.card.number}</span>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <Ring value={prog} size={92}>
                <Avatar src={p.avatarUrl} size={80} className="rounded-full border-[3px] border-white" />
              </Ring>
              <div className="min-w-0 flex-1">
                <h1 className="font-display flex items-center gap-1.5 text-[24px] leading-tight font-semibold">
                  <span className="truncate">{p.displayName}</span>
                  {p.level >= 10 && <Icon name="seal-check" size={19} weight="fill" className="text-[#8443FF]" />}
                </h1>
                <p className="mt-0.5 text-[13px] font-medium opacity-70">@{p.username}{p.city ? ` · ${p.city}` : ''}</p>
                <p className="mt-2 text-[13px] font-bold text-[#6A2EE6] dark:text-[#B79CFF]">{classLabel[p.playerClass]} · Niv {p.level}</p>
                {p.grimoire && (mine ? <Link href="/grimoire" aria-label="Ouvrir mon grimoire"><MagicChip grimoire={p.grimoire} className="mt-1.5" /></Link> : <MagicChip grimoire={p.grimoire} className="mt-1.5" />)}
              </div>
            </div>
            <div className="mt-4 flex items-center border-t border-[rgba(17,19,60,.08)] pt-3.5 dark:border-white/10">
              {[[p.stats.posts, 'Publications'], [p.stats.followers, 'Nakama'], [p.affinity ? `${p.affinity.score} %` : p.stats.following, p.affinity ? 'Affinité' : 'Suivis']].map(([v, l]) => (
                <div key={l} className="flex-1">
                  <p className="font-display text-[17px] font-semibold">{v}</p>
                  <p className="mt-px text-[11.5px] font-semibold opacity-65">{l}</p>
                </div>
              ))}
              <div className="flex">{p.badges.slice(0, 3).map((b) => <Badge3D key={b.slug} icon={b.icon} size={40} className="-m-1" />)}</div>
            </div>
          </div>
        </Holo>
      </div>

      <div className="flex gap-2.5 px-[18px] pt-[18px]">
        {mine ? (
          <>
            <Button href="/modifier-profil" icon="pencil-simple" className="flex-1">Modifier</Button>
            <Button href="/cartes" variant="night" icon="cards" className="flex-1">Mes cartes</Button>
            <Link href="/badges" aria-label="Badges" className="flex size-12 flex-none items-center justify-center rounded-full bg-primary-soft text-primary-strong"><Icon name="medal" size={22} weight="fill" /></Link>
          </>
        ) : (
          <>
            <Button
              className="flex-1"
              variant={following === 'none' ? 'primary' : 'soft'}
              icon={following === 'accepted' ? 'check' : undefined}
              onClick={() => follow.mutate({ userId: p.id, follow: following === 'none' })}
            >
              {following === 'accepted' ? 'Nakama' : following === 'pending' ? 'Demande envoyée' : p.relation.followsYou ? 'Suivre en retour' : 'Suivre'}
            </Button>
            <Button variant="night" icon="chat-circle" iconWeight="regular" className="flex-1" onClick={message}>Message</Button>
            {p.guild && <Link href="/guild" aria-label={`Guild ${p.guild.name}`} className="flex size-12 flex-none items-center justify-center rounded-full bg-primary-soft text-primary-strong"><Icon name="shield" size={22} weight="fill" /></Link>}
          </>
        )}
      </div>
      {p.bio && <p className="px-[22px] pt-3.5 text-[14.5px] leading-normal font-medium">{p.bio}</p>}
      {p.affinity && p.affinity.common.length > 0 && !mine && (
        <p className="px-[22px] pt-2 text-caption text-ink-muted">En commun : {p.affinity.common.map((a) => a.title).join(', ')}</p>
      )}

      <div className="px-5 pt-4">
        <Tabs items={[{ id: 'posts', label: 'Publications' }, { id: 'badges', label: 'Badges', count: p.badges.length }, { id: 'animes', label: 'Animes' }]} value={tab} onChange={setTab} />
      </div>
      {!p.canSeeContent ? (
        <Empty mood="question" title="Profil privé" text="Deviens son nakama pour voir ses publications." />
      ) : tab === 'posts' ? (
        <div className="flex flex-col gap-3.5 px-4 pt-3">
          {(posts.data?.items ?? []).length === 0 ? <Empty mood="dodo" title="Aucune publication" /> : posts.data!.items.map((x) => <PostCard key={x.id} post={x} />)}
        </div>
      ) : tab === 'badges' ? (
        <div className="grid grid-cols-3 gap-3 px-4 pt-3">
          {p.badges.map((b) => (
            <div key={b.slug} className="glass flex flex-col items-center gap-1 rounded-xl p-3 text-center">
              <Badge3D icon={b.icon} size={64} />
              <span className="text-[12.5px] leading-tight font-bold">{b.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 px-4 pt-3">
          {p.favorites.map((a) => (
            <Link key={a.id} href={`/anime/${a.id}`} className="relative aspect-[3/4] overflow-hidden rounded-lg">
              <Img src={a.coverUrl} className="absolute inset-0 h-full w-full" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(17,19,60,.85))]" />
              <span className="absolute inset-x-2 bottom-2 text-[12px] leading-tight font-bold text-white">{a.title}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
