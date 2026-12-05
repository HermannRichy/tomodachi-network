import { Suspense } from 'react';
import { Call } from '@/components/call';

export default function VoiceCallPage() {
  return <Suspense><Call video={false} /></Suspense>;
}
