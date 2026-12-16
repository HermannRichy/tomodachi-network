# Mise en production sur Vercel (sans carte bancaire)

```
Navigateur ──► Site (Vercel) ──/api/*──► API NestJS (Vercel, Paris/Francfort) ──► Neon (PostgreSQL)
Téléphone ──────────────/api/*─────────┘        │                                └► Upstash (Redis)
                                                 ├► Ably (direct : messages, notifications, watch parties)
                                                 ├► Cloudinary (images, envoyées directement par l'app)
                                                 └► Resend (emails)
cron-job.org ──► /api/cron/* (rangs des guilds, nettoyages)
```

Le dépôt reste sur ton compte GitHub **HermannRichy**. GitHub Actions déploie sur le compte Vercel de Tomodachi avec un jeton : aucun lien direct entre les deux comptes. Tous les services ci-dessous sont gratuits et sans carte. Crée chaque compte avec **networktomodachi@gmail.com**.

Toutes les commandes se lancent dans **Git Bash**.

---

## 1. Neon (base PostgreSQL)

1. [neon.tech](https://neon.tech) → Sign up → crée un projet **tomodachi**.
2. Région : **AWS Europe Central 1 (Frankfurt)**. PostgreSQL 17.
3. Dashboard → **Connect** : note deux adresses.
   - Avec **Connection pooling activé** (le nom d'hôte contient `-pooler`) : c'est `DATABASE_URL`, pour l'API.
   - Avec **Connection pooling désactivé** : c'est `DATABASE_URL_UNPOOLED`, pour les migrations.

## 2. Upstash (Redis)

1. [upstash.com](https://upstash.com) → Sign up → **Create Database**.
2. Nom **tomodachi**, type **Regional**, région **eu-central-1 (Frankfurt)**, TLS activé.
3. Onglet **Connect** → **ioredis** : copie l'adresse qui commence par `rediss://default:…@…upstash.io:6379`. C'est `REDIS_URL`.

## 3. Ably (direct)

1. [ably.com](https://ably.com) → Sign up → crée une app **tomodachi**.
2. Onglet **API Keys** → copie la clé **Root** (de la forme `xxxx.yyyy:zzzz`). C'est `ABLY_API_KEY`.

## 4. Cloudinary (images)

1. [cloudinary.com](https://cloudinary.com) → Sign up (offre Free).
2. **Settings → API Keys** : note **Cloud name**, **API Key** et **API Secret**. Ce sont `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` et `CLOUDINARY_API_SECRET`.

## 5. Vercel (deux projets)

```bash
pnpm add -g vercel          # une seule fois
vercel login                # choisis « Continue with Email » : networktomodachi@gmail.com
vercel project add tomodachi-api
vercel project add tomodachi-web
```

Puis sur [vercel.com](https://vercel.com), pour chaque projet → **Settings → Build and Deployment** :

| Projet | Framework Preset | Root Directory |
| --- | --- | --- |
| tomodachi-api | NestJS | `apps/backend` |
| tomodachi-web | Next.js | `apps/web` |

Laisse « Include files outside the root directory » activé. Région, dossier de sortie et le reste sont déjà dans `apps/backend/vercel.json`.

Note les adresses de production (**Settings → Domains**), par exemple `https://tomodachi-api.vercel.app` et `https://tomodachi-web.vercel.app`. Dans la suite : **API** et **SITE**.

Note aussi :
- **VERCEL_ORG_ID** : avatar → Account Settings → **General** → « Vercel ID » (ou Team ID).
- **VERCEL_API_PROJECT_ID** et **VERCEL_WEB_PROJECT_ID** : Settings → General → « Project ID » de chaque projet.
- **VERCEL_TOKEN** : Account Settings → **Tokens** → Create (nom « github-actions », pas d'expiration).

## 6. Variables d'environnement

Génère deux secrets :

```bash
openssl rand -base64 48   # BETTER_AUTH_SECRET
openssl rand -hex 24      # CRON_SECRET
```

### Projet tomodachi-api → Settings → Environment Variables (Production)

| Variable | Valeur |
| --- | --- |
| `DATABASE_URL` | adresse Neon **avec** pooling |
| `DB_POOL_MAX` | `3` |
| `REDIS_URL` | adresse Upstash `rediss://…` |
| `BETTER_AUTH_SECRET` | généré plus haut |
| `BETTER_AUTH_URL` | **SITE** (pas l'API : les connexions passent par le site) |
| `WEB_URL` | **SITE** |
| `WEB_ORIGINS` | **SITE** |
| `APP_SCHEMES` | `tomodachi://,exp://,exp://**` |
| `AUTH_REQUIRE_EMAIL_VERIFICATION` | `false` tant qu'il n'y a pas de nom de domaine (voir plus bas) |
| `SWAGGER_ENABLED` | `true` |
| `ABLY_API_KEY` | clé Ably |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary |
| `CRON_SECRET` | généré plus haut |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | connexion Google (étape 9) |
| `RESEND_API_KEY`, `MAIL_FROM` | facultatif (voir plus bas) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `EXPO_ACCESS_TOKEN` | facultatif : notifications push |

### Projet tomodachi-web → Settings → Environment Variables (Production)

| Variable | Valeur |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | **SITE** (le site relaie lui-même `/api/*` vers l'API) |
| `API_PROXY_TARGET` | **API** |

## 7. Secrets GitHub

Dépôt **HermannRichy/tomodachi-network** → Settings → **Secrets and variables → Actions**.

Onglet **Secrets** :

| Secret | Valeur |
| --- | --- |
| `VERCEL_TOKEN` | jeton Vercel |
| `VERCEL_ORG_ID` | Vercel ID du compte |
| `VERCEL_API_PROJECT_ID` | Project ID de tomodachi-api |
| `VERCEL_WEB_PROJECT_ID` | Project ID de tomodachi-web |
| `DATABASE_URL_UNPOOLED` | adresse Neon **sans** pooling |

Onglet **Variables** : `API_URL` = **API** (vérification après chaque déploiement).

## 8. Premier déploiement

Onglet **Actions** du dépôt → **Déployer sur Vercel** → **Run workflow**. Ensuite, chaque push sur `main` déploie tout seul après la CI : migrations sur Neon, puis l'API, puis le site.

Vérifie : `https://API/api/health` doit répondre `{"status":"ok","db":"ok","redis":"ok",…}` et `https://API/api/realtime/info` doit répondre `{"provider":"ably"}`.

## 9. Connexion Google

[console.cloud.google.com](https://console.cloud.google.com) → API et services → Identifiants → ID client OAuth (Application Web) :
- Origines JavaScript autorisées : **SITE**
- URI de redirection autorisés : `SITE/api/auth/callback/google`

Mets l'ID et le secret dans les variables de l'API, puis relance le workflow.

## 10. Tâches planifiées (cron-job.org)

[cron-job.org](https://cron-job.org) → Sign up → **Create cronjob**, trois fois :

| Titre | URL | Horaire |
| --- | --- | --- |
| Rangs des guilds | `https://API/api/cron/guild-ranks` | toutes les 10 minutes |
| Images orphelines | `https://API/api/cron/cleanup-media` | chaque jour à 04:00 |
| Nettoyage | `https://API/api/cron/cleanup` | chaque jour à 05:00 |

Pour chacune, onglet **Advanced** → **Headers** → ajoute `Authorization` avec la valeur `Bearer TON_CRON_SECRET`. Méthode **GET**. Le test doit répondre 200 (401 = mauvaise clé).

## 11. Application mobile

`EXPO_PUBLIC_API_URL` = **SITE** (pas l'API) : la connexion Google passe par le même domaine que son retour, sinon elle échoue.

---

## Emails sans nom de domaine

Resend n'envoie qu'à ta propre adresse tant qu'aucun domaine n'est vérifié. D'où `AUTH_REQUIRE_EMAIL_VERIFICATION=false` : l'inscription fonctionne sans email de confirmation. Le mot de passe oublié ne marchera qu'une fois un domaine acheté et vérifié dans Resend ; repasse alors la variable à `true` et mets `MAIL_FROM=Tomodachi <kami-sama@ton-domaine>`.

## Plafonds des offres gratuites

Largement suffisants pour le lancement. À surveiller dans chaque tableau de bord :
- **Upstash** : nombre de commandes par mois (le cache du fil et les signes de vie de présence en consomment).
- **Ably** : connexions simultanées et messages par mois.
- **Neon** : stockage et heures de calcul (la base s'endort quand personne ne l'utilise ; le réveil prend moins d'une seconde).
- **Vercel Hobby** : réservé aux projets non commerciaux.

## Revenir sur une VM plus tard

Le mode serveur est intact. Sur une VM : suivre `infra/prod/README.md`, puis ajouter la variable de dépôt `DEPLOY_TARGET=vm` pour que GitHub Actions déploie l'image Docker au lieu de Vercel.
