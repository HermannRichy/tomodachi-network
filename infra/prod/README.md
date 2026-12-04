# Mise en production de l'API

L'API tourne sur une VM Oracle Cloud Always Free, derrière Cloudflare :

```
Téléphone / navigateur ──► Cloudflare (DNS, anti-DDoS) ──► Caddy (HTTPS) ──► API NestJS ──► PostgreSQL + Redis
                                                                               └──► Cloudflare R2 (images), Resend (emails)
```

À chaque push sur `main`, GitHub Actions lance les tests, construit l'image Docker (arm64) et la publie sur `ghcr.io/hermannrichy/tomodachi-api`. Si les secrets SSH sont configurés, la VM se met à jour toute seule.

Toutes les commandes ci-dessous se lancent dans **Git Bash**.

## 1. Créer la VM Oracle

1. cloud.oracle.com → Compute → Instances → Create instance.
2. Image : **Ubuntu 24.04**. Shape : **Ampere VM.Standard.A1.Flex**, 2 OCPU et 12 Go (reste dans le gratuit).
3. Ajoute ta clé SSH publique. Si tu n'en as pas :
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/tomodachi -N ""
   cat ~/.ssh/tomodachi.pub
   ```
4. Une fois créée, note l'adresse IP publique.
5. Réseau : Virtual Cloud Network → Security List → ajoute deux règles d'entrée TCP depuis `0.0.0.0/0` sur les ports **80** et **443**.

## 2. Préparer la VM

```bash
ssh -i ~/.ssh/tomodachi ubuntu@IP_DE_LA_VM
```

Puis, sur la VM :

```bash
# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu

# Ouvrir 80 et 443 dans le pare-feu d'Ubuntu (les images Oracle les bloquent par défaut)
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo apt-get install -y iptables-persistent && sudo netfilter-persistent save

mkdir -p ~/tomodachi/backups
exit
```

## 3. Envoyer les fichiers de production

Depuis ton PC, à la racine du dépôt :

```bash
scp -i ~/.ssh/tomodachi infra/prod/docker-compose.yml infra/prod/Caddyfile infra/prod/.env.example infra/prod/backup.sh infra/prod/restore.sh ubuntu@IP_DE_LA_VM:~/tomodachi/
```

## 4. Configurer les variables

```bash
ssh -i ~/.ssh/tomodachi ubuntu@IP_DE_LA_VM
cd ~/tomodachi
cp .env.example .env
# Génère les secrets :
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
echo "BETTER_AUTH_SECRET=$(openssl rand -base64 48)"
nano .env
```

Le minimum pour démarrer : `API_DOMAIN`, `ACME_EMAIL`, `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEB_ORIGINS`, `WEB_URL`. Tout le reste est optionnel au début (sans Resend, les liens de vérification apparaissent dans les logs : `docker compose logs api | grep Email`).

Si l'image GitHub est privée, connecte la VM au registre (jeton GitHub avec le droit `read:packages`) :

```bash
echo JETON_GITHUB | docker login ghcr.io -u HermannRichy --password-stdin
```

## 5. Cloudflare

1. DNS → ajoute un enregistrement **A** : nom `api`, valeur `IP_DE_LA_VM`, proxy activé (nuage orange).
2. SSL/TLS → mode **Full (strict)**.
3. Network → WebSockets activé (c'est le cas par défaut).

## 6. Premier démarrage

```bash
cd ~/tomodachi
docker compose up -d
docker compose logs -f api      # Ctrl+C pour quitter
curl https://api.tomodachi.app/api/health
```

Les migrations de la base s'appliquent automatiquement au démarrage de l'API.

Données de démo (membres, guilds, publications, arc) :

```bash
docker compose exec api node dist/seed.js
```

Le compte administrateur est `SEED_ADMIN_EMAIL`, avec le mot de passe `SEED_PASSWORD`.

## 7. Déploiement automatique

Dans GitHub → Settings → Secrets and variables → Actions, ajoute :

| Secret | Valeur |
| --- | --- |
| `SSH_HOST` | IP de la VM |
| `SSH_USER` | `ubuntu` |
| `SSH_KEY` | contenu de `~/.ssh/tomodachi` (la clé **privée**) |

Pour l'afficher : `cat ~/.ssh/tomodachi`.

Ensuite, chaque push sur `main` qui passe la CI met la VM à jour. Pour relancer à la main : onglet Actions → « Déployer l'API » → Run workflow.

## 8. Services externes

**Google** (console.cloud.google.com → API et services → Identifiants → ID client OAuth, type Web) :
- URI de redirection autorisée : `https://api.tomodachi.app/api/auth/callback/google`
- Renseigne `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`.

**Resend** (resend.com) : ajoute et vérifie ton domaine, crée une clé API → `RESEND_API_KEY`, puis `MAIL_FROM` avec une adresse de ce domaine.

**Cloudflare R2** :
1. R2 → Create bucket `tomodachi-media`.
2. Settings → Custom domain → `cdn.tomodachi.app` → `CDN_PUBLIC_URL`.
3. Manage R2 API tokens → Object Read & Write sur ce bucket → `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. L'ID de compte est dans l'adresse du tableau de bord → `R2_ACCOUNT_ID`.
4. Settings → CORS policy (pour l'envoi depuis le navigateur) :
   ```json
   [{ "AllowedOrigins": ["https://tomodachi.app"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
   ```

**Notifications push** : `npx web-push generate-vapid-keys` → `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY`. Pour le mobile, crée un jeton sur expo.dev → `EXPO_ACCESS_TOKEN`.

**Turnstile** (optionnel) : Cloudflare → Turnstile → ajoute le site → clé secrète dans `TURNSTILE_SECRET_KEY`. Les apps envoient alors le jeton dans l'en-tête `x-captcha-response` à l'inscription.

**Sentry** (optionnel) : crée un projet Node.js → `SENTRY_DSN`.

**UptimeRobot** : moniteur HTTP(s) sur `https://api.tomodachi.app/api/health`, toutes les 5 minutes, alerte par email.

Après chaque modification de `.env` : `docker compose up -d`.

## 9. Sauvegardes

```bash
crontab -e
# ajoute la ligne :
30 3 * * * /home/ubuntu/tomodachi/backup.sh >> /home/ubuntu/tomodachi/backups/backup.log 2>&1
```

Une sauvegarde par nuit, 14 jours gardés. Pour copier aussi sur R2 : `sudo apt install rclone && rclone config` (remote nommé `r2`, type S3, fournisseur Cloudflare).

Restaurer : `./restore.sh backups/tomodachi-AAAA-MM-JJ-HHMM.sql.gz`.

## 10. Commandes utiles

```bash
docker compose ps                     # état des services
docker compose logs -f api            # journaux de l'API
docker compose pull api && docker compose up -d   # mise à jour manuelle
docker compose exec postgres psql -U tomodachi    # console SQL
docker compose restart api
```

Test de charge (k6 installé sur ton PC) : `k6 run -e API=https://api.tomodachi.app infra/k6/smoke.js`.
