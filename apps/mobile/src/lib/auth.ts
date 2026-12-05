// Better Auth sur mobile : la session est gardée dans SecureStore, l'API la reçoit en jeton Bearer.
import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import { twoFactorClient, usernameClient } from 'better-auth/client/plugins';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';

export const auth = createAuthClient({
  baseURL: `${API_URL || 'http://localhost:3001'}/api/auth`,
  plugins: [expoClient({ scheme: 'tomodachi', storagePrefix: 'tomodachi', storage: SecureStore }), usernameClient(), twoFactorClient()],
});

/** Jeton de session pour l'API et le socket (valeur du cookie de session Better Auth). */
export async function sessionToken(): Promise<string | null> {
  try {
    const cookie = await auth.getCookie();
    const m = cookie.match(/session_token=([^;]+)/);
    return m ? decodeURIComponent(m[1]!) : null;
  } catch {
    return null;
  }
}
