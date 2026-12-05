import type { KamiMood } from '@tomodachi/design-tokens';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '@/lib/auth';
import { DEMO } from '@/lib/config';
import { Icon } from './icon';
import { Blobs, IconButton, JpMark, Kami, T } from './ui';

WebBrowser.maybeCompleteAuthSession();

export function AuthScreen({ title, sub, mood = 'base', jp, children, back = true }: { title: string; sub?: ReactNode; mood?: KamiMood; jp?: string; children: ReactNode; back?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Blobs variant={1} />
      {jp && <JpMark text={jp} />}
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <View className="px-5">{back && <IconButton icon="arrow-left" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/bienvenue'))} />}</View>
        <View className="items-center px-6 pt-2">
          <Kami mood={mood} size={124} />
          <T variant="title" className="mt-1 text-center">{title}</T>
          {sub && (typeof sub === 'string' ? <T variant="body-sm" className="mt-1.5 max-w-xs text-center text-ink-muted">{sub}</T> : sub)}
        </View>
        <View className="gap-4 px-6 pt-6">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Google, Discord, Apple : Better Auth ouvre le navigateur et revient dans l'app (schéma tomodachi://). */
export function SocialButtons() {
  const go = async (provider: 'google' | 'discord' | 'apple') => {
    if (DEMO) return router.replace('/feed');
    const res = await auth.signIn.social({ provider, callbackURL: '/feed', newUserCallbackURL: '/isekai' });
    if (!res.error) router.replace('/feed');
  };
  return (
    <View className="flex-row gap-2.5">
      {([['google', 'google-logo', 'Google'], ['discord', 'discord-logo', 'Discord'], ['apple', 'apple-logo', 'Apple']] as const).map(([p, icon, label]) => (
        <Pressable key={p} onPress={() => go(p)} accessibilityLabel={`Continuer avec ${label}`} className="h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-pill border border-line bg-surface active:opacity-70">
          <Icon name={icon} size={20} weight="bold" />
          <T weight="bold" className="text-[13px]">{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Divider() {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-px flex-1 bg-line" />
      <T weight="bold" className="text-caption text-ink-muted">ou</T>
      <View className="h-px flex-1 bg-line" />
    </View>
  );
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
