'use client';
import { Button, JpMark, Kami } from '@/components/ui';

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <JpMark text="オフライン" />
      <Kami mood="dodo" size={190} />
      <h1 className="font-display mt-2 text-title">Pas de connexion</h1>
      <p className="mt-2 max-w-xs text-body text-ink-muted">Kami-sama fait une sieste en attendant le réseau. Vérifie ton Wi-Fi ou tes données mobiles.</p>
      <Button size="lg" className="mt-6" icon="arrows-clockwise" onClick={() => location.reload()}>Réessayer</Button>
    </div>
  );
}
