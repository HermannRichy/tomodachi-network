import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Blobs, Button, cx, IconButton, JpMark, Kami, Progress, T } from '@/components/ui';
import { success, warn } from '@/lib/haptics';
import { quiz } from '@/lib/quiz';

export default function Quiz() {
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = quiz[i]!;
  const pick = (k: number) => {
    if (picked != null) return;
    setPicked(k);
    if (k === q.ok) { success(); setScore((s) => s + 1); } else warn();
  };
  const next = () => {
    if (i + 1 >= quiz.length) router.replace({ pathname: '/quiz-resultat', params: { score: String(score), total: String(quiz.length) } });
    else { setI(i + 1); setPicked(null); }
  };
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }}>
      <Blobs />
      <JpMark text="クイズ" />
      <View className="flex-row items-center gap-3 px-5">
        <IconButton icon="x" label="Quitter le quiz" onPress={() => router.back()} />
        <Progress value={(i + (picked != null ? 1 : 0)) / quiz.length} className="h-2.5 flex-1" />
        <T variant="heading" className="w-12 text-right text-[14px]">{i + 1}/{quiz.length}</T>
      </View>
      <View className="items-center px-5 pt-6">
        <Kami mood={picked == null ? 'question' : picked === q.ok ? 'joie' : 'surpris'} size={130} />
        <T variant="title" className="mt-3 text-center text-[22px] leading-[28px]">{q.q}</T>
      </View>
      <Animated.View key={i} entering={FadeInDown} className="gap-2.5 px-5 pt-6">
        {q.a.map((a, k) => {
          const state = picked == null ? 'idle' : k === q.ok ? 'good' : k === picked ? 'bad' : 'dim';
          return (
            <Pressable key={a} onPress={() => pick(k)} className={cx('min-h-14 flex-row items-center gap-3 rounded-lg px-4', state === 'good' ? 'bg-primary' : state === 'bad' ? 'bg-night' : 'border border-line bg-surface', state === 'dim' && 'opacity-50')}>
              <View className={cx('h-8 w-8 items-center justify-center rounded-full', state === 'good' || state === 'bad' ? 'bg-white/20' : 'bg-primary-soft')}>
                <T weight="bold" className={cx('text-[13px]', state === 'good' || state === 'bad' ? 'text-white' : 'text-primary-strong')}>{'ABCD'[k]}</T>
              </View>
              <T weight="bold" className={cx('flex-1 text-[15px]', (state === 'good' || state === 'bad') && 'text-white')}>{a}</T>
            </Pressable>
          );
        })}
      </Animated.View>
      {picked != null && <View className="mt-auto px-5"><Button size="lg" onPress={next}>{i + 1 >= quiz.length ? 'Voir mon score' : 'Question suivante'}</Button></View>}
    </View>
  );
}
