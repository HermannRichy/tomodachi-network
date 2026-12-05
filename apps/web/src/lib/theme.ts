'use client';
import { useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark';
const KEY = 'tomo-theme';

/** Clair par défaut ; le mode sombre s'active dans Paramètres et reste mémorisé. */
export function useTheme(): [ThemeChoice, (t: ThemeChoice) => void] {
  const [theme, setTheme] = useState<ThemeChoice>('light');
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light');
    } catch {}
  }, []);
  const apply = (t: ThemeChoice) => {
    setTheme(t);
    document.documentElement.classList.toggle('dark', t === 'dark');
    try {
      localStorage.setItem(KEY, t);
    } catch {}
  };
  return [theme, apply];
}
