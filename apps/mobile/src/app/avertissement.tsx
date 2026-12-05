import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Blobs, Button, Glass, Kami, T } from '@/components/ui';

export default function Warning() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 items-center bg-background px-6" style={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }}>
      <Blobs />
      <Kami mood="agace" size={180} />
      <T variant="overline" className="text-danger">Avertissement 1 sur 3</T>
      <T variant="title" className="mt-1.5 text-center">Kami-sama n’est pas content</T>
      <T className="mt-2 text-center text-ink-muted">Une de tes publications a été signalée par plusieurs nakama et retirée pour non-respect des règles de la communauté.</T>
      <Glass className="mt-5 w-full p-4">
        <T variant="label">Motif</T>
        <T variant="body-sm" className="mt-1 text-ink-muted">Spoiler non masqué sur l’épisode 12 de Lames du crépuscule.</T>
        <T variant="label" className="mt-3">À savoir</T>
        <T variant="body-sm" className="mt-1 text-ink-muted">Au 3e avertissement, ton compte est suspendu 7 jours.</T>
      </Glass>
      <View className="mt-auto w-full gap-2.5">
        <Button size="lg" href="/feed">J’ai compris</Button>
        <Button size="lg" variant="glass" href="/signaler">Contester</Button>
      </View>
    </View>
  );
}
