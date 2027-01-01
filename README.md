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

The text includes a dated copy of the page's main values: current figures, SVG charts and tables. Each route is resolved once per build to a card (`src/features/og`), and that card feeds both the OG image and the page text (`snapshot.ts`). A page with its own metric gets a resolver in `resolve-pages.ts`. With JavaScript, the app still reads every source in real time.

If a source fails, its pages are published without values and the build log lists them. If more than `MAX_FALLBACK_SHARE` (25%) of the data pages have no values, the build fails and the published version stays online. To publish an urgent code change while a source is down, build with `ALLOW_MISSING_DATA=1` (in Coolify, a build variable) and remove it afterwards: while it is set, the daily rebuild can replace good pages with empty ones.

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

### Daily rebuild

`.github/workflows/daily-deploy.yml` asks Coolify for a new build every day at 06:17 (Argentina), so the static values stay recent. It can also be run by hand from the Actions tab. It needs two repository secrets and is skipped with a notice while either is missing:

- `COOLIFY_DEPLOY_WEBHOOK`: the application's deploy webhook URL (Coolify: application, Webhooks)
- `COOLIFY_TOKEN`: a Coolify API token with only the `deploy` permission

The workflow adds `force=true` to the URL. Without it, Coolify finds the image of the same commit and skips the build, so the data would not change. After the request, the workflow waits up to 30 minutes for the home page to have a `Last-Modified` later than the request, and fails otherwise. A failed run therefore means that the build failed, did not finish in time or was rejected; the details are in Coolify.

GitHub disables scheduled workflows in public repositories after 60 days without repository activity. Enable it again from the Actions tab.

`vercel.json` only keeps the legacy `app.argentinadatos.com` project redirecting to this site.
