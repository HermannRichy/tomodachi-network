import { users } from '@tomodachi/fixtures';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/icon';
import { Avatar, IconButton, Img, Kami, Pill, T } from '@/components/ui';
import { thump } from '@/lib/haptics';

const chat = [
  { u: users.aiko, t: 'Trop beau ce dessin !' },
  { u: users.kofi, t: 'Tu fais le décor comment ?' },
  { u: users.yuna, t: 'SUGOI' },
];

/** Live d'un nakama (dessin, cosplay, discussion) : la vidéo passera par LiveKit. */
export default function Live() {
  const insets = useSafeAreaInsets();
  const [likes, setLikes] = useState(0);
  return (
    <View className="flex-1 bg-[#11133C]">
      <Img src="asset:crepuscule" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <LinearGradient colors={['rgba(17,19,60,.6)', 'transparent', 'transparent', 'rgba(17,19,60,.9)']} locations={[0, 0.3, 0.55, 1]} style={{ position: 'absolute', inset: 0 }} />
      <View className="flex-row items-center gap-3 px-4" style={{ paddingTop: insets.top + 8 }}>
        <Avatar src={users.aiko.avatarUrl} size={42} ring />
        <View className="flex-1"><T weight="bold" className="text-white">Aïko</T><T variant="caption" className="text-[#D6D0F9]">Fan art en direct</T></View>
        <Pill tone="primary">LIVE</Pill>
        <View className="flex-row items-center gap-1 rounded-pill border border-white/40 bg-white/20 px-2.5 py-1"><Icon name="eye" size={14} color="#fff" /><T weight="bold" className="text-[12px] text-white">312</T></View>
        <IconButton icon="x" label="Quitter le live" variant="light" size={40} onPress={() => router.back()} />
      </View>
      <View className="mt-auto flex-row items-end gap-3 px-4" style={{ paddingBottom: insets.bottom + 20 }}>
        <View className="flex-1 gap-2">
          {chat.map((m, i) => <View key={i} className="flex-row items-center gap-2"><Avatar src={m.u.avatarUrl} size={28} /><T className="flex-1 text-[13.5px] text-white"><T weight="bold" className="text-[13.5px] text-white">{m.u.displayName}</T> {m.t}</T></View>)}
          <View className="mt-1 h-11 justify-center rounded-pill border border-white/40 bg-white/20 px-4"><T variant="body-sm" className="text-white/70">Écris un message…</T></View>
        </View>
        <View className="items-center gap-3">
          <Kami mood="joie" size={64} />
          <Pressable onPress={() => { thump(); setLikes(likes + 1); }} accessibilityLabel="Envoyer un Sugoi" className="h-14 w-14 items-center justify-center rounded-full bg-[#8443FF]"><Icon name="sparkle" size={26} weight="fill" color="#fff" /></Pressable>
          <T weight="bold" className="text-[12px] text-white">{likes}</T>
        </View>
      </View>
    </View>
  );
}
