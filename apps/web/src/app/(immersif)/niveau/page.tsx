'use client';
import { useMe } from '@tomodachi/client';
import { Button, Kami, Progress } from '@/components/ui';

const CONFETTI = Array.from({ length: 28 }, (_, i) => ({ x: (i * 37) % 100, d: (i % 7) * 0.12, s: 6 + (i % 4) * 3, c: ['#8443FF', '#D6D0F9', '#FFFFFF', '#6A2EE6'][i % 4] }));

/** Montée de niveau : Kami-sama en joie, confettis, récompense. */
export default function LevelUpPage() {
  const me = useMe();
  const m = me.data;
  const lp = m?.levelProgress;
  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-[radial-gradient(circle_at_50%_30%,#8443FF,#11133C_70%)] px-6 text-center text-white">
      <style>{'@keyframes fall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(110vh) rotate(540deg)}}'}</style>
      {CONFETTI.map((c, i) => (
        <span key={i} aria-hidden className="absolute top-0 rounded-[2px]" style={{ left: `${c.x}%`, width: c.s, height: c.s * 1.6, background: c.c, animation: `fall ${2.6 + c.d * 4}s linear ${c.d}s infinite` }} />
      ))}
      <p className="font-jp mt-[max(env(safe-area-inset-top),56px)] text-[18px] tracking-[.3em] text-[#D6D0F9]">レベルアップ</p>
      <Kami mood="joie" size={210} className="mt-2" />
      <p className="text-overline tracking-[.14em] text-[#D6D0F9] uppercase">Niveau atteint</p>
      <p className="font-display text-[96px] leading-none font-bold" style={{ textShadow: '0 10px 40px rgba(132,67,255,.8)' }}>{m?.level ?? '…'}</p>
      <p className="mt-3 max-w-xs text-body text-[#E9E6FF]">Kami-sama t’offre <b className="text-white">50 pièces</b>.{(m?.level ?? 0) >= 10 ? ' Tu peux maintenant fonder une guild et devenir senpai.' : ''}</p>
      {lp && (
        <div className="mt-6 w-full max-w-xs">
          <Progress value={lp.current / lp.needed} tone="white" />
          <p className="mt-2 text-caption text-[#D6D0F9]">{lp.current} / {lp.needed} EXP vers le niveau {lp.level + 1}</p>
        </div>
      )}
      <div className="mt-auto flex w-full max-w-xs flex-col gap-2.5 pb-[max(env(safe-area-inset-bottom),32px)]">
        <Button variant="white" size="lg" href="/profil">Voir ma carte</Button>
        <Button variant="ghost" size="lg" href="/feed" className="text-white hover:bg-white/10">Continuer</Button>
      </div>
    </div>
  );
}
