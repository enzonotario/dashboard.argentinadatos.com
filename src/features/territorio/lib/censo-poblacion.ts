import type { ChoroplethPalette, ChoroplethScale } from '@/lib/choropleth'
import type {
  CensoPoblacionCampos,
  CensoPoblacionDepartamento,
  CensoPoblacionNivel,
  CensoPoblacionProvincia,
} from '@/types/censo-poblacion'

export const DEMOGRAFIA_INDICADOR_IDS = [
  'crecimiento',
  'densidad',
  'poblacion-65',
  'poblacion-0-14',
  'masculinidad',
  'poblacion',
] as const

export type DemografiaIndicadorId = (typeof DEMOGRAFIA_INDICADOR_IDS)[number]

export const DEFAULT_DEMOGRAFIA_INDICADOR: DemografiaIndicadorId = 'crecimiento'

export const MASCULINIDAD_CENTRO = 100

export interface DemografiaIndicadorOption {
  id: DemografiaIndicadorId
  nombre: string
  descripcion: string
  scale: ChoroplethScale
  palette: ChoroplethPalette
  centerZero: boolean
  legendEnds?: [string, string]
}

export interface CensoPoblacionUnidadVista extends CensoPoblacionCampos {
  id: string
  nombre: string
  provinciaId: string
  provinciaNombre: string
}

export interface DemografiaEdadRow {
  id: '0a14' | '15a64' | '65ymas'
  nombre: string
  personas: number
  porcentaje: number | null
}

export const DEMOGRAFIA_INDICADOR_OPTIONS: readonly DemografiaIndicadorOption[] = [
  {
    id: 'crecimiento',
    nombre: 'Crecimiento 2010–2022',
    descripcion:
      'Variación porcentual de la población entre el Censo 2010 y el Censo 2022.',
    scale: 'linear',
    palette: 'deficitSurplus',
    centerZero: true,
    legendEnds: ['Crecimiento', 'Pérdida'],
  },
  {
    id: 'densidad',
    nombre: 'Densidad',
    descripcion: 'Habitantes por km². La escala logarítmica suaviza valores extremos.',
    scale: 'log',
    palette: 'blues',
    centerZero: false,
  },
  {
    id: 'poblacion-65',
    nombre: 'Población de 65 años y más',
    descripcion:
      'Porcentaje de 65 años y más sobre la población con edad declarada (0–14, 15–64 y 65+).',
    scale: 'quantile',
    palette: 'blues',
    centerZero: false,
  },
  {
    id: 'poblacion-0-14',
    nombre: 'Población de 0 a 14 años',
    descripcion:
      'Porcentaje de 0 a 14 años sobre la población con edad declarada (0–14, 15–64 y 65+).',
    scale: 'quantile',
    palette: 'blues',
    centerZero: false,
  },
  {
    id: 'masculinidad',
    nombre: 'Índice de masculinidad',
    descripcion: 'Varones cada 100 mujeres. El mapa se centra en 100.',
    scale: 'linear',
    palette: 'deficitSurplus',
    centerZero: true,
    legendEnds: ['Más varones', 'Menos varones'],
  },
  {
    id: 'poblacion',
    nombre: 'Población 2022',
    descripcion: 'Población censada en 2022, en valores absolutos.',
    scale: 'quantile',
    palette: 'blues',
    centerZero: false,
  },
]

export const FUENTE_DEMOGRAFIA_FALLBACK =
  'ArgentinaDatos, con datos del Censo 2022 y Censo 2010 (INDEC)'

export const METODOLOGIA_POBLACION_FALLBACK =
  'Los grupos de edad excluyen a las personas en situación de calle, por eso su suma puede ser menor que la población total. El crecimiento queda sin dato comparable cuando el departamento cambió de límites entre 2010 y 2022.'

export const CRECIMIENTO_SIN_DATO_NOTE =
  'Cuatro departamentos quedan sin dato comparable porque cambiaron de límites: Chascomús y Lezama (Buenos Aires), y Río Grande y Tolhuin (Tierra del Fuego).'

function isFiniteNumber(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value)
}

/** Percent change 2010→2022. Null when 2010 is missing or not positive. */
export function crecimientoPercent(
  poblacion: number | null | undefined,
  poblacion2010: number | null | undefined,
): number | null {
  if (
    !isFiniteNumber(poblacion) ||
    !isFiniteNumber(poblacion2010) ||
    poblacion2010 <= 0
  ) {
    return null
  }
  return (poblacion / poblacion2010 - 1) * 100
}

/** Sum of the three age groups. Null when any group is missing. */
export function ageBase(
  unidad: Pick<
    CensoPoblacionCampos,
    'poblacion0a14' | 'poblacion15a64' | 'poblacion65ymas'
  >,
): number | null {
  const a = unidad.poblacion0a14
  const b = unidad.poblacion15a64
  const c = unidad.poblacion65ymas
  if (!isFiniteNumber(a) || !isFiniteNumber(b) || !isFiniteNumber(c)) return null
  const total = a + b + c
  return total > 0 ? total : null
}

/** Share of the age-group total in percent points (0–100). */
export function ageShare(
  count: number | null | undefined,
  base: number | null | undefined,
): number | null {
  if (!isFiniteNumber(count) || !isFiniteNumber(base) || base <= 0) return null
  return (count / base) * 100
}

/** Males per 100 females. Null when the female count is missing or not positive. */
export function indiceMasculinidad(
  varones: number | null | undefined,
  mujeres: number | null | undefined,
): number | null {
  if (!isFiniteNumber(varones) || !isFiniteNumber(mujeres) || mujeres <= 0) return null
  return (varones / mujeres) * 100
}

export function resolveIndicadorId(requested: string | undefined): DemografiaIndicadorId {
  if (requested && (DEMOGRAFIA_INDICADOR_IDS as readonly string[]).includes(requested)) {
    return requested as DemografiaIndicadorId
  }
  return DEFAULT_DEMOGRAFIA_INDICADOR
}

export function indicadorOption(
  id: string | null | undefined,
): DemografiaIndicadorOption {
  return (
    DEMOGRAFIA_INDICADOR_OPTIONS.find((item) => item.id === id) ??
    DEMOGRAFIA_INDICADOR_OPTIONS.find((item) => item.id === DEFAULT_DEMOGRAFIA_INDICADOR)!
  )
}

export function indicadorIndex(id: string | null): number {
  if (!id) return -1
  return DEMOGRAFIA_INDICADOR_OPTIONS.findIndex((item) => item.id === id)
}

export function indicadorAtIndex(index: number): DemografiaIndicadorOption | null {
  if (DEMOGRAFIA_INDICADOR_OPTIONS.length === 0) return null
  const clamped = Math.min(DEMOGRAFIA_INDICADOR_OPTIONS.length - 1, Math.max(0, index))
  return DEMOGRAFIA_INDICADOR_OPTIONS[clamped] ?? null
}

export function defaultIndicadorParam(indicadorId: string | null): string | undefined {
  if (!indicadorId || indicadorId === DEFAULT_DEMOGRAFIA_INDICADOR) return undefined
  return indicadorId
}

export function metodologiaPoblacion(fromApi?: string): string {
  const trimmed = fromApi?.trim()
  return trimmed || METODOLOGIA_POBLACION_FALLBACK
}

export function provinciaToVista(
  row: CensoPoblacionProvincia,
): CensoPoblacionUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.id,
    provinciaNombre: row.nombre,
    poblacion: row.poblacion,
    poblacion2010: row.poblacion2010,
    varones: row.varones,
    mujeres: row.mujeres,
    poblacion0a14: row.poblacion0a14,
    poblacion15a64: row.poblacion15a64,
    poblacion65ymas: row.poblacion65ymas,
    superficieKm2: row.superficieKm2,
    densidad: row.densidad,
    viviendas: row.viviendas,
  }
}

export function departamentoToVista(
  row: CensoPoblacionDepartamento,
): CensoPoblacionUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.provincia.id,
    provinciaNombre: row.provincia.nombre,
    poblacion: row.poblacion,
    poblacion2010: row.poblacion2010,
    varones: row.varones,
    mujeres: row.mujeres,
    poblacion0a14: row.poblacion0a14,
    poblacion15a64: row.poblacion15a64,
    poblacion65ymas: row.poblacion65ymas,
    superficieKm2: row.superficieKm2,
    densidad: row.densidad,
    viviendas: row.viviendas,
  }
}

export function camposToVista(
  campos: CensoPoblacionCampos,
  id = 'pais',
  nombre = 'País',
): CensoPoblacionUnidadVista {
  return {
    id,
    nombre,
    provinciaId: '',
    provinciaNombre: '',
    ...campos,
  }
}

export function unitIndicadorValue(
  unidad: CensoPoblacionUnidadVista,
  indicadorId: string,
): number | null {
  if (indicadorId === 'crecimiento') {
    return crecimientoPercent(unidad.poblacion, unidad.poblacion2010)
  }
  if (indicadorId === 'densidad') {
    return isFiniteNumber(unidad.densidad) ? unidad.densidad : null
  }
  if (indicadorId === 'poblacion-65') {
    return ageShare(unidad.poblacion65ymas, ageBase(unidad))
  }
  if (indicadorId === 'poblacion-0-14') {
    return ageShare(unidad.poblacion0a14, ageBase(unidad))
  }
  if (indicadorId === 'masculinidad') {
    return indiceMasculinidad(unidad.varones, unidad.mujeres)
  }
  if (indicadorId === 'poblacion') {
    return isFiniteNumber(unidad.poblacion) ? unidad.poblacion : null
  }
  return null
}

/**
 * Value painted on the choropleth. Masculinity is shifted so 100 maps to 0
 * and the diverging scale can center there.
 */
export function mapColorValue(
  unidad: CensoPoblacionUnidadVista,
  indicadorId: string,
): number | null {
  const value = unitIndicadorValue(unidad, indicadorId)
  if (value == null) return null
  if (indicadorId === 'masculinidad') return value - MASCULINIDAD_CENTRO
  return value
}

export function valuesByUnitId(
  unidades: readonly CensoPoblacionUnidadVista[],
  indicadorId: string,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const unidad of unidades) {
    out[unidad.id] = mapColorValue(unidad, indicadorId)
  }
  return out
}

export function ageRows(
  unidad: Pick<
    CensoPoblacionCampos,
    'poblacion0a14' | 'poblacion15a64' | 'poblacion65ymas'
  > | null,
): DemografiaEdadRow[] {
  if (!unidad) return []
  const base = ageBase(unidad)
  return [
    {
      id: '0a14',
      nombre: '0 a 14 años',
      personas: isFiniteNumber(unidad.poblacion0a14) ? unidad.poblacion0a14 : 0,
      porcentaje: ageShare(unidad.poblacion0a14, base),
    },
    {
      id: '15a64',
      nombre: '15 a 64 años',
      personas: isFiniteNumber(unidad.poblacion15a64) ? unidad.poblacion15a64 : 0,
      porcentaje: ageShare(unidad.poblacion15a64, base),
    },
    {
      id: '65ymas',
      nombre: '65 años y más',
      personas: isFiniteNumber(unidad.poblacion65ymas) ? unidad.poblacion65ymas : 0,
      porcentaje: ageShare(unidad.poblacion65ymas, base),
    },
  ]
}

export function unitLabel(
  unidad: CensoPoblacionUnidadVista,
  nivel: CensoPoblacionNivel,
): string {
  if (nivel !== 'departamentos') return unidad.nombre
  if (!unidad.provinciaNombre || unidad.provinciaNombre === unidad.nombre) {
    return unidad.nombre
  }
  return `${unidad.nombre} · ${unidad.provinciaNombre}`
}

function formatPercentPoints(value: number, signed = false): string {
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(value)
  return `${formatted} %`
}

export function formatCrecimientoPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return 'sin dato comparable'
  return formatPercentPoints(value, true)
}

export function formatDemografiaPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatPercentPoints(value)
}

export function formatDensidad(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} hab/km²`
}

export function formatMasculinidad(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatPoblacionCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value)
}

export function formatSuperficie(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 1,
  }).format(value)} km²`
}

/** Format the displayed indicator (not the color-shifted map value). */
export function formatDemografiaValue(
  indicadorId: string,
  value: number | null | undefined,
): string {
  if (indicadorId === 'crecimiento') return formatCrecimientoPercent(value)
  if (indicadorId === 'densidad') return formatDensidad(value)
  if (indicadorId === 'poblacion-65' || indicadorId === 'poblacion-0-14') {
    return formatDemografiaPercent(value)
  }
  if (indicadorId === 'masculinidad') return formatMasculinidad(value)
  if (indicadorId === 'poblacion') return formatPoblacionCount(value)
  return value == null || !Number.isFinite(value) ? '—' : String(value)
}

/** Format a choropleth color value back to the published indicator. */
export function formatDemografiaMapValue(
  indicadorId: string,
  colorValue: number | null | undefined,
): string {
  if (colorValue == null || !Number.isFinite(colorValue)) {
    return formatDemografiaValue(indicadorId, null)
  }
  if (indicadorId === 'masculinidad') {
    return formatMasculinidad(colorValue + MASCULINIDAD_CENTRO)
  }
  return formatDemografiaValue(indicadorId, colorValue)
}

export function rankingSortValue(value: number | null): number {
  if (value == null || !Number.isFinite(value)) return Number.NEGATIVE_INFINITY
  return value
}

export function legendNote(indicadorId: string): string {
  if (indicadorId === 'crecimiento') {
    return 'Rojo indica pérdida de población y verde, crecimiento. El gris marca departamentos sin dato comparable.'
  }
  if (indicadorId === 'densidad') {
    return 'El color más oscuro indica mayor densidad. La escala es logarítmica.'
  }
  if (indicadorId === 'masculinidad') {
    return 'El mapa se centra en 100 varones cada 100 mujeres: rojo, menos varones; verde, más varones.'
  }
  if (indicadorId === 'poblacion') {
    return 'El color más oscuro indica mayor población. La escala es por cuantiles.'
  }
  return 'El color más oscuro indica mayor porcentaje. Los grupos de edad se calculan sobre la población con edad declarada.'
}
