import type {
  BarrioPopularPunto,
  BarriosPopularesDepartamento,
  BarriosPopularesNacional,
  BarriosPopularesProvincia,
} from '@/types/barrios-populares'
import type {
  CensoServiciosDepartamento,
  CensoServiciosIndicador,
  CensoServiciosNivel,
  CensoServiciosProvincia,
  CensoServiciosUnidad,
} from '@/types/censo-servicios'

export const CENSO_COBERTURA_IDS = [
  'agua-red',
  'cloacas',
  'gas-red',
  'internet',
  'computadora',
] as const

export const RENABAP_BARRIOS_ID = 'barrios-populares'
export const RENABAP_FAMILIAS_ID = 'familias-1000'

export const DEFAULT_SERVICIOS_INDICADOR = 'cloacas'

export const SERVICIOS_INDICADOR_IDS = [
  ...CENSO_COBERTURA_IDS,
  RENABAP_BARRIOS_ID,
  RENABAP_FAMILIAS_ID,
] as const

export type ServiciosIndicadorId = (typeof SERVICIOS_INDICADOR_IDS)[number]

export interface ServiciosIndicadorOption {
  id: ServiciosIndicadorId
  nombre: string
  descripcion: string
  kind: 'cobertura' | 'barrios' | 'familias-1000'
}

export interface ServiciosUnidadVista {
  id: string
  nombre: string
  provinciaId: string
  provinciaNombre: string
  total: number
  indicadores: Record<string, number>
  barrios: number
  familias: number
}

export interface ServiciosCoberturaRow {
  id: string
  nombre: string
  hogares: number
  porcentaje: number | null
}

/** Picker labels: census coverage plus RENABAP counts. */
export const SERVICIOS_INDICADOR_OPTIONS: readonly ServiciosIndicadorOption[] = [
  {
    id: 'agua-red',
    nombre: 'Hogares con agua de red',
    descripcion:
      'Hogares con agua para beber y cocinar proveniente de red pública (agua corriente).',
    kind: 'cobertura',
  },
  {
    id: 'cloacas',
    nombre: 'Hogares con cloacas',
    descripcion: 'Hogares cuyo desagüe del inodoro es a red pública (cloaca).',
    kind: 'cobertura',
  },
  {
    id: 'gas-red',
    nombre: 'Hogares con gas de red',
    descripcion: 'Hogares que usan principalmente gas de red para cocinar.',
    kind: 'cobertura',
  },
  {
    id: 'internet',
    nombre: 'Hogares con internet',
    descripcion: 'Hogares con internet en la vivienda.',
    kind: 'cobertura',
  },
  {
    id: 'computadora',
    nombre: 'Hogares con computadora',
    descripcion: 'Hogares con computadora, tablet u otro dispositivo similar.',
    kind: 'cobertura',
  },
  {
    id: 'barrios-populares',
    nombre: 'Barrios populares',
    descripcion: 'Cantidad de barrios populares registrados en RENABAP.',
    kind: 'barrios',
  },
  {
    id: 'familias-1000',
    nombre: 'Familias en barrios populares cada 1.000 hogares',
    descripcion: 'Familias en barrios populares por cada 1.000 hogares del Censo 2022.',
    kind: 'familias-1000',
  },
]

export const BASE_HOGARES_FALLBACK =
  'Hogares en viviendas particulares. Se excluye a las personas en situación de calle.'

export const METODOLOGIA_SERVICIOS_FALLBACK =
  'Los conteos son hogares. El mapa muestra el porcentaje de hogares con cada servicio o bien.'

export function indicadorCount(
  indicadores: Record<string, number> | undefined,
  indicadorId: string,
): number {
  const value = indicadores?.[indicadorId]
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** Share of `total` in percent points (0–100). Null when the base is missing. */
export function coberturaPercent(
  count: number | null | undefined,
  total: number | null | undefined,
): number | null {
  if (
    count == null ||
    total == null ||
    !Number.isFinite(count) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return null
  }
  return (count / total) * 100
}

/** Familias en barrios populares per 1.000 hogares. */
export function familiasPorMil(
  familias: number | null | undefined,
  hogares: number | null | undefined,
): number | null {
  if (
    familias == null ||
    hogares == null ||
    !Number.isFinite(familias) ||
    !Number.isFinite(hogares) ||
    hogares <= 0
  ) {
    return null
  }
  return (familias / hogares) * 1000
}

export function isCoberturaIndicador(id: string | null | undefined): boolean {
  return id != null && (CENSO_COBERTURA_IDS as readonly string[]).includes(id)
}

export function resolveIndicadorId(requested: string | undefined): ServiciosIndicadorId {
  if (requested && (SERVICIOS_INDICADOR_IDS as readonly string[]).includes(requested)) {
    return requested as ServiciosIndicadorId
  }
  return DEFAULT_SERVICIOS_INDICADOR
}

export function indicadorOption(id: string | null | undefined): ServiciosIndicadorOption {
  return (
    SERVICIOS_INDICADOR_OPTIONS.find((item) => item.id === id) ??
    SERVICIOS_INDICADOR_OPTIONS.find((item) => item.id === DEFAULT_SERVICIOS_INDICADOR)!
  )
}

export function indicadorIndex(id: string | null): number {
  if (!id) return -1
  return SERVICIOS_INDICADOR_OPTIONS.findIndex((item) => item.id === id)
}

export function indicadorAtIndex(index: number): ServiciosIndicadorOption | null {
  if (SERVICIOS_INDICADOR_OPTIONS.length === 0) return null
  const clamped = Math.min(SERVICIOS_INDICADOR_OPTIONS.length - 1, Math.max(0, index))
  return SERVICIOS_INDICADOR_OPTIONS[clamped] ?? null
}

export function defaultIndicadorParam(indicadorId: string | null): string | undefined {
  if (!indicadorId || indicadorId === DEFAULT_SERVICIOS_INDICADOR) return undefined
  return indicadorId
}

export function defaultBarriosParam(enabled: boolean): '0' | '1' | undefined {
  return enabled ? '1' : undefined
}

export function barriosOverlayEnabled(param: '0' | '1' | undefined): boolean {
  return param === '1'
}

export function baseHogares(fromApi?: string): string {
  const trimmed = fromApi?.trim()
  return trimmed || BASE_HOGARES_FALLBACK
}

export function metodologiaServicios(fromApi?: string): string {
  const trimmed = fromApi?.trim().replace(/^Base:[^.]*\.\s*/i, '')
  return trimmed || METODOLOGIA_SERVICIOS_FALLBACK
}

function barriosLookup(data: BarriosPopularesNacional | undefined): {
  provincias: Map<string, BarriosPopularesProvincia>
  departamentos: Map<string, BarriosPopularesDepartamento>
} {
  const provincias = new Map<string, BarriosPopularesProvincia>()
  const departamentos = new Map<string, BarriosPopularesDepartamento>()
  for (const row of data?.provincias ?? []) provincias.set(row.id, row)
  for (const row of data?.departamentos ?? []) departamentos.set(row.id, row)
  return { provincias, departamentos }
}

export function provinciaToVista(
  row: CensoServiciosProvincia,
  barrios?: BarriosPopularesNacional,
): ServiciosUnidadVista {
  const extra = barriosLookup(barrios).provincias.get(row.id)
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.id,
    provinciaNombre: row.nombre,
    total: row.total,
    indicadores: row.indicadores,
    barrios: extra?.barrios ?? 0,
    familias: extra?.familias ?? 0,
  }
}

export function departamentoToVista(
  row: CensoServiciosDepartamento,
  barrios?: BarriosPopularesNacional,
): ServiciosUnidadVista {
  const extra = barriosLookup(barrios).departamentos.get(row.id)
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.provincia.id,
    provinciaNombre: row.provincia.nombre,
    total: row.total,
    indicadores: row.indicadores,
    barrios: extra?.barrios ?? 0,
    familias: extra?.familias ?? 0,
  }
}

export function unitIndicadorValue(
  unidad: ServiciosUnidadVista,
  indicadorId: string,
): number | null {
  if (indicadorId === RENABAP_BARRIOS_ID) return unidad.barrios
  if (indicadorId === RENABAP_FAMILIAS_ID) {
    return familiasPorMil(unidad.familias, unidad.total)
  }
  return coberturaPercent(indicadorCount(unidad.indicadores, indicadorId), unidad.total)
}

export function valuesByUnitId(
  unidades: readonly ServiciosUnidadVista[],
  indicadorId: string,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const unidad of unidades) {
    out[unidad.id] = unitIndicadorValue(unidad, indicadorId)
  }
  return out
}

export function coberturaRows(
  unidad: Pick<CensoServiciosUnidad, 'total' | 'indicadores'> | null | undefined,
  indicadores: readonly CensoServiciosIndicador[] = SERVICIOS_INDICADOR_OPTIONS.filter(
    (item) => item.kind === 'cobertura',
  ).map((item) => ({ id: item.id, nombre: item.nombre })),
): ServiciosCoberturaRow[] {
  if (!unidad) return []
  return indicadores.map((indicador) => {
    const hogares = indicadorCount(unidad.indicadores, indicador.id)
    return {
      id: indicador.id,
      nombre: indicador.nombre,
      hogares,
      porcentaje: coberturaPercent(hogares, unidad.total),
    }
  })
}

export function unitLabel(
  unidad: ServiciosUnidadVista,
  nivel: CensoServiciosNivel,
): string {
  if (nivel !== 'departamentos') return unidad.nombre
  if (!unidad.provinciaNombre || unidad.provinciaNombre === unidad.nombre) {
    return unidad.nombre
  }
  return `${unidad.nombre} · ${unidad.provinciaNombre}`
}

export function formatServiciosPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} %`
}

export function formatFamiliasPorMil(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} / 1.000`
}

export function formatServiciosMapValue(
  indicadorId: string,
  value: number | null | undefined,
): string {
  if (indicadorId === RENABAP_BARRIOS_ID) {
    if (value == null || !Number.isFinite(value)) return '—'
    return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value)
  }
  if (indicadorId === RENABAP_FAMILIAS_ID) return formatFamiliasPorMil(value)
  return formatServiciosPercent(value)
}

export function formatFamiliasCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value)} familias`
}

export function departamentoNombreById(
  unidades: readonly ServiciosUnidadVista[],
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const unidad of unidades) out[unidad.id] = unidad.nombre
  return out
}

export function barrioPuntoMeta(
  punto: BarrioPopularPunto,
  departamentoNombre: string | undefined,
): string {
  const depto = departamentoNombre?.trim()
  if (depto) return depto
  return punto.departamentoId
}

export function rankingSortValue(value: number | null, indicadorId: string): number {
  if (value == null || !Number.isFinite(value)) return Number.NEGATIVE_INFINITY
  // Coverage: lowest first so the ranking matches the darker map units.
  if (isCoberturaIndicador(indicadorId)) return -value
  return value
}

export function coberturaLegendNote(): string {
  return 'El color más oscuro indica menor cobertura de hogares.'
}

export function renabapLegendNote(indicadorId: string): string {
  if (indicadorId === RENABAP_FAMILIAS_ID) {
    return 'El color más oscuro indica más familias en barrios populares cada 1.000 hogares.'
  }
  return 'El color más oscuro indica más barrios populares.'
}
