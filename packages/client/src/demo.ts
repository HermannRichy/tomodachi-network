// Mode démo : mêmes réponses que l'API, servies depuis @tomodachi/fixtures et modifiées en mémoire
// (réagir, voter, écrire, récupérer une récompense…) pour que l'app reste vivante sans serveur.
import * as F from '@tomodachi/fixtures';
import type { CommentView, MessageView, PostView, ReactionKind } from '@tomodachi/types';
import type { TomoApi } from './api';
import { detectSpoilerEpisode } from './format';

const wait = <T>(value: T, ms = 160): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(value)), ms));
const page = <T>(items: T[]) => ({ items, nextCursor: null });
const now = () => new Date().toISOString();

export function createDemoApi(): TomoApi {
  const posts: PostView[] = structuredClone(F.posts);
  const comments: Record<string, CommentView[]> = structuredClone(F.comments);
  const messages: Record<string, MessageView[]> = structuredClone(F.messages);
  const conversations = structuredClone(F.conversations);
  const notifications = structuredClone(F.notifications);
  const season = structuredClone(F.season);
  const me = structuredClone(F.me);
  let omikuji = structuredClone(F.omikuji);
  const danmaku = structuredClone(F.danmaku);
  const find = (id: string) => {
    const p = posts.find((x) => x.id === id);
    if (!p) throw new Error('Cette publication est introuvable.');
    return p;
  };
  return {
    demo: true,
    me: () => wait(me),
    updateMe: async (input) => {
      Object.assign(me, {
        displayName: input.displayName ?? me.displayName, bio: input.bio ?? me.bio, city: input.city ?? me.city,
        playerClass: input.playerClass ?? me.playerClass, isPrivate: input.isPrivate ?? me.isPrivate,
        hideSpoilers: input.hideSpoilers ?? me.hideSpoilers, pushEnabled: input.pushEnabled ?? me.pushEnabled,
      });
      return wait(me);
    },
    onboarding: async (input) => {
      Object.assign(me, { playerClass: input.playerClass, onboarded: true });
      return wait(me);
    },
    feed: async (filter) =>
      wait(page(filter === 'guilds' ? posts.filter((p) => p.guild) : filter === 'nakama' ? posts.filter((p) => ['u-ren', 'u-aiko', 'u-kenji'].includes(p.author.id)) : posts)),
    post: async (id) => wait(find(id)),
    createPost: async (input) => {
      const ep = input.spoiler?.episode ?? null;
      const p: PostView = {
        id: `p-${Date.now()}`, author: F.users.shin, text: input.text, visibility: input.visibility ?? 'public', layout: input.layout ?? 'grid', guild: null, media: [], animes: [], hashtags: [],
        spoiler: ep ? { animeId: input.spoiler!.animeId, animeTitle: null, episode: ep, text: input.spoiler!.text ?? null, hidden: false, seen: ep } : null,
        versus: input.versus ? { left: { label: input.versus.left.label, sub: input.versus.left.sub ?? null, mediaUrl: null, votes: 0 }, right: { label: input.versus.right.label, sub: input.versus.right.sub ?? null, mediaUrl: null, votes: 0 }, total: 0, myVote: null, endsAt: new Date(Date.now() + 48 * 3600_000).toISOString(), closed: false } : null,
        reactions: { sugoi: 0, kawaii: 0, nani: 0, bof: 0 }, myReactions: [], reactedBy: [], commentCount: 0, hidden: false, isMine: true, createdAt: now(),
      };
      posts.unshift(p);
      return wait(p);
    },
    deletePost: async (id) => {
      const i = posts.findIndex((p) => p.id === id);
      if (i >= 0) posts.splice(i, 1);
      return wait({ ok: true });
    },
    react: async (id, kind: ReactionKind) => {
      const p = find(id);
      const had = p.myReactions.includes(kind);
      p.myReactions = had ? p.myReactions.filter((k) => k !== kind) : [...p.myReactions, kind];
      p.reactions[kind] += had ? -1 : 1;
      return wait({ added: !had, reactions: p.reactions, myReactions: p.myReactions }, 80);
    },
    vote: async (id, side) => {
      const v = find(id).versus!;
      if (v.myVote !== side) {
        if (v.myVote) v[v.myVote].votes--;
        else v.total++;
        v[side].votes++;
        v.myVote = side;
      }
      return wait(v, 80);
    },
    comments: async (id) => wait(page(comments[id] ?? [])),
    comment: async (id, text, parentId) => {
      const c: CommentView = { id: `c-${Date.now()}`, postId: id, parentId: parentId ?? null, author: F.users.shin, text, deleted: false, hidden: false, sugoiCount: 0, likedByMe: false, isMine: true, createdAt: now(), replies: [], replyCount: 0 };
      const list = (comments[id] ??= []);
      const parent = parentId ? list.find((x) => x.id === parentId) : null;
      if (parent) (parent.replies ??= []).push(c);
      else list.unshift(c);
      find(id).commentCount++;
      return wait(c);
    },
    likeComment: async (id) => {
      const all = Object.values(comments).flat().flatMap((c) => [c, ...(c.replies ?? [])]);
      const c = all.find((x) => x.id === id)!;
      c.likedByMe = !c.likedByMe;
      c.sugoiCount += c.likedByMe ? 1 : -1;
      return wait({ liked: c.likedByMe, sugoiCount: c.sugoiCount }, 60);
    },
    profile: async (username) => {
      const p = F.profiles[username] ?? F.profiles.ren_sensei!;
      return wait({ ...p, badges: F.badges.filter((b) => b.earnedAt) });
    },
    userPosts: async (username) => wait(page(posts.filter((p) => p.author.username === username))),
    follow: async () => wait({ following: 'accepted' }),
    unfollow: async () => wait({ following: 'none' }),
    badges: () => wait(F.badges),
    radar: () => wait(F.radar),
    suggestions: () => wait([{ ...F.users.mika, commonAnimes: 3 }, { ...F.users.kofi, commonAnimes: 2 }]),
    searchUsers: async (text) => wait(Object.values(F.users).filter((x) => x.displayName.toLowerCase().includes(text.toLowerCase()) || x.username.includes(text.toLowerCase()))),
    trends: () => wait(F.trends),
    trendingAnimes: () => wait(Object.values(F.animes)),
    anime: async (id) => {
      const a = Object.values(F.animes).find((x) => x.id === id) ?? F.animes.lames;
      const w = F.watchlist.find((x) => x.anime.id === a.id);
      return wait({ ...a, description: 'Une lame, une promesse et un pont au crépuscule. Kaito traque le traître qui a brisé son clan.', stats: { fans: 1204, watching: 864 }, me: { favorite: true, watchlist: w ? { status: w.status, episode: w.episode } : null } });
    },
    heat: () => wait(F.heat),
    addMoment: async (_id, _ep, atSeconds) => {
      const h = F.heat;
      h.buckets[Math.min(23, Math.floor((atSeconds / h.duration) * 24))]!++;
      h.total++;
      return wait(h, 60);
    },
    watchlist: () => wait(F.watchlist),
    nextEpisode: async (id) => {
      const w = F.watchlist.find((x) => x.anime.id === id);
      if (w) w.episode = Math.min(w.anime.episodes ?? 99, w.episode + 1);
      return wait({ status: w?.status ?? 'watching', episode: w?.episode ?? 1 });
    },
    conversations: () => wait(conversations),
    conversation: async (id) => {
      const c = conversations.find((x) => x.id === id) ?? conversations[1]!;
      return wait({ id: c.id, type: c.type, guild: c.guild, user: c.user, blocked: false });
    },
    messages: async (id) => wait(page(messages[id] ?? [])),
    send: async (id, input) => {
      const m: MessageView = { id: `m-${Date.now()}`, conversationId: id, sender: F.users.shin, kind: input.sticker ? 'sticker' : 'text', text: input.text || null, sticker: input.sticker ?? null, sharedPostId: input.sharedPostId ?? null, removed: false, isMine: true, createdAt: now() };
      (messages[id] ??= []).unshift(m);
      const c = conversations.find((x) => x.id === id);
      if (c) Object.assign(c, { lastMessage: m, lastMessageAt: m.createdAt });
      return wait(m, 60);
    },
    markRead: async (id) => {
      const c = conversations.find((x) => x.id === id);
      if (c) c.unread = 0;
      return wait({ ok: true }, 20);
    },
    openDirect: async (userId) => wait({ id: conversations.find((c) => c.user?.id === userId)?.id ?? 'c-aiko' }),
    notifications: async (filter = 'tout') =>
      wait(page(filter === 'mentions' ? notifications.filter((x) => ['comment', 'reply'].includes(x.type)) : filter === 'guild' ? notifications.filter((x) => x.type.startsWith('guild')) : notifications)),
    markNotificationsRead: async () => {
      notifications.forEach((x) => (x.read = true));
      me.unreadNotifications = 0;
      return wait({ updated: notifications.length, unread: 0 });
    },
    myGuild: () => wait(F.guild),
    guild: () => wait(F.guild),
    guildMembers: () => wait(F.guildMembers),
    guildRanking: () => wait(F.guildRanking),
    season: () => wait(season),
    claimChallenge: async (id) => {
      const c = season.challenges.find((x) => x.id === id)!;
      c.claimed = true;
      me.exp += c.reward.exp;
      return wait({ exp: c.reward.exp, coins: c.reward.coins, label: c.reward.label });
    },
    omikuji: () => wait(omikuji),
    claimOmikuji: async () => {
      omikuji = { ...omikuji, claimed: true, streak: omikuji.streak + 1 };
      me.exp += omikuji.exp;
      return wait({ ...omikuji, gained: omikuji.exp });
    },
    watchParties: () => wait([F.watchParty]),
    watchParty: () => wait(F.watchParty),
    joinParty: () => wait({ ...F.watchParty, joined: true }),
    createParty: async (input) => {
      const a = Object.values(F.animes).find((x) => x.id === input.animeId) ?? F.animes.lames;
      return wait({ ...F.watchParty, id: `wp-${Date.now()}`, anime: a, episode: input.episode, title: input.title ?? `${a.title} · ép. ${input.episode}`, host: F.users.shin, isHost: true, joined: true, status: 'scheduled', position: 0, startedAt: null, members: 1, startsAt: input.startsAt });
    },
    partyState: async (_id, action, position) => wait({ ...F.watchParty, isHost: true, status: action === 'pause' ? 'paused' : action === 'end' ? 'ended' : 'live', position: position ?? F.watchParty.position }),
    danmaku: () => wait(danmaku),
    sendDanmaku: async (_id, text, atSeconds) => {
      const d = { id: `d-${Date.now()}`, user: F.users.shin, text, atSeconds, createdAt: now() };
      danmaku.push(d);
      return wait(d, 40);
    },
    report: async () => wait({ ok: true }),
    presign: async () => wait({ mediaId: `demo-${Date.now()}`, uploadUrl: '', headers: {} }),
    confirmUpload: async (mediaId) => wait({ id: mediaId, url: null }),
  };
}

export { detectSpoilerEpisode };
