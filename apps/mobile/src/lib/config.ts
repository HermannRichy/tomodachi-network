import Constants from 'expo-constants';

/** Adresse de l'API (sans /api), fournie par EXPO_PUBLIC_API_URL. Vide : mode démo avec les données d'exemple. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? '').replace(/\/$/, '');
export const DEMO = !API_URL;
