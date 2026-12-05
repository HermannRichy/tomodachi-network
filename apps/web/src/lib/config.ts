/** Adresse de l'API (sans /api). Vide : l'app tourne en mode démo avec les données d'exemple. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export const DEMO = !API_URL;
