import { apiGet, API_BASE_URL } from '@/services/api'
import {
  MercadoCambiosConceptosSchema,
  MercadoCambiosMetaSchema,
  MercadoCambiosSectoresSchema,
  MercadoCambiosSerieSchema,
  type MercadoCambiosConceptoRow,
  type MercadoCambiosMeta,
  type MercadoCambiosRow,
  type MercadoCambiosSectorRow,
} from '@/types/mercado-cambios'

export const MERCADO_CAMBIOS_PATHS = {
  serie: '/sector-externo/mercado-cambios',
  conceptos: '/sector-externo/mercado-cambios/conceptos',
  meta: '/sector-externo/mercado-cambios/meta',
  sectores: '/sector-externo/mercado-cambios/sectores',
} as const

export const MERCADO_CAMBIOS_ENDPOINTS = {
  serie: `${API_BASE_URL}${MERCADO_CAMBIOS_PATHS.serie}`,
  conceptos: `${API_BASE_URL}${MERCADO_CAMBIOS_PATHS.conceptos}`,
  meta: `${API_BASE_URL}${MERCADO_CAMBIOS_PATHS.meta}`,
  sectores: `${API_BASE_URL}${MERCADO_CAMBIOS_PATHS.sectores}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const MERCADO_CAMBIOS_SOURCES = {
  serie: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${MERCADO_CAMBIOS_PATHS.serie}`,
  },
  conceptos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${MERCADO_CAMBIOS_PATHS.conceptos}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${MERCADO_CAMBIOS_PATHS.meta}`,
  },
  sectores: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${MERCADO_CAMBIOS_PATHS.sectores}`,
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

export async function fetchMercadoCambios(): Promise<MercadoCambiosRow[]> {
  const raw = await apiGet<unknown>(MERCADO_CAMBIOS_PATHS.serie)
  return parseOrThrow(
    MercadoCambiosSerieSchema,
    raw,
    'sector-externo/mercado-cambios',
  )
}

export async function fetchMercadoCambiosConceptos(): Promise<
  MercadoCambiosConceptoRow[]
> {
  const raw = await apiGet<unknown>(MERCADO_CAMBIOS_PATHS.conceptos)
  return parseOrThrow(
    MercadoCambiosConceptosSchema,
    raw,
    'sector-externo/mercado-cambios/conceptos',
  )
}

export async function fetchMercadoCambiosMeta(): Promise<MercadoCambiosMeta> {
  const raw = await apiGet<unknown>(MERCADO_CAMBIOS_PATHS.meta)
  return parseOrThrow(
    MercadoCambiosMetaSchema,
    raw,
    'sector-externo/mercado-cambios/meta',
  )
}

export async function fetchMercadoCambiosSectores(): Promise<
  MercadoCambiosSectorRow[]
> {
  const raw = await apiGet<unknown>(MERCADO_CAMBIOS_PATHS.sectores)
  return parseOrThrow(
    MercadoCambiosSectoresSchema,
    raw,
    'sector-externo/mercado-cambios/sectores',
  )
}
