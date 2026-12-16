// Temps réel. L'API indique comment se brancher (GET /api/realtime/info) :
// - « socketio » : serveur permanent, socket.io sur /api/socket.io (web : cookie, mobile : jeton) ;
// - « ably » : API serverless, les événements arrivent par Ably, les signaux (frappe, présence) partent en HTTP ;
// - « none » : pas de direct, les écrans se rafraîchissent normalement.
// Dans les trois cas, les écrans utilisent la même interface : on / off / emit / disconnect.
import * as Ably from 'ably';
import { io } from 'socket.io-client';

export interface RealtimeConfig {
  baseUrl: string;
  getToken?: () => Promise<string | null> | string | null;
}

type Listener = (payload: any) => void;

/** Connexion au direct, quelle que soit la technique utilisée par l'API. */
export interface RealtimeConnection {
  on(event: string, listener: Listener): unknown;
  off(event: string, listener: Listener): unknown;
  emit(event: string, payload?: unknown): unknown;
  disconnect(): unknown;
}

/** Ancien nom, gardé pour les écrans existants. */
export type Socket = RealtimeConnection;

type Provider = 'socketio' | 'ably' | 'none';

interface TokenResponse {
  tokenRequest: Ably.TokenRequest | null;
  userChannel: string;
}

/** Petit client HTTP du direct : cookie (web) ou jeton Bearer (mobile). */
function http(config: RealtimeConfig) {
  const base = config.baseUrl.replace(/\/$/, '');
  return async <T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> => {
    const token = await config.getToken?.();
    const headers: Record<string, string> = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(`${base}/api${path}`, { method, headers, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body) });
    if (!res.ok) throw new Error(`Direct : ${path} a répondu ${res.status}`);
    return (await res.json()) as T;
  };
}

/** Écouteurs locaux, rangés par nom d'événement. */
class Listeners {
  private readonly map = new Map<string, Set<Listener>>();
  on(event: string, listener: Listener) {
    if (!this.map.has(event)) this.map.set(event, new Set());
    this.map.get(event)!.add(listener);
  }
  off(event: string, listener: Listener) {
    this.map.get(event)?.delete(listener);
  }
  fire(event: string, payload: unknown) {
    this.map.get(event)?.forEach((l) => l(payload));
  }
}

/** Aucun direct : les écrans fonctionnent, sans mise à jour instantanée. */
function silentConnection(): RealtimeConnection {
  return { on() {}, off() {}, emit() {}, disconnect() {} };
}

function socketIoConnection(config: RealtimeConfig, token: string | null): RealtimeConnection {
  return io(config.baseUrl.replace(/\/$/, ''), {
    path: '/api/socket.io',
    transports: ['websocket'],
    withCredentials: true,
    auth: token ? { token } : undefined,
  });
}

/** Identifiant de watch party envoyé par l'écran (`id` ou `partyId`). */
const partyIdOf = (payload: unknown) => {
  const p = payload as { id?: unknown; partyId?: unknown } | undefined;
  const id = p?.partyId ?? p?.id;
  return typeof id === 'string' ? id : null;
};

async function ablyConnection(config: RealtimeConfig): Promise<RealtimeConnection> {
  const call = http(config);
  const listeners = new Listeners();
  const relay = (message: Ably.InboundMessage) => listeners.fire(message.name ?? '', message.data);

  // Premier jeton récupéré tout de suite pour connaître le salon personnel ; les suivants à la demande d'Ably.
  let pending: TokenResponse | null = await call<TokenResponse>('GET', '/realtime/token');
  if (!pending.tokenRequest) return silentConnection();
  const userChannel = pending.userChannel;

  const client = new Ably.Realtime({
    authCallback: (_params, callback) => {
      const ready = pending;
      pending = null;
      (ready ? Promise.resolve(ready) : call<TokenResponse>('GET', '/realtime/token'))
        .then((t) => callback(null, t.tokenRequest))
        .catch((e: Error) => callback(e.message, null));
    },
    closeOnUnload: true,
  });

  await client.channels.get(userChannel).subscribe(relay);
  void call('POST', '/realtime/presence/ping').catch(() => undefined);

  const parties = new Set<string>();

  return {
    on: (event, listener) => listeners.on(event, listener),
    off: (event, listener) => listeners.off(event, listener),
    emit: (event, payload) => {
      switch (event) {
        case 'typing':
          void call('POST', '/realtime/typing', payload).catch(() => undefined);
          break;
        case 'presence:ping':
          void call('POST', '/realtime/presence/ping').catch(() => undefined);
          break;
        case 'party:join': {
          const id = partyIdOf(payload);
          if (!id || parties.has(id)) break;
          parties.add(id);
          // Nouveau jeton : il inclut la watch party, que l'API n'autorise qu'à ses membres.
          void client.auth
            .authorize()
            .then(() => client.channels.get(`party:${id}`).subscribe(relay))
            .catch(() => parties.delete(id));
          break;
        }
        case 'party:leave': {
          const id = partyIdOf(payload);
          if (!id || !parties.delete(id)) break;
          const channel = client.channels.get(`party:${id}`);
          channel.unsubscribe(relay);
          void channel.detach().catch(() => undefined);
          break;
        }
      }
    },
    disconnect: () => {
      void call('POST', '/realtime/presence/offline').catch(() => undefined);
      client.close();
    },
  };
}

export async function connectRealtime(config: RealtimeConfig): Promise<RealtimeConnection> {
  const call = http(config);
  const provider = await call<{ provider: Provider }>('GET', '/realtime/info')
    .then((r) => r.provider)
    .catch(() => 'socketio' as const);
  if (provider === 'none') return silentConnection();
  if (provider === 'ably') return ablyConnection(config).catch(() => silentConnection());
  return socketIoConnection(config, (await config.getToken?.()) ?? null);
}
