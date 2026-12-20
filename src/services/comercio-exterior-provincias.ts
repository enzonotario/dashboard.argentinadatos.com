import { apiGet, ApiError, API_BASE_URL } from '@/services/api'
import {
  ComercioExteriorProvinciasAnualSchema,
  ComercioExteriorProvinciasCatalogoSchema,
  ComercioExteriorProvinciasDestinosSchema,
  ComercioExteriorProvinciasSemestralSchema,
  ComercioExteriorProvinciaProductosSchema,
  type ComercioExteriorProvinciaAnual,
  type ComercioExteriorProvinciaDestino,
  type ComercioExteriorProvinciaProductos,
  type ComercioExteriorProvinciaSemestral,
  type ComercioExteriorProvinciasCatalogo,
} from '@/types/comercio-exterior-provincias'

export const COMERCIO_EXTERIOR_PROVINCIAS_PATHS = {
  catalogo: '/comercio-exterior/provincias',
  anual: '/comercio-exterior/provincias/anual',
  semestral: '/comercio-exterior/provincias/semestral',
  destinos: '/comercio-exterior/provincias/destinos',
  productos: (provinciaId: string) =>
    `/comercio-exterior/provincias/${provinciaId}/productos`,
} as const

export const COMERCIO_EXTERIOR_PROVINCIAS_ENDPOINTS = {
  catalogo: `${API_BASE_URL}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.catalogo}`,
  anual: `${API_BASE_URL}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.anual}`,
  semestral: `${API_BASE_URL}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.semestral}`,
  destinos: `${API_BASE_URL}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.destinos}`,
  productos: (provinciaId: string) =>
    `${API_BASE_URL}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.productos(provinciaId)}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const COMERCIO_EXTERIOR_PROVINCIAS_SOURCES = {
  catalogo: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.catalogo}`,
  },
  anual: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.anual}`,
  },
  semestral: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.semestral}`,
  },
  destinos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.destinos}`,
  },
  productos: (provinciaId: string) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${COMERCIO_EXTERIOR_PROVINCIAS_PATHS.productos(provinciaId)}`,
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

export async function fetchComercioExteriorProvinciasCatalogo(): Promise<ComercioExteriorProvinciasCatalogo> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PROVINCIAS_PATHS.catalogo)
  return parseOrThrow(
    ComercioExteriorProvinciasCatalogoSchema,
    raw,
    'comercio-exterior/provincias',
  )
}

export async function fetchComercioExteriorProvinciasAnual(): Promise<
  ComercioExteriorProvinciaAnual[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PROVINCIAS_PATHS.anual)
  return parseOrThrow(
    ComercioExteriorProvinciasAnualSchema,
    raw,
    'comercio-exterior/provincias/anual',
  )
}

export async function fetchComercioExteriorProvinciasSemestral(): Promise<
  ComercioExteriorProvinciaSemestral[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PROVINCIAS_PATHS.semestral)
  return parseOrThrow(
    ComercioExteriorProvinciasSemestralSchema,
    raw,
    'comercio-exterior/provincias/semestral',
  )
}

export async function fetchComercioExteriorProvinciasDestinos(): Promise<
  ComercioExteriorProvinciaDestino[]
> {
  const raw = await apiGet<unknown>(COMERCIO_EXTERIOR_PROVINCIAS_PATHS.destinos)
  return parseOrThrow(
    ComercioExteriorProvinciasDestinosSchema,
    raw,
    'comercio-exterior/provincias/destinos',
  )
}

export async function fetchComercioExteriorProvinciaProductos(
  provinciaId: string,
): Promise<ComercioExteriorProvinciaProductos | null> {
  try {
    const raw = await apiGet<unknown>(
      COMERCIO_EXTERIOR_PROVINCIAS_PATHS.productos(provinciaId),
    )
    return parseOrThrow(
      ComercioExteriorProvinciaProductosSchema,
      raw,
      `comercio-exterior/provincias/${provinciaId}/productos`,
    )
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}
