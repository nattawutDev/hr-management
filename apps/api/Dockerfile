# syntax=docker/dockerfile:1.7
# MOF-HR POC — API (NestJS, one process, modules by domain).
# Build from poc/ (the pnpm workspace is the unit):
#   docker build -f apps/api/Dockerfile -t mofhr-api .
# The image does not touch the schema: migrations are applied from a workstation with `pnpm db:apply`.
# Runtime needs DATABASE_URL. It listens on PORT (Railway injects it; 3201 otherwise) on every interface.

ARG NODE_IMAGE=node:24-slim
ARG PNPM_VERSION=11.24.0

# ── build: this app and what it depends on, then a folder with production dependencies only ─────
FROM ${NODE_IMAGE} AS build
ARG PNPM_VERSION
ENV CI=true
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo
# A frozen install needs every package of pnpm-lock.yaml present; the filter keeps the install small.
COPY . .
RUN pnpm install --frozen-lockfile --filter "@mofhr/api..."
RUN pnpm --filter @mofhr/contracts build \
 && pnpm --filter @mofhr/api build \
 && pnpm --filter @mofhr/api deploy --prod --legacy /out

# ── runtime ─────────────────────────────────────────────────────────────────────────────────────
FROM ${NODE_IMAGE} AS runtime
# "::" accepts IPv4 and IPv6, which Railway's private network needs.
ENV NODE_ENV=production \
    API_HOST=::
WORKDIR /app
COPY --from=build --chown=node:node /out /app
COPY --from=build --chown=node:node /repo/apps/api/dist /app/dist
USER node
EXPOSE 3201
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3201)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main"]
