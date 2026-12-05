# Tomodachi

Réseau social pour otakus (« tomodachi » = ami en japonais). Mobile d'abord, avec une version web. Projet personnel mené de bout en bout, qui sert aussi à apprendre le DevOps. Langue du produit et des échanges : français.

## Monorepo

pnpm workspaces + Turborepo. Node 22, pnpm 10.

| Dossier | Contenu |
| --- | --- |
| `apps/mobile` | Expo SDK 57, Expo Router, NativeWind 4 (Tailwind 3), React Native 0.86 |
| `apps/web` | Next.js 16 (App Router), Tailwind CSS 4 |
| `apps/backend` | API NestJS 12 (ESM), Prisma 7 + PostgreSQL, Redis, Better Auth, socket.io. Voir `apps/backend/README.md` |
| `packages/design-tokens` | Source de vérité du design system : `tokens.json` → CSS web, preset NativeWind, constantes TS |
| `packages/types` | Schémas Zod et types partagés entre API, web et mobile |
| `packages/fixtures` | Données d'exemple des maquettes, affichées par le web et le mobile en attendant l'API |
| `packages/config` | `tsconfig.base.json` partagé |
| `infra/docker` | `docker-compose.yml` de développement (PostgreSQL 17, Redis 7) |
| `infra/prod` | Production sur la VM Oracle : compose (API, PostgreSQL, Redis, Caddy), `.env.example`, sauvegardes, guide `README.md` |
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
- Variables d'environnement : `apps/backend/src/config/env.ts` (vérifiées au démarrage) ; production : `infra/prod/.env.example`.
- Prisma 7 : client généré dans `src/generated/prisma` (ignoré par Git, recréé au `pnpm install`), URL dans `prisma.config.ts`, adaptateur `@prisma/adapter-pg`. Nouvelle migration : `pnpm --filter @tomodachi/backend db:migrate --name …`.
- Validation : schémas Zod de `packages/types` (`src/api.ts`) avec `ZodPipe`. Dans un contrôleur, typer les paramètres avec `z.infer<typeof Schema>` (pas le nom du schéma seul, sinon Swagger plante sous SWC).
- Règles métier : niveaux 50·n·(n−1) EXP, barème et plafonds dans `gamification/exp.service.ts`, guild dès le niveau 10 pour 500 pièces, senpai niveau 10+ avec 3 kohai max, masquage automatique au 3e signalement, suspension de 7 jours au 3e avertissement.
- CI : `.github/workflows/ci.yml` (types, lint, build, tests unitaires, e2e, gitleaks) puis `deploy-api.yml` (image arm64 sur ghcr.io, mise à jour de la VM par SSH si les secrets existent).

## Stack backend retenue

- NestJS + TypeScript, Prisma + PostgreSQL, Redis + BullMQ (cache du feed, files d'attente).
- Authentification centralisée dans l'API avec Better Auth (`@thallesp/nestjs-better-auth`) : email + mot de passe, vérification d'email, Google, Discord, Apple, 2FA. Le mobile stocke les tokens dans Expo SecureStore.
- Temps réel : WebSockets NestJS (messagerie, notifications, présence) ; WebRTC + LiveKit pour appels de groupe, lives et watch parties.
- Anti-abus : rate limiting (`@nestjs/throttler`), CAPTCHA Cloudflare Turnstile, signalements, modération.
- Hébergement : VM Oracle Cloud Always Free (API, PostgreSQL, Redis) derrière Cloudflare ; web sur Vercel ; mobile sur les stores via EAS.
- Feed : chronologique d'abord, puis score d'engagement avec décroissance, puis personnalisation par animes.

## Design system

Ne jamais coder une couleur, un rayon ou une taille de texte en dur : utiliser les classes issues de `packages/design-tokens`.

- Couleurs : `primary` (indigo, marque), `sakura` (guilds, watch party, réactions), `gold` (EXP, niveaux, récompenses), `success`, `danger` (erreurs et modération seulement), `slime` (mascotte seulement). Chaque couleur a `-depth` (relief), `-soft` (fond teinté), `-ink` (texte sur le fond teinté) et `on-` (texte sur la couleur pleine). Neutres : `background`, `surface`, `surface-sunken`, `border`, `border-depth`, `ink`, `ink-muted`.
- Relief marqué façon Duolingo : bord inférieur plus foncé de 4 px (`border-b-4 border-b-<couleur>-depth`), le bouton descend de 4 px à l'appui. Pas d'ombres portées.
- Police unique Nunito (600 à 900). Web : `font-black`… Mobile : `font-nunito`, `font-nunito-bold`, `font-nunito-extrabold`, `font-nunito-black`.
- Styles de texte : `text-display`, `text-title-1`, `text-title-2`, `text-title-3`, `text-body`, `text-body-sm`, `text-button`, `text-label`, `text-caption`.
- Rayons : `rounded-sm` 8, `rounded-md` 14, `rounded-lg` 18 (cartes, boutons), `rounded-xl` 28, `rounded-pill`.
- Icônes Phosphor, graisse Bold ; Fill pour l'onglet actif. Pas d'émoji dans l'interface.
- Clair et sombre obligatoires, cibles tactiles de 44 px minimum, contraste 4,5:1.
- Mascotte V3 : Kami-sama, slime 3D mat (dégradé lavande vers violet, yeux nuit dégradée, auréole blanche, sans ailes), incarne l'administration. Rendu en calques WebP (ombre, corps, clignement, auréole) dans `packages/design-tokens/assets/kami/`, copiés dans `apps/web/public/kami/` et `apps/mobile/assets/images/kami/` ; composant `<Kami mood>` avec les humeurs `base`, `joie`, `clin`, `question`, `surpris`, `agace`, `dodo` (symboles sculptés dans le corps). Favicon : Kami-sama de face. Icône de l'app : Kami-sama qui surgit en diagonale du coin bas droit et regarde vers le centre. Écran de démarrage mobile : Kami-sama animé.
- Couleurs fixes (identiques dans les deux thèmes) : `avatar-1…6` (+ `-ink`), `poster-1…6` (affiches et emblèmes de guild), `media`, `media-video`, `media-live`, `on-media`, `hang`, `discord`, `scrim` (avec opacité). Style de texte `text-hero` pour les chiffres géants.

## Interfaces

- Les 40 écrans existent sur le web et le mobile avec les mêmes routes : `/feed`, `/publication/[id]`, `/membre/[username]`, `/anime/[id]`, `/conversation/[id]`, `/guild`, `/arc`, `/quiz`… Le splash (`/` sur mobile) n'existe que sur mobile ; sur le web, `/` est l'écran Bienvenue.
- Web : composants dans `apps/web/src/components` (`ui.tsx`, `client.tsx`, `nav.tsx`). Groupes de routes `(auth)` colonne centrée, `(app)` barre latérale sur ordinateur et onglets en bas sur mobile, `(immersif)` plein écran. Thème mémorisé dans `localStorage` (`tomo-theme`). PWA : `app/manifest.ts`, icônes dans `public/icons`, service worker `public/sw.js` (page `/hors-ligne`, actif en production seulement ; changer `CACHE` pour forcer une mise à jour).
- Mobile : composants dans `apps/mobile/src/components`. Tout texte passe par `<T variant weight>` (le texte n'hérite pas de la couleur en React Native), les icônes par `<Icon name className="text-…">`, les écrans par `<Screen>`. Thème forcé via `Appearance` et mémorisé avec AsyncStorage. NativeWind en `inlineRem: 16`.
- Animations : Kami-sama est animé en calques (`packages/design-tokens/src/kami.ts` : `kamiLayers(mood)` et les durées `motion`). Web : images clés dans `globals.css` (`animate-pop`, `animate-enter`, `animate-shake`, `animate-bar`…) et `components/motion.tsx` (confettis, éclats, éléments qui s'envolent, vibration Android). Mobile : Reanimated 4 (animations CSS et `entering`) et expo-haptics dans `components/motion.tsx`. Toujours respecter « réduire les animations » (géré par `globals.css` et `useReducedMotion`). Pas de `className` sur un `Animated.View` : l'envelopper dans une `View`.
- `cx()` fusionne les classes avec tailwind-merge : le `className` passé à un composant l'emporte sur son style par défaut.

## Vocabulaire du produit

Guild (groupe), nakama (abonné/ami), arc (événement saisonnier), senpai/kohai (parrainage), niveau/EXP/classe (Stratège, Mage, Guerrier, Barde), réactions Sugoi/Kawaii/Nani, Kami-sama (administration). Tutoiement, phrases courtes, termes japonais bien orthographiés.

Aucun personnage, logo ou visuel d'œuvre existante sous licence (cartes, mascotte, illustrations) : uniquement des créations originales.

## Références (privées, sur claude.ai)

- Cahier des charges : https://claude.ai/code/artifact/763296b3-dcdd-48bc-98b0-4d32087b0d60
- Roadmap à cocher : https://claude.ai/artifact/RMucFmGeA9KSjE75FPKiZr
- Design system : https://claude.ai/artifact/F6GyhDveuicPyPkHaVnzg3
- Maquettes (canvas) : https://claude.ai/artifact/XnHmmFf8h73DXevT2ziGdt

Quand une décision change, mettre ce fichier à jour dans le même commit.
