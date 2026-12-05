'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';
import { Icon } from './icon';
import { IconButton, JpMark, Kami } from './ui';
import type { KamiMood } from '@tomodachi/design-tokens';

export function AuthHeader({ title, sub, mood = 'base', back = '/', jp }: { title: string; sub?: ReactNode; mood?: KamiMood; back?: string; jp?: string }) {
  return (
    <>
      {jp && <JpMark text={jp} />}
      <div className="px-5 pt-[max(env(safe-area-inset-top),20px)]"><IconButton icon="arrow-left" label="Retour" href={back} /></div>
      <div className="flex flex-col items-center px-6 pt-2 text-center">
        <Kami mood={mood} size={128} />
        <h1 className="font-display mt-1 text-title">{title}</h1>
        {sub && <p className="mt-1.5 max-w-xs text-body-sm text-ink-muted">{sub}</p>}
      </div>
    </>
  );
}

/** Connexion avec Google, Discord ou Apple (Better Auth côté API). */
export function SocialButtons() {
  const router = useRouter();
  const go = (provider: 'google' | 'discord' | 'apple') => {
    if (DEMO) return router.push('/feed');
    void auth.signIn.social({ provider, callbackURL: `${location.origin}/feed`, newUserCallbackURL: `${location.origin}/isekai` });
  };
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {([['google', 'google-logo', 'Google'], ['discord', 'discord-logo', 'Discord'], ['apple', 'apple-logo', 'Apple']] as const).map(([p, icon, label]) => (
        <button key={p} type="button" onClick={() => go(p)} aria-label={`Continuer avec ${label}`} className="glass flex h-[52px] items-center justify-center gap-2 rounded-pill text-[14px] font-bold">
          <Icon name={icon} size={20} weight="bold" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function Divider({ children = 'ou' }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-caption font-bold text-ink-muted">
      <span className="h-px flex-1 bg-line" />{children}<span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function FootLink({ text, link, href }: { text: string; link: string; href: string }) {
  return <p className="pt-2 pb-8 text-center text-body-sm text-ink-muted">{text} <Link href={href} className="font-bold text-primary-strong">{link}</Link></p>;
}

export const authError = (e: { message?: string; code?: string } | null | undefined) => {
  if (!e) return null;
  const map: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: 'Email ou mot de passe incorrect.',
    USER_ALREADY_EXISTS: 'Un compte existe déjà avec cet email.',
    USERNAME_IS_ALREADY_TAKEN: 'Ce pseudo est déjà pris.',
    EMAIL_NOT_VERIFIED: 'Vérifie ton email avant de te connecter.',
    PASSWORD_TOO_SHORT: 'Le mot de passe doit faire au moins 8 caractères.',
    INVALID_TWO_FACTOR_CODE: 'Code incorrect.',
  };
  return (e.code && map[e.code]) || e.message || 'Une erreur est survenue. Réessaie.';
};
