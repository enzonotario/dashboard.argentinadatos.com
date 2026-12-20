import type { ChoroplethPalette, ChoroplethScale } from '@/lib/choropleth'
import type {
  CensoTrabajoCampos,
  CensoTrabajoDepartamento,
  CensoTrabajoNivel,
  CensoTrabajoProvincia,
} from '@/types/censo-trabajo'

export const TRABAJO_INDICADOR_IDS = [
  'desocupacion',
  'tasa-actividad',
  'tasa-empleo',
  'prevision',
  'sin-cobertura',
  'obra-social',
] as const

export type TrabajoIndicadorId = (typeof TRABAJO_INDICADOR_IDS)[number]

export const DEFAULT_TRABAJO_INDICADOR: TrabajoIndicadorId = 'desocupacion'

export type TrabajoIndicadorBase = 'actividad' | 'prevision' | 'salud'

export interface TrabajoIndicadorOption {
  id: TrabajoIndicadorId
  nombre: string
  descripcion: string
  scale: ChoroplethScale
  palette: ChoroplethPalette
  higherIsWorse: boolean
  base: TrabajoIndicadorBase
}

export interface CensoTrabajoUnidadVista extends CensoTrabajoCampos {
  id: string
  nombre: string
  provinciaId: string
  provinciaNombre: string
}

export interface TrabajoIndicadorRow {
  id: TrabajoIndicadorId
  nombre: string
  conteo: number | null
  porcentaje: number | null
  base: number | null
}

/** Picker labels: census labor, pension and health coverage shares. */
export const TRABAJO_INDICADOR_OPTIONS: readonly TrabajoIndicadorOption[] = [
  {
    id: 'desocupacion',
    nombre: 'Desocupación',
    descripcion:
      'Desocupados sobre la población económicamente activa (ocupados + desocupados), 14 años y más en viviendas particulares.',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
    base: 'actividad',
  },
  {
    id: 'tasa-actividad',
    nombre: 'Tasa de actividad',
    descripcion:
      'Población económicamente activa (ocupados + desocupados) sobre la población de 14 años y más en viviendas particulares.',
    scale: 'quantile',
    palette: 'blues',
    higherIsWorse: false,
    base: 'actividad',
  },
  {
    id: 'tasa-empleo',
    nombre: 'Tasa de empleo',
    descripcion:
      'Ocupados sobre la población de 14 años y más en viviendas particulares.',
    scale: 'quantile',
    palette: 'blues',
    higherIsWorse: false,
    base: 'actividad',
  },
  {
    id: 'prevision',
    nombre: 'Percibe jubilación o pensión',
    descripcion:
      'Porcentaje de la población total en viviendas particulares (todas las edades) que percibe jubilación o pensión.',
    scale: 'quantile',
    palette: 'blues',
    higherIsWorse: false,
    base: 'prevision',
  },
  {
    id: 'sin-cobertura',
    nombre: 'Sin cobertura de salud',
    descripcion:
      'Porcentaje de la población total en viviendas particulares sin obra social, prepaga ni plan estatal.',
    scale: 'quantile',
    palette: 'greenToRed',
    higherIsWorse: true,
    base: 'salud',
  },
  {
    id: 'obra-social',
    nombre: 'Obra social o prepaga',
    descripcion:
      'Porcentaje de la población total en viviendas particulares con obra social o prepaga, incluido PAMI.',
    scale: 'quantile',
    palette: 'blues',
    higherIsWorse: false,
    base: 'salud',
  },
]

export const FUENTE_TRABAJO_FALLBACK = 'ArgentinaDatos, con datos del Censo 2022 (INDEC)'

export const METODOLOGIA_TRABAJO_FALLBACK =
  'La actividad cubre a la población de 14 años y más en viviendas particulares. La previsión y la cobertura de salud cubren a la población total en viviendas particulares. Se excluye a las personas en situación de calle.'

export const EPH_DESOCUPACION_NOTE =
  'La desocupación del Censo 2022 no es comparable con la de la EPH: cambian el método de relevamiento y el período de referencia.'

export const TRABAJO_SIN_DATO_NOTE =
  'El departamento Antártida Argentina e Islas del Atlántico Sur (94028) queda sin dato: INDEC no desagrega esos cuadros.'

function isFiniteNumber(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value)
}

/** Share of `base` in percent points (0–100). Null when the base is missing. */
export function sharePercent(
  count: number | null | undefined,
  base: number | null | undefined,
): number | null {
  if (!isFiniteNumber(count) || !isFiniteNumber(base) || base <= 0) return null
  return (count / base) * 100
}

/** Economically active population: ocupados + desocupados. */
export function peaCount(
  ocupados: number | null | undefined,
  desocupados: number | null | undefined,
): number | null {
  if (!isFiniteNumber(ocupados) || !isFiniteNumber(desocupados)) return null
  return ocupados + desocupados
}

/** Unemployed / economically active, in percent points. */
export function desocupacionPercent(
  ocupados: number | null | undefined,
  desocupados: number | null | undefined,
): number | null {
  return sharePercent(desocupados, peaCount(ocupados, desocupados))
}

export function resolveIndicadorId(requested: string | undefined): TrabajoIndicadorId {
  if (requested && (TRABAJO_INDICADOR_IDS as readonly string[]).includes(requested)) {
    return requested as TrabajoIndicadorId
  }
  return DEFAULT_TRABAJO_INDICADOR
}

export function indicadorOption(id: string | null | undefined): TrabajoIndicadorOption {
  return (
    TRABAJO_INDICADOR_OPTIONS.find((item) => item.id === id) ??
    TRABAJO_INDICADOR_OPTIONS.find((item) => item.id === DEFAULT_TRABAJO_INDICADOR)!
  )
}

export function indicadorIndex(id: string | null): number {
  if (!id) return -1
  return TRABAJO_INDICADOR_OPTIONS.findIndex((item) => item.id === id)
}

export function indicadorAtIndex(index: number): TrabajoIndicadorOption | null {
  if (TRABAJO_INDICADOR_OPTIONS.length === 0) return null
  const clamped = Math.min(TRABAJO_INDICADOR_OPTIONS.length - 1, Math.max(0, index))
  return TRABAJO_INDICADOR_OPTIONS[clamped] ?? null
}

export function defaultIndicadorParam(indicadorId: string | null): string | undefined {
  if (!indicadorId || indicadorId === DEFAULT_TRABAJO_INDICADOR) return undefined
  return indicadorId
}

export function metodologiaTrabajo(fromApi?: string): string {
  const trimmed = fromApi?.trim()
  return trimmed || METODOLOGIA_TRABAJO_FALLBACK
}

export function provinciaToVista(row: CensoTrabajoProvincia): CensoTrabajoUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.id,
    provinciaNombre: row.nombre,
    actividad: row.actividad,
    prevision: row.prevision,
    salud: row.salud,
  }
}

export function departamentoToVista(
  row: CensoTrabajoDepartamento,
): CensoTrabajoUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.provincia.id,
    provinciaNombre: row.provincia.nombre,
    actividad: row.actividad,
    prevision: row.prevision,
    salud: row.salud,
  }
}

export function camposToVista(
  campos: CensoTrabajoCampos,
  id = 'pais',
  nombre = 'País',
): CensoTrabajoUnidadVista {
  return {
    id,
    nombre,
    provinciaId: '',
    provinciaNombre: '',
    ...campos,
  }
}

export function unitIndicadorValue(
  unidad: CensoTrabajoUnidadVista,
  indicadorId: string,
): number | null {
  if (indicadorId === 'desocupacion') {
    return desocupacionPercent(unidad.actividad.ocupados, unidad.actividad.desocupados)
  }
  if (indicadorId === 'tasa-actividad') {
    return sharePercent(
      peaCount(unidad.actividad.ocupados, unidad.actividad.desocupados),
      unidad.actividad.base,
    )
  }
  if (indicadorId === 'tasa-empleo') {
    return sharePercent(unidad.actividad.ocupados, unidad.actividad.base)
  }
  if (indicadorId === 'prevision') {
    return sharePercent(unidad.prevision.perciben, unidad.prevision.base)
  }
  if (indicadorId === 'sin-cobertura') {
    return sharePercent(unidad.salud.sinCobertura, unidad.salud.base)
  }
  if (indicadorId === 'obra-social') {
    return sharePercent(unidad.salud.obraSocialPrepaga, unidad.salud.base)
  }
  return null
}

export function unitIndicadorCount(
  unidad: CensoTrabajoUnidadVista,
  indicadorId: string,
): number | null {
  if (indicadorId === 'desocupacion') {
    return isFiniteNumber(unidad.actividad.desocupados)
      ? unidad.actividad.desocupados
      : null
  }
  if (indicadorId === 'tasa-actividad') {
    return peaCount(unidad.actividad.ocupados, unidad.actividad.desocupados)
  }
  if (indicadorId === 'tasa-empleo') {
    return isFiniteNumber(unidad.actividad.ocupados) ? unidad.actividad.ocupados : null
  }
  if (indicadorId === 'prevision') {
    return isFiniteNumber(unidad.prevision.perciben) ? unidad.prevision.perciben : null
  }
  if (indicadorId === 'sin-cobertura') {
    return isFiniteNumber(unidad.salud.sinCobertura) ? unidad.salud.sinCobertura : null
  }
  if (indicadorId === 'obra-social') {
    return isFiniteNumber(unidad.salud.obraSocialPrepaga)
      ? unidad.salud.obraSocialPrepaga
      : null
  }
  return null
}

export function unitIndicadorBase(
  unidad: CensoTrabajoUnidadVista,
  indicadorId: string,
): number | null {
  const option = indicadorOption(indicadorId)
  if (option.base === 'actividad') {
    return isFiniteNumber(unidad.actividad.base) ? unidad.actividad.base : null
  }
  if (option.base === 'prevision') {
    return isFiniteNumber(unidad.prevision.base) ? unidad.prevision.base : null
  }
  return isFiniteNumber(unidad.salud.base) ? unidad.salud.base : null
}

export function valuesByUnitId(
  unidades: readonly CensoTrabajoUnidadVista[],
  indicadorId: string,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const unidad of unidades) {
    out[unidad.id] = unitIndicadorValue(unidad, indicadorId)
  }
  return out
}

export function indicadorRows(
  unidad: CensoTrabajoUnidadVista | null | undefined,
): TrabajoIndicadorRow[] {
  if (!unidad) return []
  return TRABAJO_INDICADOR_OPTIONS.map((indicador) => ({
    id: indicador.id,
    nombre: indicador.nombre,
    conteo: unitIndicadorCount(unidad, indicador.id),
    porcentaje: unitIndicadorValue(unidad, indicador.id),
    base: unitIndicadorBase(unidad, indicador.id),
  }))
}

export function unitLabel(
  unidad: CensoTrabajoUnidadVista,
  nivel: CensoTrabajoNivel,
): string {
  if (nivel !== 'departamentos') return unidad.nombre
  if (!unidad.provinciaNombre || unidad.provinciaNombre === unidad.nombre) {
    return unidad.nombre
  }
  return `${unidad.nombre} · ${unidad.provinciaNombre}`
}

export function formatTrabajoPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} %`
}

export function formatTrabajoCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value)
}

export function formatTrabajoValue(
  _indicadorId: string,
  value: number | null | undefined,
): string {
  return formatTrabajoPercent(value)
}

export function rankingSortValue(value: number | null): number {
  if (value == null || !Number.isFinite(value)) return Number.NEGATIVE_INFINITY
  return value
}

export function rankingCountHeader(indicadorId: string): string {
  if (indicadorId === 'desocupacion') return 'Desocupados'
  if (indicadorId === 'tasa-actividad') return 'Activos'
  if (indicadorId === 'tasa-empleo') return 'Ocupados'
  if (indicadorId === 'prevision') return 'Perciben'
  if (indicadorId === 'sin-cobertura') return 'Sin cobertura'
  if (indicadorId === 'obra-social') return 'Obra social'
  return 'Personas'
}

export function kpiBaseLabel(indicadorId: string): string {
  return indicadorOption(indicadorId).base === 'actividad' ? 'Población 14+' : 'Población'
}

export function kpiBaseFooter(indicadorId: string): string {
  return indicadorOption(indicadorId).base === 'actividad'
    ? '14 años y más · viviendas particulares'
    : 'Todas las edades · viviendas particulares'
}

export function legendNote(indicadorId: string): string {
  const option = indicadorOption(indicadorId)
  if (option.higherIsWorse) {
    return 'El color más cálido indica un valor más alto. La escala es por cuantiles.'
  }
  return 'El color más oscuro indica un valor más alto. La escala es por cuantiles.'
}

export function baseNote(indicadorId: string): string {
  const option = indicadorOption(indicadorId)
  if (option.id === 'desocupacion') {
    return 'Base: población económicamente activa (ocupados + desocupados), 14 años y más en viviendas particulares.'
  }
  if (option.base === 'actividad') {
    return 'Base: población de 14 años y más en viviendas particulares.'
  }
  if (option.id === 'prevision') {
    return 'Base: población total en viviendas particulares (todas las edades).'
  }
  return 'Base: población total en viviendas particulares.'
}
