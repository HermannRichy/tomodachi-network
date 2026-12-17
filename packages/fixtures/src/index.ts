// Données de démo V3 : affichées par le web et le mobile tant que l'API n'est pas configurée.
// Pseudos, animes, guilds et chiffres sont inventés. Photos libres de droits (Pexels) dans assets/.
// Une image de démo s'écrit « asset:<nom> » : chaque app la résout vers son propre fichier.
import type {
  AnimeView, BadgeView, ChallengeView, CommentView, ConversationSummary, DanmakuView, EpisodeHeat, GuildDetail,
  GuildMemberView, MeView, MessageView, NotificationView, OmikujiView, PostView, ProfileView, RadarEntry,
  SeasonView, TrendView, UserCard, WatchPartyView, WatchlistItem, GrimoireCover, GrimoireYear,
} from '@tomodachi/types';

export const demoPhotos = ['aiko', 'kenji', 'kofi', 'mika', 'moi', 'ren', 'sora', 'yuna', 'chateau', 'crepuscule', 'fuji', 'neon', 'rue', 'torii', 'tour', 'village'] as const;
export type DemoPhoto = (typeof demoPhotos)[number];
const a = (p: DemoPhoto) => `asset:${p}`;
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

const sakura = { id: 'g-sakura', slug: 'sakura-ronin', name: 'Sakura Ronin', emblemColor: '#8443FF' };
const u = (id: string, username: string, displayName: string, photo: DemoPhoto, playerClass: UserCard['playerClass'], level: number, extra: Partial<UserCard> = {}): UserCard => ({
  id, username, displayName, avatarUrl: a(photo), playerClass, level, exp: 50 * level * (level - 1) + 40, powerLevel: (50 * level * (level - 1)) * 3 + level * 100,
  isPrivate: false, bio: null, isStaff: false, guild: null, online: false, ...extra,
});

export const users = {
  shin: u('u-shin', 'shin', 'Shin', 'moi', 'mage', 13, { online: true, guild: { ...sakura, role: 'membre' } }),
  aiko: u('u-aiko', 'aiko_art', 'Aïko', 'aiko', 'mage', 14, { online: true, guild: { ...sakura, role: 'membre' }, bio: 'Fan art tous les vendredis. Mecha et magical girls.' }),
  ren: u('u-ren', 'ren_sensei', 'Ren', 'ren', 'stratege', 12, { guild: { ...sakura, role: 'veteran' }, bio: 'Théories sur les shōnen, critiques sans spoiler. Senpai de deux kohai.' }),
  kenji: u('u-kenji', 'kenji', 'Kenji', 'kenji', 'barde', 9, { online: true, guild: { ...sakura, role: 'officier' }, bio: 'Organisateur officiel des watch parties.' }),
  yuna: u('u-yuna', 'yuna', 'Yuna', 'yuna', 'barde', 6, { online: true, bio: 'Slice of life et cuisine animée.' }),
  sora: u('u-sora', 'sora', 'Sora', 'sora', 'stratege', 21, { online: true, guild: { ...sakura, role: 'chef' }, bio: 'Chef de Sakura Ronin.' }),
  mika: u('u-mika', 'mika', 'Mika', 'mika', 'mage', 2, { online: true, bio: 'Nouvelle ici, conseillez-moi des isekai !' }),
  kofi: u('u-kofi', 'kofi', 'Kofi', 'kofi', 'guerrier', 15, { bio: 'Sport, mecha et nekketsu.' }),
} satisfies Record<string, UserCard>;
export type DemoUser = keyof typeof users;

const anime = (id: string, title: string, photo: DemoPhoto, episodes: number, genres: string[], year = 2026): AnimeView => ({
  id, title, titleNative: null, coverUrl: a(photo), bannerUrl: a(photo), episodes, year, genres, averageScore: 82, status: 'RELEASING', nextEpisodeAt: later(60 * 30),
});
export const animes = {
  lames: anime('demo-lames-du-crepuscule', 'Lames du crépuscule', 'torii', 24, ['Action', 'Fantasy']),
  mecha: anime('demo-mecha-aurora', 'Mecha Aurora', 'neon', 26, ['Mecha', 'Science-fiction']),
  kyoto: anime('demo-esprits-de-kyoto', 'Esprits de Kyoto', 'village', 24, ['Surnaturel', 'Mystère']),
  ronin: anime('demo-le-dernier-ronin', 'Le Dernier Ronin', 'rue', 13, ['Action', 'Historique']),
  fuji: anime('demo-sommet-fuji', 'Au sommet du Fuji', 'fuji', 12, ['Slice of life', 'Aventure']),
  isekai: anime('demo-isekai-boulanger', 'Isekai Boulanger', 'crepuscule', 12, ['Isekai', 'Comédie']),
  lames2: anime('demo-lames-du-crepuscule-2', 'Lames du crépuscule · Saison 2', 'chateau', 12, ['Action', 'Fantasy']),
  hoshizora: anime('demo-academie-hoshizora', 'Académie Hoshizora', 'tour', 12, ['Comédie', 'École'], 2025),
  volley: anime('demo-volley-kaze', 'Volley Kaze', 'rue', 25, ['Sport'], 2025),
  edo: anime('demo-cuisine-d-edo', 'Cuisine d’Edo', 'village', 12, ['Slice of life', 'Cuisine'], 2024),
} satisfies Record<string, AnimeView>;

/** Grimoires de démo : trèfle et magie de chaque membre. */
const grimoireOf: Record<string, GrimoireCover> = {
  shin: { leaves: 4, magic: 'foudre', drawnAt: ago(60 * 24 * 90) },
  aiko_art: { leaves: 4, magic: 'reve', drawnAt: ago(60 * 24 * 120) },
  ren_sensei: { leaves: 3, magic: 'vent', drawnAt: ago(60 * 24 * 200) },
  kenji: { leaves: 3, magic: 'feu', drawnAt: ago(60 * 24 * 160) },
  yuna: { leaves: 3, magic: 'eau', drawnAt: ago(60 * 24 * 60) },
  sora: { leaves: 5, magic: 'cosmos', drawnAt: ago(60 * 24 * 300) },
  mika: { leaves: 3, magic: 'glace', drawnAt: ago(60 * 24 * 3) },
  kofi: { leaves: 3, magic: 'terre', drawnAt: ago(60 * 24 * 100) },
};

export const me: MeView = {
  ...users.shin,
  email: 'shin@tomodachi.app', emailVerified: true, twoFactorEnabled: false, role: 'user', providers: ['credential'], city: 'Cotonou',
  bannerUrl: a('tour'), coins: 420, hideSpoilers: true, pushEnabled: true, onboarded: true, needsUsername: false,
  levelProgress: { level: 13, exp: 7840, current: 40, needed: 1300, nextLevelAt: 9100 },
  stats: { posts: 36, followers: 248, following: 180, kohai: 0 },
  favorites: [animes.lames, animes.kyoto, animes.mecha], senpai: users.ren, unreadNotifications: 5,
  card: { rarity: 'rare', number: '1024' }, grimoire: grimoireOf.shin!, createdAt: ago(60 * 24 * 90),
};

const R = (sugoi: number, kawaii = 0, nani = 0, bof = 0) => ({ sugoi, kawaii, nani, bof });
const post = (p: Partial<PostView> & Pick<PostView, 'id' | 'author' | 'text'>): PostView => ({
  visibility: 'public', layout: 'grid', guild: null, media: [], animes: [], hashtags: [], spoiler: null, versus: null,
  reactions: R(0), myReactions: [], reactedBy: [], commentCount: 0, hidden: false, isMine: false, createdAt: ago(60), ...p,
});

export const posts: PostView[] = [
  post({
    id: 'p-manga', author: users.aiko, text: 'Ma soirée Lames du crépuscule, en trois cases. #LamesDuCrépuscule', layout: 'manga',
    media: [{ id: 'm1', url: a('rue') }, { id: 'm2', url: a('neon') }, { id: 'm3', url: a('crepuscule') }], animes: [animes.lames], hashtags: ['LamesDuCrépuscule'],
    reactions: R(214, 38, 12, 2), myReactions: ['sugoi'], reactedBy: ['Ren', 'Sora'], commentCount: 32, createdAt: ago(120),
  }),
  post({
    id: 'p-versus', author: users.kenji, text: 'Qui gagne en duel ? Argumentez en commentaire. #Versus', hashtags: ['Versus'],
    versus: { left: { label: 'Kaito', sub: 'Lames du crépuscule', mediaUrl: a('rue'), votes: 796 }, right: { label: 'Rin', sub: 'Esprits de Kyoto', mediaUrl: a('village'), votes: 488 }, total: 1284, myVote: null, endsAt: later(60 * 48), closed: false },
    reactions: R(86, 4, 31), reactedBy: ['Yuna', 'Kofi'], commentCount: 86, createdAt: ago(180),
  }),
  post({
    id: 'p-spoiler', author: users.ren, text: 'Je n’en reviens toujours pas.', media: [{ id: 'm4', url: a('torii') }], animes: [animes.lames],
    spoiler: { animeId: animes.lames.id, animeTitle: animes.lames.title, episode: 12, text: null, hidden: true, seen: 8 },
    reactions: R(48, 2, 19), reactedBy: ['Sora'], commentCount: 12, createdAt: ago(240),
  }),
  post({
    id: 'p-critique', author: users.ren, text: 'Critique sans spoiler : Le Dernier Ronin est la meilleure surprise de la saison. Une mise en scène sobre, une bande-son qui reste en tête et un héros enfin crédible. #Critique',
    animes: [animes.ronin], hashtags: ['Critique'], reactions: R(132, 9, 3), reactedBy: ['Aïko', 'Kenji'], commentCount: 18, createdAt: ago(60 * 7),
  }),
  post({
    id: 'p-yuna', author: users.yuna, text: 'J’ai testé la recette de l’épisode 4 d’Au sommet du Fuji. Verdict : délicieux. #AutomneDesYokai', media: [{ id: 'm5', url: a('fuji') }],
    animes: [animes.fuji], hashtags: ['AutomneDesYokai'], reactions: R(41, 77), reactedBy: ['Mika'], commentCount: 9, createdAt: ago(60 * 9),
  }),
  post({
    id: 'p-shin', author: users.shin, text: 'Premier pèlerinage au Fuji. Le décor de l’opening est encore plus beau en vrai. #AutomneDesYokai', media: [{ id: 'm6', url: a('fuji') }, { id: 'm7', url: a('torii') }], layout: 'manga',
    hashtags: ['AutomneDesYokai'], reactions: R(64, 21, 1), reactedBy: ['Aïko', 'Yuna'], commentCount: 7, isMine: true, createdAt: ago(60 * 26),
  }),
  post({
    id: 'p-guild', author: users.kenji, text: 'Watch party ce soir 21 h pour l’épisode 9. Qui est chaud ?', visibility: 'guild', guild: sakura,
    reactions: R(23), reactedBy: ['Aïko'], commentCount: 6, createdAt: ago(60 * 11),
  }),
];

const c = (id: string, author: UserCard, text: string, minutes: number, sugoi: number, extra: Partial<CommentView> = {}): CommentView => ({
  id, postId: 'p-manga', parentId: null, author, text, deleted: false, hidden: false, sugoiCount: sugoi, likedByMe: false, isMine: false, createdAt: ago(minutes), ...extra,
});
export const comments: Record<string, CommentView[]> = {
  'p-manga': [
    c('c1', users.sora, 'Le foreshadowing était là dès l’épisode 3. Regardez bien la scène du pont.', 60, 24, {
      likedByMe: true, replyCount: 1, replies: [c('c2', users.aiko, 'Non ! Je revois tout ce soir.', 52, 3, { parentId: 'c1' })],
    }),
    c('c3', users.yuna, 'L’animation du combat final, quel régal.', 40, 8, { replyCount: 0, replies: [] }),
    c('c4', users.kofi, 'La case du milieu, c’est un fond d’écran direct.', 25, 5, { replyCount: 0, replies: [] }),
  ],
};

export const profiles: Record<string, ProfileView> = Object.fromEntries(
  Object.values(users).map((x) => [x.username, {
    ...x, city: x.username === 'ren_sensei' ? 'Cotonou' : null, bannerUrl: a('tour'),
    levelProgress: { level: x.level, exp: x.exp, current: 1240, needed: 1300, nextLevelAt: x.exp + 60 },
    relation: { isMe: x.id === me.id, following: x.username === 'ren_sensei' ? 'accepted' : 'none', followsYou: true, blocked: false, blockedYou: false },
    canSeeContent: true, online: !!x.online, stats: { posts: 48, followers: 312, following: 120, kohai: x.username === 'ren_sensei' ? 2 : 0 },
    favorites: [animes.lames, animes.ronin, animes.mecha], affinity: { score: 87, common: [animes.lames, animes.mecha] }, senpai: null,
    card: { rarity: x.level >= 20 ? 'epique' : x.level >= 10 ? 'rare' : x.level >= 5 ? 'commune' : 'recrue', number: String(1000 + x.level * 37).slice(-4) },
    badges: [], grimoire: grimoireOf[x.username] ?? null, createdAt: ago(60 * 24 * 200),
  } satisfies ProfileView]),
);

const msg = (id: string, sender: UserCard, text: string | null, minutes: number, extra: Partial<MessageView> = {}): MessageView => ({
  id, conversationId: 'c-aiko', sender, kind: 'text', text, sticker: null, sharedPostId: null, removed: false, isMine: sender.id === me.id, createdAt: ago(minutes), ...extra,
});
export const conversations: ConversationSummary[] = [
  { id: 'c-guild', type: 'guild', guild: { ...sakura, memberCount: 28 }, user: null, lastMessage: msg('mg', users.kenji, 'Watch party ce soir 21 h !', 18, { conversationId: 'c-guild' }), unread: 3, typing: 'Kenji', lastMessageAt: ago(18) },
  { id: 'c-aiko', type: 'direct', guild: null, user: { ...users.aiko, online: true }, lastMessage: msg('ma', users.aiko, 'Je revois tout ce soir, tu viens ?', 40), unread: 1, lastMessageAt: ago(40) },
  { id: 'c-kenji', type: 'direct', guild: null, user: { ...users.kenji, online: true }, lastMessage: msg('mk', users.kenji, 'Tu as vu le trailer de la saison 2 ?', 120, { conversationId: 'c-kenji' }), unread: 0, lastMessageAt: ago(120) },
  { id: 'c-yuna', type: 'direct', guild: null, user: { ...users.yuna, online: true }, lastMessage: msg('my', users.shin, 'La recette de l’épisode 4 marche', 60 * 20, { conversationId: 'c-yuna' }), unread: 0, lastMessageAt: ago(60 * 20) },
  { id: 'c-kofi', type: 'direct', guild: null, user: { ...users.kofi, online: false }, lastMessage: msg('mo', users.kofi, 'Volley Kaze, saison 2 confirmée', 60 * 50, { conversationId: 'c-kofi' }), unread: 0, lastMessageAt: ago(60 * 50) },
];
export const messages: Record<string, MessageView[]> = {
  'c-aiko': [
    msg('a5', users.shin, null, 34, { kind: 'sticker', sticker: 'clin' }),
    msg('a4', users.shin, 'Ok, je rattrape ce soir. Watch party avec la guild ?', 35),
    msg('a3', users.aiko, 'Ma soirée de rattrapage, ambiance parfaite.', 38, { sharedPostId: 'p-manga' }),
    msg('a2', users.shin, 'Pas encore ! J’en suis au 8, pas de spoiler.', 40),
    msg('a1', users.aiko, 'Tu as vu l’épisode 12 ? Je suis encore sous le choc.', 42),
  ],
};

const n = (id: string, type: NotificationView['type'], actor: UserCard | null, title: string, body: string, minutes: number, read = false, data: Record<string, unknown> = {}): NotificationView => ({ id, type, actor, data, title, body, read, createdAt: ago(minutes) });
export const notifications: NotificationView[] = [
  n('n1', 'level_up', null, 'Niveau 13 atteint', 'Kami-sama t’offre 50 pièces.', 10, false, { level: 13, coins: 50 }),
  n('n2', 'reaction', users.aiko, 'Nouvelle réaction', 'Aïko et 12 autres ont réagi Sugoi à ta publication.', 20, false, { kind: 'sugoi', postId: 'p-manga', image: a('neon') }),
  n('n3', 'follow_request', users.mika, 'Demande de nakama', 'Mika veut devenir ton nakama.', 60),
  n('n4', 'comment', users.sora, 'Nouveau commentaire', 'Sora a commenté : « Le foreshadowing était là dès l’épisode 3. »', 120, false, { kind: 'kawaii', postId: 'p-manga', image: a('neon') }),
  n('n5', 'badge_earned', null, 'Nouveau badge', 'Tu as obtenu le badge « Série de 7 jours ».', 300, false, { icon: 'flamme', name: 'Série de 7 jours' }),
  n('n6', 'challenge_completed', null, 'Défi réussi', 'Défi réussi : Commenter 15 publications. Ta récompense t’attend.', 60 * 26, true),
  n('n7', 'guild_join', users.kofi, 'Guild', 'Kofi a rejoint Sakura Ronin.', 60 * 30, true),
];

export const guild: GuildDetail = {
  ...sakura, description: 'La guild des fans de sabre et de shōnen. Watch party chaque samedi.', genre: 'Shōnen', bannerUrl: a('chateau'), isOpen: false,
  memberCount: 28, seasonPoints: 2340, rank: 2, totalGuilds: 14, online: 6,
  leaders: [{ ...users.sora, role: 'chef' }, { ...users.kenji, role: 'officier' }], me: { role: 'membre', seasonPoints: 410 }, requested: false, conversationId: 'c-guild', createdAt: ago(60 * 24 * 120),
};
export const guildMembers: GuildMemberView[] = [
  { ...users.sora, role: 'chef', seasonPoints: 820, joinedAt: ago(60 * 24 * 120) },
  { ...users.ren, role: 'veteran', seasonPoints: 640, joinedAt: ago(60 * 24 * 100) },
  { ...users.kenji, role: 'officier', seasonPoints: 470, joinedAt: ago(60 * 24 * 90) },
  { ...users.shin, role: 'membre', seasonPoints: 410, joinedAt: ago(60 * 24 * 60) },
  { ...users.aiko, role: 'membre', seasonPoints: 380, joinedAt: ago(60 * 24 * 40) },
];
export const guildRanking = [
  { rank: 1, id: 'g-tengu', slug: 'tengu-club', name: 'Tengu Club', emblemColor: '#11133C', memberCount: 31, seasonPoints: 3120 },
  { rank: 2, ...sakura, memberCount: 28, seasonPoints: 2340 },
  { rank: 3, id: 'g-cuisine', slug: 'cuisine-anime', name: 'Cuisine et anime', emblemColor: '#6A2EE6', memberCount: 19, seasonPoints: 1640 },
];

const ch = (id: string, label: string, icon: string, target: number, progress: number, exp: number, label2: string | null, claimed = false): ChallengeView => ({
  id, label, icon, metric: 'x', target, progress, completed: progress >= target, claimed, reward: { exp, coins: 0, label: label2 },
});
export const season: SeasonView = {
  id: 's-yokai', slug: 'automne-des-yokai', name: 'L’Automne des Yokai', hashtag: '#AutomneDesYokai', startsAt: ago(60 * 24 * 20), endsAt: later(60 * 24 * 12),
  daysLeft: 12, elapsed: 0.62, finalReward: 'Carte légendaire Roi Tengu',
  challenges: [
    ch('ch1', 'Commenter 15 publications', 'chat', 15, 15, 100, null),
    ch('ch2', 'Publier 10 critiques', 'pen', 10, 6, 200, 'carte Kitsune'),
    ch('ch3', 'Regarder 20 épisodes', 'tv', 20, 20, 150, null, true),
    ch('ch4', 'Parrainer un kohai', 'users', 1, 0, 250, 'titre Senpai'),
  ],
  completed: 2, guild: { id: sakura.id, name: sakura.name, slug: sakura.slug, rank: 2, seasonPoints: 2340, myPoints: 410, totalGuilds: 14 },
};

const w = (anime: AnimeView, status: WatchlistItem['status'], episode: number, minutes: number, extra: Partial<WatchlistItem> = {}): WatchlistItem => ({
  anime, status, episode, progress: anime.episodes ? Math.min(1, episode / anime.episodes) : null, seals: [], note: null,
  finishedAt: status === 'completed' ? ago(minutes) : null, franchiseId: anime.id, prequelId: null, updatedAt: ago(minutes), ...extra,
});
export const watchlist: WatchlistItem[] = [
  w(animes.lames2, 'watching', 5, 60, { franchiseId: animes.lames.id, prequelId: animes.lames.id }),
  w(animes.kyoto, 'watching', 3, 60 * 30),
  w(animes.mecha, 'watching', 19, 60 * 50, { seals: ['pepite'] }),
  w(animes.lames, 'completed', 24, 60 * 24 * 20, { seals: ['pepite', 'poignant'], note: 'Le duel sur le pont, épisode 12. Rien à ajouter.' }),
  w(animes.ronin, 'completed', 13, 60 * 24 * 7, { seals: ['poignant'] }),
  w(animes.hoshizora, 'completed', 12, 60 * 24 * 40, { seals: ['fou_rire', 'chill'] }),
  w(animes.isekai, 'planned', 0, 60 * 24 * 9),
  w(animes.fuji, 'dropped', 4, 60 * 24 * 30, { seals: ['chill'] }),
];

export const grimoireYear: GrimoireYear = {
  year: new Date().getFullYear(), episodes: 412, completed: 23, activeWeeks: 41, seals: { pepite: 9, poignant: 4, fou_rire: 6, chill: 5 },
};

export const heat: EpisodeHeat = {
  animeId: animes.lames.id, episode: 8, duration: 1440,
  buckets: [3, 4, 4, 5, 6, 6, 7, 10, 9, 8, 9, 12, 11, 10, 14, 19, 16, 12, 10, 12, 13, 14, 18, 20, 14, 8].slice(0, 24), peakAt: 1110, total: 251,
};

export const trends: TrendView[] = [
  { rank: 1, tag: 'automnedesyokai', display: 'AutomneDesYokai', count: 1204 },
  { rank: 2, tag: 'lamesducrepuscule', display: 'LamesDuCrépuscule', count: 864 },
  { rank: 3, tag: 'versus', display: 'Versus', count: 512 },
  { rank: 4, tag: 'isekai', display: 'Isekai', count: 301 },
];

export const omikuji: OmikujiView = {
  day: new Date().toISOString().slice(0, 10), fortune: 'daikichi', kanji: '大吉', title: 'Grande chance',
  message: 'Les étoiles favorisent les rattrapages. Un épisode regardé ce soir te portera chance.', anime: animes.kyoto, exp: 50, claimed: false, streak: 6,
};

export const badges: BadgeView[] = [
  { slug: 'premier-pas', name: 'Premier pas', description: 'Publier pour la première fois.', icon: 'etoile', earnedAt: ago(60 * 24 * 80) },
  { slug: 'sugoi-100', name: 'Sugoi x100', description: 'Recevoir 100 réactions Sugoi.', icon: 'etoile', earnedAt: ago(60 * 24 * 40) },
  { slug: 'kawaii-50', name: 'Kawaii', description: 'Recevoir 50 réactions Kawaii.', icon: 'coeur', earnedAt: ago(60 * 24 * 30) },
  { slug: 'guild', name: 'Compagnon de guild', description: 'Rejoindre une guild.', icon: 'bouclier', earnedAt: ago(60 * 24 * 60) },
  { slug: 'serie-7', name: 'Série de 7 jours', description: 'Tirer l’omikuji 7 jours de suite.', icon: 'flamme', earnedAt: ago(300) },
  { slug: 'pelerin', name: 'Pèlerin', description: 'Récupérer une récompense de défi d’arc.', icon: 'torii', earnedAt: ago(60 * 24 * 3) },
  { slug: 'critique', name: 'Critique', description: 'Publier 10 critiques.', icon: 'etoile', earnedAt: null },
  { slug: 'legende', name: 'Légende en devenir', description: 'Atteindre le niveau 20.', icon: 'couronne', earnedAt: null },
  { slug: 'watch-party', name: 'Spectateur', description: 'Rejoindre une watch party.', icon: 'torii', earnedAt: null },
];

export const radar: RadarEntry[] = [
  { user: users.mika, affinity: 92, common: 5, topAnime: 'Isekai Boulanger' },
  { user: users.aiko, affinity: 88, common: 4, topAnime: 'Lames du crépuscule' },
  { user: users.kofi, affinity: 74, common: 3, topAnime: 'Mecha Aurora' },
  { user: users.yuna, affinity: 69, common: 3, topAnime: 'Au sommet du Fuji' },
  { user: users.kenji, affinity: 55, common: 2, topAnime: 'Lames du crépuscule' },
  { user: users.sora, affinity: 51, common: 2, topAnime: 'Le Dernier Ronin' },
];

export const watchParty: WatchPartyView = {
  id: 'wp-9', title: 'Lames du crépuscule · ép. 9', anime: animes.lames, episode: 9, host: users.kenji, guild: sakura,
  startsAt: ago(14), status: 'live', position: 822, startedAt: ago(14), members: 24, joined: true, isHost: false,
};
const d = (id: string, user: UserCard, text: string, atSeconds: number): DanmakuView => ({ id, user, text, atSeconds, createdAt: ago(10) });
export const danmaku: DanmakuView[] = [
  d('d1', users.kenji, 'Préparez-vous, la scène arrive', 800), d('d2', users.aiko, 'Je tremble déjà', 811), d('d3', users.sora, 'Regardez le reflet dans l’eau', 820),
  d('d4', users.yuna, 'SUGOI !!!', 824), d('d5', users.kofi, 'le thème du premier arc', 826), d('d6', users.mika, 'NANI ?!', 829), d('d7', users.ren, 'je savais que le mentor…', 833),
];

/** Classes de joueur (onboarding isekai). */
export const playerClasses = [
  { id: 'stratege', name: 'Stratège', description: 'Théories, analyses, prédictions.', icon: 'strategy' },
  { id: 'mage', name: 'Mage', description: 'Fan art, cosplay, créations.', icon: 'magic-wand' },
  { id: 'guerrier', name: 'Guerrier', description: 'Débats, versus, compétitions.', icon: 'sword' },
  { id: 'barde', name: 'Barde', description: 'Watch parties et ambiance.', icon: 'music-notes' },
] as const;
