import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { AppModule } from './app.module.js';
import type { Auth } from './auth/auth.js';
import { threshold } from './gamification/levels.js';
import type { PlayerClass } from './generated/prisma/client.js';
import { PrismaService } from './prisma/prisma.service.js';

// Données de démonstration : membres, animes, guilds, publications et l'arc « L'Automne des Yokai ».
// Lancement : `pnpm --filter @tomodachi/backend db:seed` (ou `node dist/seed.js` dans le conteneur).
// Sans danger si on le relance : ce qui existe déjà est conservé.

process.env.JOBS_ENABLED = 'false';
const PASSWORD = process.env.SEED_PASSWORD ?? 'Tomodachi2026!';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'kami-sama@tomodachi.app';

const MEMBERS: { username: string; name: string; level: number; cls: PlayerClass; bio: string; city?: string }[] = [
  { username: 'kami_sama', name: 'Kami-sama', level: 30, cls: 'mage', bio: 'Je veille sur ce monde. Respecte les nakama.' },
  { username: 'ren_sensei', name: 'Ren', level: 12, cls: 'stratege', bio: 'Stratège à Cotonou. Théories sur les shōnen, critiques sans spoiler.', city: 'Cotonou' },
  { username: 'aiko_art', name: 'Aïko', level: 14, cls: 'mage', bio: 'Fan art tous les vendredis. Mecha et magical girls.' },
  { username: 'kenji', name: 'Kenji', level: 9, cls: 'barde', bio: 'Organisateur officiel des watch parties.' },
  { username: 'yuna', name: 'Yuna', level: 6, cls: 'barde', bio: 'Slice of life et cuisine animée.' },
  { username: 'sora', name: 'Sora', level: 21, cls: 'stratege', bio: 'Senpai de la guild Sakura Ronin.' },
  { username: 'mika', name: 'Mika', level: 2, cls: 'mage', bio: 'Nouvelle ici, conseillez-moi des isekai !' },
  { username: 'kofi', name: 'Kofi', level: 15, cls: 'guerrier', bio: 'Sport, mecha et nekketsu.' },
];

const ANIMES = [
  { id: 'demo-lames-du-crepuscule', title: 'Lames du crépuscule', episodes: 24, genres: ['Action', 'Fantasy'] },
  { id: 'demo-academie-hoshizora', title: 'Académie Hoshizora', episodes: 12, genres: ['Comédie', 'École'] },
  { id: 'demo-le-dernier-ronin', title: 'Le Dernier Ronin', episodes: 13, genres: ['Action', 'Historique'] },
  { id: 'demo-mecha-aurora', title: 'Mecha Aurora', episodes: 26, genres: ['Mecha', 'Science-fiction'] },
  { id: 'demo-cuisine-d-edo', title: "Cuisine d'Edo", episodes: 12, genres: ['Slice of life', 'Cuisine'] },
  { id: 'demo-esprits-de-kyoto', title: 'Esprits de Kyoto', episodes: 24, genres: ['Surnaturel', 'Mystère'] },
  { id: 'demo-volley-kaze', title: 'Volley Kaze', episodes: 25, genres: ['Sport'] },
  { id: 'demo-isekai-boulanger', title: 'Isekai Boulanger', episodes: 12, genres: ['Isekai', 'Comédie'] },
];

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const prisma = app.get(PrismaService);
  const auth = app.get<AuthService<Auth>>(AuthService);
  const ids: Record<string, string> = {};

  for (const a of ANIMES) {
    await prisma.anime.upsert({ where: { id: a.id }, create: { ...a, year: 2026, status: 'RELEASING' }, update: {} });
  }

  for (const m of MEMBERS) {
    const email = m.username === 'kami_sama' ? ADMIN_EMAIL : `${m.username.replace('_', '.')}@demo.tomodachi.app`;
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      await auth.api.signUpEmail({ body: { email, password: PASSWORD, name: m.name, username: m.username } });
      user = await prisma.user.findUniqueOrThrow({ where: { email } });
    }
    ids[m.username] = user.id;
    await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true, role: m.username === 'kami_sama' ? 'admin' : user.role } });
    const exp = threshold(m.level) + 40;
    await prisma.profile.update({
      where: { userId: user.id },
      data: { displayName: m.name, bio: m.bio, city: m.city, playerClass: m.cls, exp, level: m.level, coins: 300 + m.level * 20, onboardedAt: new Date() },
    });
  }

  const favorites: Record<string, string[]> = {
    ren_sensei: ['demo-lames-du-crepuscule', 'demo-le-dernier-ronin', 'demo-mecha-aurora'],
    aiko_art: ['demo-lames-du-crepuscule', 'demo-mecha-aurora', 'demo-esprits-de-kyoto'],
    kenji: ['demo-lames-du-crepuscule', 'demo-volley-kaze'],
    yuna: ['demo-cuisine-d-edo', 'demo-academie-hoshizora'],
    sora: ['demo-lames-du-crepuscule', 'demo-le-dernier-ronin'],
    mika: ['demo-isekai-boulanger'],
    kofi: ['demo-volley-kaze', 'demo-mecha-aurora'],
  };
  for (const [u, list] of Object.entries(favorites)) {
    await prisma.favoriteAnime.createMany({ data: list.map((animeId) => ({ userId: ids[u]!, animeId })), skipDuplicates: true });
  }
  await prisma.watchlistEntry.createMany({
    data: [
      { userId: ids.ren_sensei!, animeId: 'demo-lames-du-crepuscule', episode: 8 },
      { userId: ids.aiko_art!, animeId: 'demo-lames-du-crepuscule', episode: 12 },
      { userId: ids.mika!, animeId: 'demo-isekai-boulanger', episode: 3 },
      { userId: ids.kofi!, animeId: 'demo-volley-kaze', episode: 25, status: 'completed' },
    ],
    skipDuplicates: true,
  });
  // Grimoires des membres de démo (Kami-sama a bien sûr le trèfle à cinq feuilles).
  const grimoires: Record<string, [number, string]> = {
    kami_sama: [5, 'lumiere'], ren_sensei: [3, 'vent'], aiko_art: [4, 'reve'], kenji: [3, 'foudre'],
    yuna: [3, 'eau'], sora: [4, 'feu'], mika: [3, 'glace'], kofi: [3, 'terre'],
  };
  await prisma.grimoire.createMany({
    data: Object.entries(grimoires).map(([u, [leaves, magic]]) => ({ userId: ids[u]!, leaves, magic })),
    skipDuplicates: true,
  });

  // Tout le monde suit tout le monde, sauf Mika qui débute.
  const follows = Object.keys(ids).flatMap((a) =>
    Object.keys(ids).filter((b) => a !== b && a !== 'mika' && b !== 'mika').map((b) => ({ followerId: ids[a]!, followingId: ids[b]! })),
  );
  await prisma.follow.createMany({ data: follows, skipDuplicates: true });
  await prisma.mentorship.upsert({ where: { kohaiId: ids.mika! }, create: { senpaiId: ids.sora!, kohaiId: ids.mika! }, update: {} });

  const guilds = [
    { slug: 'sakura-ronin', name: 'Sakura Ronin', genre: 'Shōnen', emblemColor: '#c2416a', owner: 'sora', members: ['ren_sensei', 'kenji', 'aiko_art'], points: 2340 },
    { slug: 'tengu-club', name: 'Tengu Club', genre: 'Surnaturel', emblemColor: '#3a46c8', owner: 'kofi', members: [], points: 3120 },
    { slug: 'cuisine-anime', name: 'Cuisine & Anime', genre: 'Slice of life', emblemColor: '#b7791f', owner: 'yuna', members: [], points: 640 },
  ];
  for (const g of guilds) {
    if (await prisma.guild.findUnique({ where: { slug: g.slug } })) continue;
    const all = [g.owner, ...g.members];
    const conversation = await prisma.conversation.create({ data: { type: 'guild', members: { create: all.map((u) => ({ userId: ids[u]! })) } } });
    const guild = await prisma.guild.create({
      data: { slug: g.slug, name: g.name, genre: g.genre, emblemColor: g.emblemColor, description: `La guild ${g.name}.`, ownerId: ids[g.owner]!, memberCount: all.length, seasonPoints: g.points, conversationId: conversation.id },
    });
    await prisma.guildMember.createMany({
      data: all.map((u, i) => ({ userId: ids[u]!, guildId: guild.id, role: i === 0 ? 'chef' : u === 'ren_sensei' ? 'veteran' : 'membre', seasonPoints: Math.round(g.points / all.length) })),
      skipDuplicates: true,
    });
  }
  const ranked = await prisma.guild.findMany({ orderBy: { seasonPoints: 'desc' } });
  for (const [i, g] of ranked.entries()) await prisma.guild.update({ where: { id: g.id }, data: { rank: i + 1 } });

  if (!(await prisma.season.findUnique({ where: { slug: 'automne-des-yokai' } }))) {
    const now = Date.now();
    await prisma.season.create({
      data: {
        slug: 'automne-des-yokai',
        name: "L'Automne des Yokai",
        hashtag: '#AutomneDesYokai',
        startsAt: new Date(now - 20 * 86_400_000),
        endsAt: new Date(now + 25 * 86_400_000),
        finalReward: 'Carte légendaire « Roi Tengu » + cadre animé',
        challenges: {
          create: [
            { label: 'Publier 10 critiques', icon: 'pencil', metric: 'review_published', target: 10, rewardExp: 200, rewardCoins: 50, rewardLabel: 'carte Kitsune rare', position: 0 },
            { label: 'Regarder 20 épisodes', icon: 'television', metric: 'episode_watched', target: 20, rewardExp: 150, position: 1 },
            { label: 'Commenter 15 publications', icon: 'chat', metric: 'comment_created', target: 15, rewardExp: 100, position: 2 },
            { label: 'Parrainer un kohai', icon: 'graduation', metric: 'kohai_sponsored', target: 1, rewardExp: 250, rewardLabel: 'titre « Senpai »', position: 3 },
          ],
        },
      },
    });
  }

  if ((await prisma.post.count()) === 0) {
    const sakura = await prisma.guild.findUniqueOrThrow({ where: { slug: 'sakura-ronin' } });
    const tag = async (display: string) => {
      const t = display.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
      return prisma.hashtag.upsert({ where: { tag: t }, create: { tag: t, display }, update: {} });
    };
    const posts = [
      { author: 'aiko_art', text: "Cet épisode m'a retourné le cerveau. Personne n'avait vu venir le twist final. #LamesDuCrépuscule", anime: 'demo-lames-du-crepuscule', spoiler: { episode: 12, text: 'Le mentor était le roi démon depuis le début.' }, sugoi: 5, kawaii: 1, nani: 3 },
      { author: 'kenji', text: "Watch party ce soir 21 h pour l'épisode 9, qui est chaud ?", guild: true, sugoi: 3 },
      { author: 'ren_sensei', text: "Critique sans spoiler : Le Dernier Ronin est la meilleure surprise de la saison. Une mise en scène sobre, une bande-son qui reste en tête et un héros enfin crédible. Le rythme ralentit un peu au milieu, mais les trois derniers épisodes valent tout l'or du shogunat. #Critique #AutomneDesYokai", anime: 'demo-le-dernier-ronin', sugoi: 6 },
      { author: 'yuna', text: "J'ai testé la recette de l'épisode 4 de Cuisine d'Edo. Verdict : délicieux. #AutomneDesYokai", anime: 'demo-cuisine-d-edo', kawaii: 4 },
      { author: 'mika', text: 'Premier jour sur Tomodachi ! Vous me conseillez quel isekai ? #Isekai', anime: 'demo-isekai-boulanger', sugoi: 2 },
      { author: 'kofi', text: 'Volley Kaze terminé. Je pleure encore sur le dernier match. #VolleyKaze', anime: 'demo-volley-kaze', sugoi: 4, nani: 1 },
    ];
    const reactors = Object.values(ids);
    for (const [i, p] of posts.entries()) {
      const hashtags = await Promise.all([...p.text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => tag(m[1]!)));
      const post = await prisma.post.create({
        data: {
          authorId: ids[p.author]!,
          text: p.text,
          visibility: p.guild ? 'guild' : 'public',
          guildId: p.guild ? sakura.id : null,
          spoilerAnimeId: p.spoiler ? p.anime : null,
          spoilerEpisode: p.spoiler?.episode ?? null,
          spoilerText: p.spoiler?.text ?? null,
          createdAt: new Date(Date.now() - (posts.length - i) * 3_600_000),
          animes: p.anime ? { create: [{ animeId: p.anime }] } : undefined,
          hashtags: { create: hashtags.map((h) => ({ hashtagId: h.id })) },
        },
      });
      const kinds = [...Array(p.sugoi ?? 0).fill('sugoi'), ...Array(p.kawaii ?? 0).fill('kawaii'), ...Array(p.nani ?? 0).fill('nani')] as ('sugoi' | 'kawaii' | 'nani')[];
      const data = kinds.map((kind, k) => ({ userId: reactors[k % reactors.length]!, postId: post.id, kind }));
      await prisma.reaction.createMany({ data, skipDuplicates: true });
      const counts = await prisma.reaction.groupBy({ by: ['kind'], where: { postId: post.id }, _count: true });
      const n = (k: string) => counts.find((c) => c.kind === k)?._count ?? 0;
      await prisma.post.update({ where: { id: post.id }, data: { sugoiCount: n('sugoi'), kawaiiCount: n('kawaii'), naniCount: n('nani') } });
      if (i === 0) {
        const c = await prisma.comment.create({ data: { postId: post.id, authorId: ids.sora!, text: "Le foreshadowing était là dès l'épisode 3, regardez bien la scène du pont.", sugoiCount: 1 } });
        await prisma.commentReaction.create({ data: { userId: ids.ren_sensei!, commentId: c.id } });
        await prisma.comment.create({ data: { postId: post.id, authorId: ids.aiko_art!, parentId: c.id, text: 'Non, je vais tout revoir ce soir !' } });
        await prisma.comment.create({ data: { postId: post.id, authorId: ids.yuna!, text: "Le studio a mis le paquet sur l'animation du combat final." } });
        await prisma.post.update({ where: { id: post.id }, data: { commentCount: 3 } });
      }
    }
  }

  // V1.1 : un versus et une watch party de guild.
  if (!(await prisma.versus.count())) {
    const post = await prisma.post.create({
      data: {
        authorId: ids.kenji!,
        text: 'Qui gagne en duel ? Argumentez en commentaire. #Versus',
        versus: { create: { leftLabel: 'Kaito', leftSub: 'Lames du crépuscule', rightLabel: 'Rin', rightSub: 'Esprits de Kyoto', leftVotes: 0, rightVotes: 0, endsAt: new Date(Date.now() + 2 * 86_400_000) } },
      },
    });
    const voters = Object.values(ids).filter((id) => id !== ids.kenji);
    for (const [i, userId] of voters.entries()) {
      await prisma.versusVote.create({ data: { userId, postId: post.id, side: i % 3 === 2 ? 'right' : 'left' } });
    }
    const left = voters.filter((_, i) => i % 3 !== 2).length;
    await prisma.versus.update({ where: { postId: post.id }, data: { leftVotes: left, rightVotes: voters.length - left } });
  }
  if (!(await prisma.watchParty.count())) {
    const sakura = await prisma.guild.findUniqueOrThrow({ where: { slug: 'sakura-ronin' } });
    const tonight = new Date(); tonight.setHours(21, 0, 0, 0);
    await prisma.watchParty.create({
      data: {
        hostId: ids.kenji!, guildId: sakura.id, animeId: 'demo-lames-du-crepuscule', episode: 9, title: 'Lames du crépuscule · ép. 9', startsAt: tonight,
        members: { create: ['kenji', 'aiko_art', 'sora', 'ren_sensei'].map((u) => ({ userId: ids[u]! })) },
      },
    });
  }

  console.log(`Données de démo prêtes. Comptes : ${MEMBERS.map((m) => m.username).join(', ')} (mot de passe : SEED_PASSWORD).`);
  console.log(`Administrateur : ${ADMIN_EMAIL}`);
  await app.close();
}

await main();
