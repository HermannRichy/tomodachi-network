// Thème : clair par défaut, sombre si choisi dans Paramètres (mémorisé sur l'appareil).
// NativeWind suit Appearance : forcer le schéma bascule toutes les classes du design system.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@tomodachi/design-tokens';
import { Appearance, useColorScheme } from 'react-native';

const KEY = 'tomo-theme';
export type Theme = 'light' | 'dark';

const apply = (t: Theme) => Appearance.setColorScheme?.(t);

export async function restoreTheme() {
  try {
    apply((await AsyncStorage.getItem(KEY)) === 'dark' ? 'dark' : 'light');
  } catch {
    apply('light');
  }
}

export function setTheme(t: Theme) {
  apply(t);
  AsyncStorage.setItem(KEY, t).catch(() => {});
}

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

/** Valeurs brutes des couleurs, pour les props qui n'acceptent pas de classe. */
export function useTokens() {
  return colors[useTheme()];
}
