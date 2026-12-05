import { useGuildMembers, useMyGuild, useSeason, useWatchParties } from '@tomodachi/client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Lens, Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Avatar, Button, Empty, Glass, Img, JpMark, Kami, Pill, Progress, SectionTitle, Skeleton, Stat, T } from '@/components/ui';

const roleLabel = { chef: 'Chef', officier: 'Officier', veteran: 'Vétéran', membre: 'Membre' } as const;

export default function Guild() {
  const guild = useMyGuild();
  const members = useGuildMembers(guild.data?.slug ?? '');
  const season = useSeason();
  const parties = useWatchParties();
  const g = guild.data;
  if (guild.isPending) return <Screen><Skeleton className="m-5 h-64 rounded-xl" /></Screen>;
  if (!g)
    return (
      <Screen>
        <View className="pt-24"><Empty mood="question" title="Pas encore de guild" text="Rejoins une guild pour les watch parties, le chat de groupe et les guerres de saison. Tu peux fonder la tienne dès le niveau 10." action={<Button icon="shield" href="/guilds">Trouver une guild</Button>} /></View>
      </Screen>
    );
  const party = parties.data?.find((p) => p.guild?.id === g.id && p.status !== 'ended');
  return (
    <Screen onRefresh={() => guild.refetch()}>
      <View style={{ height: 230, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <Img src={g.bannerUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.35)' }} />
        <View className="flex-row justify-between px-5 pt-14">
          <Lens icon="trophy" label="Classement des guilds" href="/guerre-guilds" />
          <Lens icon="chat-circle" label="Chat de la guild" onPress={() => g.conversationId && router.push(`/conversation/${g.conversationId}`)} />
        </View>
      </View>
      <JpMark text="ギルド" top={262} />
      <View className="-mt-20 px-4">
        <Glass className="gap-4 p-5">
          <View className="flex-row items-center gap-4">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-[24px]" style={{ backgroundColor: g.emblemColor }}><Icon name="shield" size={38} weight="fill" color="#fff" /></View>
            <View className="flex-1">
              <T variant="title" className="text-[22px]">{g.name}</T>
              <T variant="caption" className="mt-1 text-ink-muted">{g.genre} · {g.isOpen ? 'Ouverte' : 'Sur demande'} · {g.online ?? 0} en ligne</T>
            </View>
          </View>
          {g.description && <T variant="body-sm">{g.description}</T>}
          <View className="flex-row border-t border-line pt-3.5">
            <Stat value={g.memberCount} label="Membres" />
            <Stat value={`#${g.rank ?? '–'}`} label={`sur ${g.totalGuilds ?? '–'} guilds`} />
            <Stat value={g.seasonPoints.toLocaleString('fr-FR')} label="Points de saison" />
          </View>
        </Glass>
      </View>
      <View className="gap-5 px-4 pt-5">
        {party && (
          <Pressable onPress={() => router.push(`/watch-party/${party.id}`)} className="flex-row items-center gap-4 overflow-hidden rounded-xl bg-night p-4">
            <Img src={party.anime.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.3 }} />
            <View className="h-14 w-14 items-center justify-center rounded-full bg-primary"><Icon name="play" size={26} weight="fill" color="#fff" /></View>
            <View className="flex-1">
              <Pill tone={party.status === 'live' ? 'primary' : 'soft'}>{party.status === 'live' ? 'LIVE' : 'Programmée'}</Pill>
              <T weight="bold" className="mt-1 text-white" numberOfLines={1}>{party.title}</T>
              <T variant="caption" className="text-[#D6D0F9]">{party.members} nakama · animée par {party.host.displayName}</T>
            </View>
            <Icon name="caret-right" size={20} color="#fff" />
          </Pressable>
        )}
        {season.data?.guild && (
          <Pressable onPress={() => router.push('/arc')}>
            <Glass className="gap-2.5 p-4">
              <View className="flex-row items-center gap-2">
                <Icon name="trophy" size={20} weight="fill" className="text-primary" />
                <T weight="bold" className="flex-1">{season.data.name}</T>
                <T weight="bold" className="text-caption text-primary-strong">J-{season.data.daysLeft}</T>
              </View>
              <Progress value={season.data.elapsed} />
              <T variant="caption" className="text-ink-muted">Tu as rapporté {season.data.guild.myPoints} points à ta guild cette saison.</T>
            </Glass>
          </Pressable>
        )}
        <SectionTitle right={<Pressable onPress={() => router.push('/guilds')}><T weight="bold" className="text-[13.5px] text-primary-strong">Autres guilds</T></Pressable>}>Membres</SectionTitle>
        <Glass>
          {(members.data ?? []).map((m, i) => (
            <Pressable key={m.id} onPress={() => router.push(`/membre/${m.username}`)} className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}>
              <T variant="heading" className="w-5 text-center text-[14px] text-ink-muted">{i + 1}</T>
              <Avatar src={m.avatarUrl} size={44} online={m.online} />
              <View className="flex-1"><T weight="bold" numberOfLines={1}>{m.displayName}</T><T variant="caption" className="text-ink-muted">{roleLabel[m.role]} · niv {m.level}</T></View>
              <T variant="heading" className="text-[14px] text-primary-strong">{m.seasonPoints}</T>
            </Pressable>
          ))}
        </Glass>
        <View className="flex-row items-center gap-3 rounded-xl bg-primary-soft p-4">
          <Kami mood="joie" size={60} animated={false} />
          <T weight="semibold" className="flex-1 text-body-sm text-primary-strong">Chaque publication, commentaire ou watch party rapporte des points à ta guild.</T>
        </View>
      </View>
    </Screen>
  );
}
