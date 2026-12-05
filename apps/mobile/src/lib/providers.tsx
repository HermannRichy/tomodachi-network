import { createDemoApi, createHttpApi, TomoProvider, type TomoApi } from '@tomodachi/client';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { sessionToken } from './auth';
import { API_URL, DEMO } from './config';
import { RealtimeProvider } from './realtime';

export function Providers({ children }: { children: ReactNode }) {
  const [api] = useState<TomoApi>(() =>
    DEMO ? createDemoApi() : createHttpApi({ baseUrl: API_URL, getToken: sessionToken, onUnauthorized: () => router.replace('/connexion') }),
  );
  return (
    <TomoProvider api={api}>
      <RealtimeProvider>{children}</RealtimeProvider>
    </TomoProvider>
  );
}
