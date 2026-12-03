# Dwa cele:
#   runtime  - buduje kod w obrazie (docker compose up, Render)
#   prebuilt - bierze gotowy apps/api/dist z kontekstu (CI testuje dokładnie ten build)
FROM node:24-bookworm-slim AS manifests
WORKDIR /app
ENV CYPRESS_INSTALL_BINARY=0
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/

FROM manifests AS build
RUN npm ci -w api --include-workspace-root --ignore-scripts --no-audit --no-fund
COPY tsconfig.base.json ./
COPY apps/api apps/api
RUN npm run build -w api

# better-sqlite3 ma gotowe binaria w paczce. Skrypty instalacyjne wołałyby node-gyp,
# a obraz slim nie ma Pythona.
FROM manifests AS base
RUN npm ci -w api --omit=dev --ignore-scripts --no-audit --no-fund && mkdir /data && chown node:node /data
ENV NODE_ENV=production DB_PATH=/data/hot-desk.db PORT=3000
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]

FROM base AS prebuilt
COPY apps/api/dist apps/api/dist

FROM base AS runtime
COPY --from=build /app/apps/api/dist apps/api/dist
