// Hooks React Query partagés. L'app fournit l'API (vraie ou démo) via <TomoProvider>.
import { QueryClient, QueryClientProvider, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { MeView, PostView, ReactionKind, WatchlistItem } from '@tomodachi/types';
import type { FeedFilter, TomoApi } from './api';

const ApiContext = createContext<TomoApi | null>(null);

export function TomoProvider({ api, children }: { api: TomoApi; children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <ApiContext.Provider value={api}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </ApiContext.Provider>
  );
}

export function useApi(): TomoApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('TomoProvider manquant');
  return api;
}

export const keys = {
  me: ['me'] as const,
  feed: (f: FeedFilter) => ['feed', f] as const,
  post: (id: string) => ['post', id] as const,
  comments: (id: string) => ['comments', id] as const,
  profile: (u: string) => ['profile', u] as const,
  conversations: ['conversations'] as const,
  messages: (id: string) => ['messages', id] as const,
  notifications: (f: string) => ['notifications', f] as const,
};

export const useMe = () => { const api = useApi(); return useQuery({ queryKey: keys.me, queryFn: () => api.me() }); };

export function useFeed(filter: FeedFilter) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: keys.feed(filter),
    queryFn: ({ pageParam }) => api.feed(filter, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export const usePost = (id: string) => { const api = useApi(); return useQuery({ queryKey: keys.post(id), queryFn: () => api.post(id) }); };
export const useComments = (id: string) => { const api = useApi(); return useQuery({ queryKey: keys.comments(id), queryFn: () => api.comments(id) }); };
export const useProfile = (u: string) => { const api = useApi(); return useQuery({ queryKey: keys.profile(u), queryFn: () => api.profile(u) }); };
export const useUserPosts = (u: string) => { const api = useApi(); return useQuery({ queryKey: ['userPosts', u], queryFn: () => api.userPosts(u) }); };
export const useConversations = () => { const api = useApi(); return useQuery({ queryKey: keys.conversations, queryFn: () => api.conversations() }); };
export const useConversation = (id: string) => { const api = useApi(); return useQuery({ queryKey: ['conversation', id], queryFn: () => api.conversation(id) }); };
export const useMessages = (id: string) => { const api = useApi(); return useQuery({ queryKey: keys.messages(id), queryFn: () => api.messages(id) }); };
export const useNotifications = (f: 'tout' | 'mentions' | 'guild' = 'tout') => { const api = useApi(); return useQuery({ queryKey: keys.notifications(f), queryFn: () => api.notifications(f) }); };
export const useMyGuild = () => { const api = useApi(); return useQuery({ queryKey: ['guild', 'me'], queryFn: () => api.myGuild() }); };
export const useGuildMembers = (slug: string) => { const api = useApi(); return useQuery({ queryKey: ['guild', slug, 'members'], queryFn: () => api.guildMembers(slug), enabled: !!slug }); };
export const useGuildRanking = () => { const api = useApi(); return useQuery({ queryKey: ['guildRanking'], queryFn: () => api.guildRanking() }); };
export const useSeason = () => { const api = useApi(); return useQuery({ queryKey: ['season'], queryFn: () => api.season() }); };
export const useOmikuji = () => { const api = useApi(); return useQuery({ queryKey: ['omikuji'], queryFn: () => api.omikuji() }); };
export const useBadges = () => { const api = useApi(); return useQuery({ queryKey: ['badges'], queryFn: () => api.badges() }); };
export const useRadar = () => { const api = useApi(); return useQuery({ queryKey: ['radar'], queryFn: () => api.radar() }); };
export const useTrends = () => { const api = useApi(); return useQuery({ queryKey: ['trends'], queryFn: () => api.trends() }); };
export const useTrendingAnimes = () => { const api = useApi(); return useQuery({ queryKey: ['animes', 'trending'], queryFn: () => api.trendingAnimes() }); };
export const useAnime = (id: string) => { const api = useApi(); return useQuery({ queryKey: ['anime', id], queryFn: () => api.anime(id) }); };
export const useHeat = (id: string, ep: number) => { const api = useApi(); return useQuery({ queryKey: ['heat', id, ep], queryFn: () => api.heat(id, ep) }); };
export const useWatchlist = () => { const api = useApi(); return useQuery({ queryKey: ['watchlist'], queryFn: () => api.watchlist() }); };
export const useGrimoire = () => { const api = useApi(); return useQuery({ queryKey: ['grimoire'], queryFn: () => api.grimoire() }); };
export const useWatchParty = (id: string) => { const api = useApi(); return useQuery({ queryKey: ['party', id], queryFn: () => api.watchParty(id) }); };
export const useWatchParties = () => { const api = useApi(); return useQuery({ queryKey: ['parties'], queryFn: () => api.watchParties() }); };
export const useDanmaku = (id: string) => { const api = useApi(); return useQuery({ queryKey: ['danmaku', id], queryFn: () => api.danmaku(id) }); };
export const useSuggestions = () => { const api = useApi(); return useQuery({ queryKey: ['suggestions'], queryFn: () => api.suggestions() }); };

/** Met à jour une publication partout où elle est en cache (fil, détail, profil). */
function patchPost(qc: ReturnType<typeof useQueryClient>, id: string, patch: (p: PostView) => PostView) {
  qc.setQueriesData<{ pages: { items: PostView[] }[] }>({ queryKey: ['feed'] }, (d) =>
    d ? { ...d, pages: d.pages.map((pg) => ({ ...pg, items: pg.items.map((p) => (p.id === id ? patch(p) : p)) })) } : d,
  );
  qc.setQueryData<PostView>(keys.post(id), (p) => (p ? patch(p) : p));
}

export function useReact() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: ReactionKind }) => api.react(id, kind),
    onMutate: ({ id, kind }) =>
      patchPost(qc, id, (p) => {
        const had = p.myReactions.includes(kind);
        return { ...p, myReactions: had ? p.myReactions.filter((k) => k !== kind) : [...p.myReactions, kind], reactions: { ...p.reactions, [kind]: p.reactions[kind] + (had ? -1 : 1) } };
      }),
    onSuccess: (r, { id }) => patchPost(qc, id, (p) => ({ ...p, reactions: r.reactions, myReactions: r.myReactions })),
  });
}

export function useVote() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, side }: { id: string; side: 'left' | 'right' }) => api.vote(id, side),
    onSuccess: (versus, { id }) => patchPost(qc, id, (p) => ({ ...p, versus })),
  });
}

export function useComment(postId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ text, parentId }: { text: string; parentId?: string }) => api.comment(postId, text, parentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.comments(postId) });
      patchPost(qc, postId, (p) => ({ ...p, commentCount: p.commentCount + 1 }));
    },
  });
}

export function useLikeComment(postId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.likeComment(id), onSuccess: () => qc.invalidateQueries({ queryKey: keys.comments(postId) }) });
}

export function useSend(conversationId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<TomoApi['send']>[1]) => api.send(conversationId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.messages(conversationId) });
      void qc.invalidateQueries({ queryKey: keys.conversations });
    },
  });
}

export function useCreatePost() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: Parameters<TomoApi['createPost']>[0]) => api.createPost(input), onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }) });
}

export function useClaimOmikuji() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.claimOmikuji(), onSuccess: (o) => { qc.setQueryData(['omikuji'], o); void qc.invalidateQueries({ queryKey: keys.me }); } });
}

export function useClaimChallenge() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.claimChallenge(id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['season'] }); void qc.invalidateQueries({ queryKey: keys.me }); } });
}

export function useUpdateMe() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: Parameters<TomoApi['updateMe']>[0]) => api.updateMe(input), onSuccess: (me) => qc.setQueryData(keys.me, me) });
}

export function useFollow() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, follow }: { userId: string; follow: boolean }) => (follow ? api.follow(userId) : api.unfollow(userId)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export function useMarkNotificationsRead() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.markNotificationsRead(), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['notifications'] }); void qc.invalidateQueries({ queryKey: keys.me }); } });
}

export function useSendDanmaku(partyId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ text, at }: { text: string; at: number }) => api.sendDanmaku(partyId, text, at), onSuccess: () => qc.invalidateQueries({ queryKey: ['danmaku', partyId] }) });
}

export function useAddMoment(animeId: string, episode: number) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: (at: number) => api.addMoment(animeId, episode, at), onSuccess: (h) => qc.setQueryData(['heat', animeId, episode], h) });
}

/** Grimoire : changer un anime (épisode, statut, sceaux, note) avec mise à jour immédiate de la liste. */
export function useUpdateEntry() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<TomoApi['updateEntry']>[1] }) => api.updateEntry(id, input),
    onMutate: ({ id, input }) => {
      qc.setQueryData<WatchlistItem[]>(['watchlist'], (list) =>
        list?.map((w) => {
          if (w.anime.id !== id) return w;
          const episode = input.episode ?? w.episode;
          return { ...w, ...input, episode, progress: w.anime.episodes ? Math.min(1, episode / w.anime.episodes) : null } as WatchlistItem;
        }),
      );
    },
    onSettled: (_r, _e, { id }) => {
      void qc.invalidateQueries({ queryKey: ['watchlist'] });
      void qc.invalidateQueries({ queryKey: ['grimoire'] });
      void qc.invalidateQueries({ queryKey: ['anime', id] });
    },
  });
}

/** « +1 épisode » : la jauge avance tout de suite ; au dernier épisode l'anime passe dans « Vus ». */
export function useNextEpisode() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.nextEpisode(id),
    onMutate: (id) => {
      qc.setQueryData<WatchlistItem[]>(['watchlist'], (list) =>
        list?.map((w) => {
          if (w.anime.id !== id) return w;
          const episode = w.anime.episodes ? Math.min(w.anime.episodes, w.episode + 1) : w.episode + 1;
          return { ...w, episode, progress: w.anime.episodes ? episode / w.anime.episodes : null };
        }),
      );
    },
    onSettled: (_r, _e, id) => {
      void qc.invalidateQueries({ queryKey: ['watchlist'] });
      void qc.invalidateQueries({ queryKey: ['grimoire'] });
      void qc.invalidateQueries({ queryKey: ['anime', id] });
    },
  });
}

export function useDrawGrimoire() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.drawGrimoire(),
    onSuccess: (g) => {
      qc.setQueryData<MeView>(keys.me, (me) => (me ? { ...me, grimoire: g } : me));
      void qc.invalidateQueries({ queryKey: ['grimoire'] });
    },
  });
}

export function useImportAnimes() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: Parameters<TomoApi['importAnimes']>[0]) => api.importAnimes(items),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['watchlist'] });
      void qc.invalidateQueries({ queryKey: ['grimoire'] });
    },
  });
}

/** Regroupe les saisons d'une même série, dans l'ordre (saison précédente d'abord). */
export function groupSeasons(items: WatchlistItem[]): WatchlistItem[][] {
  const groups = new Map<string, WatchlistItem[]>();
  for (const w of items) {
    const g = groups.get(w.franchiseId);
    if (g) g.push(w);
    else groups.set(w.franchiseId, [w]);
  }
  return [...groups.values()].map((g) => {
    if (g.length < 2) return g;
    const ids = new Set(g.map((w) => w.anime.id));
    const depth = (w: WatchlistItem): number => {
      let d = 0;
      let cur: WatchlistItem | undefined = w;
      while (cur?.prequelId && ids.has(cur.prequelId) && d < 12) {
        d++;
        cur = g.find((x) => x.anime.id === cur!.prequelId);
      }
      return d;
    };
    return [...g].sort((a, b) => depth(a) - depth(b));
  });
}
