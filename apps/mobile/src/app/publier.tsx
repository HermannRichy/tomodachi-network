import { detectSpoilerEpisode, useApi, useCreatePost, useMe, useTrendingAnimes } from '@tomodachi/client';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Icon } from '@/components/icon';
import { Avatar, Blobs, Button, Chip, Glass, IconButton, JpMark, Kami, T, Tabs } from '@/components/ui';
import { tap } from '@/lib/haptics';
import { useTokens } from '@/lib/theme';
import { pickImages, uploadImage, type Picked } from '@/lib/upload';

type Mode = 'post' | 'versus';

export default function Publish() {
  const params = useLocalSearchParams<{ anime?: string; mode?: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const api = useApi();
  const me = useMe();
  const animes = useTrendingAnimes();
  const create = useCreatePost();
  const [mode, setMode] = useState<Mode>(params.mode === 'versus' ? 'versus' : 'post');
  const [text, setText] = useState('');
  const [anime, setAnime] = useState<string | null>(params.anime ?? null);
  const [images, setImages] = useState<Picked[]>([]);
  const [manga, setManga] = useState(true);
  const [visibility, setVisibility] = useState<'public' | 'nakama' | 'guild'>('public');
  const [choice, setChoice] = useState<'auto' | 'yes' | 'no'>('auto');
  const [episode, setEpisode] = useState<number | null>(null);
  const [vs, setVs] = useState({ left: '', leftSub: '', right: '', rightSub: '', hours: 48 });
  const [vsImg, setVsImg] = useState<{ left?: Picked; right?: Picked }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const detected = useMemo(() => detectSpoilerEpisode(text), [text]);
  const ep = episode ?? detected;
  const ask = detected != null && choice === 'auto';
  const isSpoiler = choice === 'yes' && ep != null;
  const can = text.trim().length > 0 && (mode === 'post' || (vs.left.trim() && vs.right.trim())) && !busy && !(isSpoiler && !anime);

  const publish = async () => {
    setError(null);
    setBusy(true);
    try {
      const mediaIds = mode === 'post' ? await Promise.all(images.map((i) => uploadImage(api, i))) : [];
      const leftId = vsImg.left ? await uploadImage(api, vsImg.left) : undefined;
      const rightId = vsImg.right ? await uploadImage(api, vsImg.right) : undefined;
      await create.mutateAsync({
        text: text.trim(), mediaIds, animeIds: anime ? [anime] : [], hashtags: [], visibility,
        layout: mode === 'post' && images.length >= 2 && manga ? 'manga' : 'grid',
        spoiler: isSpoiler && anime ? { animeId: anime, episode: ep! } : null,
        versus: mode === 'versus' ? { left: { label: vs.left.trim(), sub: vs.leftSub.trim() || undefined, mediaId: leftId }, right: { label: vs.right.trim(), sub: vs.rightSub.trim() || undefined, mediaId: rightId }, hours: vs.hours } : null,
      });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Blobs />
      <JpMark text="書く" />
      <View className="flex-row items-center gap-3 px-5" style={{ paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 10 }}>
        <IconButton icon="x" label="Fermer" onPress={() => router.back()} />
        <T weight="bold" className="flex-1 text-center text-[15px]">Nouvelle publication</T>
        <Button size="sm" disabled={!can} loading={busy} onPress={publish}>Publier</Button>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <View className="px-5 pt-4"><Tabs items={[{ id: 'post', label: 'Publication' }, { id: 'versus', label: 'Versus' }]} value={mode} onChange={setMode} /></View>
        <View className="flex-row gap-3 px-5 pt-5">
          <Avatar src={me.data?.avatarUrl} size={42} />
          <View className="flex-1">
            <TextInput value={text} onChangeText={setText} maxLength={500} multiline autoFocus placeholder={mode === 'versus' ? 'Pose la question du duel…' : 'Quoi de neuf, otaku ?'} placeholderTextColor={t.inkMuted} className="min-h-[110px] font-text text-[17px] leading-[25px] text-ink" style={{ textAlignVertical: 'top' }} />
            <T variant="caption" className="text-right text-ink-muted">{text.length}/500</T>
          </View>
        </View>
        {mode === 'versus' && (
          <View className="flex-row gap-2.5 px-4 pt-2">
            {(['left', 'right'] as const).map((side) => (
              <Glass key={side} className="flex-1 gap-2 p-3" radius={24}>
                <Pressable onPress={async () => { const [p] = await pickImages(1); if (p) setVsImg({ ...vsImg, [side]: p }); }} className="h-28 items-center justify-center overflow-hidden rounded-lg bg-primary-soft">
                  {vsImg[side] ? <Image source={{ uri: vsImg[side]!.uri }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" /> : <Icon name="image" size={26} className="text-primary-strong" />}
                </Pressable>
                <TextInput value={side === 'left' ? vs.left : vs.right} onChangeText={(v) => setVs({ ...vs, [side]: v })} maxLength={40} placeholder={side === 'left' ? 'Camp 1' : 'Camp 2'} placeholderTextColor={t.inkMuted} className="h-10 rounded-md bg-surface px-3 font-text-bold text-ink" />
                <TextInput value={side === 'left' ? vs.leftSub : vs.rightSub} onChangeText={(v) => setVs({ ...vs, [side === 'left' ? 'leftSub' : 'rightSub']: v })} maxLength={60} placeholder="Anime (facultatif)" placeholderTextColor={t.inkMuted} className="h-9 rounded-md bg-surface px-3 font-text text-[13px] text-ink" />
              </Glass>
            ))}
          </View>
        )}
        {mode === 'versus' && (
          <View className="flex-row items-center gap-2 px-5 pt-3">
            <T weight="bold" className="text-body-sm">Durée</T>
            {[24, 48, 168].map((h) => <Chip key={h} active={vs.hours === h} onPress={() => setVs({ ...vs, hours: h })}>{h === 168 ? '7 jours' : `${h} h`}</Chip>)}
          </View>
        )}
        {mode === 'post' && images.length > 0 && (
          <View className="gap-2 px-4 pt-3">
            <View className="flex-row gap-2">
              {images.map((im, i) => (
                <View key={im.uri} className="h-20 w-20 overflow-hidden rounded-md">
                  <Image source={{ uri: im.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  <Pressable accessibilityLabel="Retirer l’image" onPress={() => setImages(images.filter((_, j) => j !== i))} className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-[rgba(17,19,60,0.7)]"><Icon name="x" size={14} weight="bold" color="#fff" /></Pressable>
                </View>
              ))}
            </View>
            {images.length >= 2 && <View className="flex-row gap-2"><Chip icon="squares-four" active={!manga} onPress={() => setManga(false)}>Grille</Chip><Chip icon="scroll" active={manga} onPress={() => setManga(true)}>Planche de manga</Chip></View>}
          </View>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 16 }}>
          {mode === 'post' && <Chip icon="image" onPress={async () => { tap(); const p = await pickImages(4 - images.length); setImages([...images, ...p].slice(0, 4)); }}>{`Images ${images.length}/4`}</Chip>}
          {(['public', 'nakama', 'guild'] as const).map((v) => <Chip key={v} icon={v === 'public' ? 'planet' : v === 'nakama' ? 'users' : 'shield'} active={visibility === v} onPress={() => setVisibility(v)}>{v === 'public' ? 'Public' : v === 'nakama' ? 'Nakama' : 'Guild'}</Chip>)}
        </ScrollView>
        <View className="px-5 pt-4">
          <T variant="label" className="mb-2">Anime concerné</T>
          <View className="flex-row flex-wrap gap-2">{(animes.data ?? []).map((a) => <Chip key={a.id} icon="television" active={anime === a.id} onPress={() => setAnime(anime === a.id ? null : a.id)}>{a.title}</Chip>)}</View>
        </View>
        {(ask || choice === 'yes') && (
          <Animated.View entering={FadeInDown.springify()} className="mx-4 mt-16">
            <Glass className="p-4 pr-5" style={{ overflow: 'visible' }}>
              <View style={{ position: 'absolute', top: -70, right: -6 }}><Kami mood="question" size={120} /></View>
              <T variant="heading" className="max-w-[220px]">C’est un spoiler, non ?</T>
              <T variant="body-sm" className="mt-1.5 max-w-[250px] text-ink-muted">Tu parles de l’épisode {ep}. Je le cache aux nakama qui n’y sont pas encore{anime ? '.' : ' : choisis l’anime concerné.'}</T>
              <View className="mt-3.5 flex-row items-center gap-2.5 rounded-lg bg-primary-soft px-3 py-2.5">
                <Icon name="eye-slash" size={20} className="text-primary-strong" />
                <T weight="bold" className="flex-1 text-body-sm">Masquer jusqu’à l’épisode</T>
                <Pressable accessibilityLabel="Épisode précédent" onPress={() => setEpisode(Math.max(1, (ep ?? 1) - 1))} className="h-8 w-8 items-center justify-center rounded-full bg-surface"><T weight="bold">−</T></Pressable>
                <T variant="heading" className="w-7 text-center text-primary-strong">{ep}</T>
                <Pressable accessibilityLabel="Épisode suivant" onPress={() => setEpisode((ep ?? 0) + 1)} className="h-8 w-8 items-center justify-center rounded-full bg-surface"><T weight="bold">+</T></Pressable>
              </View>
              {ask && (
                <View className="mt-3 flex-row gap-2.5">
                  <Button size="sm" className="flex-1" onPress={() => setChoice('yes')}>Oui, masquer</Button>
                  <Button size="sm" variant="glass" className="flex-1" onPress={() => setChoice('no')}>Pas un spoiler</Button>
                </View>
              )}
            </Glass>
          </Animated.View>
        )}
        {error && <T weight="semibold" className="px-5 pt-4 text-body-sm text-danger">{error}</T>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
