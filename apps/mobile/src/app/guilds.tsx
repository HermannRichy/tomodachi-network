import { useGuildRanking, useMe } from '@tomodachi/client';
import { View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Button, Glass, JpMark, Kami, Overline, T, TopBar } from '@/components/ui';

export default function Guilds() {
  const ranking = useGuildRanking();
  const me = useMe();
  const canFound = (me.data?.level ?? 0) >= 10;
  return (
    <Screen>
      <JpMark text="ギルド" />
      <TopBar title="Guilds" />
      <View className="gap-4 px-4 pt-3">
        <Glass className="flex-row items-center gap-4 p-5">
          <View className="flex-1">
            <T variant="heading">Fonde ta guild</T>
            <T variant="body-sm" className="mt-1 text-ink-muted">{canFound ? `Dès le niveau 10, pour 500 pièces. Tu en as ${me.data?.coins ?? 0}.` : 'Atteins le niveau 10 et réunis 500 pièces.'}</T>
            <View className="mt-3 flex-row"><Button size="sm" icon="plus" disabled={!canFound || (me.data?.coins ?? 0) < 500}>Fonder</Button></View>
          </View>
          <Kami mood={canFound ? 'joie' : 'question'} size={96} />
        </Glass>
        <Overline className="px-1">Classement de la saison</Overline>
        {(ranking.data ?? []).map((g) => (
          <Glass key={g.id} className="flex-row items-center gap-3 p-3" radius={24}>
            <T variant="heading" className="w-7 text-center text-[18px] text-primary">{g.rank}</T>
            <View className="h-12 w-12 items-center justify-center rounded-[16px]" style={{ backgroundColor: g.emblemColor }}><Icon name="shield" size={24} weight="fill" color="#fff" /></View>
            <View className="flex-1"><T weight="bold" numberOfLines={1}>{g.name}</T><T variant="caption" className="text-ink-muted">{g.memberCount} membres</T></View>
            <T variant="heading" className="text-[14px]">{g.seasonPoints.toLocaleString('fr-FR')}</T>
          </Glass>
        ))}
      </View>
    </Screen>
  );
}
