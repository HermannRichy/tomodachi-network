import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, JpMark, Kami, T } from '@/components/ui';

export default function Offline() {
  return (
    <View className="flex-1 items-center justify-center bg-background px-8">
      <JpMark text="オフライン" />
      <Kami mood="dodo" size={190} />
      <T variant="title" className="mt-2 text-center">Pas de connexion</T>
      <T className="mt-2 text-center text-ink-muted">Kami-sama fait une sieste en attendant le réseau. Vérifie ton Wi-Fi ou tes données mobiles.</T>
      <Button size="lg" className="mt-6" icon="arrows-clockwise" onPress={() => router.replace('/feed')}>Réessayer</Button>
    </View>
  );
}
