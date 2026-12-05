import { useMe } from '@tomodachi/client';
import { kamiMoods } from '@tomodachi/design-tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { Screen } from '@/components/glass';
import { Icon } from '@/components/icon';
import { Badge3D, Button, Glass, JpMark, Kami, Overline, T, TopBar } from '@/components/ui';

const frames = [
  { id: 'aurore', name: 'Cadre Aurore', price: 120, colors: ['#8443FF', '#D6D0F9', '#FFFFFF'] as const },
  { id: 'nuit', name: 'Cadre Nuit', price: 150, colors: ['#11133C', '#8443FF', '#11133C'] as const },
  { id: 'lilas', name: 'Cadre Lilas', price: 90, colors: ['#D6D0F9', '#FFFFFF', '#D6D0F9'] as const },
];

export default function Shop() {
  const me = useMe();
  return (
    <Screen>
      <JpMark text="ショップ" />
      <TopBar title="Boutique" right={<View className="h-11 flex-row items-center gap-1.5 rounded-pill border border-line bg-surface px-3.5"><Icon name="coins" size={18} weight="fill" className="text-primary" /><T weight="bold">{me.data?.coins ?? 0}</T></View>} />
      <View className="gap-5 px-4 pt-3">
        <Glass className="flex-row items-center gap-3 p-4">
          <Kami mood="joie" size={70} animated={false} />
          <T variant="body-sm" className="flex-1 text-ink-muted">Gagne des pièces en montant de niveau et en finissant les défis d’arc. Les achats arrivent avec la prochaine mise à jour de l’API.</T>
        </Glass>
        <Overline className="px-1">Stickers Kami-sama</Overline>
        <View className="flex-row flex-wrap gap-2">
          {kamiMoods.map((m) => (
            <Glass key={m} className="items-center gap-1 p-2" style={{ width: '23%' }} radius={20}>
              <Kami mood={m} size={60} animated={false} />
              <T weight="bold" className="text-[11px] text-primary-strong">Offert</T>
            </Glass>
          ))}
        </View>
        <Overline className="px-1">Cadres d’avatar</Overline>
        <View className="flex-row gap-2.5">
          {frames.map((f) => (
            <Glass key={f.id} className="flex-1 items-center gap-2 p-3" radius={22}>
              <LinearGradient colors={f.colors} style={{ width: 64, height: 64, borderRadius: 32, padding: 3 }}><View className="flex-1 rounded-full bg-surface" /></LinearGradient>
              <T weight="bold" className="text-center text-[12px]">{f.name}</T>
              <Button size="sm" variant="soft" disabled block>{`${f.price}`}</Button>
            </Glass>
          ))}
        </View>
        <Overline className="px-1">Badges spéciaux</Overline>
        <Glass className="flex-row items-center gap-3 p-4">
          <Badge3D icon="couronne" size={64} />
          <View className="flex-1"><T weight="bold">Couronne de saison</T><T variant="caption" className="text-ink-muted">Réservée à la guild gagnante de l’arc.</T></View>
        </Glass>
      </View>
    </Screen>
  );
}
