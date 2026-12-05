import { timecode, useConversation } from '@tomodachi/client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from './icon';
import { Avatar, cx, Img, T } from './ui';
import { tap } from '@/lib/haptics';

function CallButton({ icon, label, on, onPress, danger }: { icon: IconName; label: string; on?: boolean; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityLabel={label} className="items-center gap-1.5">
      <View className={cx('h-16 w-16 items-center justify-center rounded-full', danger ? 'bg-danger' : on ? 'bg-white' : 'border border-white/40 bg-white/20')}>
        <Icon name={icon} size={26} weight="fill" color={on && !danger ? '#11133C' : '#fff'} />
      </View>
      <T weight="semibold" className="text-[12px] text-white/85">{label}</T>
    </Pressable>
  );
}

/** Appel vocal ou vidéo (l'audio et la vidéo passeront par LiveKit côté API). */
export function Call({ video }: { video: boolean }) {
  const { c = 'c-aiko' } = useLocalSearchParams<{ c?: string }>();
  const conv = useConversation(c);
  const insets = useSafeAreaInsets();
  const [t, setT] = useState(0);
  const [mute, setMute] = useState(false);
  const [cam, setCam] = useState(video);
  const pulse = useSharedValue(1);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), 1000);
    pulse.value = withRepeat(withTiming(1.35, { duration: 1400 }), -1, true);
    return () => clearInterval(i);
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: 1.6 - pulse.value }));
  const user = conv.data?.user;
  return (
    <View className="flex-1 items-center bg-[#11133C]">
      <Img src={user?.avatarUrl} blur={video && cam ? 0 : 40} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: video && cam ? 1 : 0.45 }} />
      <LinearGradient colors={['rgba(17,19,60,.55)', 'rgba(17,19,60,.15)', 'rgba(17,19,60,.9)']} style={{ position: 'absolute', inset: 0 }} />
      <View className="items-center" style={{ paddingTop: insets.top + 60 }}>
        {!(video && cam) && (
          <View className="items-center justify-center">
            <Animated.View style={[{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(132,67,255,.45)' }, ring]} />
            <View className="rounded-full border-4 border-white/30"><Avatar src={user?.avatarUrl} size={140} /></View>
          </View>
        )}
        <T variant="title" className="mt-6 text-white">{user?.displayName ?? conv.data?.guild?.name ?? ''}</T>
        <T variant="body-sm" className="mt-1 text-[#D6D0F9]">{t < 3 ? 'Appel en cours…' : timecode(t)}</T>
      </View>
      {video && (
        <View className="absolute right-4 h-36 w-24 overflow-hidden rounded-lg border-2 border-white/30" style={{ top: insets.top + 16 }}>
          <Img src="asset:moi" style={{ width: '100%', height: '100%' }} />
        </View>
      )}
      <View className="mt-auto flex-row gap-6" style={{ paddingBottom: insets.bottom + 40 }}>
        <CallButton icon={mute ? 'microphone-slash' : 'microphone'} label={mute ? 'Muet' : 'Micro'} on={mute} onPress={() => setMute(!mute)} />
        {video && <CallButton icon={cam ? 'video-camera' : 'video-camera-slash'} label="Caméra" on={!cam} onPress={() => setCam(!cam)} />}
        <CallButton icon="phone-disconnect" label="Raccrocher" danger onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} />
      </View>
    </View>
  );
}
