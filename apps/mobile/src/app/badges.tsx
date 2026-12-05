import { useBadges } from '@tomodachi/client';
import type { BadgeView } from '@tomodachi/types';
import { useState } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Screen } from '@/components/glass';
import { Badge3D, Button, Glass, JpMark, T, TopBar } from '@/components/ui';
import { tap } from '@/lib/haptics';

export default function Badges() {
  const badges = useBadges();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState<BadgeView | null>(null);
  const list = badges.data ?? [];
  const earned = list.filter((b) => b.earnedAt);
  const cell = (width - 32 - 24) / 3;
  return (
    <Screen>
      <JpMark text="バッジ" />
      <TopBar title="Badges" sub={`${earned.length} sur ${list.length} sculptés`} />
      <View className="mx-4 mt-3 flex-row items-center gap-3 overflow-hidden rounded-xl bg-night p-5">
        <View className="flex-1">
          <T variant="heading" className="text-[20px] text-white">Ta vitrine</T>
          <T variant="body-sm" className="mt-1 text-[#D6D0F9]">Chaque badge est sculpté en 3D. Les trois premiers brillent sur ta carte de joueur.</T>
        </View>
        <View className="flex-row">{earned.slice(0, 3).map((b) => <View key={b.slug} style={{ marginLeft: -14 }}><Badge3D icon={b.icon} size={60} /></View>)}</View>
      </View>
      <View className="flex-row flex-wrap gap-3 px-4 pt-5">
        {list.map((b, i) => (
          <Animated.View key={b.slug} entering={FadeInDown.delay(i * 40)}>
            <Pressable onPress={() => { tap(); setSel(b); }}>
              <Glass className="items-center gap-1.5 p-3" style={{ width: cell }} radius={24}>
                <Badge3D icon={b.icon} size={70} locked={!b.earnedAt} />
                <T weight="bold" className={`text-center text-[12px] leading-[15px] ${b.earnedAt ? '' : 'text-ink-muted'}`}>{b.name}</T>
              </Glass>
            </Pressable>
          </Animated.View>
        ))}
      </View>
      <Modal transparent visible={!!sel} animationType="fade" onRequestClose={() => setSel(null)}>
        <Pressable onPress={() => setSel(null)} className="flex-1 justify-end bg-[rgba(17,19,60,0.4)] p-4">
          {sel && (
            <Animated.View entering={ZoomIn.springify()} className="items-center gap-2 rounded-xl bg-surface p-6">
              <Badge3D icon={sel.icon} size={150} locked={!sel.earnedAt} />
              <T variant="title">{sel.name}</T>
              <T variant="body-sm" className="text-center text-ink-muted">{sel.description}</T>
              <T weight="bold" className="text-caption text-primary-strong">{sel.earnedAt ? `Obtenu le ${new Date(sel.earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Pas encore obtenu'}</T>
              <Button block className="mt-2" onPress={() => setSel(null)}>Fermer</Button>
            </Animated.View>
          )}
        </Pressable>
      </Modal>
    </Screen>
  );
}
