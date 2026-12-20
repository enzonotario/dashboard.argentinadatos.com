import type { ChoroplethPalette, ChoroplethScale } from '@/lib/choropleth'
import type {
  EphPobrezaSeriePunto,
  EphPobrezaUnidad,
  EphTipo,
  EphTrabajoSeriePunto,
  EphTrabajoUnidad,
} from '@/types/eph'

export const EPH_INDICADOR_IDS = [
  'pobreza-personas',
  'indigencia-personas',
  'pobreza-hogares',
  'desocupacion',
  'tasa-actividad',
  'tasa-empleo',
  'subocupacion',
] as const

export type EphIndicadorId = (typeof EPH_INDICADOR_IDS)[number]

export const DEFAULT_EPH_INDICADOR: EphIndicadorId = 'pobreza-personas'

export type EphFamilia = 'pobreza' | 'trabajo'

export type EphCampoPobreza =
  | 'pobrezaPersonas'
  | 'pobrezaHogares'
  | 'indigenciaPersonas'
  | 'indigenciaHogares'

export type EphCampoTrabajo =
  | 'actividad'
  | 'empleo'
  | 'desocupacion'
  | 'subocupacion'
  | 'empleoInformal'

export type EphCampo = EphCampoPobreza | EphCampoTrabajo

export interface EphIndicadorOption {
  id: EphIndicadorId
  nombre: string
  descripcion: string
  familia: EphFamilia
  campo: EphCampo
  scale: ChoroplethScale
  palette: ChoroplethPalette
  higherIsWorse: boolean
}

export const EPH_INDICADOR_OPTIONS: readonly EphIndicadorOption[] = [
  {
    id: 'pobreza-personas',
    nombre: 'Pobreza (personas)',
    descripcion:
      'Personas en hogares bajo la línea de pobreza, sobre el total de personas del aglomerado.',
    familia: 'pobreza',
    campo: 'pobrezaPersonas',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
  },
  {
    id: 'indigencia-personas',
    nombre: 'Indigencia (personas)',
    descripcion:
      'Personas en hogares bajo la línea de indigencia, sobre el total de personas del aglomerado.',
    familia: 'pobreza',
    campo: 'indigenciaPersonas',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
  },
  {
    id: 'pobreza-hogares',
    nombre: 'Pobreza (hogares)',
    descripcion:
      'Hogares bajo la línea de pobreza, sobre el total de hogares del aglomerado.',
    familia: 'pobreza',
    campo: 'pobrezaHogares',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
  },
  {
    id: 'desocupacion',
    nombre: 'Desocupación',
    descripcion:
      'Desocupados sobre la población económicamente activa del aglomerado.',
    familia: 'trabajo',
    campo: 'desocupacion',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
  },
  {
    id: 'tasa-actividad',
    nombre: 'Tasa de actividad',
    descripcion:
      'Población económicamente activa sobre la población total del aglomerado.',
    familia: 'trabajo',
    campo: 'actividad',
    scale: 'quantile',
    palette: 'redToGreen',
    higherIsWorse: false,
  },
  {
    id: 'tasa-empleo',
    nombre: 'Tasa de empleo',
    descripcion: 'Ocupados sobre la población total del aglomerado.',
    familia: 'trabajo',
    campo: 'empleo',
    scale: 'quantile',
    palette: 'redToGreen',
    higherIsWorse: false,
  },
  {
    id: 'subocupacion',
    nombre: 'Subocupación',
    descripcion:
      'Ocupados que trabajan menos horas de las que desean, sobre la población económicamente activa.',
    familia: 'trabajo',
    campo: 'subocupacion',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
  },
]

export const FUENTE_EPH_FALLBACK =
  'ArgentinaDatos, con datos de la EPH (INDEC). Total 31 aglomerados: catálogo API-INDEC. Regiones y aglomerados: cuadros del informe técnico.'

export const METODOLOGIA_EPH_FALLBACK =
  'Las tasas están en porcentaje. El total 31 aglomerados (id 00) sale del catálogo API-INDEC cuando está disponible; si no, de los cuadros del informe técnico. Las regiones y los aglomerados salen de esos cuadros.'

export const EPH_COBERTURA_NOTE =
  'La EPH cubre 31 aglomerados urbanos, alrededor de dos tercios de la población. INDEC publica por separado la Ciudad Autónoma de Buenos Aires y los Partidos del Gran Buenos Aires, así que el mapa colorea 32 unidades. Los departamentos en gris quedan fuera de esos aglomerados.'

export const EPH_FUERA_LABEL = 'Fuera de los aglomerados EPH'

export const EPH_TOTAL_ID = '00'

export const PROVINCIA_NOMBRE: Record<string, string> = {
  '02': 'Ciudad Autónoma de Buenos Aires',
  '06': 'Buenos Aires',
  '10': 'Catamarca',
  '14': 'Córdoba',
  '18': 'Corrientes',
  '22': 'Chaco',
  '26': 'Chubut',
  '30': 'Entre Ríos',
  '34': 'Formosa',
  '38': 'Jujuy',
  '42': 'La Pampa',
  '46': 'La Rioja',
  '50': 'Mendoza',
  '54': 'Misiones',
  '58': 'Neuquén',
  '62': 'Río Negro',
  '66': 'Salta',
  '70': 'San Juan',
  '74': 'San Luis',
  '78': 'Santa Cruz',
  '82': 'Santa Fe',
  '86': 'Santiago del Estero',
  '90': 'Tucumán',
  '94': 'Tierra del Fuego',
}

export interface EphAglomeradoVista {
  id: string
  nombre: string
  tipo: EphTipo
  provinciaId: string | null
  provinciaNombre: string
  lat: number | null
  lon: number | null
  departamentos: string[]
}

export function resolveIndicadorId(requested: string | undefined): EphIndicadorId {
  if (requested && (EPH_INDICADOR_IDS as readonly string[]).includes(requested)) {
    return requested as EphIndicadorId
  }
  return DEFAULT_EPH_INDICADOR
}

export function indicadorOption(id: string | null | undefined): EphIndicadorOption {
  return (
    EPH_INDICADOR_OPTIONS.find((item) => item.id === id) ??
    EPH_INDICADOR_OPTIONS.find((item) => item.id === DEFAULT_EPH_INDICADOR)!
  )
}

export function indicadorIndex(id: string | null): number {
  if (!id) return -1
  return EPH_INDICADOR_OPTIONS.findIndex((item) => item.id === id)
}

export function indicadorAtIndex(index: number): EphIndicadorOption | null {
  if (EPH_INDICADOR_OPTIONS.length === 0) return null
  const clamped = Math.min(EPH_INDICADOR_OPTIONS.length - 1, Math.max(0, index))
  return EPH_INDICADOR_OPTIONS[clamped] ?? null
}

export function defaultIndicadorParam(indicadorId: string | null): string | undefined {
  if (!indicadorId || indicadorId === DEFAULT_EPH_INDICADOR) return undefined
  return indicadorId
}

export function metodologiaEph(fromApi?: string): string {
  const trimmed = fromApi?.trim()
  return trimmed || METODOLOGIA_EPH_FALLBACK
}

export function fuenteEph(fromApi?: string): string {
  const trimmed = fromApi?.trim()
  if (!trimmed) return FUENTE_EPH_FALLBACK
  if (trimmed.startsWith('ArgentinaDatos')) return trimmed
  return `ArgentinaDatos, con datos de ${trimmed.replace(/\.$/, '')}`
}

export function isAglomeradoTipo(tipo: EphTipo): boolean {
  return tipo === 'aglomerado'
}

export function provinciaNombre(
  provinciaId: string | null | undefined,
  departamentos: readonly string[] = [],
): string {
  if (provinciaId && PROVINCIA_NOMBRE[provinciaId]) return PROVINCIA_NOMBRE[provinciaId]!
  const ids = [
    ...new Set(
      departamentos
        .map((id) => id.slice(0, 2))
        .filter((id) => id.length === 2 && PROVINCIA_NOMBRE[id]),
    ),
  ]
  if (ids.length === 0) return ''
  return ids.map((id) => PROVINCIA_NOMBRE[id]!).join(' · ')
}

export function unidadToVista(
  row: Pick<
    EphPobrezaUnidad | EphTrabajoUnidad,
    'id' | 'nombre' | 'tipo' | 'provinciaId' | 'lat' | 'lon' | 'departamentos'
  >,
): EphAglomeradoVista {
  return {
    id: row.id,
    nombre: row.nombre,
    tipo: row.tipo,
    provinciaId: row.provinciaId,
    provinciaNombre: provinciaNombre(row.provinciaId, row.departamentos),
    lat: row.lat,
    lon: row.lon,
    departamentos: row.departamentos,
  }
}

export function aglomeradosFromSnapshot(
  rows: readonly (EphPobrezaUnidad | EphTrabajoUnidad)[],
): EphAglomeradoVista[] {
  return rows.filter((row) => isAglomeradoTipo(row.tipo)).map(unidadToVista)
}

export function totalUnidad<T extends { id: string; tipo: EphTipo }>(
  rows: readonly T[],
): T | null {
  return rows.find((row) => row.tipo === 'total' || row.id === EPH_TOTAL_ID) ?? null
}

export function uniquePeriodos(
  series: readonly { periodo: string }[],
): string[] {
  return [...new Set(series.map((row) => row.periodo))].sort((a, b) =>
    a.localeCompare(b),
  )
}

export function latestPeriodo(periodos: readonly string[]): string | null {
  if (periodos.length === 0) return null
  return periodos[periodos.length - 1] ?? null
}

export function resolvePeriodo(
  requested: string | undefined,
  periodos: readonly string[],
): string | null {
  if (requested && periodos.includes(requested)) return requested
  return latestPeriodo(periodos)
}

export function defaultPeriodoParam(
  periodo: string | null,
  latest: string | null,
): string | undefined {
  if (!periodo || !latest || periodo === latest) return undefined
  return periodo
}

export function formatPeriodo(periodo: string | null | undefined): string {
  if (!periodo) return '—'
  const semestre = /^(\d{4})-S([12])$/.exec(periodo)
  if (semestre) return `${semestre[2]}.º semestre ${semestre[1]}`
  const trimestre = /^(\d{4})-T([1-4])$/.exec(periodo)
  if (trimestre) return `${trimestre[2]}.º trimestre ${trimestre[1]}`
  return periodo
}

export function formatEphPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} %`
}

export function rankingSortValue(value: number | null): number {
  if (value == null || !Number.isFinite(value)) return Number.NEGATIVE_INFINITY
  return value
}

function finiteOrNull(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

export function pobrezaCampoValue(
  row: Partial<Record<EphCampoPobreza, number | null>> | null | undefined,
  campo: EphCampo,
): number | null {
  if (!row) return null
  if (
    campo === 'pobrezaPersonas' ||
    campo === 'pobrezaHogares' ||
    campo === 'indigenciaPersonas' ||
    campo === 'indigenciaHogares'
  ) {
    return finiteOrNull(row[campo])
  }
  return null
}

export function trabajoCampoValue(
  row: Partial<Record<EphCampoTrabajo, number | null>> | null | undefined,
  campo: EphCampo,
): number | null {
  if (!row) return null
  if (
    campo === 'actividad' ||
    campo === 'empleo' ||
    campo === 'desocupacion' ||
    campo === 'subocupacion' ||
    campo === 'empleoInformal'
  ) {
    return finiteOrNull(row[campo])
  }
  return null
}

export function indexSeriesByUnidadPeriodo<
  T extends { aglomeradoId: string; periodo: string },
>(series: readonly T[]): Map<string, T> {
  const map = new Map<string, T>()
  for (const row of series) {
    map.set(`${row.aglomeradoId}::${row.periodo}`, row)
  }
  return map
}

export function valorEnPeriodo(
  unidadId: string,
  periodo: string | null,
  indicador: EphIndicadorOption,
  pobrezaIndex: Map<string, EphPobrezaSeriePunto>,
  trabajoIndex: Map<string, EphTrabajoSeriePunto>,
): number | null {
  if (!periodo) return null
  const key = `${unidadId}::${periodo}`
  if (indicador.familia === 'pobreza') {
    return pobrezaCampoValue(pobrezaIndex.get(key), indicador.campo)
  }
  return trabajoCampoValue(trabajoIndex.get(key), indicador.campo)
}

export function departamentoToAglomeradoId(
  aglomerados: readonly EphAglomeradoVista[],
): Map<string, string> {
  const map = new Map<string, string>()
  for (const aglomerado of aglomerados) {
    for (const departamentoId of aglomerado.departamentos) {
      map.set(departamentoId, aglomerado.id)
    }
  }
  return map
}

export function valuesByDepartamento(
  aglomerados: readonly EphAglomeradoVista[],
  valorDe: (aglomeradoId: string) => number | null,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const aglomerado of aglomerados) {
    const value = valorDe(aglomerado.id)
    for (const departamentoId of aglomerado.departamentos) {
      out[departamentoId] = value
    }
  }
  return out
}

export function departamentosDeAglomerado(
  aglomerados: readonly EphAglomeradoVista[],
  aglomeradoId: string | null,
): string[] {
  if (!aglomeradoId) return []
  return aglomerados.find((row) => row.id === aglomeradoId)?.departamentos ?? []
}

export function seriePobrezaDe(
  series: readonly EphPobrezaSeriePunto[],
  aglomeradoId: string,
  campo: EphCampoPobreza,
): Array<{ date: string; value: number }> {
  return series
    .filter((row) => row.aglomeradoId === aglomeradoId)
    .slice()
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .flatMap((row) => {
      const value = finiteOrNull(row[campo])
      return value == null ? [] : [{ date: row.periodo, value }]
    })
}

export function serieTrabajoDe(
  series: readonly EphTrabajoSeriePunto[],
  aglomeradoId: string,
  campo: EphCampoTrabajo,
): Array<{ date: string; value: number }> {
  return series
    .filter((row) => row.aglomeradoId === aglomeradoId)
    .slice()
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .flatMap((row) => {
      const value = finiteOrNull(row[campo])
      return value == null ? [] : [{ date: row.periodo, value }]
    })
}

export function legendNote(indicadorId: string): string {
  const option = indicadorOption(indicadorId)
  if (option.higherIsWorse) {
    return 'El color más cálido indica un valor más alto. La escala es por cuantiles entre aglomerados.'
  }
  return 'El color más verde indica un valor más alto. La escala es por cuantiles entre aglomerados.'
}

export function periodoHint(familia: EphFamilia): string {
  return familia === 'pobreza'
    ? 'La pobreza se publica por semestre.'
    : 'El mercado de trabajo se publica por trimestre.'
}

/** Province OG regions: average of aglomerado values that touch the province. */
export function provinciaPromedioDesdeAglomerados(
  rows: readonly {
    tipo: EphTipo
    provinciaId: string | null
    departamentos: readonly string[]
    value: number | null
  }[],
): Array<{ id: string; value: number | null }> {
  const buckets = new Map<string, number[]>()
  for (const row of rows) {
    if (row.tipo !== 'aglomerado' || row.value == null || !Number.isFinite(row.value)) {
      continue
    }
    const provinciaIds = row.provinciaId
      ? [row.provinciaId]
      : [
          ...new Set(
            row.departamentos
              .map((id) => id.slice(0, 2))
              .filter((id) => id.length === 2),
          ),
        ]
    for (const provinciaId of provinciaIds) {
      const list = buckets.get(provinciaId) ?? []
      list.push(row.value)
      buckets.set(provinciaId, list)
    }
  }
  return [...buckets.entries()].map(([id, values]) => ({
    id,
    value: values.reduce((sum, value) => sum + value, 0) / values.length,
  }))
}
