FROM nginx:1-alpine AS base
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV CYPRESS_INSTALL_BINARY=0 NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/
RUN npm ci -w web --include-workspace-root --ignore-scripts --no-audit --no-fund
COPY apps/web apps/web
RUN npm run build -w web

FROM base AS prebuilt
COPY apps/web/dist/web/browser /usr/share/nginx/html

FROM base AS runtime
COPY --from=build /app/apps/web/dist/web/browser /usr/share/nginx/html
