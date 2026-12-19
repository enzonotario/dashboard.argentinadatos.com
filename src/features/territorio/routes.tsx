import {
  createRoute,
  lazyRouteComponent,
  stripSearchParams,
  type AnyRoute,
} from '@tanstack/react-router'
import {
  delitosSearchDefaults,
  delitosSearchSchema,
  mapaFiscalSearchDefaults,
  mapaFiscalSearchSchema,
  mapaGastoSearchDefaults,
  mapaGastoSearchSchema,
  validateMapSearch,
} from '@/components/map-explorer'

/** Routes owned by the Territorio feature. Register every /territorio route here. */
export function createTerritorioRoutes(parent: AnyRoute) {
  const index = createRoute({
    getParentRoute: () => parent,
    path: '/territorio',
    component: lazyRouteComponent(
      () => import('@/features/territorio/TerritorioDashboardPage'),
      'TerritorioDashboardPage',
    ),
  })
  const provincias = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/provincias',
    component: lazyRouteComponent(
      () => import('@/features/territorio/ProvinciasPage'),
      'ProvinciasPage',
    ),
  })
  const mapaFiscal = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/mapa-fiscal',
    validateSearch: validateMapSearch(mapaFiscalSearchSchema, mapaFiscalSearchDefaults),
    search: {
      middlewares: [stripSearchParams(mapaFiscalSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/MapaFiscalPage'),
      'MapaFiscalPage',
    ),
  })
  const mapaGasto = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/mapa-gasto',
    validateSearch: validateMapSearch(mapaGastoSearchSchema, mapaGastoSearchDefaults),
    search: {
      middlewares: [stripSearchParams(mapaGastoSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/MapaGastoNacionalPage'),
      'MapaGastoNacionalPage',
    ),
  })
  const delitos = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/delitos',
    validateSearch: validateMapSearch(delitosSearchSchema, delitosSearchDefaults),
    search: {
      middlewares: [stripSearchParams(delitosSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/DelitosPage'),
      'DelitosPage',
    ),
  })
  return [index, provincias, mapaFiscal, mapaGasto, delitos]
}
