import { router, useLocalSearchParams } from 'expo-router';
import { Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Blobs, Button, JpMark, Kami, T } from '@/components/ui';

export default function QuizResult() {
  const insets = useSafeAreaInsets();
  const p = useLocalSearchParams<{ score?: string; total?: string }>();
  const score = Number(p.score ?? 0);
  const total = Number(p.total ?? 7);
  const r = total ? score / total : 0;
  const title = r === 1 ? 'Score parfait !' : r >= 0.7 ? 'Vrai otaku' : r >= 0.4 ? 'Pas mal du tout' : 'Kohai en formation';
  return (
    <View className="flex-1 items-center bg-background px-6" style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }}>
      <Blobs />
      <JpMark text="結果" />
      <Kami mood={r >= 0.7 ? 'joie' : r >= 0.4 ? 'clin' : 'surpris'} size={170} />
      <T variant="display" className="mt-2 text-[64px] leading-[70px] text-primary">{score}<T variant="display" className="text-[28px] text-ink-muted">/{total}</T></T>
      <T variant="title" className="mt-3">{title}</T>
      <T variant="body-sm" className="mt-2 max-w-xs text-center text-ink-muted">+{score * 10} EXP. Défie tes nakama : le meilleur choisit la prochaine watch party.</T>
      <View className="mt-auto w-full gap-2.5">
        <Button size="lg" icon="share-network" iconWeight="regular" onPress={() => Share.share({ message: `J’ai fait ${score}/${total} au quiz otaku de Tomodachi !` })}>Défier mes nakama</Button>
        <Button size="lg" variant="glass" onPress={() => router.replace('/quiz')}>Rejouer</Button>
      </View>
    </View>
  );
}
