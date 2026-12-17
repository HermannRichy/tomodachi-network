import { classLabel, useApi, useSuggestions, useTrendingAnimes } from '@tomodachi/client';
import { playerClasses } from '@tomodachi/fixtures';
import type { PlayerClassId } from '@tomodachi/types';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInRight, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawCeremony } from '@/components/grimoire';
import { Icon } from '@/components/icon';
import { Avatar, Blobs, Button, cx, Img, JpMark, Kami, Slime, T } from '@/components/ui';
import { success, tap } from '@/lib/haptics';

function Portal() {
  const r = useSharedValue(0);
  useEffect(() => { r.value = withRepeat(withTiming(360, { duration: 18000, easing: Easing.linear }), -1); }, [r]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  const b = useAnimatedStyle(() => ({ transform: [{ rotate: `${-r.value * 1.5}deg` }] }));
  return (
    <View style={{ width: 220, height: 220, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 20 }}>
      <Animated.View style={[{ position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(132,67,255,.4)' }, a]} />
      <Animated.View style={[{ position: 'absolute', width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(132,67,255,.3)' }, b]} />
      <View style={{ position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(132,67,255,.12)' }} />
      <Kami mood="surpris" size={150} />
    </View>
  );
}

/** Onboarding « isekai » : invoqué dans un autre monde, en quatre chapitres (le dernier : le tirage du grimoire). */
export default function Isekai() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const api = useApi();
  const animes = useTrendingAnimes();
  const suggestions = useSuggestions();
  const [step, setStep] = useState(0);
  const [cls, setCls] = useState<PlayerClassId | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [follow, setFollow] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => { tap(); set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]); };
  const finish = async () => {
    setBusy(true);
    try {
      await api.onboarding({ playerClass: cls!, animeIds: picked, followUserIds: follow });
      success();
      setStep(3);
    } finally {
      setBusy(false);
    }
  };
  const cell = (width - 48 - 16) / 3;
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 }}>
      <Blobs variant={1} />
      <JpMark text={['異世界', 'アニメ', 'なかま', '魔導書'][step]!} />
      <View className="flex-row gap-2 px-6">{[0, 1, 2, 3].map((i) => <View key={i} className={cx('h-1.5 flex-1 rounded-full', i <= step ? 'bg-primary' : 'bg-lilac')} />)}</View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }}>
        {step === 0 && (
          <Animated.View key="s0" entering={FadeInRight}>
            <Portal />
            <T variant="overline" className="mt-4 text-center text-primary-strong">Chapitre 1 · L’invocation</T>
            <T variant="title" className="mt-1.5 text-center">Tu viens d’être invoqué dans un autre monde.</T>
            <T variant="body-sm" className="mt-2 text-center text-ink-muted">Kami-sama a besoin de savoir qui tu es. Choisis ta classe.</T>
            <View className="mt-5 flex-row flex-wrap gap-2.5">
              {playerClasses.map((c) => {
                const on = cls === c.id;
                const body = (
                  <View className="gap-1.5 p-4">
                    <Icon name={c.icon} size={28} weight={on ? 'fill' : 'regular'} className={on ? 'text-white' : 'text-primary'} color={on ? '#fff' : undefined} />
                    <T variant="heading" className={cx('text-[15px]', on && 'text-white')}>{c.name}</T>
                    <T weight="medium" className={cx('text-[12.5px] leading-[17px]', on ? 'text-white/85' : 'text-ink-muted')}>{c.description}</T>
                  </View>
                );
                return (
                  <Pressable key={c.id} onPress={() => { tap(); setCls(c.id); }} style={{ width: (width - 48 - 10) / 2 }}>
                    {on ? <Slime radius={28} style={{ alignItems: 'stretch' }}>{body}</Slime> : <View className="rounded-xl border border-line bg-surface">{body}</View>}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        )}
        {step === 1 && (
          <Animated.View key="s1" entering={FadeInRight}>
            <T variant="overline" className="mt-8 text-primary-strong">Chapitre 2 · Tes animes</T>
            <T variant="title" className="mt-1.5">Quels animes t’ont marqué ?</T>
            <T variant="body-sm" className="mt-1.5 text-ink-muted">Choisis-en au moins 3. Ils remplissent ton fil et ton radar nakama.</T>
            <View className="mt-5 flex-row flex-wrap gap-2">
              {(animes.data ?? []).map((a) => {
                const on = picked.includes(a.id);
                return (
                  <Pressable key={a.id} onPress={() => toggle(picked, setPicked, a.id)} style={{ width: cell, height: cell * 1.33, borderRadius: 18, overflow: 'hidden', borderWidth: on ? 3 : 0, borderColor: '#8443FF', transform: [{ scale: on ? 0.96 : 1 }] }}>
                    <Img src={a.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                    <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.35)' }} />
                    <T weight="bold" className="absolute bottom-2 left-2 right-2 text-[11.5px] leading-[14px] text-white">{a.title}</T>
                    {on && <Animated.View entering={ZoomIn} className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-primary"><Icon name="check" size={14} weight="bold" color="#fff" /></Animated.View>}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        )}
        {step === 3 && (
          <Animated.View key="s3" entering={FadeInRight}>
            <T variant="overline" className="mt-8 text-center text-primary-strong">Chapitre 4 · Le grimoire</T>
            <DrawCeremony doneLabel="Entrer dans le monde" onDone={() => router.replace('/feed')} />
          </Animated.View>
        )}
        {step === 2 && (
          <Animated.View key="s2" entering={FadeInRight}>
            <T variant="overline" className="mt-8 text-primary-strong">Chapitre 3 · Ta party</T>
            <T variant="title" className="mt-1.5">Aucun héros ne part seul.</T>
            <T variant="body-sm" className="mt-1.5 text-ink-muted">Voici des otakus qui ont tes goûts. Ajoute tes premiers nakama.</T>
            <View className="mt-5 gap-2">
              {(suggestions.data ?? []).map((u) => {
                const on = follow.includes(u.id);
                return (
                  <View key={u.id} className="flex-row items-center gap-3 rounded-xl border border-line bg-surface p-3">
                    <Avatar src={u.avatarUrl} size={48} online={u.online} />
                    <View className="flex-1"><T weight="bold">{u.displayName}</T><T variant="caption" className="text-ink-muted">{classLabel[u.playerClass]} · {u.commonAnimes ?? 0} animes en commun</T></View>
                    <Button size="sm" variant={on ? 'soft' : 'primary'} icon={on ? 'check' : 'user-plus'} onPress={() => toggle(follow, setFollow, u.id)}>{on ? 'Ajouté' : 'Ajouter'}</Button>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}
      </ScrollView>
      <View className="flex-row gap-2.5 px-6">
        {step > 0 && step < 3 && <Button size="lg" variant="glass" onPress={() => setStep(step - 1)}>Retour</Button>}
        {step === 0 && <Button size="lg" className="flex-1" disabled={!cls} onPress={() => setStep(1)}>{cls ? `Devenir ${classLabel[cls]}` : 'Choisis une classe'}</Button>}
        {step === 1 && <Button size="lg" className="flex-1" disabled={picked.length < 3} onPress={() => setStep(2)}>{picked.length < 3 ? `Encore ${3 - picked.length}` : 'Continuer'}</Button>}
        {step === 2 && <Button size="lg" className="flex-1" loading={busy} onPress={finish}>Continuer</Button>}
      </View>
    </View>
  );
}
