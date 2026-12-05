import { useMe } from '@tomodachi/client';
import { Screen } from '@/components/glass';
import { Profile } from '@/components/profile';
import { Skeleton } from '@/components/ui';

export default function MyProfile() {
  const me = useMe();
  if (!me.data) return <Screen><Skeleton className="m-5 h-[420px] rounded-xl" /></Screen>;
  return <Profile username={me.data.username} mine />;
}
