import { apiGet } from '@/services/api'
import {
  PreciosPromedioMetaSchema,
  PreciosPromedioSeriesSchema,
  type PrecioPromedioPunto,
  type PreciosPromedioMeta,
} from '@/types/precios-promedio'

export const PRECIOS_PROMEDIO_PATHS = {
  meta: '/finanzas/indices/ipc/precios-promedio',
  series: '/finanzas/indices/ipc/precios-promedio/series',
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const PRECIOS_PROMEDIO_SOURCES = {
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_PROMEDIO_PATHS.meta}`,
  },
  series: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_PROMEDIO_PATHS.series}`,
  },
} as const

function parseOrThrow<T>(
  schema: { parse: (data: unknown) => T },
  data: unknown,
  label: string,
): T {
  try {
    return schema.parse(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${label} response: ${message}`, { cause: err })
  }
}

export async function fetchPreciosPromedioMeta(): Promise<PreciosPromedioMeta> {
  const raw = await apiGet<unknown>(PRECIOS_PROMEDIO_PATHS.meta)
  return parseOrThrow(
    PreciosPromedioMetaSchema,
    raw,
    'finanzas/indices/ipc/precios-promedio',
  )
}

export async function fetchPreciosPromedioSeries(): Promise<PrecioPromedioPunto[]> {
  const raw = await apiGet<unknown>(PRECIOS_PROMEDIO_PATHS.series)
  return parseOrThrow(
    PreciosPromedioSeriesSchema,
    raw,
    'finanzas/indices/ipc/precios-promedio/series',
  )
}
