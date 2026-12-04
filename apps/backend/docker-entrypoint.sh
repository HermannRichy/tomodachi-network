#!/bin/sh
# Applique les migrations de la base puis démarre l'API.
set -e
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "Migrations de la base..."
  node_modules/.bin/prisma migrate deploy
fi
exec node dist/main.js
