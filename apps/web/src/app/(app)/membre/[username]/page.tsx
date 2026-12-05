'use client';
import { use } from 'react';
import { useMe } from '@tomodachi/client';
import { Profile } from '@/components/profile';

export default function MemberPage({ params }: PageProps<'/membre/[username]'>) {
  const { username } = use(params);
  const me = useMe();
  return <Profile username={decodeURIComponent(username)} mine={me.data?.username === username} />;
}
