#!/bin/sh
# Restaure une sauvegarde : ./restore.sh backups/tomodachi-2026-12-20-0330.sql.gz
# ATTENTION : remplace toutes les données actuelles.
set -eu
cd "$(dirname "$0")"
. ./.env
[ -f "${1:-}" ] || { echo "Usage : ./restore.sh <fichier.sql.gz>"; exit 1; }
docker compose stop api
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS $POSTGRES_DB WITH (FORCE);" -c "CREATE DATABASE $POSTGRES_DB;"
gunzip -c "$1" | docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -q
docker compose start api
echo "Restauration terminée."
