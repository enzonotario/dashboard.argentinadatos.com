import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export type EmbedPageComponent = LazyExoticComponent<ComponentType>

type PageDef = {
  path: string
  load: () => Promise<{ default: ComponentType }>
}

/**
 * Path → page component map mirroring feature route definitions in
 * each feature's routes.tsx and the overview index route in app/router.tsx.
 * Panels are NOT listed here — any DashboardPanel/MetricCard on the page embeds.
 */
const PAGE_DEFS: PageDef[] = [
  {
    path: '/',
    load: () =>
      import('@/features/overview/OverviewPage').then((m) => ({
        default: m.OverviewPage,
      })),
  },
  {
    path: '/economia',
    load: () =>
      import('@/features/economia/EconomiaDashboardPage').then((m) => ({
        default: m.EconomiaDashboardPage,
      })),
  },
  {
    path: '/economia/inflacion',
    load: () =>
      import('@/features/economia/InflacionPage').then((m) => ({
        default: m.InflacionPage,
      })),
  },
  {
    path: '/economia/ipc',
    load: () =>
      import('@/features/economia/IpcPage').then((m) => ({
        default: m.IpcPage,
      })),
  },
  {
    path: '/economia/precios-mayoristas',
    load: () =>
      import('@/features/economia/PreciosMayoristasPage').then((m) => ({
        default: m.PreciosMayoristasPage,
      })),
  },
  {
    path: '/economia/alimentos',
    load: () =>
      import('@/features/economia/AlimentosPage').then((m) => ({
        default: m.AlimentosPage,
      })),
  },
  {
    path: '/economia/salario-real',
    load: () =>
      import('@/features/economia/SalarioRealPage').then((m) => ({
        default: m.SalarioRealPage,
      })),
  },
  {
    path: '/economia/canastas',
    load: () =>
      import('@/features/economia/CanastasPage').then((m) => ({
        default: m.CanastasPage,
      })),
  },
  {
    path: '/economia/consumo',
    load: () =>
      import('@/features/economia/ConsumoPage').then((m) => ({
        default: m.ConsumoPage,
      })),
  },
  {
    path: '/economia/comercio-exterior',
    load: () =>
      import('@/features/economia/ComercioExteriorPage').then((m) => ({
        default: m.ComercioExteriorPage,
      })),
  },
  {
    path: '/economia/exportaciones-provincias',
    load: () =>
      import('@/features/economia/ExportacionesProvinciasPage').then((m) => ({
        default: m.ExportacionesProvinciasPage,
      })),
  },
  {
    path: '/economia/pbg-provincias',
    load: () =>
      import('@/features/economia/PbgProvinciasPage').then((m) => ({
        default: m.PbgProvinciasPage,
      })),
  },
  {
    path: '/economia/rem',
    load: () =>
      import('@/features/economia/RemPage').then((m) => ({
        default: m.RemPage,
      })),
  },
  {
    path: '/economia/tipo-de-cambio',
    load: () =>
      import('@/features/economia/TipoDeCambioPage').then((m) => ({
        default: m.TipoDeCambioPage,
      })),
  },
  {
    path: '/economia/ahorro',
    load: () =>
      import('@/features/economia/AhorroPage').then((m) => ({
        default: m.AhorroPage,
      })),
  },
  {
    path: '/economia/creditos',
    load: () =>
      import('@/features/economia/CreditosPage').then((m) => ({
        default: m.CreditosPage,
      })),
  },
  {
    path: '/economia/fci',
    load: () =>
      import('@/features/economia/FciPage').then((m) => ({
        default: m.FciPage,
      })),
  },
  {
    path: '/economia/mercado',
    load: () =>
      import('@/features/economia/MercadoPage').then((m) => ({
        default: m.MercadoPage,
      })),
  },
  {
    path: '/economia/letras',
    load: () =>
      import('@/features/economia/LetrasPage').then((m) => ({
        default: m.LetrasPage,
      })),
  },
  {
    path: '/economia/balances-empresas',
    load: () =>
      import('@/features/economia/BalancesEmpresasPage').then((m) => ({
        default: m.BalancesEmpresasPage,
      })),
  },
  {
    path: '/economia/riesgo-pais',
    load: () =>
      import('@/features/economia/RiesgoPaisPage').then((m) => ({
        default: m.RiesgoPaisPage,
      })),
  },
  {
    path: '/economia/reservas',
    load: () =>
      import('@/features/economia/ReservasPage').then((m) => ({
        default: m.ReservasPage,
      })),
  },
  {
    path: '/economia/actividad-economica',
    load: () =>
      import('@/features/economia/ActividadEconomicaPage').then((m) => ({
        default: m.ActividadEconomicaPage,
      })),
  },
  {
    path: '/economia/industria-mineria',
    load: () =>
      import('@/features/economia/IndustriaMineriaPage').then((m) => ({
        default: m.IndustriaMineriaPage,
      })),
  },
  {
    path: '/economia/turismo',
    load: () =>
      import('@/features/economia/TurismoPage').then((m) => ({
        default: m.TurismoPage,
      })),
  },
  {
    path: '/economia/rigi',
    load: () =>
      import('@/features/economia/RigiPage').then((m) => ({
        default: m.RigiPage,
      })),
  },
  {
    path: '/economia/puestos-trabajo',
    load: () =>
      import('@/features/economia/PuestosTrabajoPage').then((m) => ({
        default: m.PuestosTrabajoPage,
      })),
  },
  {
    path: '/economia/balanza-pagos',
    load: () =>
      import('@/features/economia/BalanzaPagosPage').then((m) => ({
        default: m.BalanzaPagosPage,
      })),
  },
  {
    path: '/economia/balance-cambiario',
    load: () =>
      import('@/features/economia/BalanceCambiarioPage').then((m) => ({
        default: m.BalanceCambiarioPage,
      })),
  },
  {
    path: '/economia/mercado-cambios',
    load: () =>
      import('@/features/economia/MercadoCambiosPage').then((m) => ({
        default: m.MercadoCambiosPage,
      })),
  },
  {
    path: '/economia/energia',
    load: () =>
      import('@/features/economia/EnergiaPage').then((m) => ({
        default: m.EnergiaPage,
      })),
  },
  {
    path: '/economia/depositos-prestamos',
    load: () =>
      import('@/features/economia/DepositosPrestamosPage').then((m) => ({
        default: m.DepositosPrestamosPage,
      })),
  },
  {
    path: '/economia/tasas-activas',
    load: () =>
      import('@/features/economia/TasasActivasPage').then((m) => ({
        default: m.TasasActivasPage,
      })),
  },
  {
    path: '/economia/bonos',
    load: () =>
      import('@/features/economia/BonosPage').then((m) => ({
        default: m.BonosPage,
      })),
  },
  {
    path: '/economia/bonos-usd',
    load: () =>
      import('@/features/economia/BonosUsdPage').then((m) => ({
        default: m.BonosUsdPage,
      })),
  },
  {
    path: '/economia/ons',
    load: () =>
      import('@/features/economia/OnsPage').then((m) => ({
        default: m.OnsPage,
      })),
  },
  {
    path: '/economia/cedears',
    load: () =>
      import('@/features/economia/CedearsPage').then((m) => ({
        default: m.CedearsPage,
      })),
  },
  {
    path: '/economia/monetario',
    load: () =>
      import('@/features/economia/MonetarioPage').then((m) => ({
        default: m.MonetarioPage,
      })),
  },
  {
    path: '/economia/agregados-monetarios',
    load: () =>
      import('@/features/economia/AgregadosMonetariosPage').then((m) => ({
        default: m.AgregadosMonetariosPage,
      })),
  },
  {
    path: '/economia/balance-bcra',
    load: () =>
      import('@/features/economia/BalanceBcraPage').then((m) => ({
        default: m.BalanceBcraPage,
      })),
  },
  {
    path: '/gobierno',
    load: () =>
      import('@/features/gobierno/GobiernoDashboardPage').then((m) => ({
        default: m.GobiernoDashboardPage,
      })),
  },
  {
    path: '/gobierno/diputados',
    load: () =>
      import('@/features/gobierno/DiputadosPage').then((m) => ({
        default: m.DiputadosPage,
      })),
  },
  {
    path: '/gobierno/senadores',
    load: () =>
      import('@/features/gobierno/SenadoresPage').then((m) => ({
        default: m.SenadoresPage,
      })),
  },
  {
    path: '/gobierno/votaciones',
    load: () =>
      import('@/features/gobierno/VotacionesPage').then((m) => ({
        default: m.VotacionesPage,
      })),
  },
  {
    path: '/gobierno/presupuesto',
    load: () =>
      import('@/features/gobierno/PresupuestoPage').then((m) => ({
        default: m.PresupuestoPage,
      })),
  },
  {
    path: '/gobierno/presupuesto-nacional',
    load: () =>
      import('@/features/gobierno/PresupuestoNacionalPage').then((m) => ({
        default: m.PresupuestoNacionalPage,
      })),
  },
  {
    path: '/gobierno/presupuesto-proyecto',
    load: () =>
      import('@/features/gobierno/PresupuestoProyectoPage').then((m) => ({
        default: m.PresupuestoProyectoPage,
      })),
  },
  {
    path: '/gobierno/ingresos-gastos',
    load: () =>
      import('@/features/gobierno/IngresosGastosPage').then((m) => ({
        default: m.IngresosGastosPage,
      })),
  },
  {
    path: '/gobierno/presidencia',
    load: () =>
      import('@/features/gobierno/PresidenciaPage').then((m) => ({
        default: m.PresidenciaPage,
      })),
  },
  {
    path: '/gobierno/elecciones',
    load: () =>
      import('@/features/gobierno/EleccionesPage').then((m) => ({
        default: m.EleccionesPage,
      })),
  },
  {
    path: '/gobierno/elecciones/encuestas',
    load: () =>
      import('@/features/gobierno/EleccionesEncuestasPage').then((m) => ({
        default: m.EleccionesEncuestasPage,
      })),
  },
  {
    path: '/gobierno/elecciones/resultados',
    load: () =>
      import('@/features/gobierno/EleccionesResultadosPage').then((m) => ({
        default: m.EleccionesResultadosPage,
      })),
  },
  {
    path: '/sociedad',
    load: () =>
      import('@/features/sociedad/SociedadDashboardPage').then((m) => ({
        default: m.SociedadDashboardPage,
      })),
  },
  {
    path: '/sociedad/empleo',
    load: () =>
      import('@/features/sociedad/EmpleoPage').then((m) => ({
        default: m.EmpleoPage,
      })),
  },
  {
    path: '/sociedad/pobreza',
    load: () =>
      import('@/features/sociedad/PobrezaPage').then((m) => ({
        default: m.PobrezaPage,
      })),
  },
  {
    path: '/sociedad/distribucion-ingreso',
    load: () =>
      import('@/features/sociedad/DistribucionIngresoPage').then((m) => ({
        default: m.DistribucionIngresoPage,
      })),
  },
  {
    path: '/sociedad/poblacion',
    load: () =>
      import('@/features/sociedad/PoblacionPage').then((m) => ({
        default: m.PoblacionPage,
      })),
  },
  {
    path: '/sociedad/feriados',
    load: () =>
      import('@/features/sociedad/FeriadosPage').then((m) => ({
        default: m.FeriadosPage,
      })),
  },
  {
    path: '/territorio',
    load: () =>
      import('@/features/territorio/TerritorioDashboardPage').then((m) => ({
        default: m.TerritorioDashboardPage,
      })),
  },
  {
    path: '/territorio/provincias',
    load: () =>
      import('@/features/territorio/ProvinciasPage').then((m) => ({
        default: m.ProvinciasPage,
      })),
  },
  {
    path: '/territorio/mapa-fiscal',
    load: () =>
      import('@/features/territorio/MapaFiscalPage').then((m) => ({
        default: m.MapaFiscalPage,
      })),
  },
  {
    path: '/territorio/mapa-gasto',
    load: () =>
      import('@/features/territorio/MapaGastoNacionalPage').then((m) => ({
        default: m.MapaGastoNacionalPage,
      })),
  },
  {
    path: '/territorio/delitos',
    load: () =>
      import('@/features/territorio/DelitosPage').then((m) => ({
        default: m.DelitosPage,
      })),
  },
  {
    path: '/territorio/nivel-educativo',
    load: () =>
      import('@/features/territorio/NivelEducativoPage').then((m) => ({
        default: m.NivelEducativoPage,
      })),
  },
  {
    path: '/territorio/servicios',
    load: () =>
      import('@/features/territorio/ServiciosPage').then((m) => ({
        default: m.ServiciosPage,
      })),
  },
  {
    path: '/territorio/demografia',
    load: () =>
      import('@/features/territorio/DemografiaPage').then((m) => ({
        default: m.DemografiaPage,
      })),
  },
  {
    path: '/territorio/trabajo',
    load: () =>
      import('@/features/territorio/TrabajoPage').then((m) => ({
        default: m.TrabajoPage,
      })),
  },
  {
    path: '/territorio/pobreza',
    load: () =>
      import('@/features/territorio/PobrezaPage').then((m) => ({
        default: m.PobrezaPage,
      })),
  },
  {
    path: '/territorio/clima',
    load: () =>
      import('@/features/territorio/ClimaPage').then((m) => ({
        default: m.ClimaPage,
      })),
  },
  {
    path: '/datos',
    load: () =>
      import('@/features/datasets/DatasetsPage').then((m) => ({
        default: m.DatasetsPage,
      })),
  },
]

const lazyByPath = new Map<string, EmbedPageComponent>(
  PAGE_DEFS.map((d) => [d.path, lazy(d.load)]),
)

/** Pathname only: drop `?query` so `/territorio/delitos?anio=2020` still resolves. */
export function embedPathname(path: string): string {
  const queryAt = path.indexOf('?')
  return queryAt === -1 ? path : path.slice(0, queryAt)
}

/** Normalize pathname for lookup (`/` kept; no trailing slash otherwise). */
export function normalizeEmbedPath(path: string): string {
  const pathname = embedPathname(path)
  if (!pathname || pathname === '/') return '/'
  const withSlash = pathname.startsWith('/') ? pathname : `/${pathname}`
  return withSlash.replace(/\/+$/, '') || '/'
}

/**
 * Resolve the page component for an embed `path` query.
 * Supports static routes plus `/datos/:dataset` and
 * `/gobierno/elecciones/provincias/:provincia`.
 */
export function resolveEmbedPage(path: string): EmbedPageComponent | null {
  const normalized = normalizeEmbedPath(path)
  const exact = lazyByPath.get(normalized)
  if (exact) return exact

  const provinciaMatch = normalized.match(/^\/gobierno\/elecciones\/provincias\/([^/]+)$/)
  if (provinciaMatch) {
    const provincia = decodeURIComponent(provinciaMatch[1]!)
    return lazy(() =>
      import('@/features/gobierno/EleccionesProvinciaPage').then((m) => ({
        default: function EleccionesProvinciaEmbed() {
          return <m.EleccionesProvinciaPage provincia={provincia} />
        },
      })),
    )
  }

  const datosMatch = normalized.match(/^\/datos\/([^/]+)$/)
  if (!datosMatch) return null

  const datasetId = decodeURIComponent(datosMatch[1]!)
  return lazy(() =>
    import('@/features/datasets/DatasetDetailPage').then((m) => ({
      default: function DatasetDetailEmbed() {
        return <m.DatasetDetailPage datasetId={datasetId} />
      },
    })),
  )
}

export function listEmbedPagePaths(): string[] {
  return PAGE_DEFS.map((d) => d.path)
}
