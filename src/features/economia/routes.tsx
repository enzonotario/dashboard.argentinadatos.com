import {
  createRoute,
  lazyRouteComponent,
  stripSearchParams,
  type AnyRoute,
} from '@tanstack/react-router'
import {
  canastasSearchDefaults,
  canastasSearchSchema,
  comercioExteriorSearchDefaults,
  comercioExteriorSearchSchema,
  exportacionesProvinciasSearchDefaults,
  exportacionesProvinciasSearchSchema,
  pbgProvinciasSearchDefaults,
  pbgProvinciasSearchSchema,
  alimentosSearchDefaults,
  alimentosSearchSchema,
  balancesEmpresasSearchDefaults,
  balancesEmpresasSearchSchema,
  consumoSearchDefaults,
  consumoSearchSchema,
  ipcSearchDefaults,
  ipcSearchSchema,
  validateMapSearch,
} from '@/components/map-explorer'

/** Routes owned by the Economía feature. Register every /economia/* route here. */
export function createEconomiaRoutes(parent: AnyRoute) {
  return [
    createRoute({
      getParentRoute: () => parent,
      path: '/economia',
      component: lazyRouteComponent(
        () => import('@/features/economia/EconomiaDashboardPage'),
        'EconomiaDashboardPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/inflacion',
      component: lazyRouteComponent(
        () => import('@/features/economia/InflacionPage'),
        'InflacionPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/ipc',
      validateSearch: validateMapSearch(ipcSearchSchema, ipcSearchDefaults),
      search: {
        middlewares: [stripSearchParams(ipcSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/IpcPage'),
        'IpcPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/precios-mayoristas',
      component: lazyRouteComponent(
        () => import('@/features/economia/PreciosMayoristasPage'),
        'PreciosMayoristasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/alimentos',
      validateSearch: validateMapSearch(
        alimentosSearchSchema,
        alimentosSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(alimentosSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/AlimentosPage'),
        'AlimentosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/salario-real',
      component: lazyRouteComponent(
        () => import('@/features/economia/SalarioRealPage'),
        'SalarioRealPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/canastas',
      validateSearch: validateMapSearch(canastasSearchSchema, canastasSearchDefaults),
      search: {
        middlewares: [stripSearchParams(canastasSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/CanastasPage'),
        'CanastasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/consumo',
      validateSearch: validateMapSearch(consumoSearchSchema, consumoSearchDefaults),
      search: {
        middlewares: [stripSearchParams(consumoSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/ConsumoPage'),
        'ConsumoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/comercio-exterior',
      validateSearch: validateMapSearch(
        comercioExteriorSearchSchema,
        comercioExteriorSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(comercioExteriorSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/ComercioExteriorPage'),
        'ComercioExteriorPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/exportaciones-provincias',
      validateSearch: validateMapSearch(
        exportacionesProvinciasSearchSchema,
        exportacionesProvinciasSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(exportacionesProvinciasSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/ExportacionesProvinciasPage'),
        'ExportacionesProvinciasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/pbg-provincias',
      validateSearch: validateMapSearch(
        pbgProvinciasSearchSchema,
        pbgProvinciasSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(pbgProvinciasSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/PbgProvinciasPage'),
        'PbgProvinciasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/rem',
      component: lazyRouteComponent(
        () => import('@/features/economia/RemPage'),
        'RemPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/tipo-de-cambio',
      component: lazyRouteComponent(
        () => import('@/features/economia/TipoDeCambioPage'),
        'TipoDeCambioPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/ahorro',
      component: lazyRouteComponent(
        () => import('@/features/economia/AhorroPage'),
        'AhorroPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/depositos-prestamos',
      component: lazyRouteComponent(
        () => import('@/features/economia/DepositosPrestamosPage'),
        'DepositosPrestamosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/tasas-activas',
      component: lazyRouteComponent(
        () => import('@/features/economia/TasasActivasPage'),
        'TasasActivasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/creditos',
      component: lazyRouteComponent(
        () => import('@/features/economia/CreditosPage'),
        'CreditosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/fci',
      component: lazyRouteComponent(
        () => import('@/features/economia/FciPage'),
        'FciPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/mercado',
      component: lazyRouteComponent(
        () => import('@/features/economia/MercadoPage'),
        'MercadoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/letras',
      component: lazyRouteComponent(
        () => import('@/features/economia/LetrasPage'),
        'LetrasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/balances-empresas',
      validateSearch: validateMapSearch(
        balancesEmpresasSearchSchema,
        balancesEmpresasSearchDefaults,
      ),
      search: {
        middlewares: [stripSearchParams(balancesEmpresasSearchDefaults)],
      },
      component: lazyRouteComponent(
        () => import('@/features/economia/BalancesEmpresasPage'),
        'BalancesEmpresasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/riesgo-pais',
      component: lazyRouteComponent(
        () => import('@/features/economia/RiesgoPaisPage'),
        'RiesgoPaisPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/reservas',
      component: lazyRouteComponent(
        () => import('@/features/economia/ReservasPage'),
        'ReservasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/actividad-economica',
      component: lazyRouteComponent(
        () => import('@/features/economia/ActividadEconomicaPage'),
        'ActividadEconomicaPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/industria-mineria',
      component: lazyRouteComponent(
        () => import('@/features/economia/IndustriaMineriaPage'),
        'IndustriaMineriaPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/turismo',
      component: lazyRouteComponent(
        () => import('@/features/economia/TurismoPage'),
        'TurismoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/rigi',
      component: lazyRouteComponent(
        () => import('@/features/economia/RigiPage'),
        'RigiPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/puestos-trabajo',
      component: lazyRouteComponent(
        () => import('@/features/economia/PuestosTrabajoPage'),
        'PuestosTrabajoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/balanza-pagos',
      component: lazyRouteComponent(
        () => import('@/features/economia/BalanzaPagosPage'),
        'BalanzaPagosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/balance-cambiario',
      component: lazyRouteComponent(
        () => import('@/features/economia/BalanceCambiarioPage'),
        'BalanceCambiarioPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/mercado-cambios',
      component: lazyRouteComponent(
        () => import('@/features/economia/MercadoCambiosPage'),
        'MercadoCambiosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/energia',
      component: lazyRouteComponent(
        () => import('@/features/economia/EnergiaPage'),
        'EnergiaPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/bonos',
      component: lazyRouteComponent(
        () => import('@/features/economia/BonosPage'),
        'BonosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/bonos-usd',
      component: lazyRouteComponent(
        () => import('@/features/economia/BonosUsdPage'),
        'BonosUsdPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/ons',
      component: lazyRouteComponent(
        () => import('@/features/economia/OnsPage'),
        'OnsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/cedears',
      component: lazyRouteComponent(
        () => import('@/features/economia/CedearsPage'),
        'CedearsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/monetario',
      component: lazyRouteComponent(
        () => import('@/features/economia/MonetarioPage'),
        'MonetarioPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/agregados-monetarios',
      component: lazyRouteComponent(
        () => import('@/features/economia/AgregadosMonetariosPage'),
        'AgregadosMonetariosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/balance-bcra',
      component: lazyRouteComponent(
        () => import('@/features/economia/BalanceBcraPage'),
        'BalanceBcraPage',
      ),
    }),
  ]
}
