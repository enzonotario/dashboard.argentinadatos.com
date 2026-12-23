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
  nivelEducativoSearchDefaults,
  nivelEducativoSearchSchema,
  serviciosSearchDefaults,
  serviciosSearchSchema,
  demografiaSearchDefaults,
  demografiaSearchSchema,
  trabajoSearchDefaults,
  trabajoSearchSchema,
  ephSearchDefaults,
  ephSearchSchema,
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
  const nivelEducativo = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/nivel-educativo',
    validateSearch: validateMapSearch(
      nivelEducativoSearchSchema,
      nivelEducativoSearchDefaults,
    ),
    search: {
      middlewares: [stripSearchParams(nivelEducativoSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/NivelEducativoPage'),
      'NivelEducativoPage',
    ),
  })
  const servicios = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/servicios',
    validateSearch: validateMapSearch(serviciosSearchSchema, serviciosSearchDefaults),
    search: {
      middlewares: [stripSearchParams(serviciosSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/ServiciosPage'),
      'ServiciosPage',
    ),
  })
  const demografia = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/demografia',
    validateSearch: validateMapSearch(demografiaSearchSchema, demografiaSearchDefaults),
    search: {
      middlewares: [stripSearchParams(demografiaSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/DemografiaPage'),
      'DemografiaPage',
    ),
  })
  const trabajo = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/trabajo',
    validateSearch: validateMapSearch(trabajoSearchSchema, trabajoSearchDefaults),
    search: {
      middlewares: [stripSearchParams(trabajoSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/TrabajoPage'),
      'TrabajoPage',
    ),
  })
  const pobreza = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/pobreza',
    validateSearch: validateMapSearch(ephSearchSchema, ephSearchDefaults),
    search: {
      middlewares: [stripSearchParams(ephSearchDefaults)],
    },
    component: lazyRouteComponent(
      () => import('@/features/territorio/PobrezaPage'),
      'PobrezaPage',
    ),
  })
  const clima = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/clima',
    component: lazyRouteComponent(
      () => import('@/features/territorio/ClimaPage'),
      'ClimaPage',
    ),
  })
  return [
    index,
    provincias,
    mapaFiscal,
    mapaGasto,
    delitos,
    nivelEducativo,
    servicios,
    demografia,
    trabajo,
    pobreza,
    clima,
  ]
}
