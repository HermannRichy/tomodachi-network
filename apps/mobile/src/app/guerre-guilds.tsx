import { useGuildRanking, useSeason } from '@tomodachi/client';
import { View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { JpMark, Kami, Slime, T, TopBar } from '@/components/ui';

export default function GuildWar() {
  const ranking = useGuildRanking();
  const season = useSeason();
  const top = ranking.data ?? [];
  const podium = [top[1], top[0], top[2]];
  const h = [130, 170, 104];
  return (
    <Screen>
      <JpMark text="戦争" />
      <TopBar title="Guerre des guilds" sub={season.data ? `${season.data.name} · J-${season.data.daysLeft}` : undefined} />
      <View className="flex-row items-end justify-center gap-3 px-5 pt-10">
        {podium.map((g, i) => g && (
          <Animated.View key={g.id} entering={FadeInUp.delay(i * 120).springify()} className="w-[30%] items-center gap-2">
            {i === 1 && <Kami mood="joie" size={70} />}
            <View className="h-14 w-14 items-center justify-center rounded-[18px]" style={{ backgroundColor: g.emblemColor }}><Icon name="shield" size={28} weight="fill" color="#fff" /></View>
            <T weight="bold" className="text-center text-[13px] leading-[16px]">{g.name}</T>
            {i === 1 ? (
              <Slime radius={22} style={{ width: '100%', height: h[i], borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
                <T variant="display" className="text-[30px] italic text-white">{g.rank}</T>
                <T weight="bold" className="text-[12px] text-white/80">{g.seasonPoints.toLocaleString('fr-FR')} pts</T>
              </Slime>
            ) : (
              <View className="w-full items-center justify-center rounded-t-[22px] border border-line bg-surface" style={{ height: h[i] }}>
                <T variant="display" className="text-[30px] italic">{g.rank}</T>
                <T weight="bold" className="text-[12px] text-ink-muted">{g.seasonPoints.toLocaleString('fr-FR')} pts</T>
              </View>
            )}
          </Animated.View>
        ))}
      </View>
      <View className="mx-4 rounded-b-xl bg-surface/70 p-4">
        <T variant="body-sm" className="text-center text-ink-muted">La guild en tête à la fin de l’arc gagne {season.data?.finalReward ?? 'une récompense légendaire'} pour chacun de ses membres.</T>
      </View>
    </Screen>
  );
}
