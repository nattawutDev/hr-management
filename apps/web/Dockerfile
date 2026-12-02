# syntax=docker/dockerfile:1.7
# MOF-HR POC — web (Next.js, standalone output).
# Build from poc/ (the pnpm workspace is the unit):
#   docker build -f apps/web/Dockerfile -t mofhr-web .
# Runtime needs API_URL (where the API is, e.g. http://api.railway.internal:3201). It listens on PORT
# (Railway injects it; 3000 otherwise). The browser never calls the API, so the API needs no public address.

ARG NODE_IMAGE=node:24-alpine
ARG PNPM_VERSION=11.24.0

# ── build ───────────────────────────────────────────────────────────────────────────────────────
FROM ${NODE_IMAGE} AS build
ARG PNPM_VERSION
ENV CI=true \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
RUN apk add --no-cache libc6-compat && npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "@mofhr/web..."
RUN pnpm --filter @mofhr/contracts build \
 && pnpm --filter @mofhr/web build

# ── runtime: the standalone server plus the two folders standalone does not copy by itself ──────
FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
# outputFileTracingRoot is the workspace root, so the standalone tree keeps the apps/web/ prefix.
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
