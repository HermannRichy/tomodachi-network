'use client';
import { useMe } from '@tomodachi/client';
import { Profile } from '@/components/profile';
import { Skeleton } from '@/components/ui';

export default function MyProfilePage() {
  const me = useMe();
  if (!me.data) return <div className="p-5"><Skeleton className="h-[420px] rounded-xl" /></div>;
  return <Profile username={me.data.username} mine />;
}
