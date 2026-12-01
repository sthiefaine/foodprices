# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app
RUN npm install --global pnpm@11.13.0

FROM base AS build
COPY . .
# A clean registry-backed install and reviewed lockfile are still required before
# production. Local verification symlinks never enter this build context.
RUN pnpm install --no-frozen-lockfile
RUN pnpm --filter @foodprices/db generate
RUN mkdir -p apps/web/public
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATA_MODE=demo
RUN pnpm --filter @foodprices/web build

FROM base AS operations
COPY --from=build /app /app
CMD ["node", "scripts/migrate-and-bootstrap.mjs"]

FROM operations AS worker
RUN groupadd --system --gid 1001 foodprices \
 && useradd --system --uid 1001 --gid 1001 --home-dir /app foodprices \
 && mkdir -p /data/foodprices/media/products /data/foodprices/media/proofs /data/foodprices/media/tmp \
 && chown -R 1001:1001 /data/foodprices
USER 1001:1001
ENV NODE_ENV=production
ENV COLLECTION_ENABLED=false
ENV SCHEDULER_ENABLED=false
CMD ["node", "--import", "tsx", "apps/worker/src/index.ts"]

FROM node:24-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
RUN groupadd --system --gid 1001 foodprices \
 && useradd --system --uid 1001 --gid 1001 --home-dir /app foodprices
COPY --from=build --chown=1001:1001 /app/apps/web/.next/standalone ./
COPY --from=build --chown=1001:1001 /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=1001:1001 /app/apps/web/public ./apps/web/public
USER 1001:1001
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
