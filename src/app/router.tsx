import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
} from '@tanstack/react-router'
import { RootLayout } from '@/app/root-layout'
import { createDatasetsRoutes } from '@/features/datasets/routes'
import { createEconomiaRoutes } from '@/features/economia/routes'
import { createEmbedRoutes } from '@/features/embed/routes'
import { createGobiernoRoutes } from '@/features/gobierno/routes'
import { createSociedadRoutes } from '@/features/sociedad/routes'
import { createTerritorioRoutes } from '@/features/territorio/routes'

/** Keep query values as strings so ids like `sel=66` stay readable in shared URLs. */
function parseSearch(searchStr: string): Record<string, unknown> {
  const raw = searchStr.startsWith('?') ? searchStr.slice(1) : searchStr
  const params = new URLSearchParams(raw)
  const search: Record<string, unknown> = {}
  for (const [key, value] of params.entries()) search[key] = value
  return search
}

function stringifySearch(search: Record<string, unknown>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

const rootRoute = createRootRoute({
  component: RootLayout,
  validateSearch: (search: Record<string, unknown>): { panel?: string } => {
    // Keep `panel` for deep links. Map pages add their own search keys on the
    // child route; unknown params stay in the URL because search.strict is off.
    if (typeof search.panel !== 'string' || search.panel.length === 0) return {}
    return { panel: search.panel }
  },
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: lazyRouteComponent(
    () => import('@/features/overview/OverviewPage'),
    'OverviewPage',
  ),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  ...createEconomiaRoutes(rootRoute),
  ...createGobiernoRoutes(rootRoute),
  ...createSociedadRoutes(rootRoute),
  ...createTerritorioRoutes(rootRoute),
  ...createDatasetsRoutes(rootRoute),
  ...createEmbedRoutes(rootRoute),
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  parseSearch,
  stringifySearch,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
