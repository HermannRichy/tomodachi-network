import { classLabel, useMe } from '@tomodachi/client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/glass';
import { Avatar, Button, Glass, JpMark, Kami, Overline, T, TopBar } from '@/components/ui';

export default function Senpai() {
  const me = useMe();
  const m = me.data;
  const can = (m?.level ?? 0) >= 10;
  return (
    <Screen>
      <JpMark text="先輩" />
      <TopBar title="Senpai et kohai" />
      <View className="gap-4 px-4 pt-3">
        <View className="overflow-hidden rounded-xl bg-night p-5">
          <T variant="heading" className="text-[20px] text-white">Le parrainage</T>
          <T variant="body-sm" className="mt-1.5 max-w-[230px] text-[#D6D0F9]">Un senpai guide jusqu’à 3 kohai. Chaque niveau gagné par un kohai rapporte de l’EXP aux deux.</T>
          <View style={{ position: 'absolute', right: -10, bottom: -14 }}><Kami mood="clin" size={110} /></View>
        </View>
        <Overline className="px-1">Mon senpai</Overline>
        {m?.senpai ? (
          <Pressable onPress={() => router.push(`/membre/${m.senpai!.username}`)}>
            <Glass className="flex-row items-center gap-3 p-4">
              <Avatar src={m.senpai.avatarUrl} size={52} />
              <View className="flex-1"><T weight="bold">{m.senpai.displayName}</T><T variant="caption" className="text-ink-muted">{classLabel[m.senpai.playerClass]} · niv {m.senpai.level}</T></View>
            </Glass>
          </Pressable>
        ) : (
          <Glass className="p-4"><T variant="body-sm" className="text-ink-muted">Tu n’as pas encore de senpai. Demande à un nakama de niveau 10 ou plus depuis son profil.</T></Glass>
        )}
        <Overline className="px-1">Mes kohai · {m?.stats.kohai ?? 0}/3</Overline>
        <Glass className="items-center gap-3 p-5">
          <T variant="body-sm" className="text-center text-ink-muted">{can ? 'Tu peux parrainer jusqu’à 3 kohai. Partage ton profil aux nouveaux.' : 'Atteins le niveau 10 pour devenir senpai.'}</T>
          {can && <Button size="sm" href="/radar">Trouver des kohai</Button>}
        </Glass>
      </View>
    </Screen>
  );
}
