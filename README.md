# ArgentinaDatos Dashboard

React + Vite app for [dashboard.argentinadatos.com](https://dashboard.argentinadatos.com). See [`DASHBOARD_PLAN.md`](DASHBOARD_PLAN.md).

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
```

## Widgets

Embeddable panels: `/embed/{id}?theme=light|dark|auto&range=…` (no top nav). See **Widgets** in [`DASHBOARD_DATA_SOURCES.md`](DASHBOARD_DATA_SOURCES.md). Registry: `src/features/embed/registry.tsx`. No `X-Frame-Options` / `frame-ancestors` in Vite or `nginx.conf` — iframes are allowed.

## Agents and crawlers

`scripts/prerender.mjs` writes the readable text of every route as HTML (inside `#root`, hidden when JavaScript runs) and as Markdown, from the same model in `scripts/agent-docs.mjs`. nginx picks the format from the `Accept` header (`nginx/negotiate.js`, njs).

- `/llms.txt`, `/sitemap.xml`, `/robots.txt`
- `/openapi.json`: read-only catalog of pages and datasets under `/api/`
- `/.well-known/api-catalog`: links this catalog and the main ArgentinaDatos API

Unknown paths return a real 404, so every route must be in the search index. The build fails if a static route is missing; pages of a new `$param` route must be added to the index by hand.

```bash
pnpm check:agents                              # unit checks
pnpm check:agents:http http://localhost:8080   # against a running container or production
```

## Deploy

Static build (`pnpm build` prerenders every route and its OG image) served by nginx (`Dockerfile`, `nginx.conf`) on Coolify.

`vercel.json` only keeps the legacy `app.argentinadatos.com` project redirecting to this site.
