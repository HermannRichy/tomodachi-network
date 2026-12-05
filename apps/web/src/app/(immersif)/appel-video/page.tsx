import { Suspense } from 'react';
import { Call } from '@/components/call';

export default function VideoCallPage() {
  return <Suspense><Call video /></Suspense>;
}
