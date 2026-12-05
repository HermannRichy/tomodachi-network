import { useClaimChallenge, useSeason } from '@tomodachi/client';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Button, cx, Empty, Glass, JpMark, Kami, Progress, SectionTitle, Skeleton, T, TopBar } from '@/components/ui';
import { success } from '@/lib/haptics';

export default function Arc() {
  const season = useSeason();
  const claim = useClaimChallenge();
  const [reward, setReward] = useState<string | null>(null);
  const s = season.data;
  if (season.isPending) return <Screen><Skeleton className="m-5 h-72 rounded-xl" /></Screen>;
  if (!s) return <Screen><TopBar /><Empty mood="dodo" title="Pas d’arc en cours" text="Le prochain arc saisonnier arrive bientôt." /></Screen>;
  return (
    <Screen onRefresh={() => season.refetch()}>
      <JpMark text="シーズン" />
      <TopBar title="Arc de saison" />
      <View className="gap-5 px-4 pt-3">
        <View className="overflow-hidden rounded-xl bg-night p-5">
          <Text className="absolute -bottom-6 -right-2 font-jp text-[110px] text-white/5">妖怪</Text>
          <T variant="overline" className="text-[#D6D0F9]">Arc en cours · J-{s.daysLeft}</T>
          <T variant="title" className="mt-1.5 text-white">{s.name}</T>
          {s.hashtag && <T weight="bold" className="mt-1 text-body-sm text-[#B79CFF]">{s.hashtag}</T>}
          <Progress value={s.elapsed} tone="white" className="mt-4" />
          <View className="mt-4 flex-row items-center gap-3 rounded-lg bg-white/10 p-3">
            <Icon name="crown" size={24} weight="fill" color="#B79CFF" />
            <View className="flex-1"><T weight="bold" className="text-[11px] uppercase text-[#D6D0F9]">Récompense finale</T><T variant="body-sm" className="text-white">{s.finalReward}</T></View>
          </View>
        </View>
        <SectionTitle right={<T weight="bold" className="text-[13px] text-primary-strong">{s.completed}/{s.challenges.length}</T>}>Défis</SectionTitle>
        {s.challenges.map((c) => (
          <Glass key={c.id} className="flex-row items-center gap-3.5 p-4">
            <View className={cx('h-12 w-12 items-center justify-center rounded-[16px]', c.completed ? 'bg-primary' : 'bg-primary-soft')}>
              <Icon name={c.claimed ? 'check' : c.icon} size={24} weight={c.completed ? 'bold' : 'regular'} className={c.completed ? 'text-white' : 'text-primary-strong'} />
            </View>
            <View className="flex-1">
              <T weight="bold" className="text-[14.5px]">{c.label}</T>
              <T variant="caption" className="mt-0.5 text-ink-muted">+{c.reward.exp} EXP{c.reward.label ? ` · ${c.reward.label}` : ''}</T>
              {!c.completed && <Progress value={c.progress / c.target} className="mt-2 h-1.5" />}
            </View>
            {c.completed && !c.claimed ? (
              <Button size="sm" onPress={() => claim.mutate(c.id, { onSuccess: (r) => { success(); setReward(`+${r.exp} EXP${r.label ? ` · ${r.label}` : ''}`); } })}>Récupérer</Button>
            ) : (
              <T weight="bold" className="text-[13px] text-ink-muted">{c.claimed ? 'Récupéré' : `${c.progress}/${c.target}`}</T>
            )}
          </Glass>
        ))}
      </View>
      <Modal transparent visible={!!reward} animationType="fade" onRequestClose={() => setReward(null)}>
        <Pressable onPress={() => setReward(null)} className="flex-1 items-center justify-center bg-[rgba(17,19,60,0.4)] p-6">
          <Animated.View entering={ZoomIn.springify()} className="w-full max-w-xs items-center gap-2 rounded-xl bg-surface p-6">
            <Kami mood="joie" size={130} />
            <T variant="title">Récompense !</T>
            <T weight="bold" className="text-primary-strong">{reward}</T>
            <Button block className="mt-2" onPress={() => setReward(null)}>Super</Button>
          </Animated.View>
        </Pressable>
      </Modal>
    </Screen>
  );
}
