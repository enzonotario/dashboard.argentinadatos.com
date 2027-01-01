import {
  ELECCION_PROVINCIAS,
  eleccionProvinciaPath,
} from '@/features/gobierno/lib/elecciones-provincias'
import type { OgPageSpec, OgTileSpec } from '@/features/og/types'

const OVERVIEW_TILES: readonly OgTileSpec[] = [
  { kind: 'bars', metric: 'dolar-vs-oficial' },
  { kind: 'sparkline', metric: 'riesgo-pais', points: 60 },
  { kind: 'sparkline', metric: 'inflacion-mensual', points: 36 },
  { kind: 'sparkline', metric: 'reservas', points: 60 },
]

/**
 * One OG spec per dashboard page. Dataset routes (`/datos/<id>`) are resolved
 * dynamically from the catalog when no explicit spec exists.
 */
export const OG_SPECS: Record<string, OgPageSpec> = {
  '/': { kind: 'tiles', tiles: OVERVIEW_TILES },

  '/economia': { kind: 'tiles', tiles: OVERVIEW_TILES },
  '/economia/inflacion': { kind: 'multiSeries', selector: 'inflacion-dual', points: 36 },
  '/economia/ipc': { kind: 'series', selector: 'ipc-vm', points: 36 },
  '/economia/precios-mayoristas': {
    kind: 'series',
    selector: 'sipm-ipim-yoy',
    points: 36,
  },
  '/economia/alimentos': { kind: 'series', selector: 'alimentos-vm', points: 36 },
  '/economia/salario-real': { kind: 'series', selector: 'salario-real', points: 36 },
  '/economia/canastas': { kind: 'series', selector: 'canastas-cbt', points: 36 },
  '/economia/consumo': { kind: 'series', selector: 'consumo-reales', points: 36 },
  '/economia/comercio-exterior': {
    kind: 'series',
    selector: 'comercio-exterior-exportaciones',
    points: 36,
  },
  '/economia/exportaciones-provincias': {
    kind: 'series',
    selector: 'exportaciones-provincias',
    points: 36,
  },
  '/economia/pbg-provincias': {
    kind: 'series',
    selector: 'pbg-provincias',
    points: 36,
  },
  '/economia/rem': { kind: 'series', selector: 'rem-ipc', points: 18 },
  '/economia/tipo-de-cambio': {
    kind: 'multiSeries',
    selector: 'dolar-casas',
    points: 60,
  },
  '/economia/ahorro': { kind: 'ranking', selector: 'ahorro-tasas', top: 5 },
  '/economia/creditos': { kind: 'ranking', selector: 'creditos-tna', top: 5 },
  '/economia/fci': { kind: 'ranking', selector: 'fci-tna', top: 5 },
  '/economia/mercado': { kind: 'page', selector: 'mercado' },
  '/economia/letras': { kind: 'ranking', selector: 'letras-tem', top: 5 },
  '/economia/balances-empresas': {
    kind: 'ranking',
    selector: 'balances-activo',
    top: 5,
  },
  '/economia/riesgo-pais': { kind: 'series', selector: 'riesgo-pais', points: 90 },
  '/economia/reservas': { kind: 'series', selector: 'reservas', points: 90 },
  '/economia/actividad-economica': { kind: 'series', selector: 'emae-yoy', points: 36 },
  '/economia/industria-mineria': {
    kind: 'series',
    selector: 'ipi-manufacturero-yoy',
    points: 36,
  },
  '/economia/turismo': { kind: 'page', selector: 'turismo' },
  '/economia/rigi': { kind: 'page', selector: 'rigi' },
  '/economia/puestos-trabajo': { kind: 'page', selector: 'puestos-trabajo' },
  '/economia/balanza-pagos': { kind: 'page', selector: 'balanza-pagos' },
  '/economia/balance-cambiario': { kind: 'page', selector: 'balance-cambiario' },
  '/economia/mercado-cambios': { kind: 'page', selector: 'mercado-cambios' },
  '/economia/energia': { kind: 'page', selector: 'energia' },
  '/economia/depositos-prestamos': { kind: 'page', selector: 'depositos-prestamos' },
  '/economia/tasas-activas': { kind: 'page', selector: 'tasas-activas' },
  '/economia/bonos': { kind: 'ranking', selector: 'bonos-cer-tir', top: 5 },
  '/economia/bonos-usd': { kind: 'ranking', selector: 'bonos-usd', top: 5 },
  '/economia/ons': { kind: 'ranking', selector: 'ons-movers', top: 5 },
  '/economia/cedears': { kind: 'ranking', selector: 'cedears-movers', top: 5 },
  '/economia/monetario': { kind: 'multiSeries', selector: 'monetario-tasas', points: 60 },
  '/economia/agregados-monetarios': { kind: 'page', selector: 'agregados-monetarios' },
  '/economia/balance-bcra': { kind: 'page', selector: 'balance-bcra' },

  '/gobierno': {
    kind: 'tiles',
    tiles: [
      { kind: 'kpi', metric: 'diputados-total' },
      { kind: 'kpi', metric: 'senadores-total' },
      { kind: 'sparkline', metric: 'fiscal-primario', points: 24 },
      { kind: 'bars', metric: 'bloques-diputados' },
    ],
  },
  '/gobierno/diputados': { kind: 'ranking', selector: 'bloques-diputados', top: 5 },
  '/gobierno/senadores': { kind: 'ranking', selector: 'bloques-senadores', top: 5 },
  '/gobierno/votaciones': { kind: 'page', selector: 'votaciones' },
  '/gobierno/presupuesto': { kind: 'series', selector: 'fiscal-primario', points: 36 },
  '/gobierno/presupuesto-nacional': {
    kind: 'ranking',
    selector: 'presupuesto-finalidades',
    top: 5,
  },
  '/gobierno/presupuesto-proyecto': {
    kind: 'ranking',
    selector: 'presupuesto-proyecto-finalidades',
    top: 5,
  },
  '/gobierno/ingresos-gastos': {
    kind: 'series',
    selector: 'fiscal-primario',
    points: 24,
  },
  '/gobierno/presidencia': { kind: 'series', selector: 'confianza-gobierno', points: 36 },
  '/gobierno/elecciones': { kind: 'ranking', selector: 'elecciones', top: 5 },
  '/gobierno/elecciones/encuestas': { kind: 'page', selector: 'elecciones-encuestas' },
  '/gobierno/elecciones/resultados': {
    kind: 'page',
    selector: 'elecciones-resultados',
  },
  ...Object.fromEntries(
    ELECCION_PROVINCIAS.map((p): [string, OgPageSpec] => [
      eleccionProvinciaPath(p.slug),
      { kind: 'page', selector: 'elecciones-provincia' },
    ]),
  ),

  '/sociedad': {
    kind: 'tiles',
    tiles: [
      { kind: 'sparkline', metric: 'desempleo', points: 24 },
      { kind: 'sparkline', metric: 'pobreza', points: 24 },
      { kind: 'sparkline', metric: 'poblacion', points: 24 },
    ],
  },
  '/sociedad/empleo': { kind: 'series', selector: 'desempleo', points: 36 },
  '/sociedad/pobreza': { kind: 'series', selector: 'pobreza', points: 36 },
  '/sociedad/distribucion-ingreso': { kind: 'page', selector: 'distribucion-ingreso' },
  '/sociedad/poblacion': { kind: 'series', selector: 'poblacion', points: 36 },
  '/sociedad/feriados': { kind: 'ranking', selector: 'feriados', top: 5 },

  '/territorio': {
    kind: 'tiles',
    tiles: [
      { kind: 'bars', metric: 'provincias-top' },
      { kind: 'kpi', metric: 'delitos-total' },
    ],
  },
  '/territorio/provincias': { kind: 'map', selector: 'provincias-poblacion' },
  '/territorio/mapa-fiscal': { kind: 'map', selector: 'fiscal-resultado' },
  '/territorio/mapa-gasto': { kind: 'map', selector: 'gasto-nacional' },
  '/territorio/delitos': { kind: 'ranking', selector: 'delitos-departamentos', top: 5 },
  '/territorio/nivel-educativo': { kind: 'map', selector: 'censo-educacion' },
  '/territorio/servicios': { kind: 'map', selector: 'censo-servicios' },
  '/territorio/demografia': { kind: 'map', selector: 'censo-poblacion' },
  '/territorio/trabajo': { kind: 'map', selector: 'censo-trabajo' },
  '/territorio/pobreza': { kind: 'map', selector: 'eph-pobreza' },
  '/territorio/clima': { kind: 'page', selector: 'clima' },

  '/datos': { kind: 'ranking', selector: 'datasets-count', top: 5 },
}

/** Spec for a route. Dataset pages return null so the resolver can inspect the catalog. */
export function specForRoute(route: string): OgPageSpec | null {
  if (OG_SPECS[route]) return OG_SPECS[route]!
  if (/^\/datos\/[^/]+$/.test(route)) return null
  return { kind: 'text' }
}

/** Specs for a route as tile list (legacy helper). */
export function specsForRoute(route: string): readonly OgTileSpec[] {
  const spec = OG_SPECS[route]
  return spec?.kind === 'tiles' ? spec.tiles : []
}
