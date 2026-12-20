import type {
  CensoEducacionBase,
  CensoEducacionCategoria,
  CensoEducacionDepartamento,
  CensoEducacionNivel,
  CensoEducacionProvincia,
  CensoEducacionUnidad,
} from '@/types/censo-educacion'

export interface CensoEducacionUnidadVista {
  id: string
  nombre: string
  provinciaId: string
  provinciaNombre: string
  total: number
  categorias: Record<string, number>
}

export interface CensoEducacionDistribucionRow {
  id: string
  nombre: string
  personas: number
  porcentaje: number | null
}

/** Share of `total` in percent points (0–100). Null when the base is missing. */
export function categoryPercent(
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

export function categoryCount(
  categorias: Record<string, number> | undefined,
  categoryId: string,
): number {
  const value = categorias?.[categoryId]
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** Keep the API order; drop duplicate ids while preserving the first occurrence. */
export function orderedCategorias(
  categorias: readonly CensoEducacionCategoria[],
): CensoEducacionCategoria[] {
  const seen = new Set<string>()
  const next: CensoEducacionCategoria[] = []
  for (const categoria of categorias) {
    if (seen.has(categoria.id)) continue
    seen.add(categoria.id)
    next.push(categoria)
  }
  return next
}

/** Shown when the URL omits `cat`. Universitario completo is the default map. */
export const DEFAULT_CENSO_EDUCACION_CATEGORY = 'universitario-completo'

export const DEFAULT_CENSO_EDUCACION_BASE: CensoEducacionBase = '25'

export const POBLACION_BASE_EDUCACION_25 =
  'Población de 25 años y más en viviendas particulares'

export const POBLACION_BASE_EDUCACION_5 =
  'Población de 5 años y más en viviendas particulares'

/** Fallback when the API omits `metodologia`. */
export const METODOLOGIA_EDUCACION_FALLBACK =
  'Las personas que asisten actualmente se asignan al nivel incompleto que cursan. EGB y Polimodal se homologan a primario y secundario.'

export function poblacionBaseEducacion(
  base: CensoEducacionBase,
  fromApi?: string,
): string {
  const trimmed = fromApi?.trim()
  if (trimmed) return trimmed
  return base === '5' ? POBLACION_BASE_EDUCACION_5 : POBLACION_BASE_EDUCACION_25
}

export function metodologiaEducacion(fromApi?: string): string {
  // The page already states the base; drop a leading "Base: ..." sentence.
  const trimmed = fromApi?.trim().replace(/^Base:[^.]*\.\s*/i, '')
  return trimmed || METODOLOGIA_EDUCACION_FALLBACK
}

export function defaultBaseParam(
  base: CensoEducacionBase,
): CensoEducacionBase | undefined {
  return base === DEFAULT_CENSO_EDUCACION_BASE ? undefined : base
}

export function resolveCategoryId(
  categorias: readonly CensoEducacionCategoria[],
  requested: string | undefined,
): string | null {
  const ordered = orderedCategorias(categorias)
  if (ordered.length === 0) return null
  if (requested && ordered.some((categoria) => categoria.id === requested)) {
    return requested
  }
  if (ordered.some((categoria) => categoria.id === DEFAULT_CENSO_EDUCACION_CATEGORY)) {
    return DEFAULT_CENSO_EDUCACION_CATEGORY
  }
  return ordered[0]!.id
}

export function categoryIndex(
  categorias: readonly CensoEducacionCategoria[],
  categoryId: string | null,
): number {
  if (!categoryId) return -1
  return orderedCategorias(categorias).findIndex(
    (categoria) => categoria.id === categoryId,
  )
}

export function categoryAtIndex(
  categorias: readonly CensoEducacionCategoria[],
  index: number,
): CensoEducacionCategoria | null {
  const ordered = orderedCategorias(categorias)
  if (ordered.length === 0) return null
  const clamped = Math.min(ordered.length - 1, Math.max(0, index))
  return ordered[clamped] ?? null
}

export function provinciaToVista(
  row: CensoEducacionProvincia,
): CensoEducacionUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.id,
    provinciaNombre: row.nombre,
    total: row.total,
    categorias: row.categorias,
  }
}

export function departamentoToVista(
  row: CensoEducacionDepartamento,
): CensoEducacionUnidadVista {
  return {
    id: row.id,
    nombre: row.nombre,
    provinciaId: row.provincia.id,
    provinciaNombre: row.provincia.nombre,
    total: row.total,
    categorias: row.categorias,
  }
}

export function valuesByUnitId(
  unidades: readonly CensoEducacionUnidadVista[],
  categoryId: string,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const unidad of unidades) {
    out[unidad.id] = categoryPercent(
      categoryCount(unidad.categorias, categoryId),
      unidad.total,
    )
  }
  return out
}

export function distributionRows(
  unidad: Pick<CensoEducacionUnidad, 'total' | 'categorias'> | null | undefined,
  categorias: readonly CensoEducacionCategoria[],
): CensoEducacionDistribucionRow[] {
  if (!unidad) return []
  return orderedCategorias(categorias).map((categoria) => {
    const personas = categoryCount(unidad.categorias, categoria.id)
    return {
      id: categoria.id,
      nombre: categoria.nombre,
      personas,
      porcentaje: categoryPercent(personas, unidad.total),
    }
  })
}

export function unitLabel(
  unidad: CensoEducacionUnidadVista,
  nivel: CensoEducacionNivel,
): string {
  if (nivel !== 'departamentos') return unidad.nombre
  if (!unidad.provinciaNombre || unidad.provinciaNombre === unidad.nombre) {
    return unidad.nombre
  }
  return `${unidad.nombre} · ${unidad.provinciaNombre}`
}

export function formatEducacionPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} %`
}

export function defaultCategoryParam(
  categorias: readonly CensoEducacionCategoria[],
  categoryId: string | null,
): string | undefined {
  const fallback = resolveCategoryId(categorias, undefined)
  if (!categoryId || categoryId === fallback) return undefined
  return categoryId
}

export function categoryPickerHint(
  categoryId: string | null,
  categoryName: string | undefined,
): string | undefined {
  if (categoryId === 'sin-dato') {
    return 'Nivel educativo sin dato'
  }
  return categoryName
}

export function categoryMapCaption(categoryId: string | null): string {
  if (categoryId === 'sin-dato') return 'Nivel sin dato'
  return 'Máximo nivel alcanzado'
}
