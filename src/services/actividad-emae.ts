import { apiGet, API_BASE_URL } from '@/services/api'
import {
  ActividadEmaeMetaSchema,
  ActividadEmaeSectoresSchema,
  ActividadEmaeSerieSchema,
  type ActividadEmaeMeta,
  type ActividadEmaePunto,
  type ActividadEmaeSectorPunto,
} from '@/types/actividad-emae'

export const ACTIVIDAD_EMAE_PATHS = {
  serie: '/actividad/emae',
  sectores: '/actividad/emae/sectores',
  meta: '/actividad/emae/meta',
} as const

export const ACTIVIDAD_EMAE_ENDPOINTS = {
  serie: `${API_BASE_URL}${ACTIVIDAD_EMAE_PATHS.serie}`,
  sectores: `${API_BASE_URL}${ACTIVIDAD_EMAE_PATHS.sectores}`,
  meta: `${API_BASE_URL}${ACTIVIDAD_EMAE_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const ACTIVIDAD_EMAE_SOURCES = {
  serie: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_EMAE_PATHS.serie}`,
  },
  sectores: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_EMAE_PATHS.sectores}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_EMAE_PATHS.meta}`,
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

export async function fetchActividadEmae(): Promise<ActividadEmaePunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_EMAE_PATHS.serie)
  return parseOrThrow(ActividadEmaeSerieSchema, raw, 'actividad/emae')
}

export async function fetchActividadEmaeSectores(): Promise<ActividadEmaeSectorPunto[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_EMAE_PATHS.sectores)
  return parseOrThrow(ActividadEmaeSectoresSchema, raw, 'actividad/emae/sectores')
}

export async function fetchActividadEmaeMeta(): Promise<ActividadEmaeMeta> {
  const raw = await apiGet<unknown>(ACTIVIDAD_EMAE_PATHS.meta)
  return parseOrThrow(ActividadEmaeMetaSchema, raw, 'actividad/emae/meta')
}
