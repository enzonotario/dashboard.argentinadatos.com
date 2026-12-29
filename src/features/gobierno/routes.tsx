import {
  createRoute,
  lazyRouteComponent,
  stripSearchParams,
  type AnyRoute,
} from '@tanstack/react-router'
import {
  eleccionesEncuestasSearchDefaults,
  eleccionesEncuestasSearchSchema,
  eleccionesProvinciaSearchDefaults,
  eleccionesProvinciaSearchSchema,
  eleccionesResultadosSearchDefaults,
  eleccionesResultadosSearchSchema,
  validateMapSearch,
} from '@/components/map-explorer'

/** Routes owned by the Gobierno feature. Register every /gobierno route here. */
export function createGobiernoRoutes(parent: AnyRoute) {
  return [
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/GobiernoDashboardPage'),
        'GobiernoDashboardPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/diputados',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/DiputadosPage'),
        'DiputadosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/senadores',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/SenadoresPage'),
        'SenadoresPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/votaciones',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/VotacionesPage'),
        'VotacionesPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/presupuesto',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/PresupuestoPage'),
        'PresupuestoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/presupuesto-nacional',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/PresupuestoNacionalPage'),
        'PresupuestoNacionalPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/presupuesto-proyecto',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/PresupuestoProyectoPage'),
        'PresupuestoProyectoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/ingresos-gastos',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/IngresosGastosPage'),
        'IngresosGastosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/presidencia',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/PresidenciaPage'),
        'PresidenciaPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/elecciones',
      component: lazyRouteComponent(
        () => import('@/features/gobierno/EleccionesPage'),
        'EleccionesPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/elecciones/encuestas',
      validateSearch: validateMapSearch(
        eleccionesEncuestasSearchSchema,
        eleccionesEncuestasSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(eleccionesEncuestasSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/gobierno/EleccionesEncuestasPage'),
        'EleccionesEncuestasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/elecciones/resultados',
      validateSearch: validateMapSearch(
        eleccionesResultadosSearchSchema,
        eleccionesResultadosSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(eleccionesResultadosSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/gobierno/EleccionesResultadosPage'),
        'EleccionesResultadosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/gobierno/elecciones/provincias/$provincia',
      validateSearch: validateMapSearch(
        eleccionesProvinciaSearchSchema,
        eleccionesProvinciaSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(eleccionesProvinciaSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/gobierno/EleccionesProvinciaPage'),
        'EleccionesProvinciaPage',
      ),
    }),
  ]
}
