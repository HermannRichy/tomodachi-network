// Temps réel : socket.io sur /api/socket.io. Le web passe par le cookie, le mobile par le jeton.
import { io, type Socket } from 'socket.io-client';

export interface RealtimeConfig {
  baseUrl: string;
  getToken?: () => Promise<string | null> | string | null;
}

export async function connectRealtime(config: RealtimeConfig): Promise<Socket> {
  const token = await config.getToken?.();
  return io(config.baseUrl.replace(/\/$/, ''), {
    path: '/api/socket.io',
    transports: ['websocket'],
    withCredentials: true,
    auth: token ? { token } : undefined,
  });
}

export type { Socket };
