import { router } from 'expo-router';
import { View } from 'react-native';
import { VeilleScreen } from '@/components/glass';

export default function Sleep() {
  return (
    <View className="flex-1 bg-[#11133C]">
      <VeilleScreen onWake={() => router.replace('/feed')} />
    </View>
  );
}
