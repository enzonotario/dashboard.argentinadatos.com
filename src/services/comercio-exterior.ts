import { apiGet, ApiError, API_BASE_URL } from '@/services/api'
import {
  ComercioExteriorAnualPaisesSchema,
  ComercioExteriorCatalogoSchema,
  ComercioExteriorMensualPaisesSchema,
  ComercioExteriorPaisRubrosSchema,
  ComercioExteriorRubrosAnualSchema,
  type ComercioExteriorAnualPais,
  type ComercioExteriorCatalogo,
  type ComercioExteriorMensualPais,
  type ComercioExteriorPaisRubros,
  type ComercioExteriorRubroAnual,
} from '@/types/comercio-exterior'

export const COMERCIO_EXTERIOR_PATHS = {
  catalogo: '/comercio-exterior',
  paisesAnual: '/comercio-exterior/paises/anual',
  paisesMensual: '/comercio-exterior/paises/mensual',
  rubrosAnual: '/comercio-exterior/rubros/anual',
  paisRubros: (paisId: string) => `/comercio-exterior/paises/${paisId}/rubros`,
} as const

export const COMERCIO_EXTERIOR_ENDPOINTS = {
  catalogo: `${API_BASE_URL}${COMERCIO_EXTERIOR_PATHS.catalogo}`,
  paisesAnual: `${API_BASE_URL}${COMERCIO_EXTERIOR_PATHS.paisesAnual}`,
  paisesMensual: `${API_BASE_URL}${COMERCIO_EXTERIOR_PATHS.paisesMensual}`,
  rubrosAnual: `${API_BASE_URL}${COMERCIO_EXTERIOR_PATHS.rubrosAnual}`,
  paisRubros: (paisId: string) =>
    `${API_BASE_URL}${COMERCIO_EXTERIOR_PATHS.paisRubros(paisId)}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const COMERCIO_EXTERIOR_SOURCES = {
  catalogo: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PATHS.catalogo}`,
  },
  paisesAnual: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PATHS.paisesAnual}`,
  },
  paisesMensual: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PATHS.paisesMensual}`,
  },
  rubrosAnual: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PATHS.rubrosAnual}`,
  },
  paisRubros: (paisId: string) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PATHS.paisRubros(paisId)}`,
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

export async function fetchComercioExteriorCatalogo(): Promise<ComercioExteriorCatalogo> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PATHS.catalogo)
  return parseOrThrow(ComercioExteriorCatalogoSchema, raw, 'comercio-exterior')
}

export async function fetchComercioExteriorPaisesAnual(): Promise<
  ComercioExteriorAnualPais[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PATHS.paisesAnual)
  return parseOrThrow(
    ComercioExteriorAnualPaisesSchema,
    raw,
    'comercio-exterior/paises/anual',
  )
}

export async function fetchComercioExteriorPaisesMensual(): Promise<
  ComercioExteriorMensualPais[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PATHS.paisesMensual)
  return parseOrThrow(
    ComercioExteriorMensualPaisesSchema,
    raw,
    'comercio-exterior/paises/mensual',
  )
}

export async function fetchComercioExteriorRubrosAnual(): Promise<
  ComercioExteriorRubroAnual[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PATHS.rubrosAnual)
  return parseOrThrow(
    ComercioExteriorRubrosAnualSchema,
    raw,
    'comercio-exterior/rubros/anual',
  )
}

export async function fetchComercioExteriorPaisRubros(
  paisId: string,
): Promise<ComercioExteriorPaisRubros | null> {
  try {
    const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PATHS.paisRubros(paisId))
    return parseOrThrow(
      ComercioExteriorPaisRubrosSchema,
      raw,
      `comercio-exterior/paises/${paisId}/rubros`,
    )
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}
