import { apiGet, ApiError, API_BASE_URL } from '@/services/api'
import {
  ActividadProvinciasCatalogoSchema,
  ActividadProvinciasSectoresSchema,
  ActividadProvinciasVabSchema,
  ActividadProvinciaRamasSchema,
  type ActividadProvinciaRamas,
  type ActividadProvinciaSector,
  type ActividadProvinciaVab,
  type ActividadProvinciasCatalogo,
} from '@/types/actividad-provincias'

export const ACTIVIDAD_PROVINCIAS_PATHS = {
  catalogo: '/actividad/provincias',
  vab: '/actividad/provincias/vab',
  sectores: '/actividad/provincias/sectores',
  ramas: (provinciaId: string) => `/actividad/provincias/${provinciaId}/ramas`,
} as const

export const ACTIVIDAD_PROVINCIAS_ENDPOINTS = {
  catalogo: `${API_BASE_URL}${ACTIVIDAD_PROVINCIAS_PATHS.catalogo}`,
  vab: `${API_BASE_URL}${ACTIVIDAD_PROVINCIAS_PATHS.vab}`,
  sectores: `${API_BASE_URL}${ACTIVIDAD_PROVINCIAS_PATHS.sectores}`,
  ramas: (provinciaId: string) =>
    `${API_BASE_URL}${ACTIVIDAD_PROVINCIAS_PATHS.ramas(provinciaId)}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const ACTIVIDAD_PROVINCIAS_SOURCES = {
  catalogo: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_PROVINCIAS_PATHS.catalogo}`,
  },
  vab: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_PROVINCIAS_PATHS.vab}`,
  },
  sectores: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_PROVINCIAS_PATHS.sectores}`,
  },
  ramas: (provinciaId: string) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ACTIVIDAD_PROVINCIAS_PATHS.ramas(provinciaId)}`,
  }),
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

export async function fetchActividadProvinciasCatalogo(): Promise<ActividadProvinciasCatalogo> {
  const raw = await apiGet<unknown>(ACTIVIDAD_PROVINCIAS_PATHS.catalogo)
  return parseOrThrow(
    ActividadProvinciasCatalogoSchema,
    raw,
    'actividad/provincias',
  )
}

export async function fetchActividadProvinciasVab(): Promise<ActividadProvinciaVab[]> {
  const raw = await apiGet<unknown>(ACTIVIDAD_PROVINCIAS_PATHS.vab)
  return parseOrThrow(ActividadProvinciasVabSchema, raw, 'actividad/provincias/vab')
}

export async function fetchActividadProvinciasSectores(): Promise<
  ActividadProvinciaSector[]
> {
  const raw = await apiGet<unknown>(ACTIVIDAD_PROVINCIAS_PATHS.sectores)
  return parseOrThrow(
    ActividadProvinciasSectoresSchema,
    raw,
    'actividad/provincias/sectores',
  )
}

export async function fetchActividadProvinciaRamas(
  provinciaId: string,
): Promise<ActividadProvinciaRamas | null> {
  try {
    const raw = await apiGet<unknown>(ACTIVIDAD_PROVINCIAS_PATHS.ramas(provinciaId))
    return parseOrThrow(
      ActividadProvinciaRamasSchema,
      raw,
      `actividad/provincias/${provinciaId}/ramas`,
    )
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}
