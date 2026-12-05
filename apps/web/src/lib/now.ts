'use client';
import { useEffect, useState } from 'react';

/** L'heure actuelle, rafraîchie à intervalle régulier (les composants restent purs). */
export function useNow(every = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}
