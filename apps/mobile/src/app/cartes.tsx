import { classLabel, rarityLabel, useRadar } from '@tomodachi/client';
import type { Rarity } from '@tomodachi/types';
import { router } from 'expo-router';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Holo, Screen } from '@/components/glass';
import { Avatar, JpMark, T, TopBar } from '@/components/ui';

const rarity = (l: number): Rarity => (l >= 30 ? 'legendaire' : l >= 20 ? 'epique' : l >= 10 ? 'rare' : l >= 5 ? 'commune' : 'recrue');

export default function Cards() {
  const radar = useRadar();
  const { width } = useWindowDimensions();
  const w = (width - 32 - 16) / 2;
  return (
    <Screen>
      <JpMark text="カード" />
      <TopBar title="Cartes de nakama" />
      <T variant="body-sm" className="px-6 pt-1 text-center text-ink-muted">Chaque nakama a sa carte holographique. Incline ton téléphone pour voir le reflet.</T>
      <View className="flex-row flex-wrap gap-4 px-4 pt-5">
        {(radar.data ?? []).map((e) => (
          <Pressable key={e.user.id} style={{ width: w }} onPress={() => router.push(`/membre/${e.user.username}`)}>
            <Holo>
              <View className="items-center gap-1.5 p-4">
                <View className="self-start rounded-pill bg-[#11133C] px-2 py-0.5"><T weight="bold" className="text-[10px] text-white">{rarityLabel[rarity(e.user.level)].toUpperCase()}</T></View>
                <View className="rounded-full border-[3px] border-white"><Avatar src={e.user.avatarUrl} size={70} /></View>
                <T variant="heading" className="text-[15px]">{e.user.displayName}</T>
                <T weight="bold" className="text-[11.5px] text-primary-strong">{classLabel[e.user.playerClass]} · Niv {e.user.level}</T>
              </View>
            </Holo>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
