# Tomodachi

Réseau social pour otakus (« tomodachi » = ami en japonais). Mobile d'abord, avec une version web. Projet personnel mené de bout en bout, qui sert aussi à apprendre le DevOps. Langue du produit et des échanges : français.

## Monorepo

pnpm workspaces + Turborepo. Node 22, pnpm 10.

| Dossier | Contenu |
| --- | --- |
| `apps/mobile` | Expo SDK 57, Expo Router, NativeWind 4 (Tailwind 3), React Native 0.86 |
| `apps/web` | Next.js 16 (App Router), Tailwind CSS 4 |
| `apps/backend` | API NestJS 12 (ESM), Prisma 7 + PostgreSQL, Redis, Better Auth, socket.io ou Ably. Voir `apps/backend/README.md` |
| `packages/design-tokens` | Source de vérité du design system : `tokens.json` → CSS web, preset NativeWind, constantes TS |
| `packages/types` | Schémas Zod et types partagés entre API, web et mobile |
| `packages/fixtures` | Données de démo V3 (photos libres de droits dans `assets/`, images notées `asset:<nom>`) |
| `packages/client` | Client de l'API partagé web/mobile : contrat `TomoApi`, implémentation HTTP et démo (en mémoire), hooks React Query, direct (socket.io ou Ably, `connectRealtime`), formatages |
| `packages/config` | `tsconfig.base.json` partagé |
| `infra/docker` | `docker-compose.yml` de développement (PostgreSQL 17, Redis 7) |
| `infra/vercel` | Production actuelle sur Vercel (API et web), Neon, Upstash, Ably, Cloudinary, cron-job.org : guide `README.md` |
| `infra/prod` | Variante sur une VM (Docker) : compose (API, PostgreSQL, Redis, Caddy), `.env.example`, sauvegardes, guide `README.md` |
| `infra/k6` | Test de charge |
| `docs/maquettes` | Les 40 écrans de référence (spécification visuelle) |
| `docs/design-system` | Brand book et composants du design system |

Répartition du travail : le code (API, web, mobile) est développé depuis Claude ; Hermann s'occupe du déploiement et des configurations. Toujours `git pull` avant de commencer.

## Commandes

```bash
pnpm install
pnpm dev:web        # Next.js
pnpm dev:mobile     # Expo
pnpm dev:backend    # NestJS (pnpm db:up avant pour PostgreSQL et Redis)
pnpm tokens         # régénère les fichiers du design system après modification de tokens.json
pnpm typecheck && pnpm lint && pnpm build
pnpm test           # tests unitaires
pnpm test:e2e       # tests de bout en bout de l'API (PostgreSQL tomodachi_test + Redis)
pnpm seed           # données de démo (après build de l'API)
```

Dans `apps/mobile`, ajouter une dépendance avec `npx expo install <paquet>` pour garder des versions compatibles avec le SDK.

## API (V1 terminée)

- Routes sous `/api`, Better Auth sous `/api/auth`, Swagger sur `/api/docs`, socket.io sur `/api/socket.io`. Liste complète et événements temps réel : `apps/backend/README.md`.
- Variables d'environnement : `apps/backend/src/config/env.ts` (vérifiées au démarrage) ; production : `infra/vercel/README.md` (Vercel) ou `infra/prod/.env.example` (VM).
- Prisma 7 : client généré dans `src/generated/prisma` (ignoré par Git, recréé au `pnpm install`), URL dans `prisma.config.ts`, adaptateur `@prisma/adapter-pg`. Nouvelle migration : `pnpm --filter @tomodachi/backend db:migrate --name …`.
- Validation : schémas Zod de `packages/types` (`src/api.ts`) avec `ZodPipe`. Dans un contrôleur, typer les paramètres avec `z.infer<typeof Schema>` (pas le nom du schéma seul, sinon Swagger plante sous SWC).
- Grimoire (`grimoire/`) : tirage unique à l'inscription, trèfle 3 feuilles 85 %, 4 feuilles 13 %, 5 feuilles 2 % ; magie élémentaire 88 % (feu, eau, vent, terre, foudre, glace) ou conceptuelle 12 % (lumière, ombre, temps, rêve, cosmos, cristal). Saisons regroupées par la relation PREQUEL d'AniList (`Anime.prequelId`, `franchiseId` dans la liste). Sceaux Pépite, Poignant, Fou rire, Chill. Journal `watch_log` pour « Mon année » et les esprits élémentaires de fin d'année. Import d'une liste collée (60 titres, requêtes AniList groupées par dix), sans EXP.
- Règles métier : niveaux 50·n·(n−1) EXP, barème et plafonds dans `gamification/exp.service.ts`, guild dès le niveau 10 pour 500 pièces, senpai niveau 10+ avec 3 kohai max, masquage automatique au 3e signalement, suspension de 7 jours au 3e avertissement.
- Deux modes (`RUNTIME`, serverless choisi tout seul sur Vercel) : **serverless** = direct par Ably (`ABLY_API_KEY`), push envoyés directement (`common/defer.ts`, `waitUntil`), tâches d'entretien appelées par cron-job.org sur `/api/cron/*` (`CRON_SECRET`) ; **server** = socket.io, BullMQ et `@nestjs/schedule`. Toute nouvelle fonctionnalité doit marcher dans les deux : pas de travail en arrière-plan ni de minuterie dans le processus sans passer par `defer` ou `/api/cron`.
- Images : Cloudinary si `CLOUDINARY_*` est renseigné (formulaire POST signé), sinon Cloudflare R2 (PUT signé). Les apps suivent `method` et `fields` renvoyés par `/uploads/presign`.
- Sur Vercel, l'entrée est `dist/main.js` compilé par `nest build` (`apps/backend/vercel.json` : `outputDirectory: dist`, région `fra1`).
- CI : `.github/workflows/ci.yml` (types, lint, build, tests unitaires, e2e, gitleaks) puis `deploy-vercel.yml` (migrations sur Neon, `vercel build` et `vercel deploy --prebuilt` de l'API puis du web avec `VERCEL_TOKEN`). `deploy-api.yml` (image Docker, VM par SSH) ne tourne que si la variable du dépôt `DEPLOY_TARGET` vaut `vm`.

## Stack backend retenue

- NestJS + TypeScript, Prisma + PostgreSQL, Redis + BullMQ (cache du feed, files d'attente).
- Authentification centralisée dans l'API avec Better Auth (`@thallesp/nestjs-better-auth`) : email + mot de passe, vérification d'email, Google, Discord, Apple, 2FA. Le mobile stocke les tokens dans Expo SecureStore.
- Temps réel : socket.io (serveur permanent) ou Ably (serverless) derrière la même interface du client partagé (messagerie, notifications, présence, watch parties) ; WebRTC + LiveKit pour appels de groupe et lives.
- Anti-abus : rate limiting (`@nestjs/throttler`), CAPTCHA Cloudflare Turnstile, signalements, modération.
- Hébergement (déc. 2026, sans carte bancaire) : API et web sur Vercel (comptes networktomodachi@gmail.com, dépôt resté sur HermannRichy, déploiement par GitHub Actions), PostgreSQL sur Neon, Redis sur Upstash, direct sur Ably, images sur Cloudinary, tâches par cron-job.org ; mobile sur les stores via EAS. Le web relaie `/api/*` vers l'API (`API_PROXY_TARGET`) pour que les cookies restent sur son domaine. Variante VM (Docker) conservée dans `infra/prod`.
- Feed : chronologique d'abord, puis score d'engagement avec décroissance, puis personnalisation par animes.

## Design system (V3)

Ne jamais coder une couleur, un rayon ou une taille de texte en dur : utiliser les classes issues de `packages/design-tokens` (`tokens.json` → `pnpm tokens`).

- Palette stricte, règle 60/30/10 : violet `#8443FF` (`primary`, `primary-strong`, `primary-soft`), nuit `#11133C` (`night`, `ink`), lilas `#D6D0F9` (`lilac`), blanc. Neutres : `background`, `surface`, `line`, `ink-muted`. `danger` seulement pour les erreurs et la modération. Pas d'autre teinte, sauf dans le grimoire.
- Grimoire (seule exception à la palette) : la couleur de la magie du membre (`tokens.json` → `grimoire.magic`, classes `magic`, `magic-strong`, `magic-soft`, `on-magic`, dorures `gold`) habille la goutte du trèfle dans le menu et les écrans du grimoire. Web : classe `.magic-<id>` sur un conteneur ; mobile : `<MagicScope>` (`vars()`) ou `useMagic()`. Trèfle : `cloverPaths()` (icône style Phosphor) et `<Clover3D>` (silhouette teintée + relief). Rendus 3D (couverture, trèfles, sceaux) : `python3 packages/design-tokens/scripts/grimoire.py`, copiés dans `apps/web/public/grimoire/` et `apps/mobile/assets/images/grimoire/`.
- Clair par défaut ; sombre seulement si choisi dans Paramètres (web : `localStorage` `tomo-theme` + classe `.dark` ; mobile : AsyncStorage + `Appearance`).
- Liquid glass : cartes en verre (web : utilitaire `glass`, `backdrop-filter` + liseré ; mobile : `<Glass>`, `blur` pour les barres). Taches floues derrière (`<Blobs>`). Boutons-lentilles sur les photos : `<Lens>` (web : réfraction SVG sur Chromium ; iOS 26 : `expo-glass-effect`).
- Polices : Unbounded pour les titres (`font-display`), Plus Jakarta Sans pour le texte, Zen Kaku Gothic New pour le japonais (`font-jp`). Web : `@fontsource` ; mobile : `@expo-google-fonts` (`font-text`, `font-text-semibold`, `font-text-bold`, `font-display`, `font-display-bold`).
- Styles de texte : `text-display`, `text-title`, `text-heading`, `text-body`, `text-body-sm`, `text-label`, `text-caption`, `text-overline`. Rayons : `rounded-sm` 12, `md` 16, `lg` 22, `xl` 28, `2xl` 32, `pill`. Boutons en pilule.
- `cx()` (tailwind-merge) connaît les styles de texte et les couleurs du design system : ne pas le remplacer par un `twMerge` nu.
- Icônes Phosphor (Regular, Fill pour l'actif). Pas d'émoji dans l'interface. Mot japonais vertical en marge de chaque écran (`<JpMark>`).
- Mascotte : Kami-sama, slime 3D mat (dégradé lavande vers violet, yeux nuit dégradée, auréole blanche, sans ailes ni membres), incarne l'administration. Calques WebP dans `packages/design-tokens/assets/kami/` (copiés dans `apps/web/public/kami/` et `apps/mobile/assets/images/kami/`), composant `<Kami mood>` : `base`, `joie`, `clin`, `question`, `surpris`, `agace`, `dodo` (symboles sculptés dans le corps). Elle sert aussi de stickers dans la messagerie. Favicon : Kami-sama de face ; icône de l'app : Kami-sama qui surgit en diagonale du coin bas droit ; écran de démarrage : Kami-sama animé.
- Badges sculptés en 3D : `packages/design-tokens/assets/badges/*.webp` (`etoile`, `coeur`, `bouclier`, `flamme`, `couronne`, `torii`).
- Clair et sombre obligatoires, cibles tactiles de 44 px minimum, contraste 4,5:1, « réduire les animations » respecté.

## Interfaces (V3)

- Mêmes routes sur le web et le mobile : `/feed`, `/explorer`, `/messages`, `/conversation/[id]`, `/notifications`, `/guild`, `/guilds`, `/guerre-guilds`, `/arc`, `/profil`, `/membre/[username]`, `/publication/[id]`, `/anime/[id]`, `/publier`, `/grimoire` (`/watchlist` y redirige), `/radar`, `/badges`, `/omikuji`, `/cartes`, `/boutique`, `/senpai`, `/quiz`, `/watch-party`, `/watch-party/[id]`, `/isekai` (onboarding en 4 chapitres, le dernier = tirage du grimoire), `/parametres`… Mobile : `/` = démarrage animé puis `/bienvenue` ; web : `/` = Bienvenue.
- Navigation : un seul bouton-goutte en bas à droite qui se divise en six gouttelettes de slime (Fil, Explorer, Grimoire, Guild, Messages, Notifications ; la goutte du grimoire prend la couleur de la magie et l'icône du trèfle à 3, 4 ou 5 feuilles) le long d'un arc (web : GSAP + filtre SVG goo ; mobile : Skia + Reanimated). Sur ordinateur, barre latérale en verre et colonne de droite (omikuji, tendances).
- Signatures : planches de manga (`layout: 'manga'`), versus (vote, barre de résultat), impact frames et vibration sur les réactions, un seul bouton Sugoi avec picker Sugoi/Kawaii/Nani/Bof à l'appui long, spoilers verrouillés par épisode (maintenir pour révéler, détection pendant la rédaction), carte de joueur holographique (souris, gyroscope), Kami-sama qui surgit du bord et s'endort après 2 min, rafraîchir en étirant Kami-sama, omikuji quotidien (secouer le téléphone), radar nakama, réactions horodatées avec carte de chaleur, watch party = minuteur commun + danmaku (aucune vidéo, droits).
- Données : sans `NEXT_PUBLIC_API_URL` (web) ou `EXPO_PUBLIC_API_URL` (mobile), l'app tourne en mode démo (`createDemoApi`). Sinon `createHttpApi` : cookie de session sur le web, jeton Bearer (cookie Better Auth gardé dans SecureStore) sur le mobile.
- Web : Next.js 16.5 (Turbopack). Composants dans `apps/web/src/components`, groupes `(auth)`, `(app)`, `(immersif)`. `next.config.ts` force une seule copie de React et React Query (alias). PWA : `app/manifest.ts`, `public/sw.js` (changer `CACHE` pour forcer une mise à jour).
- Mobile : Expo SDK 57, Expo Router (`src/app`), NativeWind 4 (`inlineRem: 16`). Tout texte passe par `<T variant weight>`, les icônes par `<Icon className="text-…">`, les écrans par `<Screen>`. Modules compatibles Expo Go uniquement. Tests via EAS Update dans Expo Go (`runtimeVersion` = version du SDK).

## Vocabulaire du produit

Guild (groupe), nakama (abonné/ami), arc (événement saisonnier), senpai/kohai (parrainage), niveau/EXP/classe (Stratège, Mage, Guerrier, Barde), réactions Sugoi/Kawaii/Nani, Kami-sama (administration). Tutoiement, phrases courtes, termes japonais bien orthographiés.

Aucun personnage, logo ou visuel d'œuvre existante sous licence (cartes, mascotte, illustrations) : uniquement des créations originales.

## Références (privées, sur claude.ai)

- Cahier des charges : https://claude.ai/code/artifact/763296b3-dcdd-48bc-98b0-4d32087b0d60
- Roadmap à cocher : https://claude.ai/artifact/RMucFmGeA9KSjE75FPKiZr
- Design system : https://claude.ai/artifact/F6GyhDveuicPyPkHaVnzg3
- Maquettes (canvas) : https://claude.ai/artifact/XnHmmFf8h73DXevT2ziGdt

Quand une décision change, mettre ce fichier à jour dans le même commit.
