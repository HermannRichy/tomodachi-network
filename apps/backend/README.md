# API Tomodachi

NestJS 12 (ESM) · Prisma 7 + PostgreSQL 17 · Redis 7 (cache, présence, files BullMQ) · Better Auth · socket.io ou Ably.

Deux modes (`RUNTIME`) : **server** (VM, Docker : socket.io, BullMQ, tâches planifiées internes) et **serverless** (Vercel : direct par Ably, push envoyés directement, tâches appelées par cron-job.org sur `/api/cron/*`). Sur Vercel, le mode serverless est choisi tout seul. Mise en ligne : `infra/vercel/README.md` (Vercel) ou `infra/prod/README.md` (VM).

Documentation interactive : `/api/docs` (routes métier) et `/api/auth/reference` (connexion). Mise en production : [infra/prod/README.md](../../infra/prod/README.md).

## Commandes

```bash
pnpm db:up                                   # PostgreSQL + Redis en local (Docker)
pnpm --filter @tomodachi/backend dev         # API sur http://localhost:3000
pnpm --filter @tomodachi/backend test        # tests unitaires
pnpm --filter @tomodachi/backend test:e2e    # tests de bout en bout (base tomodachi_test + Redis)
pnpm --filter @tomodachi/backend db:migrate  # nouvelle migration après modification de prisma/schema.prisma
pnpm --filter @tomodachi/backend db:seed     # données de démo (après build)
```

## Organisation

| Dossier `src/` | Rôle |
| --- | --- |
| `config/env.ts` | Toutes les variables d'environnement, vérifiées au démarrage |
| `auth/auth.ts` | Better Auth : email + mot de passe, vérification, mot de passe oublié, Google, Discord, 2FA, rôles, suspensions, Turnstile |
| `users`, `social`, `mentorship` | Profil, onboarding, nakama, comptes privés, blocages, senpai/kohai |
| `posts`, `feed` | Publications, hashtags, spoilers, réactions Sugoi/Kawaii/Nani, commentaires, fil, tendances |
| `animes` | Catalogue (AniList, mis en cache), favoris, liste de visionnage |
| `gamification` | EXP (barème et plafonds dans `exp.service.ts`), niveaux, arc et défis, classements |
| `guilds` | Création (niveau 10 et 500 pièces), adhésion, rôles, discussion de guild |
| `messaging`, `realtime` | Messages privés et de guild, direct (socket.io ou Ably), présence |
| `notifications` | Notifications enregistrées, en direct et push (Expo, Web Push) |
| `moderation` | Signalements, masquage automatique, avertissements, suspensions, espace admin |
| `uploads`, `storage` | Images sur Cloudinary ou Cloudflare R2, déposées directement par l'app avec une autorisation signée |
| `jobs` | Tâches d'entretien (rangs des guilds, nettoyage) : horloge interne ou `/api/cron/*` protégé par `CRON_SECRET` |

Les modules communiquent par événements internes (`common/events.ts`) : publier émet `post.created`, que la gamification écoute pour donner l'EXP et faire avancer les défis.

## Connexion côté clients

- **Web** : client Better Auth (`better-auth/react`) avec `baseURL` = adresse de l'API et `credentials: 'include'`. La session est un cookie.
- **Mobile** : client Better Auth avec le plugin `@better-auth/expo` (jeton dans SecureStore). Toutes les requêtes envoient `Authorization: Bearer <jeton>` ; le jeton est renvoyé dans l'en-tête `set-auth-token` à la connexion.
- Inscription : `POST /api/auth/sign-up/email` `{ email, password, name, username }`, puis lien de vérification par email, puis `POST /api/me/onboarding`.
- Connexion par pseudo : `POST /api/auth/sign-in/username`. Google : `POST /api/auth/sign-in/social` `{ provider: 'google' }`.

## Temps réel

`GET /api/realtime/info` indique la technique : `socketio`, `ably` ou `none`. Le client partagé (`packages/client`, `connectRealtime`) s'y adapte tout seul et garde la même interface (`on`, `off`, `emit`, `disconnect`).

- **socket.io** (serveur permanent) : chemin `/api/socket.io`. Web : cookie de session. Mobile : `io(API, { path: '/api/socket.io', auth: { token } })`.
- **Ably** (serverless) : `GET /api/realtime/token` donne un jeton Ably limité à l'abonnement au canal `user:<id>` et aux canaux `party:<id>` des watch parties du membre. Les signaux partent en HTTP : `POST /api/realtime/typing { conversationId }`, `POST /api/realtime/presence/ping` (toutes les 60 s), `POST /api/realtime/presence/offline`, `POST /api/realtime/presence/query { userIds }`.

| Événement reçu | Contenu |
| --- | --- |
| `message:new` | message envoyé dans une de mes conversations |
| `message:read` | `{ conversationId, userId, at }` |
| `message:deleted` | `{ conversationId, messageId }` |
| `typing` | `{ conversationId, userId }` |
| `notification:new` | notification complète (titre, texte, auteur) |
| `presence` | `{ userId, online }` pour mes nakama |

À envoyer : `typing { conversationId }`, `presence:ping` (toutes les 60 s), `presence:query { userIds }` (réponse : `{ id: true/false }`).

## Routes (préfixe `/api`)

- **Membres** : `GET/PATCH /me`, `POST /me/onboarding`, `PUT /me/favorites`, `GET /users/username-available`, `/users/search`, `/users/suggestions`, `/users/:username`, `/users/:username/affinity`
- **Nakama** : `POST/DELETE /users/:id/follow`, `DELETE /users/:id/follower`, `GET /me/follow-requests`, `POST /me/follow-requests/:id/accept`, `DELETE /me/follow-requests/:id`, `GET /users/:username/followers|following`, `POST/DELETE /users/:id/block`, `GET /me/blocks`
- **Publications** : `GET /feed?filter=pour-toi|nakama|guilds`, `GET /trends`, `GET /hashtags/:tag/posts`, `GET /animes/:id/posts`, `GET /users/:username/posts`, `POST /posts`, `GET/DELETE /posts/:id`, `POST /posts/:id/reactions`, `GET/POST /posts/:id/comments`, `DELETE /comments/:id`, `POST /comments/:id/like`
- **Animes** : `GET /animes/search`, `/animes/trending`, `/animes/:id`, `GET /me/watchlist`, `PUT/DELETE /animes/:id/watchlist`, `POST /animes/:id/watchlist/next`, `PUT/DELETE /animes/:id/favorite`
- **Grimoire** : `GET /me/grimoire` (couverture, chapitres, « Mon année »), `POST /me/grimoire/draw` (tirage unique du trèfle et de la magie), `POST /me/grimoire/import/match` (titres collés reconnus sur AniList, dix par requête), `POST /me/grimoire/import`. Sceaux et note d'un anime : `PUT /animes/:id/watchlist` (`seals`, `note`). Les épisodes vus sont journalisés (`watch_log`) : base de « Mon année » et de la remise des esprits élémentaires en fin d'année. Un import n'ajoute ni EXP ni journal.
- **Arc** : `GET /season/current`, `POST /season/challenges/:id/claim`, `GET /leaderboard/members?scope=global|nakama|guild`, `GET /leaderboard/guilds`
- **Guilds** : `GET/POST /guilds`, `GET/DELETE /me/guild`, `GET/PATCH /guilds/:slug`, `POST/DELETE /guilds/:slug/join`, `GET /guilds/:slug/members|requests`, `POST /guilds/:slug/requests/:userId/accept`, `DELETE /guilds/:slug/requests/:userId`, `PUT /guilds/:slug/members/:userId/role`, `DELETE /guilds/:slug/members/:userId`
- **Messagerie** : `GET /conversations`, `/conversations/unread-count`, `POST /conversations/direct`, `GET /conversations/:id`, `GET/POST /conversations/:id/messages`, `POST /conversations/:id/read`, `DELETE /messages/:id`
- **Parrainage** : `GET /mentorship`, `/mentorship/candidates`, `POST /mentorship/requests`, `DELETE /mentorship/requests/:kohaiId`, `POST /mentorship/offers/:senpaiId/accept`, `DELETE /mentorship/offers/:senpaiId`, `DELETE /mentorship/:userId`
- **Notifications** : `GET /notifications?filter=tout|mentions|guild`, `/notifications/unread-count`, `POST /notifications/read`, `GET /push/vapid-public-key`, `POST /push/tokens`, `DELETE /push/tokens/:token`
- **Images** : `POST /uploads/presign` → `PUT` du fichier sur `uploadUrl` → `POST /uploads/:id/confirm` → utiliser l'id dans `avatarMediaId`, `bannerMediaId` ou `mediaIds`
- **Signalements** : `POST /reports`
- **Kami-sama** (modérateurs et admins) : `GET /admin/stats`, `/admin/reports`, `POST /admin/reports/:id/resolve`, `GET /admin/users/:id`, `POST /admin/users/:id/warn`, `POST/DELETE /admin/users/:id/suspend`, `PUT /admin/users/:id/role` (admin), `GET /admin/logs`
- **Santé** : `GET /health`

Pagination : `?cursor=…&limit=20`, réponse `{ items, nextCursor }`. Erreurs de validation : `400 { message, issues: [{ field, message }] }`.

## Prisma 7

- Le client est généré dans `src/generated/prisma` (ignoré par Git, recréé par `pnpm install`).
- L'adresse de la base est dans `prisma.config.ts`, la connexion passe par `@prisma/adapter-pg`.
- Modifier le schéma : éditer `prisma/schema.prisma` puis `pnpm --filter @tomodachi/backend db:migrate --name description`.
- En production, `prisma migrate deploy` s'exécute au démarrage du conteneur.

## Tests

Les tests de bout en bout démarrent la vraie application sur une base vide (`tomodachi_test`, recréée à chaque lancement à partir des migrations) et un vrai Redis. AniList et le stockage des images sont remplacés par des faux (`test/support/fakes.ts`). SWC compile les décorateurs pour Vitest.
