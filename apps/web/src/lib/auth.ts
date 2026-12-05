'use client';
// Client Better Auth : la session vit dans un cookie posé par l'API (SameSite=None en production).
import { createAuthClient } from 'better-auth/react';
import { twoFactorClient, usernameClient } from 'better-auth/client/plugins';
import { API_URL } from './config';

export const auth = createAuthClient({
  baseURL: `${API_URL || 'http://localhost:3001'}/api/auth`,
  fetchOptions: { credentials: 'include' },
  plugins: [usernameClient(), twoFactorClient({ onTwoFactorRedirect: () => { window.location.href = '/deux-facteurs'; } })],
});
