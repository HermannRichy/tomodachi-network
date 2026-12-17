// Le contrat entre les apps et l'API. Deux implémentations : HTTP (vraie API) et démo (données locales).
import type {
  AnimeDetail, AnimeView, BadgeView, CommentView, ConversationSummary, CreatePostInput, DanmakuView, EpisodeHeat,
  GrimoireCover, GrimoireView, GuildDetail, GuildMemberView, ImportMatch, MeView, WatchSeal, MessageView, NotificationView, OmikujiView, Page, PostView, ProfileView,
  RadarEntry, ReactionKind, SeasonView, TrendView, UpdateMeInput, UserCard, VersusView, WatchlistItem, WatchPartyView,
} from '@tomodachi/types';

export type FeedFilter = 'pour-toi' | 'nakama' | 'guilds';
export type GuildRankingRow = { rank: number; id: string; slug: string; name: string; emblemColor: string; memberCount: number; seasonPoints: number };
export interface ReactResult {
  added: boolean;
  reactions: PostView['reactions'];
  myReactions: ReactionKind[];
}

export interface TomoApi {
  readonly demo: boolean;
  me(): Promise<MeView>;
  updateMe(input: Partial<UpdateMeInput>): Promise<MeView>;
  onboarding(input: { username?: string; playerClass: UserCard['playerClass']; animeIds: string[]; followUserIds: string[] }): Promise<MeView>;
  feed(filter: FeedFilter, cursor?: string): Promise<Page<PostView>>;
  post(id: string): Promise<PostView>;
  createPost(input: Partial<CreatePostInput> & { text: string }): Promise<PostView>;
  deletePost(id: string): Promise<{ ok: boolean }>;
  react(id: string, kind: ReactionKind): Promise<ReactResult>;
  vote(id: string, side: 'left' | 'right'): Promise<VersusView>;
  comments(id: string, sort?: 'populaires' | 'recents', cursor?: string): Promise<Page<CommentView>>;
  comment(id: string, text: string, parentId?: string): Promise<CommentView>;
  likeComment(id: string): Promise<{ liked: boolean; sugoiCount: number }>;
  profile(username: string): Promise<ProfileView>;
  userPosts(username: string, cursor?: string): Promise<Page<PostView>>;
  follow(userId: string): Promise<{ following: string }>;
  unfollow(userId: string): Promise<{ following: string }>;
  badges(): Promise<BadgeView[]>;
  radar(): Promise<RadarEntry[]>;
  suggestions(): Promise<(UserCard & { commonAnimes?: number })[]>;
  searchUsers(q: string): Promise<UserCard[]>;
  trends(): Promise<TrendView[]>;
  trendingAnimes(): Promise<AnimeView[]>;
  anime(id: string): Promise<AnimeDetail>;
  heat(id: string, episode: number): Promise<EpisodeHeat>;
  addMoment(id: string, episode: number, atSeconds: number, kind?: ReactionKind): Promise<EpisodeHeat>;
  watchlist(): Promise<WatchlistItem[]>;
  nextEpisode(id: string): Promise<WatchEntryState>;
  /** Grimoire : statut, épisode, sceaux, note d'un anime (l'ajoute s'il n'y est pas). */
  updateEntry(id: string, input: { status?: WatchlistItem['status']; episode?: number; seals?: WatchSeal[]; note?: string | null }): Promise<WatchEntryState>;
  removeEntry(id: string): Promise<{ ok: boolean }>;
  grimoire(): Promise<GrimoireView>;
  drawGrimoire(): Promise<GrimoireCover>;
  importMatch(text: string): Promise<ImportMatch[]>;
  importAnimes(items: { animeId: string; status: WatchlistItem['status']; episode?: number }[]): Promise<{ added: number; skipped: number }>;
  searchAnimes(q: string): Promise<AnimeView[]>;
  conversations(): Promise<ConversationSummary[]>;
  conversation(id: string): Promise<{ id: string; type: 'direct' | 'guild'; guild: ConversationSummary['guild']; user: ConversationSummary['user']; blocked: boolean }>;
  messages(id: string, cursor?: string): Promise<Page<MessageView>>;
  send(id: string, input: { text?: string; sticker?: MessageView['sticker']; sharedPostId?: string }): Promise<MessageView>;
  markRead(id: string): Promise<{ ok: boolean }>;
  openDirect(userId: string): Promise<{ id: string }>;
  notifications(filter?: 'tout' | 'mentions' | 'guild', cursor?: string): Promise<Page<NotificationView>>;
  markNotificationsRead(ids?: string[]): Promise<{ updated: number; unread: number }>;
  myGuild(): Promise<GuildDetail | null>;
  guild(slug: string): Promise<GuildDetail>;
  guildMembers(slug: string): Promise<GuildMemberView[]>;
  guildRanking(): Promise<GuildRankingRow[]>;
  season(): Promise<SeasonView | null>;
  claimChallenge(id: string): Promise<{ exp: number; coins: number; label: string | null }>;
  omikuji(): Promise<OmikujiView>;
  claimOmikuji(): Promise<OmikujiView & { gained?: number }>;
  watchParties(): Promise<WatchPartyView[]>;
  watchParty(id: string): Promise<WatchPartyView>;
  joinParty(id: string): Promise<WatchPartyView>;
  createParty(input: { animeId: string; episode: number; startsAt: string; title?: string; guild?: boolean }): Promise<WatchPartyView>;
  partyState(id: string, action: 'start' | 'pause' | 'resume' | 'seek' | 'end', position?: number): Promise<WatchPartyView>;
  danmaku(id: string, from?: number, to?: number): Promise<DanmakuView[]>;
  sendDanmaku(id: string, text: string, atSeconds: number): Promise<DanmakuView>;
  /** Images : adresse signée R2 puis confirmation. L'envoi du fichier lui-même dépend de la plateforme. */
  report(input: { targetType: 'post' | 'comment' | 'user' | 'message'; targetId: string; reason: 'spoiler' | 'spam' | 'harcelement' | 'choquant' | 'faux' | 'autre'; details?: string }): Promise<unknown>;
  presign(
    kind: 'avatar' | 'banner' | 'post',
    contentType: 'image/jpeg' | 'image/png' | 'image/webp',
    size: number,
  ): Promise<{
    mediaId: string;
    uploadUrl: string;
    headers: Record<string, string>;
    /** PUT du fichier brut (R2) ou formulaire POST avec `fields` et le fichier dans « file » (Cloudinary). */
    method?: 'PUT' | 'POST';
    fields?: Record<string, string>;
  }>;
  confirmUpload(mediaId: string): Promise<{ id: string; url: string | null }>;
}

export interface WatchEntryState {
  status: WatchlistItem['status'];
  episode: number;
  seals?: WatchSeal[];
  note?: string | null;
  finishedAt?: string | null;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues: { field: string | null; message: string }[] = [],
  ) {
    super(message);
  }
}

export interface HttpConfig {
  /** Adresse de l'API, sans « /api » (ex. https://api.tomodachi.app). */
  baseUrl: string;
  /** Mobile : jeton Bearer stocké dans SecureStore. Web : rien (cookie de session). */
  getToken?: () => Promise<string | null> | string | null;
  onUnauthorized?: () => void;
}

const q = (params: Record<string, string | number | undefined>) => {
  const s = Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
  return s ? `?${s}` : '';
};

export function createHttpApi(config: HttpConfig): TomoApi {
  const base = config.baseUrl.replace(/\/$/, '');
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (body !== undefined) headers['content-type'] = 'application/json';
    const token = await config.getToken?.();
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(`${base}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'include' });
    if (res.status === 401) config.onUnauthorized?.();
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string | string[]; issues?: { field: string | null; message: string }[] };
      const message = Array.isArray(err.message) ? err.message.join(' ') : (err.message ?? 'Une erreur est survenue. Réessaie.');
      throw new ApiError(res.status, message, err.issues);
    }
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }
  const get = <T>(p: string) => call<T>('GET', p);
  const post = <T>(p: string, b: unknown = {}) => call<T>('POST', p, b);
  return {
    demo: false,
    me: () => get('/me'),
    updateMe: (input) => call('PATCH', '/me', input),
    onboarding: (input) => post('/me/onboarding', input),
    feed: (filter, cursor) => get(`/feed${q({ filter, cursor })}`),
    post: (id) => get(`/posts/${id}`),
    createPost: (input) => post('/posts', input),
    deletePost: (id) => call('DELETE', `/posts/${id}`),
    react: (id, kind) => post(`/posts/${id}/reactions`, { kind }),
    vote: (id, side) => post(`/posts/${id}/vote`, { side }),
    comments: (id, sort = 'populaires', cursor) => get(`/posts/${id}/comments${q({ sort, cursor })}`),
    comment: (id, text, parentId) => post(`/posts/${id}/comments`, { text, parentId }),
    likeComment: (id) => post(`/comments/${id}/like`),
    profile: (username) => get(`/users/${username}`),
    userPosts: (username, cursor) => get(`/users/${username}/posts${q({ cursor })}`),
    follow: (userId) => post(`/users/${userId}/follow`),
    unfollow: (userId) => call('DELETE', `/users/${userId}/follow`),
    badges: () => get('/me/badges'),
    radar: () => get('/users/radar'),
    suggestions: () => get('/users/suggestions'),
    searchUsers: (text) => get(`/users/search${q({ q: text })}`),
    trends: () => get('/trends'),
    trendingAnimes: () => get('/animes/trending'),
    anime: (id) => get(`/animes/${id}`),
    heat: (id, ep) => get(`/animes/${id}/episodes/${ep}/heat`),
    addMoment: (id, ep, atSeconds, kind = 'sugoi') => post(`/animes/${id}/episodes/${ep}/moments`, { atSeconds, kind }),
    watchlist: () => get('/me/watchlist'),
    nextEpisode: (id) => post(`/animes/${id}/watchlist/next`),
    updateEntry: (id, input) => call('PUT', `/animes/${id}/watchlist`, input),
    removeEntry: (id) => call('DELETE', `/animes/${id}/watchlist`),
    grimoire: () => get('/me/grimoire'),
    drawGrimoire: () => post('/me/grimoire/draw'),
    importMatch: (text) => post('/me/grimoire/import/match', { text }),
    importAnimes: (items) => post('/me/grimoire/import', { items }),
    searchAnimes: (text) => get(`/animes/search${q({ q: text })}`),
    conversations: () => get('/conversations'),
    conversation: (id) => get(`/conversations/${id}`),
    messages: (id, cursor) => get(`/conversations/${id}/messages${q({ cursor })}`),
    send: (id, input) => post(`/conversations/${id}/messages`, input),
    markRead: (id) => post(`/conversations/${id}/read`),
    openDirect: (userId) => post('/conversations/direct', { userId }),
    notifications: (filter = 'tout', cursor) => get(`/notifications${q({ filter, cursor })}`),
    markNotificationsRead: (ids) => post('/notifications/read', { ids }),
    myGuild: async () => (await get<GuildDetail | null>('/me/guild')) ?? null,
    guild: (slug) => get(`/guilds/${slug}`),
    guildMembers: (slug) => get(`/guilds/${slug}/members`),
    guildRanking: () => get('/leaderboard/guilds'),
    season: () => get('/season/current'),
    claimChallenge: (id) => post(`/season/challenges/${id}/claim`),
    omikuji: () => get('/omikuji/today'),
    claimOmikuji: () => post('/omikuji/today/claim'),
    watchParties: () => get('/watch-parties'),
    watchParty: (id) => get(`/watch-parties/${id}`),
    joinParty: (id) => post(`/watch-parties/${id}/join`),
    createParty: (input) => post('/watch-parties', input),
    partyState: (id, action, position) => post(`/watch-parties/${id}/state`, { action, position }),
    danmaku: (id, from = 0, to = 14400) => get(`/watch-parties/${id}/danmaku${q({ from, to })}`),
    sendDanmaku: (id, text, atSeconds) => post(`/watch-parties/${id}/danmaku`, { text, atSeconds }),
    report: (input) => post('/reports', input),
    presign: (kind, contentType, size) => post('/uploads/presign', { kind, contentType, size }),
    confirmUpload: (mediaId) => post(`/uploads/${mediaId}/confirm`),
  };
}
