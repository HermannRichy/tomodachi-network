import { useClaimOmikuji, useOmikuji } from '@tomodachi/client';
import { router } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { Blobs, Button, IconButton, Img, JpMark, Kami, Skeleton, T } from '@/components/ui';
import { heavy, success } from '@/lib/haptics';

/** Omikuji : on secoue le téléphone (ou le bouton), Kami-sama tend un papier de chance. */
export default function Omikuji() {
  const insets = useSafeAreaInsets();
  const o = useOmikuji();
  const claim = useClaimOmikuji();
  const [shaking, setShaking] = useState(false);
  const [gained, setGained] = useState<number | null>(null);
  const shake = useSharedValue(0);
  const box = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }] }));
  const data = o.data;
  const draw = () => {
    if (shaking || data?.claimed) return;
    setShaking(true);
    heavy();
    shake.value = withRepeat(withSequence(withTiming(-8, { duration: 70 }), withTiming(8, { duration: 70 })), 7, true, () => {});
    setTimeout(() => {
      shake.value = withTiming(0);
      claim.mutate(undefined, { onSuccess: (r) => { success(); setGained(r.gained ?? r.exp); setShaking(false); }, onError: () => setShaking(false) });
    }, 1100);
  };
  useEffect(() => {
    if (!data || data.claimed) return;
    Accelerometer.setUpdateInterval(120);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      if (Math.sqrt(x * x + y * y + z * z) > 2.2) draw();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.claimed]);
  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom + 20 }}>
      <Blobs />
      <JpMark text="おみくじ" />
      <View className="flex-row items-center gap-3 px-5 pt-4">
        <IconButton icon="x" label="Fermer" onPress={() => router.back()} />
        <T weight="bold" className="flex-1 text-center text-[15px]">Omikuji du jour</T>
        <View className="w-11" />
      </View>
      {!data ? (
        <Skeleton className="m-6 h-96 rounded-xl" />
      ) : !data.claimed ? (
        <View className="flex-1 items-center px-6 pt-6">
          <View style={{ zIndex: 2, marginBottom: -32 }}><Kami mood={shaking ? 'surpris' : 'clin'} size={150} /></View>
          <Animated.View style={[{ width: 170, height: 230, borderRadius: 22, backgroundColor: '#8443FF', alignItems: 'center', justifyContent: 'center', shadowColor: '#441EAA', shadowOpacity: 0.3, shadowRadius: 24, elevation: 10 }, box]}>
            <View style={{ position: 'absolute', top: -12, width: 32, height: 24, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: '#11133C' }} />
            {[...'御神籤'].map((c) => <Text key={c} className="font-jp text-[44px] leading-[52px] text-white">{c}</Text>)}
          </Animated.View>
          <T variant="title" className="mt-6">Tire ta chance</T>
          <T variant="body-sm" className="mt-1.5 max-w-xs text-center text-ink-muted">Secoue ton téléphone ou appuie sur le bouton. Kami-sama t’offre {data.exp} EXP et un anime à regarder.</T>
          <View className="mt-auto w-full"><Button size="lg" icon="sparkle" iconWeight="fill" onPress={draw} loading={shaking}>Secouer la boîte</Button></View>
          <T variant="caption" className="mt-3 text-ink-muted">Série de {data.streak} jour{data.streak > 1 ? 's' : ''}</T>
        </View>
      ) : (
        <View className="flex-1 items-center px-6 pt-3.5">
          <View style={{ zIndex: 2, marginBottom: -36 }}><Kami mood="clin" size={150} /></View>
          <Animated.View entering={ZoomIn.springify().damping(12)} className="w-[260px] items-center rounded-md border-y-[10px] border-primary bg-white px-[22px] pb-[22px] pt-10" style={{ shadowColor: '#441EAA', shadowOpacity: 0.2, shadowRadius: 24, elevation: 8 }}>
            <Text className="font-jp text-[44px] text-[#8443FF]">{data.kanji}</Text>
            <T variant="heading" className="mt-2.5 text-[#11133C]">{data.title}</T>
            <T weight="medium" className="mt-2 text-center text-[13px] leading-[19px] text-[#5E6082]">{data.message}</T>
            {data.anime && (
              <>
                <View className="my-4 h-px w-full bg-[rgba(17,19,60,0.08)]" />
                <Pressable onPress={() => router.push(`/anime/${data.anime!.id}`)} className="w-full flex-row items-center gap-2.5">
                  <Img src={data.anime.coverUrl} style={{ width: 44, height: 56, borderRadius: 10 }} />
                  <View><T weight="bold" className="text-[11px] uppercase text-[#6A2EE6]">Anime du jour</T><T weight="bold" className="text-[14px] text-[#11133C]">{data.anime.title}</T></View>
                </Pressable>
              </>
            )}
          </Animated.View>
          {gained != null && <Animated.View entering={ZoomIn.springify()} className="mt-5 rounded-pill bg-primary px-4 py-1.5"><T weight="bold" className="text-white">+{gained} EXP</T></Animated.View>}
          <View className="mt-auto w-full flex-row gap-2.5">
            <Button className="flex-1" icon="share-network" iconWeight="regular" onPress={() => Share.share({ message: `Mon omikuji Tomodachi : ${data.kanji} ${data.title}` })}>Partager</Button>
            <Button className="flex-1" variant="glass" onPress={() => router.back()}>Fermer</Button>
          </View>
          <View className="mt-3 flex-row items-center gap-1"><T variant="caption" className="text-ink-muted">Nouveau tirage demain · série de {data.streak} jours</T><Icon name="fire" size={13} weight="fill" className="text-primary" /></View>
        </View>
      )}
    </View>
  );
}
