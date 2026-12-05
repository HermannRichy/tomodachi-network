import type { Metadata } from 'next';
import { Button, Img, JpMark, Kami } from '@/components/ui';

export const metadata: Metadata = { title: 'Bienvenue' };

export default function WelcomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <JpMark text="ようこそ" top={140} />
      <div className="relative h-[52dvh] min-h-[380px]">
        {/* Planche de manga en fond */}
        <div className="absolute inset-x-4 top-[max(env(safe-area-inset-top),16px)] bottom-0 grid grid-cols-3 grid-rows-2 gap-1.5">
          <div className="row-span-2 overflow-hidden rounded-[22px_0_0_22px]" style={{ clipPath: 'polygon(0 0,100% 0,82% 100%,0 100%)' }}><Img src="asset:rue" className="h-full w-full" /></div>
          <div className="col-span-2 -ml-6 overflow-hidden rounded-tr-[22px]" style={{ clipPath: 'polygon(10% 0,100% 0,100% 100%,0 100%)' }}><Img src="asset:torii" className="h-full w-full" /></div>
          <div className="-ml-10 overflow-hidden" style={{ clipPath: 'polygon(22% 0,100% 0,90% 100%,0 100%)' }}><Img src="asset:neon" className="h-full w-full" /></div>
          <div className="-ml-4 overflow-hidden rounded-br-[22px]" style={{ clipPath: 'polygon(12% 0,100% 0,100% 100%,0 100%)' }}><Img src="asset:fuji" className="h-full w-full" /></div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(180deg,transparent,var(--tomo-background))]" />
        <Kami mood="joie" size={170} className="absolute -bottom-6 left-1/2 -translate-x-1/2" />
      </div>
      <div className="flex flex-1 flex-col items-center px-6 pt-8 pb-[max(env(safe-area-inset-bottom),28px)] text-center">
        <h1 className="font-display text-display">Tomodachi</h1>
        <p className="mt-2 max-w-xs text-body text-ink-muted">Le réseau social des otakus. Trouve tes nakama, rejoins une guild et vis chaque épisode ensemble.</p>
        <div className="mt-auto flex w-full max-w-sm flex-col gap-2.5 pt-8">
          <Button href="/inscription" size="lg">Commencer l’aventure</Button>
          <Button href="/connexion" size="lg" variant="glass">J’ai déjà un compte</Button>
        </div>
        <p className="mt-4 text-caption text-ink-muted">En continuant, tu acceptes les règles de la communauté.</p>
      </div>
    </div>
  );
}
