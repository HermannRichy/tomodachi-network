# Image de l'API Tomodachi (multi-architecture : amd64 et arm64 pour la VM Oracle Ampere).
# Construite depuis la racine du dépôt :
#   docker build -f apps/backend/Dockerfile -t tomodachi-api .

FROM node:26-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable && apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

# 1. Ne garder que ce dont l'API a besoin dans le monorepo.
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.11.7 prune @tomodachi/backend --docker

# 2. Installer et compiler.
FROM base AS builder
COPY --from=pruner /repo/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts
COPY --from=pruner /repo/out/full/ .
RUN pnpm --filter @tomodachi/backend exec prisma generate \
 && pnpm dlx turbo@2.11.7 run build --filter=@tomodachi/backend \
 && pnpm --filter @tomodachi/backend deploy --prod --legacy --ignore-scripts /out \
 && cp -r apps/backend/dist /out/dist

# 3. Image finale, légère, sans les outils de compilation.
FROM node:26-bookworm-slim AS runner
ARG GIT_SHA=dev
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production PORT=3000 GIT_SHA=$GIT_SHA
COPY --from=builder /out ./
COPY apps/backend/docker-entrypoint.sh ./docker-entrypoint.sh
# Télécharge le moteur de migrations Prisma pendant la construction (pas au démarrage).
RUN chmod +x docker-entrypoint.sh \
 && DATABASE_URL=postgresql://x:x@localhost:5432/x node_modules/.bin/prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > /dev/null \
 && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./docker-entrypoint.sh"]
