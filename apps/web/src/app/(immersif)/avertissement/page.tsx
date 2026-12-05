import { Button, Card, Kami } from '@/components/ui';

export default function WarningPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-background px-6 pt-[max(env(safe-area-inset-top),48px)] text-center">
      <Kami mood="agace" size={180} />
      <p className="text-overline tracking-[.12em] text-danger uppercase">Avertissement 1 sur 3</p>
      <h1 className="font-display mt-1.5 text-title">Kami-sama n’est pas content</h1>
      <p className="mt-2 max-w-sm text-body text-ink-muted">Une de tes publications a été signalée par plusieurs nakama et retirée pour non-respect des règles de la communauté.</p>
      <Card className="mt-5 w-full max-w-sm p-4 text-left">
        <p className="text-label">Motif</p>
        <p className="mt-1 text-body-sm text-ink-muted">Spoiler non masqué sur l’épisode 12 de Lames du crépuscule.</p>
        <p className="mt-3 text-label">À savoir</p>
        <p className="mt-1 text-body-sm text-ink-muted">Au 3e avertissement, ton compte est suspendu 7 jours.</p>
      </Card>
      <div className="mt-6 flex w-full max-w-sm flex-col gap-2.5 pb-8">
        <Button size="lg" href="/feed">J’ai compris</Button>
        <Button size="lg" variant="glass" href="/signaler?contester=1">Contester</Button>
      </div>
    </div>
  );
}
