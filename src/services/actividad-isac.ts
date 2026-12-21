import { apiGet, API_BASE_URL } from '@/services/api'
import {
  ActividadIsacInsumoSerieSchema,
  ActividadIsacMetaSchema,
  ActividadIsacSerieSchema,
  type ActividadIsacInsumoPunto,
  type ActividadIsacMeta,
  type ActividadIsacPunto,
} from '@/types/actividad-isac'

export const ACTIVIDAD_ISAC_PATHS = {
  serie: '/actividad/isac',
  insumos: '/actividad/isac/insumos',
  meta: '/actividad/isac/meta',
} as const

export const ACTIVIDAD_ISAC_ENDPOINTS = {
  serie: `${API_BASE_URL}${ACTIVIDAD_ISAC_PATHS.serie}`,
  insumos: `${API_BASE_URL}${ACTIVIDAD_ISAC_PATHS.insumos}`,
  meta: `${API_BASE_URL}${ACTIVIDAD_ISAC_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const ACTIVIDAD_ISAC_SOURCES = {
  serie: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_ISAC_PATHS.serie}`,
  },
  insumos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_ISAC_PATHS.insumos}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_ISAC_PATHS.meta}`,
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

export async function fetchActividadIsac(): Promise<ActividadIsacPunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_ISAC_PATHS.serie)
  return parseOrThrow(ActividadIsacSerieSchema, raw, 'actividad/isac')
}

export async function fetchActividadIsacInsumos(): Promise<ActividadIsacInsumoPunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_ISAC_PATHS.insumos)
  return parseOrThrow(ActividadIsacInsumoSerieSchema, raw, 'actividad/isac/insumos')
}

export async function fetchActividadIsacMeta(): Promise<ActividadIsacMeta> {
  const raw = await apiGet<unknown>(ACTIVIDAD_ISAC_PATHS.meta)
  return parseOrThrow(ActividadIsacMetaSchema, raw, 'actividad/isac/meta')
}
