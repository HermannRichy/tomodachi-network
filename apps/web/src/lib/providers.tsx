'use client';
import { TomoProvider, createDemoApi, createHttpApi, type TomoApi } from '@tomodachi/client';
import { useState, type ReactNode } from 'react';
import { API_URL, DEMO } from './config';
import { RealtimeProvider } from './realtime';

export function Providers({ children }: { children: ReactNode }) {
  const [api] = useState<TomoApi>(() =>
    DEMO
      ? createDemoApi()
      : createHttpApi({
          baseUrl: API_URL,
          onUnauthorized: () => {
            const p = window.location.pathname;
            if (!['/', '/connexion', '/inscription', '/mot-de-passe', '/verification'].includes(p)) window.location.href = '/connexion';
          },
        }),
  );
  return <TomoProvider api={api}>
      <RealtimeProvider>{children}</RealtimeProvider>
    </TomoProvider>;
}
