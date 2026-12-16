// Temps réel (socket.io ou Ably, selon l'API) : messages, notifications, watch parties. Aucun direct en mode démo.
import { useQueryClient } from '@tanstack/react-query';
import { connectRealtime, keys, type Socket } from '@tomodachi/client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { sessionToken } from './auth';
import { API_URL, DEMO } from './config';

const Ctx = createContext<Socket | null>(null);
export const useSocket = () => useContext(Ctx);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);
  useEffect(() => {
    if (DEMO) return;
    let s: Socket | null = null;
    let alive = true;
    connectRealtime({ baseUrl: API_URL, getToken: sessionToken }).then((sock) => {
      if (!alive) return sock.disconnect();
      s = sock;
      sock.on('message:new', (m: { conversationId: string }) => {
        void qc.invalidateQueries({ queryKey: keys.messages(m.conversationId) });
        void qc.invalidateQueries({ queryKey: keys.conversations });
      });
      sock.on('notification:new', () => {
        void qc.invalidateQueries({ queryKey: ['notifications'] });
        void qc.invalidateQueries({ queryKey: keys.me });
      });
      setSocket(sock);
    });
    const ping = setInterval(() => s?.emit('presence:ping'), 60_000);
    return () => {
      alive = false;
      clearInterval(ping);
      s?.disconnect();
    };
  }, [qc]);
  return <Ctx.Provider value={socket}>{children}</Ctx.Provider>;
}
