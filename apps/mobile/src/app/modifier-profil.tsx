import { classLabel, useMe, useUpdateMe } from '@tomodachi/client';
import type { PlayerClassId } from '@tomodachi/types';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Avatar, Button, cx, Field, Img, T, TopBar } from '@/components/ui';
import { useTokens } from '@/lib/theme';

export default function EditProfile() {
  const me = useMe();
  const update = useUpdateMe();
  const t = useTokens();
  const m = me.data;
  const [f, setF] = useState({ displayName: m?.displayName ?? '', bio: m?.bio ?? '', city: m?.city ?? '', playerClass: (m?.playerClass ?? 'mage') as PlayerClassId });
  const save = () => update.mutate(f, { onSuccess: () => router.back() });
  return (
    <Screen keyboardShouldPersistTaps="handled">
      <TopBar title="Modifier le profil" right={<Button size="sm" onPress={save} loading={update.isPending}>Enregistrer</Button>} />
      <View className="mx-4 mt-3 h-36 overflow-hidden rounded-xl"><Img src={m?.bannerUrl} style={{ width: '100%', height: '100%' }} /></View>
      <View className="-mt-10 items-center"><View className="rounded-full border-4 border-background"><Avatar src={m?.avatarUrl} size={92} /></View></View>
      <View className="gap-4 px-4 pt-4">
        <Field label="Pseudo affiché" value={f.displayName} maxLength={40} onChangeText={(v) => setF({ ...f, displayName: v })} />
        <View className="gap-1.5">
          <T variant="label">Bio</T>
          <TextInput value={f.bio} onChangeText={(v) => setF({ ...f, bio: v })} maxLength={160} multiline placeholderTextColor={t.inkMuted} className="min-h-[96px] rounded-lg border border-line bg-surface p-4 font-text text-[15px] text-ink" style={{ textAlignVertical: 'top' }} />
          <T variant="caption" className="text-right text-ink-muted">{f.bio.length}/160</T>
        </View>
        <Field label="Ville" value={f.city} maxLength={60} onChangeText={(v) => setF({ ...f, city: v })} />
        <T variant="label">Classe</T>
        <View className="flex-row flex-wrap gap-2">
          {(Object.keys(classLabel) as PlayerClassId[]).map((c) => (
            <Pressable key={c} onPress={() => setF({ ...f, playerClass: c })} className={cx('h-12 items-center justify-center rounded-pill', f.playerClass === c ? 'bg-primary' : 'border border-line bg-surface')} style={{ width: '48.5%' }}>
              <T weight="bold" className={f.playerClass === c ? 'text-white' : 'text-ink'}>{classLabel[c]}</T>
            </Pressable>
          ))}
        </View>
        {update.isError && <T weight="semibold" className="text-caption text-danger">{(update.error as Error).message}</T>}
      </View>
    </Screen>
  );
}
