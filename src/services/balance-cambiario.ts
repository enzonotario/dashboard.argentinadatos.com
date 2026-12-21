import { apiGet, API_BASE_URL } from '@/services/api'
import {
  BalanceCambiarioConceptosSchema,
  BalanceCambiarioMetaSchema,
  BalanceCambiarioSerieSchema,
  type BalanceCambiarioConceptoRow,
  type BalanceCambiarioMeta,
  type BalanceCambiarioRow,
} from '@/types/balance-cambiario'

export const BALANCE_CAMBIARIO_PATHS = {
  serie: '/sector-externo/balance-cambiario',
  conceptos: '/sector-externo/balance-cambiario/conceptos',
  meta: '/sector-externo/balance-cambiario/meta',
} as const

export const BALANCE_CAMBIARIO_ENDPOINTS = {
  serie: `${API_BASE_URL}${BALANCE_CAMBIARIO_PATHS.serie}`,
  conceptos: `${API_BASE_URL}${BALANCE_CAMBIARIO_PATHS.conceptos}`,
  meta: `${API_BASE_URL}${BALANCE_CAMBIARIO_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const BALANCE_CAMBIARIO_SOURCES = {
  serie: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCE_CAMBIARIO_PATHS.serie}`,
  },
  conceptos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCE_CAMBIARIO_PATHS.conceptos}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCE_CAMBIARIO_PATHS.meta}`,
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

export async function fetchBalanceCambiario(): Promise<BalanceCambiarioRow[]> {
  const raw = await apiGet<unknown>(BALANCE_CAMBIARIO_PATHS.serie)
  return parseOrThrow(
    BalanceCambiarioSerieSchema,
    raw,
    'sector-externo/balance-cambiario',
  )
}

export async function fetchBalanceCambiarioConceptos(): Promise<
  BalanceCambiarioConceptoRow[]
> {
  const raw = await apiGet<unknown>(BALANCE_CAMBIARIO_PATHS.conceptos)
  return parseOrThrow(
    BalanceCambiarioConceptosSchema,
    raw,
    'sector-externo/balance-cambiario/conceptos',
  )
}

export async function fetchBalanceCambiarioMeta(): Promise<BalanceCambiarioMeta> {
  const raw = await apiGet<unknown>(BALANCE_CAMBIARIO_PATHS.meta)
  return parseOrThrow(
    BalanceCambiarioMetaSchema,
    raw,
    'sector-externo/balance-cambiario/meta',
  )
}
