#!/bin/sh
# Sauvegarde quotidienne de PostgreSQL : garde 14 jours en local et copie sur R2 si rclone est configuré.
# Cron sur la VM (crontab -e) : 30 3 * * * /home/ubuntu/tomodachi/backup.sh >> /home/ubuntu/tomodachi/backups/backup.log 2>&1
set -eu
cd "$(dirname "$0")"
. ./.env
mkdir -p backups
FILE="backups/tomodachi-$(date +%Y-%m-%d-%H%M).sql.gz"
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner | gzip > "$FILE"
echo "$(date) sauvegarde : $FILE ($(du -h "$FILE" | cut -f1))"
find backups -name 'tomodachi-*.sql.gz' -mtime +14 -delete
if command -v rclone >/dev/null 2>&1 && rclone listremotes | grep -q '^r2:'; then
  rclone copy "$FILE" r2:tomodachi-backups/ && echo "copie sur R2 faite"
fi
