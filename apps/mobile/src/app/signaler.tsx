import { useApi } from '@tomodachi/client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Blobs, Button, cx, IconButton, Kami, T } from '@/components/ui';
import { success, tap } from '@/lib/haptics';

const reasons = [
  ['spoiler', 'Spoiler non masqué'],
  ['harcelement', 'Harcèlement ou insulte'],
  ['choquant', 'Contenu choquant'],
  ['spam', 'Spam ou arnaque'],
  ['faux', 'Fausse information ou faux compte'],
  ['autre', 'Autre chose'],
] as const;

export default function Report() {
  const { post } = useLocalSearchParams<{ post?: string }>();
  const insets = useSafeAreaInsets();
  const api = useApi();
  const [reason, setReason] = useState<(typeof reasons)[number][0] | null>(null);
  const [done, setDone] = useState(false);
  const submit = async () => {
    if (post && reason) await api.report({ targetType: 'post', targetId: post, reason }).catch(() => {});
    success();
    setDone(true);
  };
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: 16, paddingBottom: insets.bottom + 20 }}>
      <Blobs />
      <View className="px-5"><IconButton icon="x" label="Fermer" onPress={() => router.back()} /></View>
      {done ? (
        <View className="flex-1 items-center px-6 pt-10">
          <Kami mood="joie" size={160} />
          <T variant="title" className="mt-2">Merci, nakama</T>
          <T className="mt-2 text-center text-ink-muted">Kami-sama examine ton signalement. Au 3e signalement, le contenu est masqué automatiquement.</T>
          <View className="mt-auto w-full"><Button size="lg" onPress={() => router.back()}>Retour</Button></View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
          <View className="items-center pt-2">
            <Kami mood="question" size={130} />
            <T variant="title" className="mt-1">Que se passe-t-il ?</T>
            <T variant="body-sm" className="mt-1.5 text-ink-muted">Ton signalement reste anonyme.</T>
          </View>
          <View className="mt-5 gap-2">
            {reasons.map(([id, label]) => (
              <Pressable key={id} onPress={() => { tap(); setReason(id); }} accessibilityRole="radio" accessibilityState={{ checked: reason === id }} className={cx('min-h-14 flex-row items-center gap-3 rounded-lg px-4', reason === id ? 'bg-primary' : 'border border-line bg-surface')}>
                <View className={cx('h-5 w-5 rounded-full border-2', reason === id ? 'border-white bg-white' : 'border-lilac')} style={reason === id ? { borderWidth: 6, borderColor: '#fff', backgroundColor: '#8443FF' } : undefined} />
                <T weight="bold" className={cx('text-[15px]', reason === id && 'text-white')}>{label}</T>
              </Pressable>
            ))}
          </View>
          <View className="mb-8 mt-6"><Button size="lg" disabled={!reason} onPress={submit}>Envoyer le signalement</Button></View>
        </ScrollView>
      )}
    </View>
  );
}
