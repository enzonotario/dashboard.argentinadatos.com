# Build: static SPA + prerendered route shells and OG images (see scripts/prerender.mjs).
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG SITE_URL=https://dashboard.argentinadatos.com
ENV SITE_URL=$SITE_URL
# Set to 1 to publish even if most pages have no values (see README.md).
ARG ALLOW_MISSING_DATA=
ENV ALLOW_MISSING_DATA=$ALLOW_MISSING_DATA
RUN pnpm build

FROM nginx:1.27-alpine
# njs ships with the image; it negotiates the Accept header (nginx/negotiate.js).
RUN sed -i '1i load_module modules/ngx_http_js_module.so;' /etc/nginx/nginx.conf
COPY nginx/negotiate.js /etc/nginx/njs/negotiate.js
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
