import { useMe } from '@tomodachi/client';
import { useLocalSearchParams } from 'expo-router';
import { Profile } from '@/components/profile';

export default function Member() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const me = useMe();
  return <Profile username={username} mine={me.data?.username === username} />;
}
