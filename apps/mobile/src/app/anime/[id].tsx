import { compact, timecode, useAddMoment, useAnime, useApi, useHeat } from '@tomodachi/client';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Lens, Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Button, cx, Empty, Glass, Img, JpMark, Pill, Progress, SectionTitle, Skeleton, T } from '@/components/ui';
import { thump } from '@/lib/haptics';

/** Carte de chaleur : les réactions horodatées des nakama, minute par minute. */
function Heatmap({ animeId, episode }: { animeId: string; episode: number }) {
  const heat = useHeat(animeId, episode);
  const add = useAddMoment(animeId, episode);
  const [pos, setPos] = useState(0.58);
  const [w, setW] = useState(1);
  const [sent, setSent] = useState(false);
  const h = heat.data;
  if (!h) return <Skeleton className="h-40 rounded-xl" />;
  const max = Math.max(1, ...h.buckets);
  const at = Math.round(pos * h.duration);
  return (
    <Glass className="gap-3 p-4">
      <View className="flex-row items-center gap-2">
        <T weight="bold" className="flex-1">Épisode {episode} · moments forts</T>
        <T variant="caption" className="text-ink-muted">{compact(h.total)} réactions</T>
      </View>
      <Pressable
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onPress={(e) => { setPos(Math.min(1, Math.max(0, e.nativeEvent.locationX / w))); setSent(false); }}
        accessibilityLabel="Choisir le moment de l’épisode"
        className="h-[78px] flex-row items-end gap-[3px] pt-6"
      >
        {h.buckets.map((v, i) => (
          <View key={i} className={cx('flex-1 rounded-[3px]', v === max ? 'bg-primary' : v / max > 0.6 ? 'bg-primary/55' : 'bg-lilac')} style={{ height: `${10 + (v / max) * 90}%` }} />
        ))}
        <View pointerEvents="none" className="absolute bottom-0 top-5 w-0.5 rounded bg-ink" style={{ left: pos * w }}>
          <View className="absolute -top-6 -left-5 rounded-md bg-ink px-1.5 py-0.5"><T weight="bold" className="text-[11px] text-background">{timecode(at)}</T></View>
        </View>
      </Pressable>
      <View className="flex-row justify-between">
        <T weight="semibold" className="text-[11.5px] text-ink-muted">0:00</T>
        {h.peakAt != null && <T weight="bold" className="text-[11.5px] text-primary-strong">Pic Sugoi à {timecode(h.peakAt)}</T>}
        <T weight="semibold" className="text-[11.5px] text-ink-muted">{timecode(h.duration)}</T>
      </View>
      <Button variant={sent ? 'soft' : 'primary'} icon={sent ? 'check' : 'sparkle'} iconWeight="fill" onPress={() => { thump(); add.mutate(at); setSent(true); }}>
        {sent ? `Sugoi posé à ${timecode(at)}` : `Réagir Sugoi à ${timecode(at)}`}
      </Button>
    </Glass>
  );
}

export default function Anime() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const anime = useAnime(id);
  const api = useApi();
  const qc = useQueryClient();
  const a = anime.data;
  if (anime.isPending) return <Screen><Skeleton className="m-5 h-80 rounded-xl" /></Screen>;
  if (!a) return <Screen><Empty mood="question" title="Anime introuvable" /></Screen>;
  const w = a.me?.watchlist;
  const ep = Math.max(1, w?.episode ?? 1);
  const later = async () => {
    thump();
    await api.updateEntry(a.id, { status: 'planned' });
    void qc.invalidateQueries({ queryKey: ['anime', id] });
    void qc.invalidateQueries({ queryKey: ['watchlist'] });
  };
  const next = async () => {
    thump();
    await api.nextEpisode(a.id);
    void qc.invalidateQueries({ queryKey: ['anime', id] });
    void qc.invalidateQueries({ queryKey: ['watchlist'] });
  };
  return (
    <Screen>
      <View style={{ height: 300, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <Img src={a.bannerUrl ?? a.coverUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.45)' }} />
        <View className="flex-row justify-between px-5 pt-14">
          <Lens icon="arrow-left" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/explorer'))} />
          <Lens icon={a.me?.favorite ? 'heart' : 'bookmark'} label="Favori" />
        </View>
        <View className="absolute bottom-5 left-5 right-5">
          <View className="flex-row flex-wrap gap-1.5">{a.genres.map((g) => <View key={g} className="rounded-pill border border-white/40 bg-white/20 px-2.5 py-0.5"><T weight="bold" className="text-[11.5px] text-white">{g}</T></View>)}</View>
          <T variant="title" className="mt-2 text-[26px] leading-[31px] text-white">{a.title}</T>
          <T variant="body-sm" className="mt-1 text-white/85">{a.year} · {a.episodes ?? '?'} épisodes{a.averageScore ? ` · ${a.averageScore} %` : ''}</T>
        </View>
      </View>
      <JpMark text="アニメ" top={300} />
      <View className="gap-5 px-4 pt-5">
        <Glass className="flex-row items-center gap-4 p-4">
          <View className="flex-1">
            <T variant="overline" className="text-ink-muted">Ma progression</T>
            <T variant="heading" className="mt-1 text-[18px]">{w ? `Épisode ${w.episode}${a.episodes ? ` / ${a.episodes}` : ''}` : 'Pas encore commencé'}</T>
            {w && a.episodes ? <Progress value={w.episode / a.episodes} className="mt-2" /> : null}
          </View>
          <View className="items-end gap-1.5">
            <Button icon="plus" onPress={next}>{w ? 'Épisode vu' : 'Commencer'}</Button>
            {w ? (
              <Pressable onPress={() => router.push('/grimoire')}><T weight="bold" className="text-caption text-primary-strong">Dans mon grimoire</T></Pressable>
            ) : (
              <Pressable onPress={later}><T weight="bold" className="text-caption text-primary-strong">Plus tard : « À voir »</T></Pressable>
            )}
          </View>
        </Glass>
        {a.description && <T className="px-1">{a.description}</T>}
        <View className="flex-row flex-wrap gap-2 px-1">
          <Pill>{compact(a.stats.fans)} fans</Pill>
          <Pill>{compact(a.stats.watching)} le regardent</Pill>
          {a.nextEpisodeAt && <Pill tone="night">Prochain ép. {new Date(a.nextEpisodeAt).toLocaleDateString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</Pill>}
        </View>
        <SectionTitle>Réactions horodatées</SectionTitle>
        <T variant="body-sm" className="-mt-3 px-1 text-ink-muted">Pose un Sugoi au moment exact où une scène t’a marqué. La courbe montre les moments forts de l’épisode.</T>
        <Heatmap animeId={a.id} episode={ep} />
        <Button variant="night" icon="pencil-simple" iconWeight="regular" block href={{ pathname: '/publier', params: { anime: a.id } }}>Publier sur cet anime</Button>
      </View>
    </Screen>
  );
}
