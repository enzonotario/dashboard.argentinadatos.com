import { apiGet, API_BASE_URL } from '@/services/api'
import {
  ActividadIpiAperturaSchema,
  ActividadIpiMetaSchema,
  ActividadIpiSerieSchema,
  type ActividadIpiAperturaPunto,
  type ActividadIpiMeta,
  type ActividadIpiPunto,
} from '@/types/actividad-ipi'

export const ACTIVIDAD_IPI_PATHS = {
  manufacturero: '/actividad/ipi/manufacturero',
  manufactureroDivisiones: '/actividad/ipi/manufacturero/divisiones',
  minero: '/actividad/ipi/minero',
  mineroDesglose: '/actividad/ipi/minero/desglose',
  meta: '/actividad/ipi/meta',
} as const

export const ACTIVIDAD_IPI_ENDPOINTS = {
  manufacturero: `${API_BASE_URL}${ACTIVIDAD_IPI_PATHS.manufacturero}`,
  manufactureroDivisiones: `${API_BASE_URL}${ACTIVIDAD_IPI_PATHS.manufactureroDivisiones}`,
  minero: `${API_BASE_URL}${ACTIVIDAD_IPI_PATHS.minero}`,
  mineroDesglose: `${API_BASE_URL}${ACTIVIDAD_IPI_PATHS.mineroDesglose}`,
  meta: `${API_BASE_URL}${ACTIVIDAD_IPI_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const ACTIVIDAD_IPI_SOURCES = {
  manufacturero: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_IPI_PATHS.manufacturero}`,
  },
  manufactureroDivisiones: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_IPI_PATHS.manufactureroDivisiones}`,
  },
  minero: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_IPI_PATHS.minero}`,
  },
  mineroDesglose: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_IPI_PATHS.mineroDesglose}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_IPI_PATHS.meta}`,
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

export async function fetchActividadIpiManufacturero(): Promise<ActividadIpiPunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_IPI_PATHS.manufacturero)
  return parseOrThrow(ActividadIpiSerieSchema, raw, 'actividad/ipi/manufacturero')
}

export async function fetchActividadIpiManufactureroDivisiones(): Promise<
  ActividadIpiAperturaPunto[]
> {
  const raw = await apiGet<unknown>(ACTIVIDAD_IPI_PATHS.manufactureroDivisiones)
  return parseOrThrow(
    ActividadIpiAperturaSchema,
    raw,
    'actividad/ipi/manufacturero/divisiones',
  )
}

export async function fetchActividadIpiMinero(): Promise<ActividadIpiPunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_IPI_PATHS.minero)
  return parseOrThrow(ActividadIpiSerieSchema, raw, 'actividad/ipi/minero')
}

export async function fetchActividadIpiMineroDesglose(): Promise<
  ActividadIpiAperturaPunto[]
> {
  const raw = await apiGet<unknown>(ACTIVIDAD_IPI_PATHS.mineroDesglose)
  return parseOrThrow(ActividadIpiAperturaSchema, raw, 'actividad/ipi/minero/desglose')
}

export async function fetchActividadIpiMeta(): Promise<ActividadIpiMeta> {
  const raw = await apiGet<unknown>(ACTIVIDAD_IPI_PATHS.meta)
  return parseOrThrow(ActividadIpiMetaSchema, raw, 'actividad/ipi/meta')
}
