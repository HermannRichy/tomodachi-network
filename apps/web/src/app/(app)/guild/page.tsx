'use client';
import Link from 'next/link';
import { useGuildMembers, useMyGuild, useSeason, useWatchParties } from '@tomodachi/client';
import { Lens } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Avatar, Button, Card, Empty, Img, JpMark, Kami, Pill, Progress, SectionTitle, Skeleton, Stat } from '@/components/ui';

const roleLabel = { chef: 'Chef', officier: 'Officier', veteran: 'Vétéran', membre: 'Membre' } as const;

export default function GuildPage() {
  const guild = useMyGuild();
  const members = useGuildMembers(guild.data?.slug ?? '');
  const season = useSeason();
  const parties = useWatchParties();
  const g = guild.data;
  if (guild.isPending) return <div className="p-5"><Skeleton className="h-64 rounded-xl" /></div>;
  if (!g)
    return (
      <div className="pt-16">
        <Empty mood="question" title="Pas encore de guild" text="Rejoins une guild pour les watch parties, le chat de groupe et les guerres de saison. Tu peux aussi fonder la tienne dès le niveau 10." action={<Button href="/guilds" icon="shield">Trouver une guild</Button>} />
      </div>
    );
  const party = parties.data?.find((p) => p.guild?.id === g.id && p.status !== 'ended');
  return (
    <>
      <JpMark text="ギルド" top={262} />
      <div className="relative h-[230px] overflow-hidden rounded-b-[36px]">
        <Img src={g.bannerUrl} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,19,60,.15),rgba(17,19,60,.55))]" />
        <div className="absolute inset-x-5 top-[max(env(safe-area-inset-top),20px)] flex justify-between lg:top-6">
          <Lens icon="trophy" label="Classement des guilds" href="/guerre-guilds" />
          <Lens icon="chat-circle" label="Chat de la guild" href={`/conversation/${g.conversationId ?? ''}`} />
        </div>
      </div>
      <div className="relative -mt-20 px-4">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-4">
            <span className="flex size-[72px] flex-none items-center justify-center rounded-[24px] text-white shadow-[0_12px_26px_rgba(68,30,170,.3)]" style={{ background: g.emblemColor }}>
              <Icon name="shield" size={38} weight="fill" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[22px] leading-tight font-semibold">{g.name}</h1>
              <p className="mt-1 text-caption text-ink-muted">{g.genre} · {g.isOpen ? 'Ouverte' : 'Sur demande'} · {g.online ?? 0} en ligne</p>
            </div>
          </div>
          {g.description && <p className="text-body-sm">{g.description}</p>}
          <div className="flex border-t border-line pt-3.5">
            <Stat value={g.memberCount} label="Membres" />
            <Stat value={`#${g.rank ?? '–'}`} label={`sur ${g.totalGuilds ?? '–'} guilds`} />
            <Stat value={g.seasonPoints.toLocaleString('fr-FR')} label="Points de saison" />
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-5 px-4 pt-5">
        {party && (
          <Link href={`/watch-party/${party.id}`} className="relative flex items-center gap-4 overflow-hidden rounded-xl bg-night p-4 text-white">
            <Img src={party.anime.coverUrl} className="absolute inset-0 h-full w-full opacity-30" />
            <span className="relative flex size-14 items-center justify-center rounded-full bg-primary"><Icon name="play" size={26} weight="fill" /></span>
            <span className="relative min-w-0 flex-1">
              {party.status === 'live' ? <Pill tone="live">LIVE</Pill> : <Pill tone="soft">Programmée</Pill>}
              <span className="mt-1 block truncate font-bold">{party.title}</span>
              <span className="block text-caption text-[#D6D0F9]">{party.members} nakama · animée par {party.host.displayName}</span>
            </span>
            <Icon name="caret-right" size={20} className="relative" />
          </Link>
        )}

        {season.data?.guild && (
          <Link href="/arc" className="glass flex flex-col gap-2.5 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <Icon name="trophy" size={20} className="text-primary" weight="fill" />
              <span className="flex-1 font-bold">{season.data.name}</span>
              <span className="text-caption font-bold text-primary-strong">J-{season.data.daysLeft}</span>
            </div>
            <Progress value={season.data.elapsed} />
            <p className="text-caption text-ink-muted">Tu as rapporté <b className="text-ink">{season.data.guild.myPoints} points</b> à ta guild cette saison.</p>
          </Link>
        )}

        <section className="flex flex-col gap-2">
          <SectionTitle right={<Link href="/guilds" className="text-[13.5px] font-bold text-primary-strong">Autres guilds</Link>}>Membres</SectionTitle>
          <Card className="divide-y divide-line overflow-hidden">
            {(members.data ?? []).map((m, i) => (
              <Link key={m.id} href={`/membre/${m.username}`} className="flex items-center gap-3 px-4 py-3 hover:bg-primary-soft/50">
                <span className="font-display w-5 text-center text-[14px] text-ink-muted">{i + 1}</span>
                <Avatar src={m.avatarUrl} size={44} online={m.online} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{m.displayName}</span>
                  <span className="block text-caption text-ink-muted">{roleLabel[m.role]} · niv {m.level}</span>
                </span>
                <span className="font-display text-[14px] font-semibold text-primary-strong">{m.seasonPoints}</span>
              </Link>
            ))}
          </Card>
        </section>
        <div className="flex items-center gap-3 rounded-xl bg-primary-soft p-4">
          <Kami mood="joie" size={60} animated={false} className="-my-2" />
          <p className="flex-1 text-body-sm font-semibold text-primary-strong">Chaque publication, commentaire ou watch party rapporte des points à ta guild.</p>
        </div>
      </div>
    </>
  );
}
