FROM node:24-bookworm-slim AS build

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable \
  && corepack prepare pnpm@10.34.9 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps ./apps
COPY packages ./packages

ARG VITE_API_URL=http://localhost:3001
ENV VITE_API_URL=${VITE_API_URL}

RUN pnpm install --frozen-lockfile \
  && pnpm --filter @rentflow/shared build \
  && pnpm --filter @rentflow/client build \
  && pnpm --filter @rentflow/database build \
  && pnpm --filter @rentflow/api build \
  && pnpm --filter @rentflow/web build

FROM nginx:1.30.8-alpine AS web

ARG VITE_API_URL=http://localhost:3001
ENV API_ORIGIN=${VITE_API_URL}
ENV NGINX_ENVSUBST_FILTER=API_ORIGIN
COPY apps/web/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80

FROM build AS api

WORKDIR /app/apps/api

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3001
ENV MALLOC_ARENA_MAX=2
USER node
EXPOSE 3001

CMD ["node", "dist/server.js"]
